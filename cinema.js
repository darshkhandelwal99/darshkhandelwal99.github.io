"use strict";
(function(){
 const root=document.documentElement,canvas=document.getElementById("dataField"),ctx=canvas.getContext("2d"),label=document.getElementById("shapeCaption");if(!ctx)return;
 const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches,N=210,TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const scenes={
  portrait:{name:"Data to identity",hint:"Real photo · select Portrait to replay"},
  sphere:{name:"Spherical projection",hint:"Spherical point cloud · drag to orbit"},
  helix:{name:"Double helix",hint:"Double helix · drag to orbit"},
  clusters:{name:"Clustered feature space",hint:"Synthetic clusters · drag to orbit"},
  surface:{name:"3D feature surface",hint:"Illustrative function surface · drag to orbit"},
  network:{name:"Neural network",hint:"Illustrative signal flow, not a trained model"}
 };
 let mode="portrait",w=0,h=0,pr=1,autoYaw=0,manualYaw=0,manualPitch=0,last=0,hoverX=0,hoverY=0,rx=0,ry=0,frame=0,visible=true,current=[],target=[],manualPause=false,commandPause=false,orbitEnabled=true,zoom=1,drag=null,phase=0,edges=[],themeColors=null;
 const e=id=>document.getElementById(id);
 const face=new Image(), portraitPoints=[],photoCanvas=document.createElement("canvas");
 const photoCtx=photoCanvas.getContext("2d",{willReadFrequently:true});
 let photoReady=false,portraitTime=0,portraitStage="",scenePhotoError=false,portraitCrop=null,portraitDistort=0,portraitBurstUntil=0;
 const portraitPointer={x:0,y:0,on:false,id:null};
 const portraitInteractive=()=>mode==="portrait"&&photoReady&&portraitTime>=7.6&&!reduced&&!manualPause;
 function locatePortraitPointer(ev){const r=canvas.getBoundingClientRect();portraitPointer.x=ev.clientX-r.left;portraitPointer.y=ev.clientY-r.top;const rad=Math.min(w*.39,h*.43)*zoom*.96;portraitPointer.on=Math.hypot(portraitPointer.x-w/2,portraitPointer.y-h/2)<rad*1.04;}
 function clearPortraitInteraction(){portraitPointer.on=false;portraitPointer.id=null;portraitBurstUntil=0;portraitDistort=0;portraitPoints.forEach(p=>{p.ox=0;p.oy=0});}

 const smooth=(a,b,v)=>{const q=clamp((v-a)/(b-a),0,1);return q*q*(3-2*q)};
 face.onload=()=>{
   // Source is the owner's actual uploaded photo, not an avatar or generated image.
   const side=face.naturalWidth*.70,sx=face.naturalWidth*.165,sy=face.naturalHeight*.09;
   portraitCrop={sx,sy,side};
   photoCanvas.width=photoCanvas.height=360;
   photoCtx.drawImage(face,sx,sy,side,side,0,0,360,360);
   const px=photoCtx.getImageData(0,0,360,360).data,grid=76;
   for(let j=0;j<grid;j++) for(let i=0;i<grid;i++){
     const x=(i+.5)/grid*2-1,y=(j+.5)/grid*2-1;
     if(x*x+y*y>.984)continue;
     const k=(Math.floor((j+.5)*360/grid)*360+Math.floor((i+.5)*360/grid))*4;
     portraitPoints.push({x,y,r:px[k],g:px[k+1],b:px[k+2],ox:0,oy:0});
   }
   const n=portraitPoints.length;
   portraitPoints.forEach((p,i)=>{const yy=1-2*(i+.5)/n,a=i*Math.PI*(3-Math.sqrt(5)),rr=Math.sqrt(1-yy*yy);p.sx=Math.cos(a)*rr;p.sy=yy;p.sz=Math.sin(a)*rr;p.seed=(i*0.61803398875)%1;});
   photoReady=true;portraitTime=0;portraitStage="";manualRender();
 };
 face.onerror=()=>{scenePhotoError=true;setShape("sphere")};
 function renderPortrait(col,cx,cy,scale,dt,moving){
   if(moving&&photoReady)portraitTime=Math.min(12,portraitTime+dt/1000);
   const time=(reduced||manualPause)?12:portraitTime;
   const fill=smooth(1.1,3,time),morph=smooth(2.15,6.5,time),reveal=smooth(6.1,7.6,time);
   const radius=scale*.96;
   const canTouch=portraitInteractive(),engaged=canTouch&&(portraitPointer.on||performance.now()<portraitBurstUntil);
   const step=Math.min(45,dt||16);
   if(canTouch)portraitDistort+=(Number(engaged)-portraitDistort)*Math.min(1,step*.013);else portraitDistort=0;
   const stage=time<2.15?"ORBITING":time<6.5?"VORTEX":engaged?"DISSOLVING":portraitDistort>.045?"REFORMING":"IDENTITY";
   canvas.style.touchAction=canTouch?"none":"pan-y";
   canvas.style.cursor=canTouch?"crosshair":"grab";
   if(stage!==portraitStage){portraitStage=stage;e("hudMode").textContent=stage;e("nodeCount").textContent=stage==="ORBITING"?"210":(portraitPoints.length||210).toLocaleString();label.textContent=stage==="IDENTITY"?"Darsh Khandelwal":stage==="VORTEX"?"Reconstructing portrait":stage==="DISSOLVING"?"Interactive dissolve":stage==="REFORMING"?"Reforming portrait":"Spherical projection";e("fieldHint").textContent=stage==="IDENTITY"?"HD photo · touch to scatter · Portrait to replay":stage==="VORTEX"?"Vortex resolving the image":stage==="DISSOLVING"?"Move your finger or cursor":stage==="REFORMING"?"Particles returning to the photo":"Orbiting particles · portrait reveal";}
   ctx.clearRect(0,0,w,h);
   const glow=ctx.createRadialGradient(cx,cy,0,cx,cy,radius*1.40);glow.addColorStop(0,rgba(col.a,.10));glow.addColorStop(1,rgba(col.a,0));ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
   ctx.save();ctx.translate(cx,cy);
   for(let i=0;i<2;i++){ctx.save();ctx.rotate((i?1.11:-.40)+autoYaw*.32);ctx.strokeStyle=rgba(i?col.b:col.a,.22);ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(0,0,radius*1.23,radius*.66,0,0,TAU);ctx.stroke();ctx.restore()}
   ctx.restore();
   if(!photoReady){return false}
   // Each dot follows a spherical orbit, then individually settles into a pixel coordinate.
   const yaw=autoYaw+manualYaw+rx*.35,pitch=manualPitch-.18+ry*.18;
   const a=col.a.split(",").map(Number),dotSize=Math.max(1,radius*2/76*.49);
   if(reveal<.999){
      for(let i=0;i<portraitPoints.length;i++){
       const p=portraitPoints[i],isCore=i%22===0;
       if(!isCore&&fill<.015)continue;
       const s=project({x:p.sx,y:p.sy,z:p.sz,g:0},radius,cx,cy,yaw,pitch);
       const blend=smooth(2.15+p.seed*.6,5.7+p.seed*.8,time);
       const swirl=Math.sin(blend*Math.PI),arc=swirl*radius*.25;
       const angle=Math.atan2(p.y,p.x)+swirl*(1.4+p.seed*.65)*(1-blend)*2.8;
       const pr=Math.hypot(p.x,p.y),tx=Math.cos(angle)*pr,ty=Math.sin(angle)*pr;
       const x=s.x+(cx+tx*radius-s.x)*blend + arc*Math.cos(angle+time*2),y=s.y+(cy+ty*radius-s.y)*blend+arc*Math.sin(angle+time*2);
       if(swirl>.55&&i%12===0){ctx.strokeStyle=rgba(col.a,.20*swirl);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-Math.sin(angle)*swirl*10,y+Math.cos(angle)*swirl*10);ctx.stroke()}
       const r0=isCore?2.3:1.05,size=r0+(dotSize-r0)*blend;
       const rr=Math.round(a[0]+(p.r-a[0])*blend),gg=Math.round(a[1]+(p.g-a[1])*blend),bb=Math.round(a[2]+(p.b-a[2])*blend);
       const opacity=(isCore?1:fill)*(1-reveal)*(.51+.49*blend+ Math.max(0,s.z)*.22*(1-blend));
       ctx.fillStyle="rgba("+rr+","+gg+","+bb+","+clamp(opacity,0,1)+")";
       ctx.beginPath();ctx.arc(x,y,size,0,TAU);ctx.fill();
      }
   }
   if(reveal>0){
    ctx.save();ctx.beginPath();ctx.arc(cx,cy,radius,0,TAU);ctx.clip();ctx.globalAlpha=reveal*(1-clamp(portraitDistort*1.3,0,1));ctx.imageSmoothingQuality="high";
    // Render the original uploaded image directly; the 360px sampling canvas is ONLY for particle colors.
    ctx.drawImage(face,portraitCrop.sx,portraitCrop.sy,portraitCrop.side,portraitCrop.side,cx-radius,cy-radius,radius*2,radius*2);ctx.restore();
    if(time>=7.6&&(portraitDistort>.012||engaged)){
      const spread=radius*.82;
      for(const p of portraitPoints){const bx=cx+p.x*radius,by=cy+p.y*radius,dx=bx-portraitPointer.x,dy=by-portraitPointer.y,d=Math.hypot(dx,dy),force=engaged?Math.max(0,1-d/spread)**1.7:0;const ux=d>.01?dx/d:Math.cos(p.seed*TAU),uy=d>.01?dy/d:Math.sin(p.seed*TAU);
       const tx=ux*spread*force*1.15+Math.sin(p.seed*TAU)*force*radius*.10,ty=uy*spread*force*1.15;
       p.ox+=(tx-p.ox)*Math.min(1,step*.012);p.oy+=(ty-p.oy)*Math.min(1,step*.012);
       const b=force*.35,rr=Math.round(p.r+(a[0]-p.r)*b),gg=Math.round(p.g+(a[1]-p.g)*b),bb=Math.round(p.b+(a[2]-p.b)*b);
       ctx.fillStyle="rgba("+rr+","+gg+","+bb+","+clamp(portraitDistort*2+.04,0,1)+")";ctx.beginPath();ctx.arc(bx+p.ox,by+p.oy,dotSize+force*.65,0,TAU);ctx.fill();
      }
    }
    ctx.strokeStyle=rgba(col.a,reveal*.55);ctx.lineWidth=1.35;ctx.beginPath();ctx.arc(cx,cy,radius,0,TAU);ctx.stroke();
   }
   // A sparse halo keeps moving outside the image as the identity resolves.
   if(morph>.1){
    for(let i=0;i<48;i++){const angle=i*TAU/48+autoYaw*.95;const rr=radius*(1.10+.10*Math.sin(i*2.4));ctx.fillStyle=rgba(i%8===0?col.b:col.a,(.28+.35*Math.sin(angle)**2)*morph);ctx.beginPath();ctx.arc(cx+rr*Math.cos(angle),cy+rr*Math.sin(angle),i%8===0?2:1.05,0,TAU);ctx.fill()}
   }
   return true;
 }
 face.src="darsh-portrait-hd.jpg";

 function buildScene(shape){let pts=[],links=[];
 if(shape==="network"){
  const sizes=[4,7,7,4],offsets=[];let n=0;
  sizes.forEach((count,l)=>{offsets.push(n);for(let i=0;i<count;i++){const y=(i-(count-1)/2)*(.30-(count-4)*.018),z=Math.sin(i*Math.PI*.72)*.19;pts.push({x:(l-1.5)*.68,y,z,g:l});n++}});
  for(let l=0;l<3;l++)for(let i=0;i<sizes[l];i++)for(let j=0;j<sizes[l+1];j++)links.push({a:offsets[l]+i,b:offsets[l+1]+j,g:l});
 }else if(shape==="surface"){
  const rows=14,cols=15;
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){let x=(c/(cols-1)*2-1)*1.03,z=(r/(rows-1)*2-1)*1.03,y=.36*Math.sin(x*3.4)*Math.cos(z*3.1)+.18*Math.cos((x+z)*4.5);pts.push({x,y,z,g:r%3});const i=r*cols+c;if(c>0)links.push({a:i-1,b:i,g:r%3});if(r>0)links.push({a:i-cols,b:i,g:r%3})}
 }else{
  for(let i=0;i<N;i++){let x,y,z,f=i/(N-1),g=i%3;
   if(shape==="sphere"||shape==="portrait"){const y0=1-2*f,a=i*Math.PI*(3-Math.sqrt(5)),r=Math.sqrt(1-y0*y0);x=Math.cos(a)*r;y=y0;z=Math.sin(a)*r}
   else if(shape==="helix"){const a=f*TAU*3+(i%2)*Math.PI;x=Math.cos(a)*.62;y=(f-.5)*2;z=Math.sin(a)*.62;g=i%2}
   else {const a=i*2.39996,rr=.35*Math.sqrt((i%19+1)/19);x=[-.63,.67,.05][g]+Math.cos(a)*rr;y=[-.36,-.35,.63][g]+Math.sin(a)*rr;z=Math.sin(i*1.73)*rr*1.4}
   pts.push({x,y,z,g})
  }
  for(let i=0;i<pts.length;i++)for(const j of (shape==="helix"?[i+2,i+4]:shape==="clusters"?[i+3,i+6]:[i+1,i+13])){if(j>=pts.length)continue;const p=pts[i],q=pts[j];if(Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z)<.46)links.push({a:i,b:j,g:p.g})}
 }
 return{pts,links}}
 function rgb(hex,fallback){const s=hex.trim();if(/^#[0-9a-f]{6}$/i.test(s))return [1,3,5].map(i=>parseInt(s.slice(i,i+2),16)).join(",");const m=s.match(/rgba?\(\s*([\d.]+)[, ]+([\d.]+)[, ]+([\d.]+)/i);return m?m.slice(1,4).join(","):fallback}
 function readTheme(){const c=getComputedStyle(root),light=root.dataset.theme==="light";themeColors={a:rgb(c.getPropertyValue("--accent"),"129,233,195"),b:rgb(c.getPropertyValue("--accent2"),"199,246,141"),muted:rgb(c.getPropertyValue("--muted"),"160,175,180"),third:light?"57,113,150":"120,188,240"}}
 const rgba=(c,a)=>"rgba("+c+","+clamp(a,0,1)+")";
 function fit(){const r=canvas.getBoundingClientRect();w=Math.max(1,r.width);h=Math.max(1,r.height);pr=Math.min(devicePixelRatio||1,3);canvas.width=Math.round(w*pr);canvas.height=Math.round(h*pr);ctx.setTransform(pr,0,0,pr,0,0);render(performance.now(),false)}
 function line(a,b,color,width=1){ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()}
 function project(p,scale,cx,cy,yaw,pitch){const c=Math.cos(yaw),s=Math.sin(yaw),x=p.x*c+p.z*s,z=-p.x*s+p.z*c,cp=Math.cos(pitch),sp=Math.sin(pitch),y=p.y*cp-z*sp,zz=p.y*sp+z*cp,pers=3.7/(3.7-zz);return{x:cx+x*scale*pers,y:cy+y*scale*pers,z:zz,g:p.g,pers}}
 function render(t,animate){
  if(!w||!h)return;const elapsed=Math.max(0,t-last||16),dt=Math.min(34,elapsed);last=t;const moving=animate&&!reduced&&!manualPause;
  if(moving){if(orbitEnabled&&!drag)autoYaw+=dt*.00035;phase+=dt*.001;rx+=(hoverX-rx)*.07;ry+=(hoverY-ry)*.07;
   for(let i=0;i<target.length;i++)for(const k of ["x","y","z"])current[i][k]+=(target[i][k]-current[i][k])*.09
  }
  const col=themeColors||{a:"129,233,195",b:"199,246,141",muted:"156,169,167",third:"120,188,240"},C=[col.a,col.b,col.third,col.a],cx=w/2,cy=h/2;
  const base=mode==="network"?Math.min(w*.36,h*.62):mode==="surface"?Math.min(w*.39,h*.45):Math.min(w*.39,h*.43),scale=base*zoom;
  if(mode==="portrait"&&renderPortrait(col,cx,cy,scale,Math.min(800,elapsed),moving))return;
  const netYaw=mode==="network"?Math.sin(autoYaw*.9)*.57:autoYaw, yaw=manualYaw+netYaw+rx*.47,pitch=manualPitch+(mode==="surface"?-.62:-.18)+ry*.27;
  ctx.clearRect(0,0,w,h);
  const gradient=ctx.createRadialGradient(cx,cy,0,cx,cy,Math.max(1,scale*1.6));gradient.addColorStop(0,rgba(col.a,.09));gradient.addColorStop(1,rgba(col.a,0));ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h);
  // Context lines, separate from the actual projected nodes.
  line({x:cx-scale*1.45,y:cy},{x:cx+scale*1.45,y:cy},rgba(col.muted,.11));
  line({x:cx,y:cy-scale*1.25},{x:cx,y:cy+scale*1.25},rgba(col.muted,.11));
  if(mode==="sphere"||mode==="portrait"||mode==="helix"){ctx.save();ctx.translate(cx,cy);ctx.rotate(autoYaw*.45-.32);ctx.strokeStyle=rgba(col.a,.19);ctx.beginPath();ctx.ellipse(0,0,scale*1.28,scale*.66,0,0,TAU);ctx.stroke();ctx.rotate(1.47);ctx.strokeStyle=rgba(col.b,.15);ctx.beginPath();ctx.ellipse(0,0,scale*1.26,scale*.53,0,0,TAU);ctx.stroke();ctx.restore()}
  const projected=current.map((orig,i)=>{let p=orig;if(mode==="surface"&&moving)p={...orig,y:orig.y+.035*Math.sin(phase*1.1+orig.x*5+orig.z*2)};return {...project(p,scale,cx,cy,yaw,pitch),i}});
  for(let i=0;i<edges.length;i++){const l=edges[i],a=projected[l.a],b=projected[l.b];if(!a||!b)continue;
   let opacity=mode==="network"?.10:mode==="surface"?.30:.055+Math.max(0,(a.z+b.z)/2)*.13;
   line(a,b,rgba(mode==="network"?C[l.g%4]:col.a,opacity),mode==="surface"?.9:.72);
   if(mode==="network"&&i%11===0){const u=(phase*.72+i*.13)%1,x=a.x+(b.x-a.x)*u,y=a.y+(b.y-a.y)*u;ctx.beginPath();ctx.arc(x,y,2.5,0,TAU);ctx.fillStyle=rgba(C[l.g],.92);ctx.fill()}
  }
  projected.sort((a,b)=>a.z-b.z);
  for(const p of projected){
   const special=mode==="network",color=mode==="clusters"||special?C[p.g%4]:(p.i%11===0?col.b:col.a),r=special?clamp(4.5*p.pers,3.5,7):Math.max(.8,(p.z+1.4)*1.35)*Math.min(zoom,1.5),alpha=special?.98:clamp(.34+(p.z+1.15)*.24,.22,.96);
   if(special){const glow=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,r*3);glow.addColorStop(0,rgba(color,.4));glow.addColorStop(1,rgba(color,0));ctx.fillStyle=glow;ctx.beginPath();ctx.arc(p.x,p.y,r*3,0,TAU);ctx.fill()}
   ctx.fillStyle=rgba(color,alpha);ctx.beginPath();ctx.arc(p.x,p.y,r,0,TAU);ctx.fill();
   if(special||(p.i%18===0&&p.z>.2)){ctx.beginPath();ctx.arc(p.x,p.y,r+(special?3.2:4),0,TAU);ctx.strokeStyle=rgba(color,special?.45:.27);ctx.stroke()}
  }
  if(mode==="network"&&Math.abs(yaw)<1){ctx.font="10px monospace";ctx.textAlign="center";const names=["INPUT","HIDDEN","HIDDEN","OUTPUT"];for(let i=0;i<4;i++){let p=project({x:(i-1.5)*.68,y:-1.01,z:0},scale,cx,cy,yaw,pitch);ctx.fillStyle=rgba(col.muted,.85);ctx.fillText(names[i],p.x,Math.max(12,p.y-2))}}
 }
 function schedule(){if(!frame&&!manualPause&&!commandPause&&!reduced&&visible)frame=requestAnimationFrame(t=>{frame=0;render(t,true);schedule()})}
 function manualRender(){render(performance.now(),false);schedule()}
 function setShape(shape){if(!scenes[shape])return;mode=shape;clearPortraitInteraction();canvas.style.touchAction="pan-y";canvas.style.cursor="grab";if(shape==="portrait"){portraitTime=0;portraitStage=""}const scene=buildScene(shape);edges=scene.links;const old=current;target=scene.pts;current=target.map((p,i)=>{const from=old.length?old[Math.min(old.length-1,Math.floor(i*old.length/target.length))]:p;return{x:from.x,y:from.y,z:from.z,g:p.g}});manualYaw=0;manualPitch=0;autoYaw=0;zoom=1;
  if(reduced||manualPause)current=target.map(p=>({...p}));
  label.textContent=scenes[shape].name;e("hudMode").textContent=shape==="network"?"NEURAL NET":shape.toUpperCase();e("nodeCount").textContent=target.length;e("fieldHint").textContent=scenes[shape].hint;document.querySelectorAll("[data-shape]").forEach(b=>{let on=b.dataset.shape===shape;b.classList.toggle("active",on);b.setAttribute("aria-pressed",String(on))});syncCamera();manualRender()
 }
 function syncCamera(){e("zoomValue").textContent=Math.round(zoom*100)+"%";e("zoomIn").disabled=zoom>=1.5;e("zoomOut").disabled=zoom<=.7;e("orbitToggle").textContent=orbitEnabled?"Orbit on":"Orbit off";e("orbitToggle").setAttribute("aria-label",orbitEnabled?"Stop automatic orbit":"Start automatic orbit");e("orbitToggle").setAttribute("aria-pressed",String(orbitEnabled))}
 function adjustZoom(mult){zoom=clamp(Math.round((zoom+mult)*100)/100,.7,1.5);syncCamera();manualRender()}
 function reset(){if(mode==="portrait"){clearPortraitInteraction();portraitTime=0;portraitStage=""}manualYaw=0;manualPitch=0;autoYaw=0;zoom=1;rx=ry=hoverX=hoverY=0;syncCamera();manualRender()}
 canvas.addEventListener("pointerdown",ev=>{if(ev.button!==0&&ev.pointerType==="mouse")return;if(portraitInteractive()){locatePortraitPointer(ev);if(portraitPointer.on){portraitPointer.id=ev.pointerId;portraitBurstUntil=performance.now()+550;try{canvas.setPointerCapture(ev.pointerId)}catch{};manualRender();return}}drag={id:ev.pointerId,x:ev.clientX,y:ev.clientY};canvas.setPointerCapture(ev.pointerId);canvas.classList.add("dragging")});
 canvas.addEventListener("pointermove",ev=>{if(portraitInteractive()&&(ev.pointerType==="mouse"||portraitPointer.id===ev.pointerId)){locatePortraitPointer(ev);manualRender();return}const rect=canvas.getBoundingClientRect();if(drag&&drag.id===ev.pointerId){manualYaw+=(ev.clientX-drag.x)*.009;manualPitch=clamp(manualPitch+(ev.clientY-drag.y)*.006,-1.25,1.25);drag.x=ev.clientX;drag.y=ev.clientY;manualRender()}else if(ev.pointerType==="mouse"){hoverX=(ev.clientX-rect.left)/rect.width*2-1;hoverY=(ev.clientY-rect.top)/rect.height*2-1}});
 function release(ev){if(portraitPointer.id===ev.pointerId){portraitPointer.id=null;portraitPointer.on=false;if(canvas.hasPointerCapture(ev.pointerId))canvas.releasePointerCapture(ev.pointerId);manualRender();return}if(drag&&drag.id===ev.pointerId){drag=null;canvas.classList.remove("dragging");if(canvas.hasPointerCapture(ev.pointerId))canvas.releasePointerCapture(ev.pointerId)}}canvas.addEventListener("pointerup",release);canvas.addEventListener("pointercancel",release);canvas.addEventListener("pointerleave",()=>{hoverX=hoverY=0;portraitPointer.on=false});
 canvas.addEventListener("keydown",ev=>{let handled=true;switch(ev.key){case "Enter":case " ":if(portraitInteractive()){portraitPointer.x=w/2;portraitPointer.y=h/2;portraitBurstUntil=performance.now()+650}else handled=false;break;case "ArrowLeft":manualYaw-=.19;break;case "ArrowRight":manualYaw+=.19;break;case "ArrowUp":manualPitch=clamp(manualPitch-.15,-1.25,1.25);break;case "ArrowDown":manualPitch=clamp(manualPitch+.15,-1.25,1.25);break;case "+":case "=":adjustZoom(.1);break;case "-":adjustZoom(-.1);break;case "r":case "R":reset();break;default:handled=false}if(handled){ev.preventDefault();manualRender()}});
 e("zoomIn").addEventListener("click",()=>adjustZoom(.1));e("zoomOut").addEventListener("click",()=>adjustZoom(-.1));e("resetCamera").addEventListener("click",reset);e("orbitToggle").addEventListener("click",()=>{orbitEnabled=!orbitEnabled;syncCamera();manualRender()});
 document.querySelectorAll("[data-shape]").forEach(b=>b.addEventListener("click",()=>setShape(b.dataset.shape)));
 function setPalette(name){if(!["mint","violet","amber"].includes(name))name="mint";root.dataset.palette=name;try{localStorage.setItem("dk-palette",name)}catch{}document.querySelectorAll("[data-palette]").forEach(b=>{if(b.tagName!=="BUTTON")return;let on=b.dataset.palette===name;b.classList.toggle("active",on);b.setAttribute("aria-pressed",String(on))});readTheme();manualRender()}
 document.querySelectorAll(".palette-swatch").forEach(b=>b.addEventListener("click",()=>setPalette(b.dataset.palette)));let stored="mint";try{stored=localStorage.getItem("dk-palette")||"mint"}catch{}setPalette(stored);readTheme();
 const scene=buildScene(mode);current=scene.pts.map(p=>({...p}));target=scene.pts;edges=scene.links;fit();new ResizeObserver(fit).observe(canvas);
 new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(!visible){cancelAnimationFrame(frame);frame=0}else schedule()},{threshold:.03}).observe(canvas);
 new MutationObserver(()=>{readTheme();manualRender()}).observe(root,{attributes:true,attributeFilter:["data-theme","data-palette"]});
 document.addEventListener("portfolio-command-pause",ev=>{commandPause=!!ev.detail;cancelAnimationFrame(frame);frame=0;if(!commandPause){last=performance.now();schedule()}});
 document.addEventListener("portfolio-motion",ev=>{manualPause=!!ev.detail;cancelAnimationFrame(frame);frame=0;if(manualPause)current=target.map(p=>({...p}));manualRender()});syncCamera();schedule();
 // Lightweight character decoder: stagger each glyph's resolution, then restore real text.
 const words={ds:["Data Scientist in the making.","Turning data into insight.","Building predictive models."],ai:["Building intelligent systems.","Exploring computer vision.","Learning through machine learning."]};
 const role=e("hero-role"),glyphs="<>/\\[]{}?+=—_*#%";const jobs=new Map();let roleIndex=0,activeLens="ds",heroVisible=true;
 const isMotionOff=()=>reduced||manualPause||commandPause||document.hidden;
 function stopDecode(el,settle=true){
  const job=jobs.get(el);if(!job)return;clearTimeout(job.timer);jobs.delete(el);
  if(el.firstElementChild===job.cells[0]?.node&&settle)el.textContent=job.target;el.classList.remove("is-decoding");if(el===role)el.removeAttribute("aria-label")
 }
 function decode(el,target,{stagger=34,duration=760,startDelay=0,from=""}={}){
  stopDecode(el,false);if(isMotionOff()){el.textContent=target;return}
  const letters=Array.from(target),old=Array.from(from),cells=[],fragment=document.createDocumentFragment();
  letters.forEach((letter,i)=>{const cell=document.createElement("span");cell.className="decode-cell";cell.textContent=letter;cell.setAttribute("aria-hidden","true");
   if(letter===" "){cell.classList.add("decode-space")}else{
    const same=old[i]===letter;cell.dataset.glyph=old[i]||glyphs[Math.floor(Math.random()*glyphs.length)];cell.classList.toggle("decode-dud",!same);if(same)cell.classList.add("decode-resolved");
   }
   cells.push({node:cell,letter,same:old[i]===letter});fragment.appendChild(cell);
  });
  el.replaceChildren(fragment);el.classList.add("is-decoding");if(el===role)el.setAttribute("aria-label",target);
  let started=performance.now()+startDelay;
  const job={target,cells,timer:0};jobs.set(el,job);
  function tick(){
   if(jobs.get(el)!==job)return;
   if(el.firstElementChild!==cells[0]?.node){el.classList.remove("is-decoding");if(el===role)el.removeAttribute("aria-label");jobs.delete(el);return}
   if(isMotionOff()){stopDecode(el,true);return}
   const elapsed=performance.now()-started;
   if(elapsed>=duration+(letters.length-1)*stagger){stopDecode(el,true);return}
   for(let i=0;i<cells.length;i++){const c=cells[i];if(c.letter===" "||c.same)continue;const phase=elapsed-i*stagger;
    if(phase>=duration){c.node.classList.add("decode-resolved");c.node.classList.remove("decode-dud")}
    else if(phase>=0)c.node.dataset.glyph=glyphs[Math.floor(Math.random()*glyphs.length)];
   }
   job.timer=setTimeout(tick,40)
  }
  tick();
 }
 const finishDecodes=()=>{for(const el of [...jobs.keys()])stopDecode(el,true)};
 function motionChanged(ev){if(ev.detail)finishDecodes()}
 document.addEventListener("portfolio-motion",motionChanged);document.addEventListener("portfolio-command-pause",motionChanged);document.addEventListener("visibilitychange",()=>{if(document.hidden)finishDecodes()});
 new IntersectionObserver(entries=>{heroVisible=entries[0].isIntersecting;if(!heroVisible)stopDecode(role,true)},{threshold:.03}).observe(role);
 if(!reduced&&!manualPause){
  setTimeout(()=>{if(!isMotionOff())decode(role,role.textContent,{stagger:17,duration:420})},1330);
 }
 if(!reduced)setInterval(()=>{
  if(isMotionOff()||!heroVisible||document.body.classList.contains("intro-entrance"))return;
  const nextLens=document.querySelector(".lens-btn.active")?.dataset.lens||"ds";
  if(nextLens!==activeLens){activeLens=nextLens;roleIndex=0}
  const previous=role.textContent;roleIndex=(roleIndex+1)%words[activeLens].length;
  const target=words[activeLens][roleIndex];decode(role,target,{from:previous,stagger:17,duration:435});
 },3600);
 setTimeout(()=>document.body.classList.remove("intro-entrance"),3200);
 function scroll(){document.body.classList.toggle("scrolled",scrollY>100)}addEventListener("scroll",scroll,{passive:true});scroll();
})();
