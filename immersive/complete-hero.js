(()=>{
'use strict';
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const $=s=>document.querySelector(s),hero=$('.hero'),fx=$('#portraitFX'),fxCtx=fx.getContext('2d'),portrait=$('#cutout'),pc=portrait.getContext('2d',{willReadFrequently:true});
const scatterCanvas=document.createElement('canvas');scatterCanvas.id='heroScatter';scatterCanvas.setAttribute('aria-hidden','true');fx.parentElement.append(scatterCanvas);const scatterCtx=scatterCanvas.getContext('2d');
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
const clamp01=n=>Math.max(0,Math.min(1,n));
function sampleScatter(){
 if(!ready||!scatterCtx||reduced)return;
 const m=document.createElement('canvas'),coarse=matchMedia('(pointer:coarse)').matches;
 m.width=coarse||innerWidth<760?104:152;m.height=Math.max(1,Math.round(m.width*portrait.height/portrait.width));
 const c=m.getContext('2d',{willReadFrequently:true});c.drawImage(portrait,0,0,m.width,m.height);
 const rgba=c.getImageData(0,0,m.width,m.height).data;scatterSample={w:m.width,h:m.height,rgba};scatterPoints=[];
 for(let y=0;y<m.height;y++)for(let x=0;x<m.width;x++){
  const k=(y*m.width+x)*4,a=rgba[k+3]/255;if(a<.48)continue;
  let hash=(Math.imul(x+1,374761393)+Math.imul(y+1,668265263))|0;hash=Math.imul(hash^(hash>>>13),1274126177);const seed=((hash^(hash>>>16))>>>0)/4294967296;
  const u=(x+.5+(seed-.5)*.38)/m.width,v=(y+.5+((seed*17.31)%1-.5)*.38)/m.height,r=rgba[k],g=rgba[k+1],b=rgba[k+2],gray=Math.round(Math.max(0,Math.min(255,((.2126*r+.7152*g+.0722*b-128)*1.22+128)*.89)));
  scatterPoints.push({u,v,r,g,b,gray,a,seed,ox:0,oy:0});
 }
}
function scatterFit(){
 if(!scatterCtx)return;const r=fx.getBoundingClientRect();
 scatterDpr=Math.min(2.5,Math.max(1.5,devicePixelRatio||1));
 scatterCanvas.width=Math.max(1,Math.round(r.width*scatterDpr));scatterCanvas.height=Math.max(1,Math.round(r.height*scatterDpr));
 scatterCtx.setTransform(scatterDpr,0,0,scatterDpr,0,0);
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
 const b=imageRect(),x=e.clientX-b.ax,y=e.clientY-b.ay,u=(x-b.x)/b.w,v=(y-b.y)/b.h;
 scatterPointer.x=x;scatterPointer.y=y;
 if(u<0||u>1||v<0||v>1||!scatterSample){scatterPointer.on=false;return false}
 const {w,h,rgba}=scatterSample,px=Math.min(w-1,Math.max(0,Math.floor(u*w))),py=Math.min(h-1,Math.max(0,Math.floor(v*h)));
 // React to the actual person, not the empty transparent corners of the cutout.
 scatterPointer.on=rgba[(py*w+px)*4+3]>70&&v<.94;
 return scatterPointer.on;
}
function clearScatter(immediate=false){
 scatterPointer.on=false;scatterPointer.touch=false;scatterPointer.id=null;scatterPointer.until=0;
 if(immediate){
  scatterAmount=0;hero.classList.remove('portrait-scattering');hero.style.removeProperty('--portrait-opacity');
  scatterCanvas.style.opacity='0';scatterCtx?.clearRect(0,0,W,H);
  scatterPoints.forEach(p=>{p.ox=0;p.oy=0});
 }
}
function drawScatter(t){
 if(!scatterCtx||!canScatter()){if(scatterAmount>0)clearScatter(true);return}
 if(scatterLast&&t-scatterLast<25)return;const dt=Math.max(8,Math.min(48,t-(scatterLast||t-16)));scatterLast=t;
 const engaged=scatterPointer.on||t<scatterPointer.until;
 if(!engaged&&scatterAmount<.012){if(scatterAmount>0)clearScatter(true);return}
 scatterAmount+=(Number(engaged)-scatterAmount)*Math.min(1,dt*.011);
 const box=imageRect(),radius=Math.min(box.w,box.h)*.46,mono=!hero.classList.contains('color'),ease=Math.min(1,dt*.013);
 hero.classList.add('portrait-scattering');
 // Crossfade the vector-like, moving particles with the unmodified HD photo.
 hero.style.setProperty('--portrait-opacity',String(Math.max(0,1-scatterAmount*1.15)));
 scatterCanvas.style.opacity=String(clamp01(scatterAmount*1.3));
 scatterCtx.clearRect(0,0,W,H);
 const spacing=box.w/(scatterSample?.w||152),size=Math.max(.62,Math.min(2.0,spacing*.34));
 const fadeStart=innerWidth<=760?.55:.67;
 for(const p of scatterPoints){
  const bx=box.x+p.u*box.w,by=box.y+p.v*box.h,dx=bx-scatterPointer.x,dy=by-scatterPointer.y,dist=Math.hypot(dx,dy);
  const f=engaged?Math.pow(Math.max(0,1-dist/radius),1.6):0,theta=p.seed*Math.PI*2;
  const ux=dist>.01?dx/dist:Math.cos(theta),uy=dist>.01?dy/dist:Math.sin(theta);
  // Vary the displacement per original pixel rather than compressing
  // the face into one hard ring; the result is an organic particle cloud.
  const push=radius*f*(.32+.60*p.seed),tangent=radius*f*.35*Math.sin(theta*3+t*.0014);
  const tx=ux*push-uy*tangent+Math.sin(theta+t*.002)*f*radius*.075;
  const ty=uy*push+ux*tangent+Math.cos(theta+t*.002)*f*radius*.075;
  p.ox+=(tx-p.ox)*ease;p.oy+=(ty-p.oy)*ease;
  const lower=1-clamp01((p.v-fadeStart)/(.98-fadeStart));if(lower<.025)continue;
  const glow=f*.22,rr=(mono?p.gray:p.r),gg=(mono?p.gray:p.g),bb=(mono?p.gray:p.b);
  const mix=(q,d)=>Math.round(q+(d-q)*glow);
  scatterCtx.globalAlpha=lower*p.a*(.70+p.seed*.3);
  scatterCtx.fillStyle='rgb('+mix(rr,255)+','+mix(gg,111)+','+mix(bb,72)+')';
  const x=bx+p.ox,y=by+p.oy,r=size+f*.55;
  scatterCtx.beginPath();scatterCtx.arc(x,y,r,0,Math.PI*2);scatterCtx.fill();
 }
 scatterCtx.globalAlpha=1;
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
function loop(t){if(visible){pointer.x+=(target.x-pointer.x)*.05;pointer.y+=(target.y-pointer.y)*.05;hero.style.setProperty('--px',pointer.x*12+'px');hero.style.setProperty('--py',pointer.y*7+'px');fxCtx.clearRect(0,0,W,H);let cx=W*.5,cy=H*.45,s=Math.min(W,H),age=(t-start)/1000;for(const p of points){const a=p.a+age*.095*(p.p+.35),r=p.r*s;const x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r*.75;fxCtx.fillStyle=p.p>.8?'rgba(255,106,53,.64)':'rgba(230,226,215,'+(.12+p.p*.32)+')';fxCtx.beginPath();fxCtx.arc(x,y,p.sz,0,Math.PI*2);fxCtx.fill();}if(ready&&age<2.5){const yy=H*Math.min(1,age/2.5);const g=fxCtx.createLinearGradient(0,yy-30,0,yy+30);g.addColorStop(0,'transparent');g.addColorStop(.5,'rgba(255,106,53,.5)');g.addColorStop(1,'transparent');fxCtx.fillStyle=g;fxCtx.fillRect(0,yy-30,W,60)}}drawScatter(t);if(!reduced)requestAnimationFrame(loop)}
requestAnimationFrame(loop);hero.addEventListener('pointermove',e=>{if(reduced||e.pointerType==='touch')return;const r=hero.getBoundingClientRect();target.x=(e.clientX-r.left)/r.width*2-1;target.y=(e.clientY-r.top)/r.height*2-1});hero.addEventListener('pointerleave',()=>{target.x=target.y=0});
$('#portraitMode').onclick=e=>{let on=hero.classList.toggle('color');e.currentTarget.setAttribute('aria-pressed',String(on));e.currentTarget.textContent=on?'Monochrome portrait':'Color portrait'};
const obs=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');obs.unobserve(e.target)}}),{threshold:.08});document.querySelectorAll('.reveal').forEach(e=>obs.observe(e));
window.addEventListener('scroll',()=>{$('.progress').style.width=Math.min(100,scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight)*100)+'%'},{passive:true});
const chart=$('#clusterCanvas'),cc=chart.getContext('2d'),colors=['#ff7547','#a7f0cb','#66abed','#edca78','#d394de'],centers=[[.19,.28],[.22,.76],[.49,.53],[.76,.23],[.78,.77]];
let cp=[],cw=0,ch=0,visibleChart=false;for(let g=0;g<5;g++)for(let i=0;i<30;i++){const a=i*2.39996,z=Math.sqrt((i+.5)/30);cp.push({g,x:centers[g][0]+Math.cos(a)*z*.11,y:centers[g][1]+Math.sin(a)*z*.14,seed:i/30})}
function chartFit(){let r=chart.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1);cw=r.width;ch=r.height;chart.width=Math.round(cw*d);chart.height=Math.round(ch*d);cc.setTransform(d,0,0,d,0,0);drawChart(0)}function drawChart(t){cc.clearRect(0,0,cw,ch);const x=20,y=22,w=cw-40,h=ch-44;cc.strokeStyle='#ffffff13';for(let i=0;i<=6;i++){cc.beginPath();cc.moveTo(x+i*w/6,y);cc.lineTo(x+i*w/6,y+h);cc.stroke();cc.beginPath();cc.moveTo(x,y+i*h/6);cc.lineTo(x+w,y+i*h/6);cc.stroke()}for(const p of cp){let drift=reduced?0:Math.sin(t*.0009+p.seed*5)*.005;cc.fillStyle=colors[p.g];cc.globalAlpha=.78;cc.beginPath();cc.arc(x+(p.x+drift)*w,y+(p.y-drift)*h,2.4,0,Math.PI*2);cc.fill()}cc.globalAlpha=1;for(let i=0;i<5;i++){let [a,b]=centers[i];cc.strokeStyle=colors[i];cc.lineWidth=1.4;cc.beginPath();cc.arc(x+a*w,y+b*h,7,0,Math.PI*2);cc.stroke()}cc.fillStyle='#a2a09b';cc.font='10px monospace';cc.textAlign='center';cc.fillText('ANNUAL INCOME',cw/2,ch-2);cc.save();cc.translate(9,ch/2);cc.rotate(-Math.PI/2);cc.fillText('SPENDING SCORE',0,0);cc.restore()}
new ResizeObserver(chartFit).observe(chart);new IntersectionObserver(es=>visibleChart=es[0].isIntersecting).observe(chart);function plotLoop(t){if(visibleChart)drawChart(t);if(!reduced)requestAnimationFrame(plotLoop)}requestAnimationFrame(plotLoop);

})();
