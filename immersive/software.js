/* CPU rasterizer: project extruded font contours and shade each polygon in 3D.
   Used when a browser has no GPU WebGL support. */
export function mountSoftware(stage,font,fontStyle='classic'){
 const canvas=document.createElement('canvas');canvas.className='real-title-canvas';canvas.setAttribute('aria-hidden','true');
 const ctx=canvas.getContext('2d',{alpha:true});if(!ctx)throw Error('Canvas unavailable');
 const chars=[];let maxWidth=0,i=0;
 for(const [word,size,y] of [['DARSH',1.85,.85],['KHANDELWAL',1.24,-.92]]){
  const glyphs=[...word].map(ch=>{
   const contours=font.generateShapes(ch,size).flatMap(shape=>{const p=shape.extractPoints(6);return [p.shape,...p.holes]});
   let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
   for(const pts of contours)for(const p of pts){minX=Math.min(minX,p.x);maxX=Math.max(maxX,p.x);minY=Math.min(minY,p.y);maxY=Math.max(maxY,p.y)}
   const mx=(minX+maxX)/2,my=(minY+maxY)/2;
   return {w:maxX-minX,contours:contours.map(pts=>pts.map(p=>[p.x-mx,p.y-my])),depth:size*.135};
  });
  const gap=size*.07,total=glyphs.reduce((s,c)=>s+c.w,0)+gap*(glyphs.length-1);maxWidth=Math.max(maxWidth,total);let x=-total/2;
  for(const g of glyphs){chars.push({...g,x:x+g.w/2,y,i:i++});x+=g.w+gap}
 }
 canvas.style.width='100%';canvas.style.height='100%';stage.append(canvas);stage.closest('.cinematic-loader').classList.add('webgl-title','canvas-title');
 const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>1-Math.pow(1-clamp(x),3);
 let w=0,h=0,px=1,base=1;const resize=()=>{w=stage.clientWidth;h=stage.clientHeight;px=Math.min(devicePixelRatio,1.75);canvas.width=Math.max(1,w*px);canvas.height=Math.max(1,h*px);base=Math.min(w/(maxWidth+2.5),h/6.4);ctx.setTransform(px,0,0,px,0,0)};
 resize();const obs=new ResizeObserver(resize);obs.observe(stage);
 let seed=77;const rng=()=>{seed=seed*16807%2147483647;return seed/2147483647};
 const stars=Array.from({length:145},()=>[rng(),rng(),rng(),rng()]);
 const start=performance.now();let raf=0;
 function draw(now){
  const t=(now-start)/1000;ctx.clearRect(0,0,w,h);
  const scale=base*(.95+.07*ease((t-3)/2)),cx=w*.5,cy=h*.49;
  for(const [x,y,r,a] of stars){ctx.fillStyle='rgba(190,208,233,'+(.035+a*.18)+')';ctx.fillRect((x*w+t*1.5)%(w||1),y*h,Math.max(.55,r*1.4),Math.max(.55,r*1.4))}
  const proj=(x,y,z)=>{const persp=12/(12-z);return [cx+x*scale*persp,cy-y*scale*persp,z]};
  if(t<2){
   const drop=clamp(t/.64),roll=clamp((t-.83)/.89),fade=clamp((t-1.69)/.31),top=h/(2*scale)+.4;
   const y=top-(top+.36)*drop*drop+.10*Math.sin(Math.PI*clamp((t-.64)/.23));
   const p=proj(0,y,.45),r=Math.max(.05,scale*.13*(1-fade));
   const halo=ctx.createRadialGradient(p[0],p[1],0,p[0],p[1],Math.max(1,r*8));
   halo.addColorStop(0,'rgba(168,196,252,.12)');halo.addColorStop(1,'rgba(168,196,252,0)');ctx.fillStyle=halo;ctx.fillRect(p[0]-r*8,p[1]-r*8,r*16,r*16);
   const grd=ctx.createRadialGradient(p[0]-r*.34,p[1]-r*.45,0,p[0],p[1],r);
   grd.addColorStop(0,'#fff');grd.addColorStop(.24,'#f2f7ff');grd.addColorStop(.62,'#c8d9ee');grd.addColorStop(.85,'#8195af');grd.addColorStop(1,'#e5efff');
   ctx.save();ctx.globalAlpha=1-fade;ctx.fillStyle=grd;ctx.beginPath();ctx.arc(p[0],p[1],r,0,Math.PI*2);ctx.fill();ctx.restore();
   if(t>.72){
    const v=proj(-Math.sin(roll*Math.PI*.86)*.38,.30-roll*.21,.4),factor=ease((t-.72)/.16)*(1-fade),bw=scale*.115*factor,bh=scale*.79*factor;
    ctx.save();ctx.translate(v[0],v[1]);ctx.rotate(-roll*1.45);ctx.globalAlpha=1-fade;
    const metal=ctx.createLinearGradient(-bw/2,0,bw/2,0);metal.addColorStop(0,'#ffffff');metal.addColorStop(.49,'#e3edf8');metal.addColorStop(.51,'#93a6bf');metal.addColorStop(1,'#6a7d98');
    ctx.fillStyle='#53647c';ctx.fillRect(-bw/2+bh*.028,-bh/2+bh*.035,bw,bh);ctx.fillStyle=metal;ctx.fillRect(-bw/2,-bh/2,bw,bh);ctx.restore();
   }
  }
  const tilt=Math.sin(clamp((t-1)/4.7)*Math.PI)*.047;
  for(const g of chars){
   const p=clamp((t-1.68-g.i*.168)/.93);if(p<=0)continue;
   const q=ease(p),sign=g.i%2?1:-1,k=1-(1-q)*.72,spin=(1-q)*sign*2.2+tilt,rx=(1-q)*sign*1.12-tilt*.35,rz=(1-q)*sign*.30;
   const tx=g.x+sign*(1-q)*2.5,ty=g.y+sign*(1-q)*1.45,tz=-4.2*(1-q);
   const sa=Math.sin(spin),ca=Math.cos(spin),sb=Math.sin(rx),cb=Math.cos(rx),sc=Math.sin(rz),cc=Math.cos(rz);
   function rotate(x,y,z){x*=k;y*=k;z*=k;let a=x*ca+z*sa,b=-x*sa+z*ca;let c=y*cb-b*sb,d=y*sb+b*cb;return proj(a*cc-c*sc+tx,a*sc+c*cc+ty,d+tz)}
   const front=g.contours.map(loop=>loop.map(([x,y])=>rotate(x,y,g.depth/2)));
   const back=g.contours.map(loop=>loop.map(([x,y])=>rotate(x,y,-g.depth/2)));
   const path=loops=>{ctx.beginPath();for(const loop of loops){if(!loop.length)continue;ctx.moveTo(loop[0][0],loop[0][1]);for(const v of loop.slice(1))ctx.lineTo(v[0],v[1]);ctx.closePath()}};
   const drawPlane=(loops,bright)=>{
    const all=loops.flat(),top=Math.min(...all.map(v=>v[1])),bottom=Math.max(...all.map(v=>v[1]));
    if(bottom-top<.1)return;
    let grad=ctx.createLinearGradient(0,top,0,bottom);
    if(bright){grad.addColorStop(0,'#ffffff');grad.addColorStop(.26,'#f6f9ff');grad.addColorStop(.54,'#e8effa');grad.addColorStop(.76,'#c5d1e5');grad.addColorStop(1,'#92a5c1')}
    else{grad.addColorStop(0,'#808da6');grad.addColorStop(.6,'#364354');grad.addColorStop(1,'#111a28')}
    path(loops);ctx.fillStyle=grad;ctx.fill('evenodd');ctx.lineJoin='round';ctx.strokeStyle=bright?'#e8f0ff80':'#3c4a60';ctx.lineWidth=Math.max(.4,scale*.004);ctx.stroke();
   };
   const frontNear=ca*cb>=0,far=frontNear?back:front,near=frontNear?front:back;
   ctx.save();ctx.globalAlpha=Math.min(1,p*3);drawPlane(far,false);
   const walls=[];
   for(let li=0;li<front.length;li++){const f=front[li],b=back[li];for(let n=0;n<f.length;n++){const j=(n+1)%f.length,quad=[f[n],f[j],b[j],b[n]],z=quad.reduce((v,a)=>v+a[2],0)/4;walls.push({quad,z})}}
   walls.sort((a,b)=>a.z-b.z);
   for(const v of walls){const [a,b,c,d]=v.quad,dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)||1;const shine=(.33+.67*Math.abs(dy/len))*(.55+.45*clamp((v.z+3)/3));let L=23+Math.round(76*shine);
    path([v.quad]);ctx.fillStyle='rgb('+L+','+(L+9)+','+(L+23)+')';ctx.fill();ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=.75;ctx.stroke()}
   drawPlane(near,frontNear);ctx.restore();
  }
  raf=requestAnimationFrame(draw);
 }
 raf=requestAnimationFrame(draw);return ()=>{cancelAnimationFrame(raf);obs.disconnect();canvas.remove()};
}
