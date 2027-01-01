(()=>{
'use strict';
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const $=s=>document.querySelector(s),hero=$('.hero'),fx=$('#portraitFX'),fxCtx=fx.getContext('2d'),portrait=$('#cutout'),pc=portrait.getContext('2d',{willReadFrequently:true});
let scatterCanvas=document.createElement('canvas');scatterCanvas.id='heroScatter';scatterCanvas.setAttribute('aria-hidden','true');fx.parentElement.append(scatterCanvas);// GPU point renderer: one vertex-buffer update and one draw per frame.
// Canvas fallback retains the same easing, with cached colors and small rects.
let gl=null,gpu=null,scatterCtx=null;
try{
 gl=scatterCanvas.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:true,depth:false,stencil:false,preserveDrawingBuffer:false});
 if(gl){
  const shader=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s};
  const prog=gl.createProgram();gl.attachShader(prog,shader(gl.VERTEX_SHADER,`
   attribute vec2 aPos;attribute vec4 aColor;attribute float aSize;
   uniform vec2 uViewport;uniform float uDpr;varying vec4 vColor;
   void main(){gl_Position=vec4(aPos/uViewport*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);gl_PointSize=aSize*uDpr;vColor=aColor;}
  `));gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,`
   precision mediump float;varying vec4 vColor;
   void main(){float d=length(gl_PointCoord-vec2(.5));float alpha=(1.-smoothstep(.34,.5,d))*vColor.a;gl_FragColor=vec4(vColor.rgb*alpha,alpha);}
  `));gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
  const buffer=gl.createBuffer();gl.useProgram(prog);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  for(const [name,size,offset] of [['aPos',2,0],['aColor',4,8],['aSize',1,24]]){const loc=gl.getAttribLocation(prog,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,28,offset);}
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.clearColor(0,0,0,0);
  gpu={prog,buffer,view:gl.getUniformLocation(prog,'uViewport'),dpr:gl.getUniformLocation(prog,'uDpr'),data:new Float32Array(0)};
 }
}catch(e){console.warn('Particle acceleration unavailable:',e.message);gpu=null}
if(!gpu){ // A canvas cannot change context type after WebGL initialized.
 if(gl){const replacement=document.createElement('canvas');replacement.id=scatterCanvas.id;replacement.setAttribute('aria-hidden','true');scatterCanvas.replaceWith(replacement);scatterCanvas=replacement;gl=null}
 scatterCtx=scatterCanvas.getContext('2d');
}
function clearParticleLayer(){if(gpu){gl.clear(gl.COLOR_BUFFER_BIT)}else scatterCtx?.clearRect(0,0,W,H)}
function renderParticles(count){
 if(!gpu||!count)return;
 gl.useProgram(gpu.prog);gl.bindBuffer(gl.ARRAY_BUFFER,gpu.buffer);
 gl.uniform2f(gpu.view,Math.max(1,W),Math.max(1,H));gl.uniform1f(gpu.dpr,scatterDpr);
 gl.bufferSubData(gl.ARRAY_BUFFER,0,gpu.data.subarray(0,count*7));gl.drawArrays(gl.POINTS,0,count);
}

