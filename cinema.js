"use strict";
(function(){
 const canvas=document.getElementById("dataField"),ctx=canvas.getContext("2d"),label=document.getElementById("shapeCaption");if(!ctx)return;
 const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches,N=210,TAU=Math.PI*2;
 let mode="sphere",w=0,h=0,pr=1,angle=0,last=0,tx=0,ty=0,rx=0,ry=0,frame=0,visible=true,current=[],target=[],manualPause=false;
 const captions={sphere:"01 / Spherical projection",helix:"02 / Double helix",clusters:"03 / Clustered feature space"};
 function points(shape){let p=[];for(let i=0;i<N;i++){let x,y,z,f=i/(N-1);if(shape==="sphere"){const y0=1-2*f,a=i*Math.PI*(3-Math.sqrt(5)),r=Math.sqrt(1-y0*y0);x=Math.cos(a)*r;y=y0;z=Math.sin(a)*r}else if(shape==="helix"){const a=f*TAU*3+(i%2)*Math.PI;x=Math.cos(a)*.62;y=(f-.5)*2;z=Math.sin(a)*.62}else{const g=i%3,a=i*2.39996,rr=.35*Math.sqrt((i%19+1)/19);x=[-.63,.67,.05][g]+Math.cos(a)*rr;y=[-.36,-.35,.63][g]+Math.sin(a)*rr;z=Math.sin(i*1.73)*rr*1.4}p.push({x,y,z,g:shape==="clusters"?i%3:i%3})}return p}
 current=points(mode);target=points(mode);
 function fit(){const r=canvas.getBoundingClientRect();w=Math.max(1,r.width);h=Math.max(1,r.height);pr=Math.min(devicePixelRatio||1,1.75);canvas.width=Math.round(w*pr);canvas.height=Math.round(h*pr);ctx.setTransform(pr,0,0,pr,0,0);if(reduced||manualPause)draw(0)}
 function line(x,y,x2,y2,style,width=1){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.strokeStyle=style;ctx.lineWidth=width;ctx.stroke()}
 function draw(t){if(!w||!h)return;const dt=Math.min(32,t-last||16);last=t;if(!reduced&&!manualPause){angle+=dt*.00030;rx+=(tx-rx)*.065;ry+=(ty-ry)*.065}
 const light=document.documentElement.dataset.theme==="light",green=light?"24,131,93":"129,233,195",lime=light?"89,132,42":"199,246,141",muted=light?"36,83,67":"147,190,180",palette=[green,lime,light?"51,102,131":"121,191,228"];
 ctx.clearRect(0,0,w,h);const scale=Math.min(w*.39,h*.43),cx=w/2,cy=h/2,rotY=angle+rx*.85,rotX=-.20+ry*.55;let projected=[];
 if(!reduced&&!manualPause){for(let i=0;i<N;i++)for(const k of ["x","y","z"])current[i][k]+=(target[i][k]-current[i][k])*.075}
 const gradient=ctx.createRadialGradient(cx,cy,0,cx,cy,scale*1.4);gradient.addColorStop(0,"rgba("+green+",.065)");gradient.addColorStop(1,"rgba("+green+",0)");ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h);
 ctx.save();ctx.strokeStyle="rgba("+muted+",.19)";ctx.setLineDash([3,6]);ctx.beginPath();ctx.ellipse(cx,cy,scale*1.24,scale*1.24,0,0,TAU);ctx.stroke();ctx.restore();
 ctx.save();ctx.translate(cx,cy);ctx.rotate(angle*.45-.32);ctx.strokeStyle="rgba("+green+",.19)";ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(0,0,scale*1.32,scale*.67,0,0,TAU);ctx.stroke();
 ctx.rotate(1.47);ctx.strokeStyle="rgba("+lime+",.15)";ctx.beginPath();ctx.ellipse(0,0,scale*1.26,scale*.52,0,0,TAU);ctx.stroke();ctx.restore();
 const orbit=angle*1.6;const ox=cx+Math.cos(orbit)*scale*1.27,oy=cy+Math.sin(orbit)*scale*.55;
 ctx.beginPath();ctx.arc(ox,oy,3.8,0,TAU);ctx.fillStyle="rgba("+lime+",.9)";ctx.fill();ctx.beginPath();ctx.arc(ox,oy,8,0,TAU);ctx.strokeStyle="rgba("+lime+",.25)";ctx.stroke();
 line(cx-scale*1.35,cy,cx+scale*1.35,cy,"rgba("+muted+",.1)");line(cx,cy-scale*1.15,cx,cy+scale*1.15,"rgba("+muted+",.1)");
 for(let i=0;i<N;i++){const p=current[i],x1=p.x*Math.cos(rotY)+p.z*Math.sin(rotY),z1=-p.x*Math.sin(rotY)+p.z*Math.cos(rotY),y1=p.y*Math.cos(rotX)-z1*Math.sin(rotX),z2=p.y*Math.sin(rotX)+z1*Math.cos(rotX),pers=3.7/(3.7-z2);projected.push({x:cx+x1*scale*pers,y:cy+y1*scale*pers,z:z2,i,r:Math.max(.75,(z2+1.4)*1.35)})}
 for(let i=0;i<N;i++){const a=projected[i];for(const j of [i+1,i+13]){if(j>=N)continue;const b=projected[j],d=Math.hypot(current[i].x-current[j].x,current[i].y-current[j].y,current[i].z-current[j].z);if(d<.46)line(a.x,a.y,b.x,b.y,"rgba("+green+","+(.065+Math.max(0,(a.z+b.z)/2)*.16)+")",.75)}}
 projected.sort((a,b)=>a.z-b.z);for(const p of projected){const col=mode==="clusters"?palette[p.i%3]:(p.i%11===0?lime:green),alpha=.32+(p.z+1.15)*.26;ctx.fillStyle="rgba("+col+","+Math.max(.14,Math.min(.96,alpha))+")";ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,TAU);ctx.fill();if(p.i%18===0&&p.z>.2){ctx.beginPath();ctx.arc(p.x,p.y,p.r+4,0,TAU);ctx.strokeStyle="rgba("+col+",.30)";ctx.stroke()}}
 if(!reduced&&!manualPause&&visible)frame=requestAnimationFrame(draw);else frame=0
 }
 const observer=new ResizeObserver(fit);observer.observe(canvas);fit();
 const intersection=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(!visible){cancelAnimationFrame(frame);frame=0}else if(!reduced&&!manualPause&&!frame){frame=requestAnimationFrame(draw)}},{threshold:0.03});intersection.observe(canvas);
 canvas.addEventListener("pointermove",e=>{const r=canvas.getBoundingClientRect();tx=(e.clientX-r.left)/r.width*2-1;ty=(e.clientY-r.top)/r.height*2-1});canvas.addEventListener("pointerleave",()=>{tx=ty=0});
 document.querySelectorAll("[data-shape]").forEach(b=>b.addEventListener("click",()=>{mode=b.dataset.shape;target=points(mode);label.textContent=captions[mode];document.getElementById("hudMode").textContent=mode.toUpperCase();document.querySelectorAll("[data-shape]").forEach(x=>{x.classList.toggle("active",x===b);x.setAttribute("aria-pressed",String(x===b))});if(reduced||manualPause){current=target.map(p=>({...p}));draw(0)}}));
 if(!reduced)frame=requestAnimationFrame(draw);new MutationObserver(()=>{if(reduced||manualPause)draw(0)}).observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});
 const texts={ds:["Data Scientist in the making.","Turning data into insight.","Building predictive models."],ai:["Building intelligent systems.","Exploring computer vision.","Learning through machine learning."]};let index=0;const role=document.getElementById("hero-role");
 if(!reduced){setInterval(()=>{if(manualPause)return;const l=document.querySelector(".lens-btn.active")?.dataset.lens||"ds";index=(index+1)%texts[l].length;role.animate([{opacity:1,transform:"translateY(0)"},{opacity:.28,transform:"translateY(-5px)"}],{duration:180,fill:"forwards"}).finished.then(()=>{role.textContent=texts[l][index];role.animate([{opacity:.28,transform:"translateY(5px)"},{opacity:1,transform:"translateY(0)"}],{duration:300,fill:"forwards"})}).catch(()=>{})},4000)}
 document.addEventListener("portfolio-motion",ev=>{manualPause=!!ev.detail;cancelAnimationFrame(frame);frame=0;if(!manualPause&&!reduced&&visible){last=0;frame=requestAnimationFrame(draw)}else{current=target.map(p=>({...p}));draw(0)}});
 setTimeout(()=>document.body.classList.remove("intro-entrance"),3200);
 function scroll(){document.body.classList.toggle("scrolled",scrollY>100)}addEventListener("scroll",scroll,{passive:true});scroll();
})();
