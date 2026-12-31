'use strict';
(()=>{
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches,hero=document.querySelector('.hero'),footer=document.querySelector('.hero-footer');
 if(!hero||!footer)return;
 const modeControls=document.createElement('div');modeControls.className='motion-controls';
 const old=footer.querySelector('#portraitMode');if(old){old.before(modeControls);modeControls.append(old)}
 const replay=document.createElement('button');replay.id='replayIntro';replay.type='button';replay.textContent='Replay intro';modeControls.append(replay);
 const cue=document.createElement('span');cue.className='motion-hint';cue.innerHTML='<strong>Build motion</strong> · animated cursors';modeControls.append(cue);
 const referenceMode=true; const realTitle=(referenceMode?import('./reveal-tracks.js?v=9'):import('./stage.js?v=fonts2')).catch(()=>null); let stopTitle=null;
 let introActive=false,loader=null,finishTimeout=null,cleanupTimeout=null,activeJobs=new Set(),pending=new Set();
 const names=[['PROFILE','#82d4ff'],['DATA','#a7f0cb'],['ML','#ffd16c'],['VISION','#f2a5d9'],['REVIEW','#ff8f6b'],['TYPE','#bfa5ff'],['LAYOUT','#f5c56d'],['UI','#f6a5b6']];
 const cursors=names.map(([name,color])=>{const c=document.createElement('div');c.className='agent-cursor';c.style.setProperty('--agent-color',color);c.setAttribute('aria-hidden','true');const a=document.createElement('span');a.className='agent-arrow';const l=document.createElement('span');l.className='agent-label';l.textContent=name;c.append(a,l);document.body.append(c);return {el:c,color,owner:null,timer:0}});
 function makeTitle(container){
  let idx=0;for(const word of ['DARSH','KHANDELWAL']){const line=document.createElement('div');line.className='intro-line';for(const ch of word){const letter=document.createElement('span');letter.className='intro-letter';letter.style.setProperty('--delay',(1.02+idx*.115).toFixed(2)+'s');idx++;for(let layer=6;layer>=1;layer--){const d=document.createElement('span');d.className='depth';d.style.setProperty('--layer',layer);d.textContent=ch;letter.append(d)}const front=document.createElement('span');front.className='face';front.textContent=ch;letter.append(front);line.append(letter)}container.append(line)}
 }
 function setInert(on){for(const e of document.querySelectorAll('body > header,body > main,body > footer'))e.inert=on}
 function performIntro(){
  if(reduced||document.body.classList.contains('motion-paused'))return;
  if(stopTitle){stopTitle();stopTitle=null} if(loader){clearTimeout(finishTimeout);clearTimeout(cleanupTimeout);loader.remove()}
  introActive=true;activeJobs.forEach(j=>settle(j));scrollTo({top:0,behavior:'instant'});document.body.classList.add('motion-intro');hero.classList.remove('motion-reveal');setInert(true);
  loader=document.createElement('section');loader.className=referenceMode?'cinematic-loader reel-title reference-loading':'cinematic-loader';loader.setAttribute('role','dialog');loader.setAttribute('aria-modal','true');loader.setAttribute('aria-label','Cinematic intro');
  if(referenceMode){
    // Never create the legacy orb/title DOM in reference mode, even under slow network.
    loader.setAttribute('aria-busy','true');loader.innerHTML='<button type="button" class="loader-skip">Skip intro</button><div class="loader-stage" aria-hidden="true"></div>';
  }else{
    loader.innerHTML='<span class="loader-top"><b>DK.</b> &nbsp; PRESENTS</span><button type="button" class="loader-skip">Skip intro</button><div class="loader-grid" aria-hidden="true"></div><div class="loader-stage" aria-hidden="true"><div class="orb-shadow"></div><div class="impact-rings"></div><div class="intro-orb"></div><div class="intro-name"></div></div><p class="loader-caption"><span>DATA SCIENCE</span> / PORTFOLIO</p><div class="loader-meter" aria-hidden="true"></div>';
    makeTitle(loader.querySelector('.intro-name'));
  }
  document.body.append(loader);document.documentElement.classList.remove('reference-boot');
  const currentLoader=loader,still=['name','title','portrait','bar','scan1','scan3','scan5','drop'].includes(new URLSearchParams(location.search).get('hold'));
  loader.querySelector('button').addEventListener('click',finishIntro);loader.querySelector('button').focus({preventScroll:true});
  // On a slow or failed load, skip straight to the portfolio, never a second intro.
  finishTimeout=setTimeout(finishIntro,referenceMode?6000:6750);
  realTitle.then(async mod=>{
    if(!introActive||loader!==currentLoader)return;
    if(!mod){if(referenceMode)finishIntro();return}
    try{
      const dispose=await mod.mountTitle(currentLoader.querySelector('.loader-stage'));
      if(!dispose){if(referenceMode&&loader===currentLoader&&introActive)finishIntro();return}
      if(loader!==currentLoader||!introActive){dispose();return}
      stopTitle=dispose;
      if(referenceMode){currentLoader.classList.remove('reference-loading');currentLoader.removeAttribute('aria-busy');clearTimeout(finishTimeout);finishTimeout=setTimeout(finishIntro,still?30000:12700)}
    }catch{if(referenceMode&&loader===currentLoader&&introActive)finishIntro()}
  });
 }
 function finishIntro(){
  if(!introActive)return;clearTimeout(finishTimeout);document.documentElement.classList.remove('reference-boot');introActive=false;document.body.classList.remove('motion-intro');hero.classList.add('motion-reveal');setInert(false);
  const leaving=loader;leaving.classList.add('exiting');cleanupTimeout=setTimeout(()=>{if(loader===leaving){if(stopTitle){stopTitle();stopTitle=null}leaving.remove();loader=null}},600);document.activeElement?.blur();
  setTimeout(()=>{for(const job of pending){if(isVisible(job.el))startJob(job)}pending.clear()},880)
 }
 replay.onclick=()=>{if(reduced){scrollTo({top:0,behavior:'instant'});return}for(const job of jobs)resetJob(job);performIntro();for(const job of jobs)if(isVisible(job.el))pending.add(job)};
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&introActive)finishIntro()});
 function isVisible(el){const r=el.getBoundingClientRect();return r.bottom>85&&r.top<innerHeight-12}
 const config=[['.hero-stats>span',4],['.hero-copy .description',0],['.intro-text .lead',0],['.intro-text p:not(.lead)',1],['.work .section-heading p',4],['#featured-steel .project-copy p',3],['#featured-segments .project-copy p',1],['#featured-heart .project-copy p:not(.project-small)',2],['.stack .section-heading p',2],['.stack-content p',1],['.contact p',0]];
 if(document.documentElement.classList.contains('editorial'))config.push(['.hero-copy .small',5],['.project-copy .eyebrow',6],['.work .section-heading .eyebrow',7],['.journey .section-heading p',4],['.journey-copy article:first-child p',2],['.journey-copy article:last-child p',6]);
 config.push(['#work .section-head p',4],['#lab .section-head p',1],['#evaluation .section-head p',2],['#experience .timeline p',5]);
 const jobs=[];
 if(!reduced)for(const [selector,agent] of config){for(const el of document.querySelectorAll(selector)){
   const text=el.textContent.trim();if(!text)continue;const vis=document.createElement('span');vis.className='typing-visual';vis.setAttribute('aria-hidden','true');
   const sr=document.createElement('span');sr.className='sr-copy';sr.textContent=text;const chars=Array.from(text).map(ch=>{const c=document.createElement('span');c.className='typing-glyph';c.textContent=ch;vis.append(c);return c});
   el.textContent='';el.classList.add('agent-typed');el.append(sr,vis);el.style.setProperty('--agent-color',cursors[agent].color);jobs.push({el,chars,agent,i:0,state:'waiting',id:0});
 }}
 function positionCursor(c,node){if(!node)return;const b=node.getBoundingClientRect();let x=Math.min(innerWidth-22,Math.max(3,b.right+2)),y=Math.min(innerHeight-24,Math.max(3,b.top+1));c.el.style.transform='translate3d('+x+'px,'+y+'px,0)'}
 function settle(job){if(job.state==='done')return;job.chars.forEach(c=>c.classList.add('written'));job.i=job.chars.length;job.state='done';cancelAnimationFrame(job.id);activeJobs.delete(job);job.el.classList.remove('writing');const c=cursors[job.agent];if(c.owner===job){clearTimeout(c.timer);c.timer=setTimeout(()=>{if(c.owner===job){c.el.classList.remove('visible');c.owner=null}},500)}}
 function resetJob(job){cancelAnimationFrame(job.id);job.state='waiting';job.i=0;job.chars.forEach(c=>c.classList.remove('written'));job.el.classList.remove('writing');activeJobs.delete(job);const c=cursors[job.agent];if(c.owner===job){c.owner=null;c.el.classList.remove('visible')}}
 function startJob(job){if(job.state!=='waiting')return;if(introActive){pending.add(job);return}if(!isVisible(job.el))return;const c=cursors[job.agent];if(c.owner&&c.owner.state==='writing')settle(c.owner);clearTimeout(c.timer);c.owner=job;job.state='writing';job.el.classList.add('writing');activeJobs.add(job);c.el.classList.add('visible');positionCursor(c,job.chars[0]);const start=performance.now()+180,duration=Math.min(1850,Math.max(750,job.chars.length*9.8));
   function frame(t){if(job.state!=='writing')return;if(!isVisible(job.el)){settle(job);return}let n=Math.min(job.chars.length,Math.floor(Math.max(0,(t-start)/duration)*job.chars.length));while(job.i<n)job.chars[job.i++].classList.add('written');positionCursor(c,job.chars[Math.max(0,job.i-1)]);if(job.i>=job.chars.length){settle(job);return}job.id=requestAnimationFrame(frame)}job.id=requestAnimationFrame(frame)
 }
 document.addEventListener('portfolio-motion',e=>{if(e.detail){if(introActive)finishIntro();jobs.forEach(settle);replay.disabled=true}else replay.disabled=false;});
 if(!reduced&&!document.body.classList.contains('motion-paused')){const observer=new IntersectionObserver(entries=>{for(const e of entries){const j=jobs.find(k=>k.el===e.target);if(j&&e.isIntersecting){if(introActive)pending.add(j);else startJob(j)}}},{threshold:.17});jobs.forEach(j=>observer.observe(j.el));
  // Details disclosures become visible on opening, regardless of observer timing.
  document.querySelectorAll('details').forEach(d=>d.addEventListener('toggle',()=>{if(d.open)for(const j of jobs)if(d.contains(j.el)&&isVisible(j.el))startJob(j)}));
  window.addEventListener('scroll',()=>{for(const j of activeJobs)if(!isVisible(j.el))settle(j)},{passive:true});
  performIntro();
 }else{document.documentElement.classList.remove('reference-boot');if(reduced)replay.style.display='none';else replay.disabled=true;}
})();