const img=new Image();let ready=false,points=[],W=0,H=0,dpr=1,start=performance.now(),pointer={x:0,y:0},target={x:0,y:0};
img.onload=()=>{
 // Directly use the original photo. Only the displayed alpha and color treatment are stylized.
 const sx=img.width*.145,sy=img.height*.137,sw=img.width*.755,sh=img.height*.69;
 portrait.width=Math.round(sw);portrait.height=Math.round(sh);
 pc.drawImage(img,sx,sy,sw,sh,0,0,portrait.width,portrait.height);
 const data=pc.getImageData(0,0,portrait.width,portrait.height),p=data.data;
 const w=portrait.width,h=portrait.height;
 // Exclude the blue backdrop and distant edge vegetation from the portrait, without changing facial details.
 // Original-image-space silhouette bounds, with a narrow feather. The dark navy backdrop is removed by chroma.
 const contour=[[330,610,960],[370,600,990],[430,572,1030],[530,565,1040],[630,582,1027],[680,593,1010],[770,620,990],[850,640,965],[920,646,950],[960,570,1080],[1000,460,1160],[1060,365,1230],[1140,306,1280],[1210,285,1318],[1280,274,1340],[1400,258,1373],[1550,282,1378],[1700,320,1358],[1800,340,1340]];
 const clamp01=n=>Math.max(0,Math.min(1,n));
 function edgesAt(y){let j=1;while(j<contour.length-1&&contour[j][0]<y)j++;const a=contour[j-1],b=contour[j],u=clamp01((y-a[0])/(b[0]-a[0]));return [a[1]+(b[1]-a[1])*u,a[2]+(b[2]-a[2])*u]}
 for(let y=0;y<h;y++){const srcY=sy+y*sh/h,[left,right]=edgesAt(srcY);for(let x=0;x<w;x++){let i=(y*w+x)*4,r=p[i],g=p[i+1],b=p[i+2],srcX=sx+x*sw/w;
 let edge=clamp01((srcX-left+8)/12)*clamp01((right-srcX+8)/12);
 if(srcY<330)edge=0;
 let blue=b-Math.max(r,g);let background=b<170?clamp01((blue-4)/7):0;
 p[i+3]=Math.round(255*edge*(1-background));
 }}
 // Preserve the exact supplied face; gently sharpen naturally present edges
 // before rendering the cutout to a large, high-density display surface.
 const original=new Uint8ClampedArray(p);
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
  const i=(y*w+x)*4;if(original[i+3]<245||original[i-1]<245||original[i+7]<245||original[i-w*4+3]<245||original[i+w*4+3]<245)continue;
  for(let c=0;c<3;c++){const j=i+c,avg=(original[j-4]+original[j+4]+original[j-w*4]+original[j+w*4])*.25;
   const diff=original[j]-avg;if(Math.abs(diff)>2)p[j]=original[j]+Math.max(-14,Math.min(14,diff*.36));}
 }
 pc.putImageData(data,0,0);
 const source=document.createElement('canvas');source.width=w;source.height=h;source.getContext('2d').drawImage(portrait,0,0);
 // Desktop 4K-long-edge texture; phone texture is device-pixel optimized
 // to avoid loading a large, power-hungry unnecessary bitmap on touch.
 const longEdge=innerWidth>760?3840:2560,ratio=longEdge/Math.max(w,h);
 portrait.width=Math.round(w*ratio);portrait.height=Math.round(h*ratio);
 pc.imageSmoothingEnabled=true;pc.imageSmoothingQuality='high';pc.drawImage(source,0,0,portrait.width,portrait.height);
 source.width=1;source.height=1;
 $('.portrait-frame').classList.add('ready');ready=true;start=performance.now();sampleScatter();
};
img.onerror=()=>{$('.photo-fallback').style.opacity='1'};img.src='darsh-portrait-hd.jpg';

