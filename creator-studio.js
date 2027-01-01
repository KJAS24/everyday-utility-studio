(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const canvas = $("creator-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const STORAGE_KEY = "eus.creatorStudio.projects.v1";
  const BRAND_KEY = "eus.creatorStudio.brand.v1";
  const formats = {
    square: [1080,1080], portrait: [1080,1920], landscape: [1280,720],
    linkedin: [1200,627], a4: [1240,1754]
  };
  const imageCache = new Map();
  let layers = [], selectedLayer = null, history = [], historyIndex = -1, drag = null, suppressSelection = false;
  const MAX_HISTORY = 40;
  function snapshot() { return JSON.stringify(layers); }
  function pushHistory() { const snap=snapshot(); if(history[historyIndex]===snap)return; history=history.slice(0,historyIndex+1);history.push(snap);if(history.length>MAX_HISTORY)history.shift();historyIndex=history.length-1;updateHistoryButtons(); }
  function updateHistoryButtons(){ $("creator-undo").disabled=historyIndex<=0; $("creator-redo").disabled=historyIndex>=history.length-1; }
  function restoreHistory(index){ if(index<0||index>=history.length)return;historyIndex=index;layers=JSON.parse(history[index]);imageCache.clear();layers.filter(x=>x.type==="image"&&x.dataUrl).forEach(x=>loadImage(x.dataUrl).then(img=>{imageCache.set(x.id,img);render();}));if(!layers.some(x=>x.id===selectedLayer))selectedLayer=layers.at(-1)?.id||null;render();renderLayerList();updateHistoryButtons(); }
  function layerBounds(layer){return {x:layer.x,y:layer.y,w:layer.w,h:layer.h};}
  function renderLayerList(){const list=$("creator-layer-list");list.replaceChildren();if(!layers.length){const empty=document.createElement("span");empty.className="creator-layer-empty";empty.textContent="No added layers yet";list.append(empty);}layers.slice().reverse().forEach(layer=>{const b=document.createElement("button");b.type="button";b.className="creator-layer-item"+(layer.id===selectedLayer?" is-selected":"");b.textContent=(layer.type==="image"?"▧ ":layer.type==="text"?"T ":"◧ ")+(layer.name||layer.type);b.setAttribute("aria-pressed",String(layer.id===selectedLayer));b.addEventListener("click",()=>{selectedLayer=layer.id;render();renderLayerList();});list.append(b);});const layer=layers.find(x=>x.id===selectedLayer);$("creator-layer-selection").textContent=layer?layer.name||layer.type:"No layer selected";$("creator-layer-size").disabled=!layer;$("creator-layer-size").value=layer?Math.round(layer.scale*100):70;$("creator-delete-layer").disabled=!layer;for(const id of ["creator-duplicate-layer","creator-layer-up","creator-layer-down","creator-align-h","creator-align-v"])$(id).disabled=!layer;$("creator-layer-color").disabled=!layer||layer.type==="image";$("creator-layer-font").disabled=!layer||layer.type!=="text";$("creator-layer-text-size").disabled=!layer||layer.type!=="text";$("creator-image-fit").disabled=!layer||layer.type!=="image";$("creator-layer-color").value=layer?.color||"#ffffff";$("creator-layer-font").value=layer?.font||"system";$("creator-layer-text-size").value=layer?.size||64;$("creator-image-fit").value=layer?.fit||"contain";}
  function addLayer(layer){const item={...layer,id:"layer-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,7)};delete item.image;layers.push(item);selectedLayer=item.id;if(item.type==="image"&&item.dataUrl)loadImage(item.dataUrl).then(img=>{imageCache.set(item.id,img);render();});pushHistory();render();renderLayerList();}
  function drawLayers(){for(const layer of layers){ctx.save();if(layer.type==="image"&&imageCache.has(layer.id)){const img=imageCache.get(layer.id),dw=layer.w*layer.scale,dh=layer.h*layer.scale;if(layer.fit==="cover"){const target=dw/dh,source=img.width/img.height;let sx=0,sy=0,sw=img.width,sh=img.height;if(source>target){sw=img.height*target;sx=(img.width-sw)/2;}else{sh=img.width/target;sy=(img.height-sh)/2;}ctx.drawImage(img,sx,sy,sw,sh,layer.x,layer.y,dw,dh);}else if(layer.fit==="contain"){const ratio=Math.min(dw/img.width,dh/img.height),rw=img.width*ratio,rh=img.height*ratio;ctx.drawImage(img,layer.x+(dw-rw)/2,layer.y+(dh-rh)/2,rw,rh);}else ctx.drawImage(img,layer.x,layer.y,dw,dh);}else if(layer.type==="text"){ctx.fillStyle=layer.color;ctx.font=(layer.weight||800)+" "+Math.max(18,layer.size*layer.scale)+"px "+fontFamily(layer.font||"system");ctx.textBaseline="top";ctx.fillText(layer.text,layer.x,layer.y,layer.w*layer.scale);}else if(layer.type==="rect"||layer.type==="circle"){ctx.fillStyle=layer.color;if(layer.type==="rect")ctx.fillRect(layer.x,layer.y,layer.w*layer.scale,layer.h*layer.scale);else{ctx.beginPath();ctx.arc(layer.x+layer.w*layer.scale/2,layer.y+layer.h*layer.scale/2,Math.min(layer.w,layer.h)*layer.scale/2,0,Math.PI*2);ctx.fill();}}ctx.restore();}}
  function layerHit(layer,x,y){const b=layerBounds(layer),w=b.w*layer.scale,h=b.h*layer.scale;return x>=b.x&&x<=b.x+w&&y>=b.y&&y<=b.y+h;}
  function canvasPoint(event){const r=canvas.getBoundingClientRect();return {x:(event.clientX-r.left)*canvas.width/r.width,y:(event.clientY-r.top)*canvas.height/r.height};}
  function loadImage(dataUrl){return new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=reject;img.src=dataUrl;});}
  const defaults = {
    announcement: ["A little idea can go a long way.", "Share what matters. Make it clear, useful and memorable."],
    quote: ["Make room for good ideas.", "Small steps, thoughtful work and steady progress."],
    promotion: ["Something good is coming.", "Discover what we have created for you. Get in touch to learn more."],
    education: ["One useful idea.", "Keep it simple: understand the basics, practise consistently and build from there."]
  };
  const value = (id) => $(id).value;
  const state = () => ({
    format:value("creator-format"), template:value("creator-template"), title:value("creator-title"),
    subtitle:value("creator-subtitle"), footer:value("creator-footer"), background:value("creator-background"),
    accent:value("creator-accent"), text:value("creator-text"), font:value("creator-font")
  });
  const fontFamily = (kind) => kind === "serif" ? 'Georgia, "Times New Roman", serif' : kind === "rounded" ? '"Trebuchet MS", Arial, sans-serif' : 'system-ui, -apple-system, "Segoe UI", sans-serif';
  function wrapLines(text, maxWidth, font) {
    ctx.font = font;
    const words = String(text || "").trim().split(/\s+/);
    const lines = []; let line = "";
    for (const word of words) {
      const test = line ? line + " " + word : word;
      if (line && ctx.measureText(test).width > maxWidth) { lines.push(line); line = word; }
      else line = test;
    }
    if (line) lines.push(line);
    return lines;
  }
  function drawText(text, x, y, maxWidth, font, color, lineHeight, maxLines) {
    const lines = wrapLines(text, maxWidth, font).slice(0, maxLines || 8);
    ctx.font = font; ctx.fillStyle = color; ctx.textBaseline = "top";
    lines.forEach((line, i) => ctx.fillText(line, x, y + i * lineHeight, maxWidth));
    return lines.length * lineHeight;
  }
  function render() {
    const s = state(), [w,h] = formats[s.format];
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    $("creator-dimensions").textContent = w.toLocaleString() + " × " + h.toLocaleString() + " px";
    ctx.fillStyle = s.background; ctx.fillRect(0,0,w,h);
    const margin = w * .095, short = Math.min(w,h);
    ctx.fillStyle = s.accent;
    ctx.beginPath(); ctx.arc(w - margin * .25, margin * .1, short * .22, 0, Math.PI*2); ctx.fill();
    ctx.globalAlpha = .12; ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.arc(w - margin * .25, margin * .1, short * .16, 0, Math.PI*2); ctx.fill(); ctx.globalAlpha = 1;
    ctx.fillStyle = s.accent; ctx.fillRect(margin, margin * 1.12, short * .12, Math.max(7,short*.012));
    const isPortrait = h > w * 1.25;
    const titleSize = Math.round(Math.min(w * .085, h * (isPortrait ? .052 : .105)));
    const subSize = Math.round(titleSize * .34);
    let y = isPortrait ? h * .34 : h * .36;
    if (s.template === "quote") {
      ctx.fillStyle = s.accent; ctx.font = "900 " + Math.round(titleSize*2.3) + "px " + fontFamily(s.font); ctx.textBaseline="top"; ctx.fillText("“",margin,y-titleSize*1.8);
      y += titleSize*.45;
    }
    const titleHeight = drawText(s.title,margin,y,w-margin*2,"800 "+titleSize+"px "+fontFamily(s.font),s.text,Math.round(titleSize*1.18),4);
    drawText(s.subtitle,margin,y+titleHeight+titleSize*.55,w-margin*2,"500 "+subSize+"px "+fontFamily(s.font),s.text,Math.round(subSize*1.5),6);
    ctx.fillStyle = s.accent; ctx.fillRect(margin,h-margin*1.08,w-margin*2,Math.max(2,short*.003));
    if (s.footer.trim()) drawText(s.footer,margin,h-margin*.83,w-margin*2,"700 "+Math.round(short*.022)+"px "+fontFamily(s.font),s.text,Math.round(short*.03),1);
    ctx.fillStyle = s.text; ctx.globalAlpha=.48; ctx.font="700 "+Math.round(short*.012)+"px "+fontFamily(s.font);ctx.textBaseline="bottom";ctx.fillText(s.template.toUpperCase()+" · CREATOR STUDIO",margin,h-margin*.35);ctx.globalAlpha=1;
    drawLayers();
    const selected=layers.find(x=>x.id===selectedLayer);
    if(selected&&!suppressSelection){ctx.save();ctx.strokeStyle="#a99cff";ctx.lineWidth=Math.max(2,w/540);ctx.setLineDash([10,7]);ctx.strokeRect(selected.x,selected.y,selected.w*selected.scale,selected.h*selected.scale);ctx.setLineDash([]);const hs=14*w/1080;ctx.fillStyle="#a99cff";ctx.fillRect(selected.x+selected.w*selected.scale-hs/2,selected.y+selected.h*selected.scale-hs/2,hs,hs);ctx.restore();}
    document.querySelectorAll("[data-format]").forEach(button=>{const active=button.dataset.format===s.format;button.classList.toggle("is-active",active);button.setAttribute("aria-pressed",String(active));});
    document.querySelectorAll("[data-template]").forEach(button=>{const active=button.dataset.template===s.template;button.classList.toggle("is-active",active);button.setAttribute("aria-pressed",String(active));});
  }
  function downloadBlob(blob, name) { const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000); }
  function readProjects() { try { const x=JSON.parse(localStorage.getItem(STORAGE_KEY)||"[]"); return Array.isArray(x)?x:[]; } catch { return []; } }
  function safeName(s) { return (s||"creator-design").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,45)||"creator-design"; }
  function renderLibrary() {
    const list=$("creator-project-list"), projects=readProjects(); list.replaceChildren();
    if (!projects.length) { const p=document.createElement("p");p.className="creator-empty";p.textContent="No saved projects yet. Create a design and choose Save project.";list.append(p);return; }
    projects.forEach((p) => {
      const card=document.createElement("article");card.className="creator-project-card";
      const title=document.createElement("strong");title.textContent=p.name;
      const meta=document.createElement("small");meta.textContent=new Date(p.savedAt).toLocaleString()+" · "+(p.data.format||"square");
      const load=document.createElement("button");load.type="button";load.className="button secondary";load.textContent="Open project";load.addEventListener("click",()=>{applyState(p.data);$("creator-design-status").textContent="Project opened locally.";});
      const remove=document.createElement("button");remove.type="button";remove.className="button secondary";remove.textContent="Delete";remove.addEventListener("click",()=>{localStorage.setItem(STORAGE_KEY,JSON.stringify(readProjects().filter(x=>x.id!==p.id)));renderLibrary();});
      card.append(title,meta,load,remove);list.append(card);
    });
  }
  async function applyState(s) { layers=Array.isArray(s.layers)?s.layers:[];imageCache.clear();await Promise.all(layers.filter(x=>x.type==="image"&&x.dataUrl).map(async x=>{try{imageCache.set(x.id,await loadImage(x.dataUrl));}catch{}}));selectedLayer=layers.at(-1)?.id||null;history=[];historyIndex=-1;pushHistory();renderLayerList();for(const [key,id] of Object.entries({format:"creator-format",template:"creator-template",title:"creator-title",subtitle:"creator-subtitle",footer:"creator-footer",background:"creator-background",accent:"creator-accent",text:"creator-text",font:"creator-font"})) if(s[key]!==undefined) $(id).value=s[key];render(); }
  function openEditorDialog(title,label,initial,confirmText,onConfirm){$("creator-dialog-title").textContent=title;$("creator-dialog-label").textContent=label;$("creator-dialog-value").value=initial;$("creator-dialog-confirm").textContent=confirmText;$("creator-editor-dialog").showModal();$("creator-dialog-value").focus();$("creator-dialog-value").select();$("creator-editor-form").onsubmit=e=>{e.preventDefault();const v=$("creator-dialog-value").value.trim();$("creator-editor-dialog").close();if(v)onConfirm(v);};$("creator-dialog-cancel").onclick=()=>$("creator-editor-dialog").close();$("creator-dialog-close").onclick=()=>$("creator-editor-dialog").close();}
  function saveProject(name) {const projects=readProjects(),data={...state(),layers:layers.map(({image,...x})=>x)},entry={id:Date.now().toString(36),name:name.trim().slice(0,70)||"Untitled design",savedAt:new Date().toISOString(),data};projects.unshift(entry);try{localStorage.setItem(STORAGE_KEY,JSON.stringify(projects.slice(0,50)));$("creator-design-status").textContent="Project saved in this browser.";renderLibrary();}catch{$("creator-design-status").textContent="Could not save: browser storage is full or this project is too large. Export a PNG and remove unused projects or images.";}}
  function makeBrief() {
    const topic=value("creator-topic").trim(), audience=value("creator-audience").trim()||"your intended audience", channel=value("creator-channel");
    if(!topic){$("creator-topic").focus();$("creator-brief").textContent="Please enter a topic first.";return;}
    const label={social:"Social media post",carousel:"Carousel outline",video:"Short video script",blog:"Blog outline",email:"Promotional email"}[channel];
    const blocks={
      social:["Opening hook: What would make "+audience+" pause?","Core message: Explain "+topic+" in one clear sentence.","Useful detail: Add one example, benefit or proof point.","Call to action: Tell the reader what to do next."],
      carousel:["Slide 1 — Hook: Introduce "+topic+".","Slide 2 — Context: Explain why it matters to "+audience+".","Slide 3 — Key point: Share the most useful insight.","Slide 4 — Example: Make the idea concrete.","Slide 5 — Takeaway: Summarise the value.","Final slide — CTA: Invite a question, save or next step."],
      video:["0–3 sec — Hook: State the problem or surprising point.","3–10 sec — Context: Why "+topic+" matters to "+audience+".","10–25 sec — Main message: Explain one to three useful points.","25–35 sec — Proof/example: Show a practical illustration.","Closing — CTA: Give one clear next action."],
      blog:["Working title: A practical guide to "+topic,"Introduction: State the reader's problem and the outcome.","Section 1: Explain the context and basics.","Section 2: Cover three practical points or steps.","Section 3: Include examples, pitfalls and recommendations.","Conclusion: Summarise and provide a next step."],
      email:["Subject: A useful update about "+topic,"Opening: Address "+audience+" and establish relevance.","Main message: Explain the offer, insight or announcement.","Supporting detail: Include proof, dates or conditions where applicable.","Call to action: Make the next step specific.","Sign-off: Add your name or brand."]
    };
    const brief=label+"\nTopic: "+topic+"\nAudience: "+audience+"\n\n"+blocks[channel].map((x,i)=>(i+1)+". "+x).join("\n")+"\n\nBefore publishing: verify all claims, dates, prices and links; adjust the tone to your brand.";
    $("creator-brief").textContent=brief;$("creator-copy-brief").disabled=false;$("creator-use-brief").disabled=false;
  }
  const CAROUSEL_KEY="eus.creatorStudio.carousel.v1",carouselCanvas=$("creator-carousel-canvas"),carouselCtx=carouselCanvas.getContext("2d");
  let carouselSlides=[] ,carouselIndex=0;
  function readCarousel(){try{const data=JSON.parse(localStorage.getItem(CAROUSEL_KEY)||"null");return Array.isArray(data)&&data.length?data.slice(0,10):[{title:"Start with one clear idea",body:"A useful carousel makes one point at a time. Keep each slide focused, readable and easy to remember."},{title:"Explain why it matters",body:"Give your audience the context they need. Use a practical example rather than a long explanation."},{title:"Finish with a next step",body:"Summarise the takeaway and invite the reader to save, share or take action."}];}catch{return [{title:"Start with one clear idea",body:"Keep each slide focused and easy to remember."}];}}
  function saveCarousel(){try{localStorage.setItem(CAROUSEL_KEY,JSON.stringify(carouselSlides));$("creator-carousel-status").textContent="Carousel saved locally in this browser.";}catch{$("creator-carousel-status").textContent="Could not save carousel. Browser storage may be full.";}}
  function drawCarousel(){const slide=carouselSlides[carouselIndex]||{title:"",body:""},w=carouselCanvas.width,h=carouselCanvas.height;let brand={};try{brand=JSON.parse(localStorage.getItem(BRAND_KEY)||"{}")||{};}catch{}const bg=brand.secondary||"#e6f3ed",accent=brand.primary||"#176b62",ink="#172c3d";carouselCtx.fillStyle=bg;carouselCtx.fillRect(0,0,w,h);carouselCtx.fillStyle=accent;carouselCtx.beginPath();carouselCtx.arc(w*.91,h*.08,w*.19,0,Math.PI*2);carouselCtx.fill();carouselCtx.globalAlpha=.12;carouselCtx.fillStyle="#fff";carouselCtx.beginPath();carouselCtx.arc(w*.91,h*.08,w*.14,0,Math.PI*2);carouselCtx.fill();carouselCtx.globalAlpha=1;carouselCtx.fillStyle=accent;carouselCtx.fillRect(100,118,130,12);carouselCtx.fillStyle=ink;carouselCtx.font="700 25px system-ui";carouselCtx.fillText("INSIGHT  /  "+String(carouselIndex+1).padStart(2,"0"),100,205);const lines=[];carouselCtx.font="800 72px system-ui";let line="";for(const word of String(slide.title||"").split(/\s+/)){const next=line?line+" "+word:word;if(line&&carouselCtx.measureText(next).width>880){lines.push(line);line=word;}else line=next;}if(line)lines.push(line);lines.slice(0,4).forEach((x,i)=>carouselCtx.fillText(x,100,340+i*88));const bodyLines=[];carouselCtx.font="400 38px system-ui";line="";for(const word of String(slide.body||"").split(/\s+/)){const next=line?line+" "+word:word;if(line&&carouselCtx.measureText(next).width>880){bodyLines.push(line);line=word;}else line=next;}if(line)bodyLines.push(line);bodyLines.slice(0,4).forEach((x,i)=>carouselCtx.fillText(x,100,700+i*50));carouselCtx.fillStyle=accent;carouselCtx.fillRect(100,950,880,5);carouselCtx.fillStyle=ink;carouselCtx.font="700 22px system-ui";carouselCtx.fillText((brand.name||"YOUR BRAND").toUpperCase(),100,1000);carouselCtx.font="500 18px system-ui";carouselCtx.fillText((carouselIndex+1)+" / "+carouselSlides.length,900,1000);}
  function renderCarousel(){const slide=carouselSlides[carouselIndex];$("creator-carousel-title").value=slide.title||"";$("creator-carousel-body").value=slide.body||"";$("creator-carousel-indicator").textContent="Slide "+(carouselIndex+1)+" of "+carouselSlides.length;$("creator-carousel-delete").disabled=carouselSlides.length<=1;$("creator-carousel-prev").disabled=carouselIndex===0;$("creator-carousel-next").disabled=carouselIndex===carouselSlides.length-1;drawCarousel();}
  function commitCarouselEdit(){carouselSlides[carouselIndex]={title:value("creator-carousel-title"),body:value("creator-carousel-body")};drawCarousel();saveCarousel();}
  carouselSlides=readCarousel();
  $("creator-carousel-title").addEventListener("input",commitCarouselEdit);$("creator-carousel-body").addEventListener("input",commitCarouselEdit);
  $("creator-carousel-add").addEventListener("click",()=>{if(carouselSlides.length>=10){$("creator-carousel-status").textContent="A carousel can contain up to 10 slides.";return;}carouselSlides.splice(carouselIndex+1,0,{title:"New slide",body:"Add one useful point for your audience."});carouselIndex++;renderCarousel();saveCarousel();});
  $("creator-carousel-delete").addEventListener("click",()=>{if(carouselSlides.length<=1)return;carouselSlides.splice(carouselIndex,1);carouselIndex=Math.min(carouselIndex,carouselSlides.length-1);renderCarousel();saveCarousel();});
  $("creator-carousel-prev").addEventListener("click",()=>{carouselIndex=Math.max(0,carouselIndex-1);renderCarousel();});
  $("creator-carousel-next").addEventListener("click",()=>{carouselIndex=Math.min(carouselSlides.length-1,carouselIndex+1);renderCarousel();});
  $("creator-carousel-export").addEventListener("click",()=>carouselCanvas.toBlob(blob=>{if(blob){downloadBlob(blob,"carousel-slide-"+String(carouselIndex+1).padStart(2,"0")+".png");$("creator-carousel-status").textContent="Slide "+(carouselIndex+1)+" exported as PNG.";}else $("creator-carousel-status").textContent="Could not export this slide."; },"image/png"));
  const PLAN_KEY="eus.creatorStudio.planner.v1";
  function readPlan(){try{const data=JSON.parse(localStorage.getItem(PLAN_KEY)||"[]");return Array.isArray(data)?data:[];}catch{return [];}}
  function renderPlan(){const root=$("creator-plan-list"),items=readPlan().sort((a,b)=>a.date.localeCompare(b.date));root.replaceChildren();if(!items.length){const p=document.createElement("p");p.className="creator-empty";p.textContent="No planned content yet.";root.append(p);return;}items.forEach(item=>{const card=document.createElement("article");card.className="creator-plan-card";const top=document.createElement("div");top.className="creator-plan-card-head";const title=document.createElement("strong");title.textContent=item.title||"Untitled content";const date=document.createElement("time");date.dateTime=item.date;date.textContent=item.date+" · "+item.channel;top.append(title,date);const status=document.createElement("select");status.setAttribute("aria-label","Status for "+(item.title||"content"));["Idea","Drafting","Ready","Published"].forEach(s=>{const o=document.createElement("option");o.textContent=s;o.selected=s===item.status;status.append(o);});status.addEventListener("change",()=>{const all=readPlan(),target=all.find(x=>x.id===item.id);if(target){target.status=status.value;localStorage.setItem(PLAN_KEY,JSON.stringify(all));renderPlan();}});const del=document.createElement("button");del.type="button";del.className="button secondary";del.textContent="Remove";del.addEventListener("click",()=>{localStorage.setItem(PLAN_KEY,JSON.stringify(readPlan().filter(x=>x.id!==item.id)));renderPlan();});const footer=document.createElement("div");footer.className="creator-plan-card-foot";footer.append(status,del);card.append(top,footer);root.append(card);});}
  function updateDraftCount(){const draft=value("creator-draft-text"),words=draft.trim()?draft.trim().split(/\s+/).length:0;$("creator-draft-count").textContent=words+" words · "+draft.length+" characters";const active=Boolean(draft.trim());$("creator-copy-draft").disabled=!active;$("creator-export-draft").disabled=!active;}
  $("creator-use-brief").addEventListener("click",()=>{$("creator-draft-text").value=$("creator-brief").textContent;$("creator-draft-title").value=value("creator-topic").trim()||"Content draft";updateDraftCount();$("creator-draft-status").textContent="Brief copied into the writing desk. Edit it into your own final copy.";});
  $("creator-draft-text").addEventListener("input",updateDraftCount);
  $("creator-copy-draft").addEventListener("click",async()=>{try{await navigator.clipboard.writeText(value("creator-draft-text"));$("creator-draft-status").textContent="Draft copied to clipboard.";}catch{$("creator-draft-status").textContent="Clipboard access is unavailable in this browser."; }});
  $("creator-export-draft").addEventListener("click",()=>{const content=(value("creator-draft-title").trim()?value("creator-draft-title").trim()+"\n\n":"")+value("creator-draft-text");downloadBlob(new Blob([content],{type:"text/plain;charset=utf-8"}),safeName(value("creator-draft-title")||"content-draft")+".txt");$("creator-draft-status").textContent="Text draft exported." ;});
  $("creator-plan-date").value=new Date().toISOString().slice(0,10);
  $("creator-plan-add").addEventListener("click",()=>{const title=value("creator-draft-title").trim()||value("creator-topic").trim();if(!title){$("creator-plan-message").textContent="Add a draft title or topic before planning.";return;}const items=readPlan();items.push({id:"plan-"+Date.now().toString(36),title,date:value("creator-plan-date"),channel:value("creator-plan-channel"),status:value("creator-plan-status")});try{localStorage.setItem(PLAN_KEY,JSON.stringify(items));renderPlan();$("creator-plan-message").textContent="Added to your local content planner.";}catch{$("creator-plan-message").textContent="Could not save planner entry. Browser storage may be full."; }});
  ["creator-format","creator-template","creator-title","creator-subtitle","creator-footer","creator-background","creator-accent","creator-text","creator-font"].forEach(id=>$(id).addEventListener("input",render));
  document.querySelectorAll("[data-format]").forEach(button=>button.addEventListener("click",()=>{$("creator-format").value=button.dataset.format;render();}));
  document.querySelectorAll("[data-template]").forEach(button=>button.addEventListener("click",()=>{const key=button.dataset.template; $("creator-template").value=key;const d=defaults[key];$("creator-title").value=d[0];$("creator-subtitle").value=d[1];render();}));
  $("creator-template").addEventListener("change",()=>{const d=defaults[value("creator-template")];$("creator-title").value=d[0];$("creator-subtitle").value=d[1];render();});
  $("creator-export").addEventListener("click",()=>{suppressSelection=true;render();canvas.toBlob(blob=>{if(blob){downloadBlob(blob,safeName(value("creator-title"))+".png");$("creator-design-status").textContent="PNG exported. Check your downloads.";}else $("creator-design-status").textContent="PNG export failed in this browser.";suppressSelection=false;render();},"image/png");});
  $("creator-save").addEventListener("click",()=>openEditorDialog("Save project","Project name",value("creator-title").trim().slice(0,55)||"My design","Save project",saveProject));
  $("creator-image-upload").addEventListener("change",async e=>{const file=e.target.files?.[0];if(!file)return;if(!file.type.startsWith("image/")){$("creator-design-status").textContent="Please choose an image file.";return;}if(file.size>20*1024*1024){$("creator-design-status").textContent="Image exceeds the 20 MB source limit.";e.target.value="";return;}try{const source=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file);});const img=await loadImage(source);const ratio=Math.min(2400/img.width,2400/img.height,1),w=Math.round(img.width*ratio),h=Math.round(img.height*ratio),off=document.createElement("canvas");off.width=w;off.height=h;off.getContext("2d").drawImage(img,0,0,w,h);const data=await new Promise(resolve=>off.toBlob(blob=>{if(!blob)return resolve(source);const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.readAsDataURL(blob);},"image/webp",.84));if(data.length>4*1024*1024)throw new Error("Optimised image is still too large. Try a smaller image.");const optimised=await loadImage(data),max=Math.min(canvas.width,canvas.height)*.62,fit=Math.min(max/optimised.width,max/optimised.height,1);addLayer({type:"image",name:file.name.slice(0,35),dataUrl:data,x:(canvas.width-optimised.width*fit)/2,y:(canvas.height-optimised.height*fit)/2,w:optimised.width*fit,h:optimised.height*fit,scale:1,fit:"contain"});$("creator-design-status").textContent="Image optimised and added. Images are stored locally only when you save the project.";}catch(err){$("creator-design-status").textContent="Could not add image: "+err.message;}e.target.value="";});
  $("creator-add-text").addEventListener("click",()=>openEditorDialog("Add text layer","Text to display","Your message","Add text",text=>addLayer({type:"text",name:text.slice(0,28),text:text.slice(0,120),x:canvas.width*.12,y:canvas.height*.16,w:Math.min(canvas.width*.72,Math.max(180,text.length*24)),h:90,scale:1,size:64,color:value("creator-text"),font:value("creator-font"),weight:800})));
  $("creator-add-shape").addEventListener("click",()=>addLayer({type:"rect",name:"Accent shape",x:canvas.width*.15,y:canvas.height*.18,w:canvas.width*.28,h:canvas.height*.16,scale:1,color:value("creator-accent")}));
  $("creator-delete-layer").addEventListener("click",()=>{layers=layers.filter(x=>x.id!==selectedLayer);selectedLayer=layers.at(-1)?.id||null;pushHistory();render();renderLayerList();});
  $("creator-duplicate-layer").addEventListener("click",()=>{const layer=layers.find(x=>x.id===selectedLayer);if(!layer)return;const copy={...layer,id:undefined,name:(layer.name||layer.type)+" copy",x:Math.min(canvas.width-layer.w*layer.scale,layer.x+24),y:Math.min(canvas.height-layer.h*layer.scale,layer.y+24)};addLayer(copy);});
  function moveLayer(direction){const index=layers.findIndex(x=>x.id===selectedLayer);if(index<0)return;const next=index+direction;if(next<0||next>=layers.length)return;[layers[index],layers[next]]=[layers[next],layers[index]];pushHistory();render();renderLayerList();}
  $("creator-layer-up").addEventListener("click",()=>moveLayer(1));$("creator-layer-down").addEventListener("click",()=>moveLayer(-1));
  $("creator-align-h").addEventListener("click",()=>{const layer=layers.find(x=>x.id===selectedLayer);if(!layer)return;layer.x=(canvas.width-layer.w*layer.scale)/2;pushHistory();render();renderLayerList();});
  $("creator-align-v").addEventListener("click",()=>{const layer=layers.find(x=>x.id===selectedLayer);if(!layer)return;layer.y=(canvas.height-layer.h*layer.scale)/2;pushHistory();render();renderLayerList();});
  $("creator-layer-color").addEventListener("input",e=>{const layer=layers.find(x=>x.id===selectedLayer);if(!layer||layer.type==="image")return;layer.color=e.target.value;render();});
  $("creator-layer-color").addEventListener("change",()=>{pushHistory();renderLayerList();});
  $("creator-layer-font").addEventListener("change",e=>{const layer=layers.find(x=>x.id===selectedLayer);if(!layer||layer.type!=="text")return;layer.font=e.target.value;pushHistory();render();renderLayerList();});
  $("creator-layer-text-size").addEventListener("input",e=>{const layer=layers.find(x=>x.id===selectedLayer);if(!layer||layer.type!=="text")return;layer.size=Number(e.target.value);render();});
  $("creator-layer-text-size").addEventListener("change",()=>{pushHistory();renderLayerList();});
  $("creator-image-fit").addEventListener("change",e=>{const layer=layers.find(x=>x.id===selectedLayer);if(!layer||layer.type!=="image")return;layer.fit=e.target.value;pushHistory();render();renderLayerList();});
  $("creator-layer-size").addEventListener("input",e=>{const layer=layers.find(x=>x.id===selectedLayer);if(!layer)return;layer.scale=Number(e.target.value)/100;render();});
  $("creator-layer-size").addEventListener("change",()=>{pushHistory();renderLayerList();});
  $("creator-undo").addEventListener("click",()=>restoreHistory(historyIndex-1));
  $("creator-redo").addEventListener("click",()=>restoreHistory(historyIndex+1));
  canvas.addEventListener("pointerdown",e=>{
    const p=canvasPoint(e);
    const selected=layers.find(x=>x.id===selectedLayer);
    const hitLayer=selected||[...layers].reverse().find(x=>layerHit(x,p.x,p.y));
    if(hitLayer){
      const hx=hitLayer.x+hitLayer.w*hitLayer.scale,hy=hitLayer.y+hitLayer.h*hitLayer.scale;
      const hitRadius=Math.max(64,canvas.width*.06);
      if(p.x>=hx-hitRadius&&p.x<=hx+hitRadius&&p.y>=hy-hitRadius&&p.y<=hy+hitRadius){
        selectedLayer=hitLayer.id;
        drag={mode:"resize",id:hitLayer.id,originScale:hitLayer.scale,originDistance:Math.hypot(p.x-hitLayer.x,p.y-hitLayer.y),originX:hitLayer.x,originY:hitLayer.y};
        canvas.setPointerCapture(e.pointerId);renderLayerList();return;
      }
    }
    const layer=[...layers].reverse().find(x=>layerHit(x,p.x,p.y));
    if(!layer){selectedLayer=null;render();renderLayerList();return;}
    selectedLayer=layer.id;drag={mode:"move",id:layer.id,x:p.x,y:p.y,originX:layer.x,originY:layer.y};
    canvas.setPointerCapture(e.pointerId);render();renderLayerList();
  });
  canvas.addEventListener("pointermove",e=>{
    if(!drag)return;
    const p=canvasPoint(e),layer=layers.find(x=>x.id===drag.id);if(!layer)return;
    if(drag.mode==="resize"){
      const distance=Math.hypot(p.x-drag.originX,p.y-drag.originY);
      layer.scale=Math.max(.1,Math.min(3,drag.originScale*distance/Math.max(1,drag.originDistance)));
    }else{
      layer.x=Math.max(0,Math.min(canvas.width-layer.w*layer.scale,drag.originX+p.x-drag.x));
      layer.y=Math.max(0,Math.min(canvas.height-layer.h*layer.scale,drag.originY+p.y-drag.y));
    }
    render();
  });
  canvas.addEventListener("pointerup",()=>{if(drag){drag=null;pushHistory();renderLayerList();}});
  canvas.addEventListener("pointercancel",()=>{drag=null;});
  $("creator-outline").addEventListener("click",makeBrief);
  $("creator-copy-brief").addEventListener("click",async()=>{try{await navigator.clipboard.writeText($("creator-brief").textContent);$("creator-copy-brief").textContent="Copied";setTimeout(()=>$("creator-copy-brief").textContent="Copy brief",1200);}catch{$("creator-brief").focus();}});
  $("brand-save").addEventListener("click",()=>{const brand={name:value("brand-name"),tagline:value("brand-tagline"),primary:value("brand-primary"),secondary:value("brand-secondary"),website:value("brand-website")};try{localStorage.setItem(BRAND_KEY,JSON.stringify(brand));$("brand-status").textContent="Brand kit saved locally."; }catch{$("brand-status").textContent="Could not save brand kit in browser storage."; }});
  $("brand-apply").addEventListener("click",()=>{$("creator-accent").value=value("brand-primary");$("creator-background").value=value("brand-secondary");render();$("brand-status").textContent="Brand colours applied to the current design.";});
  $("creator-backup").addEventListener("click",()=>downloadBlob(new Blob([JSON.stringify({version:1,projects:readProjects(),brand:(()=>{try{return JSON.parse(localStorage.getItem(BRAND_KEY)||"null");}catch{return null;}})()},null,2)],{type:"application/json"}),"creator-studio-backup.json"));
  $("creator-restore-file").addEventListener("change",async(e)=>{const file=e.target.files&&e.target.files[0];if(!file)return;try{if(file.size>25*1024*1024)throw new Error("Backup exceeds the 25 MB safety limit.");const data=JSON.parse(await file.text());if(data.version!==1||!Array.isArray(data.projects)||data.projects.length>50)throw new Error("This backup format is not supported.");const clean=data.projects.filter(p=>p&&typeof p.name==="string"&&p.data&&Object.hasOwn(formats,p.data.format));localStorage.setItem(STORAGE_KEY,JSON.stringify(clean));if(data.brand&&typeof data.brand==="object")localStorage.setItem(BRAND_KEY,JSON.stringify(data.brand));renderLibrary();$("creator-library-status").textContent="Backup restored in this browser."; }catch(err){$("creator-library-status").textContent="Restore failed: "+err.message;}e.target.value="";});
  let videoUrl=null,audioUrl=null,audioBuffer=null,videoRecorder=null,videoAnimation=0;
  const video=$("creator-video-preview"),videoCanvas=document.createElement("canvas");
  $("creator-video-file").addEventListener("change",e=>{const file=e.target.files?.[0];if(!file)return;if(!file.type.startsWith("video/")||file.size>300*1024*1024){$("creator-video-info").textContent="Choose a supported video file under 300 MB.";return;}if(videoUrl)URL.revokeObjectURL(videoUrl);videoUrl=URL.createObjectURL(file);video.src=videoUrl;video.onloadedmetadata=()=>{$("creator-video-start").value="0";$("creator-video-end").value=Math.min(15,video.duration).toFixed(1);$("creator-video-end").max=video.duration;$("creator-video-info").textContent=video.videoWidth+" × "+video.videoHeight+" · "+video.duration.toFixed(1)+" seconds · local file";$("creator-video-export").disabled=false;};});
  $("creator-video-export").addEventListener("click",async()=>{if(!videoUrl)return;const start=Math.max(0,Number($("creator-video-start").value)||0),end=Math.min(video.duration,Number($("creator-video-end").value)||video.duration);if(end<=start||end-start>600){$("creator-video-status").textContent="Choose a valid clip up to 10 minutes long.";return;}if(!window.MediaRecorder||!videoCanvas.captureStream){$("creator-video-status").textContent="Video export is not supported in this browser. You can still use the native video preview.";return;}const sizes={landscape:[1280,720],portrait:[720,1280],square:[1080,1080]},[w,h]=sizes[value("creator-video-format")];videoCanvas.width=w;videoCanvas.height=h;const vctx=videoCanvas.getContext("2d"),stream=videoCanvas.captureStream(30);let audioStream=null;try{audioStream=video.captureStream();audioStream.getAudioTracks().forEach(t=>stream.addTrack(t));}catch{}const mime=["video/webm;codecs=vp9,opus","video/webm;codecs=vp8,opus","video/webm"].find(x=>MediaRecorder.isTypeSupported(x));if(!mime){$("creator-video-status").textContent="This browser does not provide a supported WebM encoder.";stream.getTracks().forEach(t=>t.stop());return;}const chunks=[];try{videoRecorder=new MediaRecorder(stream,{mimeType:mime});videoRecorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};videoRecorder.onstop=()=>{const blob=new Blob(chunks,{type:mime});downloadBlob(blob,"creator-video-"+Date.now()+".webm");$("creator-video-status").textContent="WebM clip exported ("+(blob.size/1024/1024).toFixed(1)+" MB).";stream.getTracks().forEach(t=>t.stop());audioStream?.getTracks().forEach(t=>t.stop());};if(Math.abs(video.currentTime-start)>.02)await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(new Error("Video seek timed out.")),5000);video.addEventListener("seeked",()=>{clearTimeout(timer);resolve();},{once:true});video.currentTime=start;});const draw=()=>{if(video.paused&&video.currentTime<end)return;vctx.fillStyle="#000";vctx.fillRect(0,0,w,h);const fit=value("creator-video-fit"),scale=fit==="cover"?Math.max(w/video.videoWidth,h/video.videoHeight):Math.min(w/video.videoWidth,h/video.videoHeight),dw=video.videoWidth*scale,dh=video.videoHeight*scale;vctx.drawImage(video,(w-dw)/2,(h-dh)/2,dw,dh);if(video.currentTime>=end){video.pause();if(videoRecorder?.state!=="inactive")videoRecorder.stop();cancelAnimationFrame(videoAnimation);return;}videoAnimation=requestAnimationFrame(draw);};videoRecorder.start(500);await video.play();draw();$("creator-video-status").textContent="Recording the selected segment in your browser. Keep this tab open until export finishes.";}catch(err){if(videoRecorder?.state!=="inactive")videoRecorder.stop();$("creator-video-status").textContent="Video export could not start: "+err.message;}});
  function drawWaveform(buffer){const c=$("creator-audio-waveform"),g=c.getContext("2d"),data=buffer.getChannelData(0),step=Math.max(1,Math.floor(data.length/c.width));g.clearRect(0,0,c.width,c.height);g.fillStyle="#0f141c";g.fillRect(0,0,c.width,c.height);g.strokeStyle="#a99cff";g.lineWidth=1;g.beginPath();for(let x=0;x<c.width;x++){let peak=0;for(let j=0;j<step;j++)peak=Math.max(peak,Math.abs(data[x*step+j]||0));const y=peak*(c.height*.43);g.moveTo(x,c.height/2-y);g.lineTo(x,c.height/2+y);}g.stroke();}
  $("creator-audio-file").addEventListener("change",async e=>{const file=e.target.files?.[0];if(!file)return;if(!file.type.startsWith("audio/")||file.size>50*1024*1024){$("creator-audio-info").textContent="Choose a supported audio file under 50 MB.";return;}try{if(audioUrl)URL.revokeObjectURL(audioUrl);audioUrl=URL.createObjectURL(file);$("creator-audio-preview").src=audioUrl;const AudioCtx=window.AudioContext||window.webkitAudioContext;if(!AudioCtx)throw new Error("Web Audio is not supported.");const ac=new AudioCtx(),buffer=await ac.decodeAudioData(await file.arrayBuffer());await ac.close();if(buffer.duration>900)throw new Error("Audio longer than 15 minutes is not supported in this editor.");audioBuffer=buffer;$("creator-audio-start").value="0";$("creator-audio-end").value=buffer.duration.toFixed(1);$("creator-audio-end").max=buffer.duration;drawWaveform(buffer);$("creator-audio-info").textContent=file.name+" · "+buffer.duration.toFixed(1)+" seconds · "+buffer.numberOfChannels+" channel(s)";$("creator-audio-export").disabled=false;}catch(err){audioBuffer=null;$("creator-audio-export").disabled=true;$("creator-audio-info").textContent="Could not decode audio: "+err.message;}});
  function wavBlob(buffer,start,end,fadeIn,fadeOut){const rate=buffer.sampleRate,from=Math.floor(start*rate),to=Math.floor(end*rate),length=Math.max(1,to-from),channels=buffer.numberOfChannels,bytes=44+length*channels*2,array=new ArrayBuffer(bytes),view=new DataView(array);const write=(offset,str)=>{for(let i=0;i<str.length;i++)view.setUint8(offset+i,str.charCodeAt(i));};write(0,"RIFF");view.setUint32(4,bytes-8,true);write(8,"WAVE");write(12,"fmt ");view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,channels,true);view.setUint32(24,rate,true);view.setUint32(28,rate*channels*2,true);view.setUint16(32,channels*2,true);view.setUint16(34,16,true);write(36,"data");view.setUint32(40,length*channels*2,true);const fadeInSamples=fadeIn*rate,fadeOutSamples=fadeOut*rate;let offset=44;for(let i=0;i<length;i++){let gain=1;if(fadeInSamples>0&&i<fadeInSamples)gain=Math.min(gain,i/fadeInSamples);if(fadeOutSamples>0&&i>length-fadeOutSamples)gain=Math.min(gain,Math.max(0,(length-i)/fadeOutSamples));for(let ch=0;ch<channels;ch++){const sample=Math.max(-1,Math.min(1,buffer.getChannelData(ch)[from+i]*gain));view.setInt16(offset,sample<0?sample*32768:sample*32767,true);offset+=2;}}return new Blob([array],{type:"audio/wav"});}
  $("creator-audio-export").addEventListener("click",()=>{if(!audioBuffer)return;const start=Math.max(0,Number(value("creator-audio-start"))||0),end=Math.min(audioBuffer.duration,Number(value("creator-audio-end"))||audioBuffer.duration),fadeIn=Math.max(0,Math.min(10,Number(value("creator-audio-fade-in"))||0)),fadeOut=Math.max(0,Math.min(10,Number(value("creator-audio-fade-out"))||0));if(end<=start||end-start>900){$("creator-audio-status").textContent="Choose a valid audio segment up to 15 minutes.";return;}const blob=wavBlob(audioBuffer,start,end,fadeIn,fadeOut);downloadBlob(blob,"creator-audio-trimmed.wav");$("creator-audio-status").textContent="WAV exported ("+(blob.size/1024/1024).toFixed(1)+" MB).";});
  window.addEventListener("beforeunload",()=>{if(videoUrl)URL.revokeObjectURL(videoUrl);if(audioUrl)URL.revokeObjectURL(audioUrl);cancelAnimationFrame(videoAnimation);});
  try{const brand=JSON.parse(localStorage.getItem(BRAND_KEY)||"null");if(brand){$("brand-name").value=brand.name||"";$("brand-tagline").value=brand.tagline||"";$("brand-primary").value=brand.primary||"#176b62";$("brand-secondary").value=brand.secondary||"#e6f3ed";$("brand-website").value=brand.website||"";}}catch{}
  render();renderLibrary();renderPlan();updateDraftCount();renderCarousel();pushHistory();renderLayerList();
})();