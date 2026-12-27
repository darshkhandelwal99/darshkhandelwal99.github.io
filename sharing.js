"use strict";
(function(){
  const dialog=document.getElementById("shareDialog");if(!dialog)return;
  const modes={portfolio:{url:"https://darshkhandelwal99.github.io/",image:"portfolio-qr.png",name:"Darsh_Khandelwal_Portfolio_QR.png",label:"full portfolio",size:518},recruiter:{url:"https://darshkhandelwal99.github.io/recruiter.html",image:"recruiter-qr.png",name:"Darsh_Khandelwal_Recruiter_QR.png",label:"recruiter mode",size:574}};
  let selected="portfolio";
  const display=document.getElementById("shareURL"),qr=document.getElementById("shareQR"),download=document.getElementById("shareDownload"),status=document.getElementById("shareStatus");
  function setMode(mode){selected=Object.hasOwn(modes,mode)?mode:"portfolio";const m=modes[selected];qr.src=m.image;qr.alt="QR code for Darsh Khandelwal's "+m.label;qr.width=m.size;qr.height=m.size;display.textContent=m.url;download.href=m.image;download.download=m.name;status.textContent="";dialog.querySelectorAll("[data-share-mode]").forEach(el=>{const active=el.dataset.shareMode===selected;el.classList.toggle("active",active);el.setAttribute("aria-pressed",String(active))});}
  async function copyText(text,host){try{await navigator.clipboard.writeText(text);return true}catch{const t=document.createElement("textarea");t.value=text;t.readOnly=true;t.style.position="fixed";t.style.left="-9999px";host.append(t);t.select();let copied=false;try{copied=document.execCommand("copy")}catch{}t.remove();return copied;}}
  window.openPortfolioShare=function(mode){document.querySelectorAll("dialog[open]").forEach(d=>{if(d!==dialog)d.close()});setMode(mode);if(!dialog.open)dialog.showModal();};
  dialog.querySelectorAll("[data-share-mode]").forEach(el=>el.addEventListener("click",()=>setMode(el.dataset.shareMode)));
  dialog.querySelector("[data-share-close]").addEventListener("click",()=>dialog.close());
  dialog.addEventListener("click",e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});
  document.getElementById("shareCopy").addEventListener("click",async()=>{const m=modes[selected];const ok=await copyText(m.url,dialog);status.textContent=ok?"Link copied to clipboard.":"Copy the displayed link manually.";});
  document.querySelectorAll("[data-open-share]").forEach(el=>el.addEventListener("click",()=>window.openPortfolioShare(el.dataset.openShare||"portfolio")));
  document.querySelectorAll("[data-copy-email]").forEach(el=>el.addEventListener("click",async()=>{const email="darshkhandelwal99@gmail.com";const host=document.body;const ok=await copyText(email,host);const s=document.getElementById("recruiterStatus");if(s)s.textContent=ok?"Email copied: "+email:email;}));
})();
