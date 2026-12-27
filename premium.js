"use strict";
(function(){
 const body=document.body,media=matchMedia("(prefers-reduced-motion: reduce)"),pointer=matchMedia("(hover:hover) and (pointer:fine)"),button=document.getElementById("motionToggle");
 let paused=media.matches;try{paused=paused||localStorage.getItem("dk-motion")==="paused"}catch{}
 const stages=[
 {title:"Prepare clean inputs.",copy:"Handle missing values, duplicates, outliers and suitable features with Python, Pandas, NumPy and SQL.",tags:["Pandas","NumPy","SQL","Data cleaning"]},
 {title:"Find patterns in data.",copy:"Use exploratory analysis, visualizations and correlations to understand relationships before building a model.",tags:["EDA","Matplotlib","Seaborn"]},
 {title:"Train and refine models.",copy:"Select suitable classification, regression, clustering or deep learning approaches; use tuning and cross-validation where appropriate.",tags:["scikit-learn","TensorFlow","GridSearchCV"]},
 {title:"Evaluate what works.",copy:"Measure performance using the appropriate validation or test set and clearly distinguish accuracy, precision, recall, F1, MSE and R².",tags:["Validation","Test set","Evaluation metrics"]}
 ];
 const flow=document.getElementById("flowContent");document.querySelectorAll("[data-stage]").forEach(b=>b.addEventListener("click",()=>{const stage=stages[+b.dataset.stage];document.querySelectorAll("[data-stage]").forEach(x=>{x.classList.toggle("selected",x===b);x.setAttribute("aria-pressed",String(x===b))});flow.innerHTML="<p><b>"+stage.title+"</b>"+stage.copy+"</p><div class='chip-row'>"+stage.tags.map(t=>"<span class='chip'>"+t+"</span>").join("")+"</div>";flow.classList.remove("animate");void flow.offsetWidth;flow.classList.add("animate")}));
 let observer=null,proofObserver=null;
 function showMotionState(){body.classList.toggle("motion-paused",paused);body.classList.toggle("motion-ready",!paused);button.setAttribute("aria-label",paused?"Resume ambient animation":"Pause ambient animation");button.setAttribute("aria-pressed",String(paused));document.dispatchEvent(new CustomEvent("portfolio-motion",{detail:paused}));if(paused){document.querySelectorAll(".reveal-pending").forEach(el=>el.classList.remove("reveal-pending","reveal-in"));document.querySelectorAll("[data-count]").forEach(el=>el.textContent=(+el.dataset.count).toFixed(+el.dataset.decimals));observer?.disconnect();proofObserver?.disconnect()}}
 function countUp(el){let target=+el.dataset.count,dec=+el.dataset.decimals,start=performance.now();function tick(now){if(paused){el.textContent=target.toFixed(dec);return}const t=Math.min(1,(now-start)/900),ease=1-Math.pow(1-t,3);el.textContent=(target*ease).toFixed(dec);if(t<1)requestAnimationFrame(tick)}requestAnimationFrame(tick)}
 function initializeMotion(){if(paused||!('IntersectionObserver' in window))return;
 observer=new IntersectionObserver(entries=>{for(const entry of entries){if(!entry.isIntersecting)continue;const el=entry.target;observer.unobserve(el);el.classList.add("reveal-in");setTimeout(()=>el.classList.remove("reveal-pending","reveal-in"),900)}},{rootMargin:"0px 0px -35px 0px",threshold:.035});
 const targets=[...document.querySelectorAll(".about-heading,.about-main,.workflow-card,.workspace-title,.section-head,.bento>.tile,.project-card,.skill-card,.lab-grid>.tile,.experience-grid>.tile,.end-card")];targets.forEach((el,i)=>{if(el.getBoundingClientRect().top>innerHeight*.82){el.style.setProperty("--delay",Math.min(i%3*70,140)+"ms");el.classList.add("reveal-pending");observer.observe(el)}});
 proofObserver=new IntersectionObserver(entries=>{for(const entry of entries){if(entry.isIntersecting){proofObserver.unobserve(entry.target);entry.target.querySelectorAll("[data-count]").forEach(countUp)}}},{threshold:.25});proofObserver.observe(document.querySelector(".proof-strip"));
 }
 showMotionState();initializeMotion();
 button.addEventListener("click",()=>{paused=!paused;try{localStorage.setItem("dk-motion",paused?"paused":"active")}catch{}showMotionState();if(!paused)initializeMotion();toast(paused?"Ambient motion paused":"Ambient motion resumed")});
 if(media.addEventListener)media.addEventListener("change",e=>{if(e.matches){paused=true;showMotionState()}});
 let lastCard=null,raf=0,nextPointer=null;
 document.addEventListener("pointermove",ev=>{if(paused||!pointer.matches)return;nextPointer={x:ev.clientX,y:ev.clientY,card:ev.target.closest(".project-card")};if(raf)return;raf=requestAnimationFrame(()=>{raf=0;const p=nextPointer;if(!p)return;body.style.setProperty("--ambient-x",p.x+"px");body.style.setProperty("--ambient-y",p.y+"px");if(lastCard&&lastCard!==p.card){lastCard.style.removeProperty("--tilt-x");lastCard.style.removeProperty("--tilt-y")}if(p.card){const r=p.card.getBoundingClientRect(),x=p.x-r.left,y=p.y-r.top;p.card.style.setProperty("--tx",x+"px");p.card.style.setProperty("--ty",y+"px");p.card.style.setProperty("--tilt-x",((.5-y/r.height)*3).toFixed(2)+"deg");p.card.style.setProperty("--tilt-y",((x/r.width-.5)*3).toFixed(2)+"deg")}lastCard=p.card})},{passive:true});
 document.addEventListener("pointerleave",()=>{if(lastCard){lastCard.style.removeProperty("--tilt-x");lastCard.style.removeProperty("--tilt-y");lastCard=null}},{passive:true});
 // Keep the active section navigable and visible in both desktop header and mobile dock.
 const groups=[["home","home"],["about","about"],["work","projects"],["lab","lab"],["evaluation","lab"],["skills","about"],["experience","about"],["contact","contact"]];
 function syncSection(){let current="home",id="home";const line=innerHeight*.34;for(const [section,g] of groups){if(document.getElementById(section).getBoundingClientRect().top<=line){id=section;current=g}}document.querySelectorAll(".top-menu a").forEach(a=>{const g=a.getAttribute("href").slice(1),is=(g===id)||(g==="lab"&&id==="evaluation");a.classList.toggle("active",is);if(is)a.setAttribute("aria-current","location");else a.removeAttribute("aria-current")});document.querySelectorAll(".dock [data-action]").forEach(b=>b.classList.toggle("active",b.dataset.action===current));}
 let ticking=false;addEventListener("scroll",()=>{if(!ticking){ticking=true;requestAnimationFrame(()=>{ticking=false;syncSection()})}},{passive:true});syncSection();
 // Scroll one viewport segment at a time, with a little overlap for reading continuity.
 const stepUp=document.getElementById("scrollStepUp"),stepDown=document.getElementById("scrollStepDown");
 const scrollRoot=()=>document.scrollingElement||document.documentElement;
 function updateStepControls(){const root=scrollRoot();stepUp.disabled=root.scrollTop<=2;stepDown.disabled=root.scrollTop+innerHeight>=root.scrollHeight-3;}
 function scrollStep(direction){const root=scrollRoot(),distance=Math.round(innerHeight*.78),max=Math.max(0,root.scrollHeight-innerHeight);const top=Math.min(max,Math.max(0,root.scrollTop+direction*distance));window.scrollTo({top,behavior:paused||media.matches?"instant":"smooth"});}
 stepUp.addEventListener("click",()=>scrollStep(-1));stepDown.addEventListener("click",()=>scrollStep(1));
 addEventListener("scroll",updateStepControls,{passive:true});addEventListener("resize",updateStepControls,{passive:true});updateStepControls();
 // Feedback is delivered through the external form-to-email endpoint. No backend keys or side effects on page load.
 document.getElementById("feedbackButton").addEventListener("click",()=>showDialog("feedbackDialog"));
 if(new URLSearchParams(location.search).get("feedback")==="sent"){toast("Thanks for your feedback!");const url=new URL(location.href);url.searchParams.delete("feedback");history.replaceState(null,"",url)}
 // Make skill cards actionable without inventing extra experience.
 const skillLinks=[["Programming","Python"],["Data Science","regression"],["Machine Learning","GridSearchCV"],["Deep Learning","TensorFlow"],["NLP","TF-IDF"]];
 document.querySelectorAll(".skill-card").forEach(card=>{const pair=skillLinks.find(x=>x[0]===card.querySelector("h3").textContent);if(!pair)return;const a=document.createElement("a");a.href="#work";a.textContent="Explore related projects";a.addEventListener("click",ev=>{ev.preventDefault();filter="all";document.querySelectorAll(".filter").forEach(b=>{b.classList.toggle("active",b.dataset.filter==="all");b.setAttribute("aria-pressed",String(b.dataset.filter==="all"))});projectQuery=pair[1];document.getElementById("projectSearch").value=projectQuery;if(pair[1]==="Python"){projectQuery="";document.getElementById("projectSearch").value="";showAll=true}renderProjects();scrollToSection("work")});card.appendChild(a)});
})();
