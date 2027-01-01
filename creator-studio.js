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
    canvas.width = w; canvas.height = h;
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
  function applyState(s) { for(const [key,id] of Object.entries({format:"creator-format",template:"creator-template",title:"creator-title",subtitle:"creator-subtitle",footer:"creator-footer",background:"creator-background",accent:"creator-accent",text:"creator-text",font:"creator-font"})) if(s[key]!==undefined) $(id).value=s[key];render(); }
  function saveProject() {
    const name=prompt("Name this design project:",value("creator-title").trim().slice(0,55)||"My design");
    if(name===null)return;
    const projects=readProjects(), data=state(), entry={id:Date.now().toString(36),name:name.trim().slice(0,70)||"Untitled design",savedAt:new Date().toISOString(),data};
    projects.unshift(entry);
    try { localStorage.setItem(STORAGE_KEY,JSON.stringify(projects.slice(0,50)));$("creator-design-status").textContent="Project saved in this browser.";renderLibrary(); }
    catch { $("creator-design-status").textContent="Could not save: browser storage may be full. Export a PNG or backup."; }
  }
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
    $("creator-brief").textContent=brief;$("creator-copy-brief").disabled=false;
  }
  ["creator-format","creator-template","creator-title","creator-subtitle","creator-footer","creator-background","creator-accent","creator-text","creator-font"].forEach(id=>$(id).addEventListener("input",render));
  document.querySelectorAll("[data-format]").forEach(button=>button.addEventListener("click",()=>{$("creator-format").value=button.dataset.format;render();}));
  document.querySelectorAll("[data-template]").forEach(button=>button.addEventListener("click",()=>{const key=button.dataset.template; $("creator-template").value=key;const d=defaults[key];$("creator-title").value=d[0];$("creator-subtitle").value=d[1];render();}));
  $("creator-template").addEventListener("change",()=>{const d=defaults[value("creator-template")];$("creator-title").value=d[0];$("creator-subtitle").value=d[1];render();});
  $("creator-export").addEventListener("click",()=>canvas.toBlob(blob=>{if(blob){downloadBlob(blob,safeName(value("creator-title"))+".png");$("creator-design-status").textContent="PNG exported. Check your downloads."; }else $("creator-design-status").textContent="PNG export failed in this browser.";},"image/png"));
  $("creator-save").addEventListener("click",saveProject);
  $("creator-outline").addEventListener("click",makeBrief);
  $("creator-copy-brief").addEventListener("click",async()=>{try{await navigator.clipboard.writeText($("creator-brief").textContent);$("creator-copy-brief").textContent="Copied";setTimeout(()=>$("creator-copy-brief").textContent="Copy brief",1200);}catch{$("creator-brief").focus();}});
  $("brand-save").addEventListener("click",()=>{const brand={name:value("brand-name"),tagline:value("brand-tagline"),primary:value("brand-primary"),secondary:value("brand-secondary"),website:value("brand-website")};try{localStorage.setItem(BRAND_KEY,JSON.stringify(brand));$("brand-status").textContent="Brand kit saved locally."; }catch{$("brand-status").textContent="Could not save brand kit in browser storage."; }});
  $("brand-apply").addEventListener("click",()=>{$("creator-accent").value=value("brand-primary");$("creator-background").value=value("brand-secondary");render();$("brand-status").textContent="Brand colours applied to the current design.";});
  $("creator-backup").addEventListener("click",()=>downloadBlob(new Blob([JSON.stringify({version:1,projects:readProjects(),brand:(()=>{try{return JSON.parse(localStorage.getItem(BRAND_KEY)||"null");}catch{return null;}})()},null,2)],{type:"application/json"}),"creator-studio-backup.json"));
  $("creator-restore-file").addEventListener("change",async(e)=>{const file=e.target.files&&e.target.files[0];if(!file)return;try{if(file.size>2*1024*1024)throw new Error("Backup exceeds the 2 MB limit.");const data=JSON.parse(await file.text());if(data.version!==1||!Array.isArray(data.projects)||data.projects.length>50)throw new Error("This backup format is not supported.");const clean=data.projects.filter(p=>p&&typeof p.name==="string"&&p.data&&Object.hasOwn(formats,p.data.format));localStorage.setItem(STORAGE_KEY,JSON.stringify(clean));if(data.brand&&typeof data.brand==="object")localStorage.setItem(BRAND_KEY,JSON.stringify(data.brand));renderLibrary();$("creator-library-status").textContent="Backup restored in this browser."; }catch(err){$("creator-library-status").textContent="Restore failed: "+err.message;}e.target.value="";});
  try{const brand=JSON.parse(localStorage.getItem(BRAND_KEY)||"null");if(brand){$("brand-name").value=brand.name||"";$("brand-tagline").value=brand.tagline||"";$("brand-primary").value=brand.primary||"#176b62";$("brand-secondary").value=brand.secondary||"#e6f3ed";$("brand-website").value=brand.website||"";}}catch{}
  render();renderLibrary();
})();