// Photo-to-particles interaction from the classic Data Studio, remapped to
// the actual high-resolution, transparent hero portrait. No source pixels
// are overwritten; the full-quality original is always restored on exit.
let scatterPoints=[],scatterSample=null,scatterDpr=1,scatterAmount=0,scatterLast=0;
let scatterPointer={x:0,y:0,on:false,touch:false,id:null,until:0};
let smoothPointer={x:0,y:0,initialized:false},scatterBox=null,lastOpacity=-1;
const clamp01=n=>Math.max(0,Math.min(1,n));
function sampleScatter(){
 if(!ready||(!gpu&&!scatterCtx)||reduced)return;
 const m=document.createElement('canvas'),coarse=matchMedia('(pointer:coarse)').matches;
 m.width=gpu?(coarse||innerWidth<760?104:142):(coarse||innerWidth<760?87:100);m.height=Math.max(1,Math.round(m.width*portrait.height/portrait.width));
 const c=m.getContext('2d',{willReadFrequently:true});c.drawImage(portrait,0,0,m.width,m.height);
 const rgba=c.getImageData(0,0,m.width,m.height).data;scatterSample={w:m.width,h:m.height,rgba};scatterPoints=[];
 for(let y=0;y<m.height;y++)for(let x=0;x<m.width;x++){
  const k=(y*m.width+x)*4,a=rgba[k+3]/255;if(a<.48)continue;
  let hash=(Math.imul(x+1,374761393)+Math.imul(y+1,668265263))|0;hash=Math.imul(hash^(hash>>>13),1274126177);const seed=((hash^(hash>>>16))>>>0)/4294967296;
  const u=(x+.5+(seed-.5)*.38)/m.width,v=(y+.5+((seed*17.31)%1-.5)*.38)/m.height,r=rgba[k],g=rgba[k+1],b=rgba[k+2],gray=Math.round(Math.max(0,Math.min(255,((.2126*r+.7152*g+.0722*b-128)*1.22+128)*.89)));
  const theta=seed*Math.PI*2;
  scatterPoints.push({u,v,r,g,b,gray,a,seed,ox:0,oy:0,ct:Math.cos(theta),st:Math.sin(theta),ct3:Math.cos(theta*3),st3:Math.sin(theta*3),color:'rgb('+r+','+g+','+b+')',monoColor:'rgb('+gray+','+gray+','+gray+')'});
 }
 if(gpu){gpu.data=new Float32Array(scatterPoints.length*7);gl.bindBuffer(gl.ARRAY_BUFFER,gpu.buffer);gl.bufferData(gl.ARRAY_BUFFER,gpu.data.byteLength,gl.DYNAMIC_DRAW)}
 scatterBox=imageRect();
}
function scatterFit(){
 if(!gpu&&!scatterCtx)return;const r=fx.getBoundingClientRect();
 scatterDpr=Math.min(2,Math.max(1,devicePixelRatio||1));
 scatterCanvas.width=Math.max(1,Math.round(r.width*scatterDpr));scatterCanvas.height=Math.max(1,Math.round(r.height*scatterDpr));
 if(gpu)gl.viewport(0,0,scatterCanvas.width,scatterCanvas.height);else scatterCtx.setTransform(scatterDpr,0,0,scatterDpr,0,0);
 scatterBox=imageRect();
}
function imageRect(){
 const a=fx.getBoundingClientRect(),b=portrait.getBoundingClientRect();
 const scale=Math.min(b.width/Math.max(1,portrait.width),b.height/Math.max(1,portrait.height));
 const w=portrait.width*scale,h=portrait.height*scale;
 return {x:b.left-a.left+(b.width-w)/2,y:b.bottom-a.top-h,w,h,ax:a.left,ay:a.top};
}
function canScatter(){return ready&&scatterPoints.length&&!reduced&&!document.body.classList.contains('motion-intro')&&!document.body.classList.contains('motion-paused')}
function locateScatter(e){
 if(!canScatter()||e.target.closest('a,button,input,textarea,dialog,select')){scatterPointer.on=false;return false}
 const b=scatterBox||imageRect(),x=e.clientX-b.ax,y=e.clientY-b.ay,u=(x-b.x)/b.w,v=(y-b.y)/b.h;
 scatterPointer.x=x;scatterPointer.y=y;
 if(!smoothPointer.initialized){smoothPointer.x=x;smoothPointer.y=y;smoothPointer.initialized=true;}
 if(u<0||u>1||v<0||v>1||!scatterSample){scatterPointer.on=false;return false}
 const {w,h,rgba}=scatterSample,px=Math.min(w-1,Math.max(0,Math.floor(u*w))),py=Math.min(h-1,Math.max(0,Math.floor(v*h)));
 // React to the actual person, not the empty transparent corners of the cutout.
 scatterPointer.on=rgba[(py*w+px)*4+3]>70&&v<.94;
 return scatterPointer.on;
}
function clearScatter(immediate=false){
 scatterPointer.on=false;scatterPointer.touch=false;scatterPointer.id=null;scatterPointer.until=0;
 if(immediate){
  scatterAmount=0;smoothPointer.initialized=false;lastOpacity=-1;scatterLast=0;hero.classList.remove('portrait-scattering');hero.style.removeProperty('--portrait-opacity');
  scatterCanvas.style.opacity='0';clearParticleLayer();
  scatterPoints.forEach(p=>{p.ox=0;p.oy=0});
 }
}
function drawScatter(t){
 if((!gpu&&!scatterCtx)||!canScatter()){if(scatterAmount>0)clearScatter(true);return}
 const engaged=scatterPointer.on||t<scatterPointer.until;
 if(!engaged&&scatterAmount<.008){if(scatterAmount>0)clearScatter(true);scatterLast=0;return}
 // Frame-time easing is independent of refresh rate, including dropped frames.
 const dt=Math.max(1,Math.min(50,t-(scatterLast||t-16.7)));scatterLast=t;
 scatterAmount+=(Number(engaged)-scatterAmount)*(1-Math.exp(-dt/92));
 const pointerEase=1-Math.exp(-dt/34);
 smoothPointer.x+=(scatterPointer.x-smoothPointer.x)*pointerEase;smoothPointer.y+=(scatterPointer.y-smoothPointer.y)*pointerEase;
 const box=scatterBox||imageRect(),radius=Math.min(box.w,box.h)*.46,mono=!hero.classList.contains('color'),ease=1-Math.exp(-dt/68);
 if(!hero.classList.contains('portrait-scattering'))hero.classList.add('portrait-scattering');
 if(Math.abs(scatterAmount-lastOpacity)>.002){hero.style.setProperty('--portrait-opacity',String(Math.max(0,1-scatterAmount*1.15)));scatterCanvas.style.opacity=String(clamp01(scatterAmount*1.3));lastOpacity=scatterAmount;}
 clearParticleLayer();
 const spacing=box.w/(scatterSample?.w||142),size=Math.max(.62,Math.min(2,spacing*.34));
 const fadeStart=innerWidth<=760?.55:.67,fadeDenom=.98-fadeStart,invRadius=1/Math.max(1,radius),engage=engaged?1:0;
 const s1=Math.sin(t*.0014),c1=Math.cos(t*.0014),s2=Math.sin(t*.002),c2=Math.cos(t*.002);
 const vertices=gpu?.data;let count=0;
 let cachedColor='',cachedAlpha=-1;
 for(const p of scatterPoints){
  const bx=box.x+p.u*box.w,by=box.y+p.v*box.h,dx=bx-smoothPointer.x,dy=by-smoothPointer.y,distSq=dx*dx+dy*dy;
  let f=0,tx=0,ty=0;
  if(engage&&distSq<radius*radius){const dist=Math.sqrt(distSq),falloff=1-dist*invRadius;f=falloff*falloff;
   const ux=dist>.01?dx/dist:p.ct,uy=dist>.01?dy/dist:p.st;
   const push=radius*f*(.32+.60*p.seed),tangent=radius*f*.35*(p.st3*c1+p.ct3*s1);
   tx=ux*push-uy*tangent+(p.st*c2+p.ct*s2)*f*radius*.075;
   ty=uy*push+ux*tangent+(p.ct*c2-p.st*s2)*f*radius*.075;
  }
  p.ox+=(tx-p.ox)*ease;p.oy+=(ty-p.oy)*ease;
  const lower=1-clamp01((p.v-fadeStart)/fadeDenom);if(lower<.025)continue;
  const alpha=lower*p.a*(.70+p.seed*.3),x=bx+p.ox,y=by+p.oy,r=size+f*.55;
  if(vertices){const glow=f*.22,rr=mono?p.gray:p.r,gg=mono?p.gray:p.g,bb=mono?p.gray:p.b,i=count++*7;
   vertices[i]=x;vertices[i+1]=y;vertices[i+2]=(rr+(255-rr)*glow)/255;vertices[i+3]=(gg+(111-gg)*glow)/255;vertices[i+4]=(bb+(72-bb)*glow)/255;vertices[i+5]=alpha;vertices[i+6]=r*2;
  }else{const color=mono?p.monoColor:p.color,aq=Math.round(alpha*16)/16;if(color!==cachedColor){scatterCtx.fillStyle=color;cachedColor=color}if(aq!==cachedAlpha){scatterCtx.globalAlpha=aq;cachedAlpha=aq}scatterCtx.fillRect(x-r,y-r,r*2,r*2)}
 }
 if(gpu)renderParticles(count);else scatterCtx.globalAlpha=1;
}
// Keep touch events routed to the portrait while a finger moves, even
// when it crosses a transparent edge. Only the portrait surface captures
// touches; normal page scrolling remains available everywhere else.
hero.addEventListener('pointermove',e=>{
 if(e.pointerType==='mouse'||e.pointerType==='pen'||(e.pointerType==='touch'&&scatterPointer.touch&&scatterPointer.id===e.pointerId)){
   const inside=locateScatter(e);if(inside&&e.pointerType==='touch')scatterPointer.until=performance.now()+120;
 }
},{passive:true});
portrait.addEventListener('pointerdown',e=>{
 if(e.pointerType==='mouse'||!canScatter())return;
 scatterPointer.touch=true;scatterPointer.id=e.pointerId;locateScatter(e);scatterPointer.until=performance.now()+550;
 try{portrait.setPointerCapture(e.pointerId)}catch{}
},{passive:true});
function releaseTouch(e){
 if(e.pointerType==='mouse'||(scatterPointer.id!==null&&e.pointerId!==scatterPointer.id))return;
 scatterPointer.touch=false;scatterPointer.id=null;scatterPointer.on=false;
 scatterPointer.until=Math.min(scatterPointer.until,performance.now()+160);
 try{if(portrait.hasPointerCapture(e.pointerId))portrait.releasePointerCapture(e.pointerId)}catch{}
}
portrait.addEventListener('pointerup',releaseTouch,{passive:true});
portrait.addEventListener('pointercancel',e=>{releaseTouch(e);clearScatter(false)},{passive:true});
portrait.addEventListener('lostpointercapture',e=>{if(scatterPointer.id===e.pointerId)releaseTouch(e)},{passive:true});
hero.addEventListener('pointerleave',e=>{if(!scatterPointer.touch)clearScatter(false)},{passive:true});
document.addEventListener('portfolio-motion',e=>{if(e.detail)clearScatter(true)});
function fit(){const r=fx.getBoundingClientRect();scatterFit();W=r.width;H=r.height;dpr=Math.min(2,devicePixelRatio||1);fx.width=Math.ceil(W*dpr);fx.height=Math.ceil(H*dpr);fxCtx.setTransform(dpr,0,0,dpr,0,0);points=Array.from({length:320},(_,i)=>({a:(i*2.39996)%(Math.PI*2),r:.30+((i*97)%100)/180,p:(i*71)%100/100,sz:.45+(i%5)*.24}))}
new ResizeObserver(fit).observe(fx);fit();
let visible=true;new IntersectionObserver(es=>{visible=es[0].isIntersecting;if(!visible)clearScatter(true)}).observe(hero);
let lastAmbient=0;
function loop(t){if(visible&&(!lastAmbient||t-lastAmbient>=32)){lastAmbient=t;pointer.x+=(target.x-pointer.x)*.05;pointer.y+=(target.y-pointer.y)*.05;hero.style.setProperty('--px',pointer.x*12+'px');hero.style.setProperty('--py',pointer.y*7+'px');fxCtx.clearRect(0,0,W,H);let cx=W*.5,cy=H*.45,s=Math.min(W,H),age=(t-start)/1000;for(const p of points){const a=p.a+age*.095*(p.p+.35),r=p.r*s;const x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r*.75;fxCtx.fillStyle=p.p>.8?'rgba(255,106,53,.64)':'rgba(230,226,215,'+(.12+p.p*.32)+')';fxCtx.beginPath();fxCtx.arc(x,y,p.sz,0,Math.PI*2);fxCtx.fill();}if(ready&&age<2.5){const yy=H*Math.min(1,age/2.5);const g=fxCtx.createLinearGradient(0,yy-30,0,yy+30);g.addColorStop(0,'transparent');g.addColorStop(.5,'rgba(255,106,53,.5)');g.addColorStop(1,'transparent');fxCtx.fillStyle=g;fxCtx.fillRect(0,yy-30,W,60)}}drawScatter(t);if(!reduced)requestAnimationFrame(loop)}
requestAnimationFrame(loop);hero.addEventListener('pointermove',e=>{if(reduced||e.pointerType==='touch')return;const r=hero.getBoundingClientRect();target.x=(e.clientX-r.left)/r.width*2-1;target.y=(e.clientY-r.top)/r.height*2-1});hero.addEventListener('pointerleave',()=>{target.x=target.y=0});
$('#portraitMode').onclick=e=>{let on=hero.classList.toggle('color');e.currentTarget.setAttribute('aria-pressed',String(on));e.currentTarget.textContent=on?'Monochrome portrait':'Color portrait'};
const obs=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');obs.unobserve(e.target)}}),{threshold:.08});document.querySelectorAll('.reveal').forEach(e=>obs.observe(e));
window.addEventListener('scroll',()=>{if(visible)scatterBox=imageRect();$('.progress').style.width=Math.min(100,scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight)*100)+'%'},{passive:true});

})();
