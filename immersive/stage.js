import * as THREE from './three.module.min.js';
import {mountSoftware} from './software.js';
import {Font} from './FontLoader.js';
import {TextGeometry} from './TextGeometry.js';
const allowedFonts=new Set(['classic','tech','cinema']);const requestedFont=new URLSearchParams(location.search).get('font');const fontStyle=allowedFonts.has(requestedFont)?requestedFont:'classic';
const fontPromise=fetch(new URL('./font-'+fontStyle+'.json?v=2',import.meta.url)).then(r=>{if(!r.ok)throw Error('Font');return r.json()}).then(f=>new Font(f));
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const ease=t=>1-Math.pow(1-clamp(t),3);
const mix=(a,b,t)=>a+(b-a)*t;
const bounce=t=>{t=clamp(t);let n=7.5625,d=2.75;if(t<1/d)return n*t*t;if(t<2/d)return n*(t-=1.5/d)*t+.75;if(t<2.5/d)return n*(t-=2.25/d)*t+.9375;return n*(t-=2.625/d)*t+.984375};
function studioEnvironment(renderer){
 const envScene=new THREE.Scene();envScene.background=new THREE.Color(0x080b15);
 const panel=(color,intensity,w,h,x,y,z)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color: new THREE.Color(color).multiplyScalar(intensity),side:THREE.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);envScene.add(m);};
 panel(0xf9fcff,4.0,10,3,-4,6,7);panel(0xffffff,2.8,3,12,9,2,4);
 panel(0xe7ecff,1.9,3,8,-9,0,3);panel(0x91b1f0,1.6,14,2,0,-5,8);
 panel(0xdfebff,2.5,6,3,0,6,-5);panel(0xffffff,.6,9,3,0,-3,-9);
 const pmrem=new THREE.PMREMGenerator(renderer);const map=pmrem.fromScene(envScene,.025);
 envScene.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});
 pmrem.dispose();return map;
}
export async function mountTitle(stage){
 const font=await fontPromise;if(!stage.isConnected)return null;
 const probe=document.createElement('canvas');const gl=probe.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});
 if(!gl)return mountSoftware(stage,font,fontStyle);
 let renderer;try{renderer=new THREE.WebGLRenderer({canvas:probe,context:gl,alpha:true,antialias:true,powerPreference:'low-power'});}catch{return mountSoftware(stage,font,fontStyle)}
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.22;
 renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.domElement.className='real-title-canvas';renderer.domElement.setAttribute('aria-hidden','true');
 const scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera(37,1,.1,150);
 const environment=studioEnvironment(renderer);scene.environment=environment.texture;scene.environmentIntensity=1.15;
 const addLight=(c,i,x,y,z)=>{const l=new THREE.DirectionalLight(c,i);l.position.set(x,y,z);scene.add(l)};
 addLight(0xfff9ed,2.65,-4,7,9);addLight(0xaac9ff,1.3,7,1,5);addLight(0xffffff,1.5,0,6,-5);
 const face=new THREE.MeshStandardMaterial({color:0xeaf0f9,metalness:.38,roughness:.39,envMapIntensity:.85});
 const edge=new THREE.MeshStandardMaterial({color:0x8c9ab4,metalness:.65,roughness:.33,envMapIntensity:1.0});
 const words=[['DARSH',1.75,.85],['KHANDELWAL',1.22,-.93]];
 const title=new THREE.Group();scene.add(title);const letters=[];let ix=0,maxWidth=0;
 for(const [word,size,y] of words){
  const glyphs=Array.from(word).map(ch=>{
    const geo=new TextGeometry(ch,{font,size,depth:size*.13,bevelEnabled:true,bevelThickness:size*.014,bevelSize:size*.014,bevelSegments:4,curveSegments:8});
    geo.computeBoundingBox();let b=geo.boundingBox;const w=b.max.x-b.min.x;
    geo.translate(-(b.max.x+b.min.x)/2,-(b.max.y+b.min.y)/2,-(b.max.z+b.min.z)/2);
    return {geo,w};
  });
  const gap=size*.075,total=glyphs.reduce((s,v)=>s+v.w,0)+gap*(glyphs.length-1);maxWidth=Math.max(maxWidth,total);
  let x=-total/2;
  for(const {geo,w} of glyphs){const mesh=new THREE.Mesh(geo,[face,edge]);mesh.visible=false;title.add(mesh);const tx=x+w/2;letters.push({mesh,x:tx,y,i:ix++});x+=w+gap}
 }
 const ballGeo=new THREE.SphereGeometry(.13,32,24),ball=new THREE.Mesh(ballGeo,face);scene.add(ball);
 const shard=new THREE.Mesh(new THREE.BoxGeometry(.115,.79,.13),[edge,edge,edge,edge,face,edge]);scene.add(shard);
 const pointCount=300,coords=new Float32Array(pointCount*3);let seed=75;const rand=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
 for(let i=0;i<pointCount;i++){coords[i*3]=(rand()-.5)*25;coords[i*3+1]=(rand()-.5)*16;coords[i*3+2]=-3-rand()*13}
 const pointsGeo=new THREE.BufferGeometry();pointsGeo.setAttribute('position',new THREE.BufferAttribute(coords,3));const pointMat=new THREE.PointsMaterial({color:0x98a5ba,transparent:true,opacity:.22,size:.031,sizeAttenuation:true});const points=new THREE.Points(pointsGeo,pointMat);scene.add(points);
 stage.append(renderer.domElement);stage.closest('.cinematic-loader').classList.add('webgl-title');
 let dist=15;
 const resize=()=>{const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;const viewH=Math.max(6.15,(maxWidth+2.6)/camera.aspect);dist=viewH/(2*Math.tan(THREE.MathUtils.degToRad(camera.fov/2)));camera.updateProjectionMatrix()};
 resize();const observer=new ResizeObserver(resize);observer.observe(stage);
 let start=performance.now(),frame=0,disposed=false;
 function render(now){
  if(disposed)return;
  const t=(now-start)/1000;
  const drop=clamp(t/.64),roll=clamp((t-.83)/.89),fade=clamp((t-1.69)/.31),dropEnd=-.36;
  const top=dist*Math.tan(THREE.MathUtils.degToRad(camera.fov/2))+.4;
  ball.position.set(0,mix(top,dropEnd,drop*drop)+.10*Math.sin(Math.PI*clamp((t-.64)/.23)),.45);
  ball.visible=t<2;ball.scale.setScalar(Math.max(.001,1-fade));
  shard.visible=t>.72&&t<2;shard.position.set(-Math.sin(roll*Math.PI*.86)*.38,mix(.30,-.05,roll*.6),.4);
  shard.rotation.z=roll*1.45;shard.rotation.y=roll*.7;shard.scale.setScalar(Math.max(.001,ease((t-.72)/.16)*(1-fade)));
  for(const v of letters){
   const delay=1.68+v.i*.166,p=clamp((t-delay)/.90);
   v.mesh.visible=p>0; if(!v.mesh.visible)continue;
   const q=ease(p),overshoot=Math.sin(p*Math.PI*2)*Math.pow(1-p,2)*.15,sign=v.i%2?1:-1;
   v.mesh.position.set(mix(v.x+sign*(2.4+Math.abs(v.x)*.22),v.x,q),mix(v.y+1.6*sign,v.y,q)+overshoot,mix(-5.5,0,q));
   v.mesh.rotation.set((1-q)*(-1.2*sign), (1-q)*sign*2.15, (1-q)*sign*.25);
   v.mesh.scale.setScalar(mix(.22,1,q)+overshoot);
  }
  const orbit=Math.sin(clamp((t-1)/4.7)*Math.PI)*.047;
  title.rotation.y=orbit;title.rotation.x=-orbit*.42;
  points.rotation.z=t*.006;points.material.opacity=.15+.12*ease(t/2);
  const push=1.04-.075*ease((t-3.2)/2.4);
  camera.position.set((1-ease(t/5))*(-.20+Math.sin(t*.46)*.32),.18*(1-ease(t/5)),dist*push);camera.lookAt(0,0,0);
  renderer.render(scene,camera);frame=requestAnimationFrame(render);
 }
 frame=requestAnimationFrame(render);
 return ()=>{disposed=true;cancelAnimationFrame(frame);observer.disconnect();scene.traverse(o=>{if(o.geometry)o.geometry.dispose()});face.dispose();edge.dispose();pointMat.dispose();environment.dispose();renderer.dispose();renderer.domElement.remove()};
}
