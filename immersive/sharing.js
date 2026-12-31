"use strict";
(function(){
  const dialog=document.getElementById("shareDialog");if(!dialog)return;
  const portfolio="https://darshkhandelwal99.github.io/immersive/",recruiter=portfolio+"recruiter.html",status=document.getElementById("shareStatus");
  async function copyText(text,host){try{await navigator.clipboard.writeText(text);return true}catch{const t=document.createElement("textarea");t.value=text;t.readOnly=true;t.style.position="fixed";t.style.left="-9999px";host.append(t);t.select();let copied=false;try{copied=document.execCommand("copy")}catch{}t.remove();return copied;}}
  window.openPortfolioShare=function(){document.querySelectorAll("dialog[open]").forEach(d=>{if(d!==dialog)d.close()});status.textContent="";if(!dialog.open)dialog.showModal();};
  dialog.querySelector("[data-share-close]").addEventListener("click",()=>dialog.close());
  dialog.addEventListener("click",e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});
  document.getElementById("shareCopy").addEventListener("click",async()=>{const ok=await copyText(portfolio,dialog);status.textContent=ok?"Portfolio link copied to clipboard.":"Copy this link manually: "+portfolio;});
  document.getElementById("shareRecruiterCopy").addEventListener("click",async()=>{const ok=await copyText(recruiter,dialog);status.textContent=ok?"Recruiter link copied to clipboard.":"Copy this link manually: "+recruiter;});
  document.querySelectorAll("[data-open-share]").forEach(el=>el.addEventListener("click",()=>window.openPortfolioShare(el.dataset.openShare||"portfolio")));
  document.querySelectorAll("[data-copy-email]").forEach(el=>el.addEventListener("click",async()=>{const email="darshkhandelwal99@gmail.com";const host=document.body;const ok=await copyText(email,host);const s=document.getElementById("recruiterStatus");if(s)s.textContent=ok?"Email copied: "+email:email;}));
})();
