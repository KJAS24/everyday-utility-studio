(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const source = $("creator-canvas");
  const panel = $("platform-adapter");
  if (!source || !panel) return;
  const presets = {
    "instagram-square": {name:"instagram-post", width:1080, height:1080},
    "instagram-portrait": {name:"instagram-portrait", width:1080, height:1350},
    story: {name:"story-reel", width:1080, height:1920},
    linkedin: {name:"linkedin-post", width:1200, height:627},
    youtube: {name:"youtube-thumbnail", width:1280, height:720},
    pinterest: {name:"pinterest-pin", width:1000, height:1500}
  };
  const checks = [...panel.querySelectorAll('input[type="checkbox"]')];
  const status = $("creator-adapter-status");
  const selected = () => checks.filter(x => x.checked && Object.hasOwn(presets, x.value));
  function exportPreset(key) {
    const preset = presets[key], output = document.createElement("canvas");
    output.width = preset.width; output.height = preset.height;
    const ctx = output.getContext("2d");
    if (!ctx) throw new Error("Canvas export is unavailable.");
    ctx.fillStyle = $("creator-adapter-background").value || "#10151d";
    ctx.fillRect(0, 0, output.width, output.height);
    const fit = $("creator-adapter-fit").value;
    const scale = fit === "cover"
      ? Math.max(output.width / source.width, output.height / source.height)
      : Math.min(output.width / source.width, output.height / source.height);
    const width = source.width * scale, height = source.height * scale;
    ctx.drawImage(source, (output.width-width)/2, (output.height-height)/2, width, height);
    const format = $("creator-export-format").value, mime = {png:"image/png",jpeg:"image/jpeg",webp:"image/webp"}[format] || "image/png";
    const quality = format === "png" ? undefined : Number($("creator-export-quality").value) / 100;
    return new Promise((resolve, reject) => output.toBlob(blob => {
      if (!blob) return reject(new Error("The browser could not encode "+preset.name+"."));
      const ext = blob.type === "image/jpeg" ? "jpg" : blob.type === "image/webp" ? "webp" : "png";
      const url = URL.createObjectURL(blob), link = document.createElement("a");
      link.href = url; link.download = "creator-"+preset.name+"."+ext;
      document.body.append(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      resolve({size:blob.size,ext});
    }, mime, quality));
  }
  $("creator-adapter-select-all").addEventListener("click", () => checks.forEach(x => x.checked = true));
  $("creator-adapter-clear").addEventListener("click", () => checks.forEach(x => x.checked = false));
  $("creator-adapter-export").addEventListener("click", async () => {
    const items = selected();
    if (!items.length) { status.textContent = "Select at least one platform format."; return; }
    const button = $("creator-adapter-export");
    button.disabled = true;
    let total = 0, completed = 0; const extensions = new Set();
    try {
      for (const item of items) {
        const result = await exportPreset(item.value);
        total += result.size; extensions.add(result.ext); completed++;
        status.textContent = "Exported "+completed+" of "+items.length+" formats…";
        if (completed < items.length) await new Promise(resolve => setTimeout(resolve, 350));
      }
      status.textContent = "Done — "+completed+" "+(extensions.size===1?Array.from(extensions)[0].toUpperCase():"mixed-format")+" formats exported ("+(total/1024/1024).toFixed(1)+" MB total). Your original artboard was not changed.";
    } catch (error) {
      status.textContent = "Export stopped after "+completed+" format(s): "+error.message;
    } finally { button.disabled = false; }
  });
  checks.forEach(x => x.addEventListener("change", () => {
    const count = selected().length;
    status.textContent = count+" platform format(s) selected.";
  }));
})();