(()=> {
  const $ = id => document.getElementById(id);
  const fileInput=$('file'), drop=$('dropzone'), processBtn=$('process'), downloadBtn=$('download'), preview=$('preview'), empty=$('empty');
  let file=null, blob=null, resultUrl=null, originalW=0, originalH=0;
  const fmt=n=>n<1024?n+' B':(n/1024).toFixed(1)+' KB';
  function clearResult(){
    if(resultUrl) URL.revokeObjectURL(resultUrl);
    resultUrl=null; blob=null; preview.removeAttribute('src'); preview.hidden=true; empty.hidden=false;
    $('stats').hidden=true; $('message').hidden=true; downloadBtn.disabled=true;
  }
  function load(f){
    if(!f)return;
    if(!f.type.startsWith('image/')){alert('Please choose an image file.');fileInput.value='';return;}
    if(f.size>25*1024*1024){alert('Please choose an image smaller than 25 MB. This helps protect browser memory.');fileInput.value='';return;}
    clearResult(); file=f; processBtn.disabled=true; $('file-meta').textContent=f.name+' · '+fmt(f.size)+' · Reading image…';
    const tempUrl=URL.createObjectURL(f), im=new Image();
    im.onload=()=>{
      originalW=im.naturalWidth; originalH=im.naturalHeight;
      if(!originalW||!originalH||originalW*originalH>40000000){URL.revokeObjectURL(tempUrl);file=null;fileInput.value='';$('file-meta').textContent='Image dimensions are too large to process safely (maximum 40 megapixels).';return;}
      $('width').value=''; $('height').value='';
      $('width').placeholder='Original: '+originalW+' px'; $('height').placeholder='Original: '+originalH+' px';
      $('file-meta').textContent=f.name+' · '+fmt(f.size)+' · '+originalW+' × '+originalH+' px';
      processBtn.disabled=false; URL.revokeObjectURL(tempUrl);
    };
    im.onerror=()=>{URL.revokeObjectURL(tempUrl);file=null;fileInput.value='';$('file-meta').textContent='Could not read this image';alert('This image could not be opened by your browser.');};
    im.src=tempUrl;
  }
  fileInput.addEventListener('change',e=>load(e.target.files[0]));
  ['dragenter','dragover'].forEach(t=>drop.addEventListener(t,e=>{e.preventDefault();drop.classList.add('drag');}));
  ['dragleave','drop'].forEach(t=>drop.addEventListener(t,e=>{e.preventDefault();drop.classList.remove('drag');}));
  drop.addEventListener('drop',e=>load(e.dataTransfer.files[0]));
  function encode(canvas,type,quality){
    return new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('Your browser could not encode this image format.')),type,quality));
  }
  function dimensions(){
    const rawW=$('width').value.trim(),rawH=$('height').value.trim();
    const unit=$('dimension-unit').value, dpi=Number($('dpi').value);
    if(unit!=='px'&&(!Number.isFinite(dpi)||dpi<72||dpi>1200))throw Error('Print resolution must be between 72 and 1,200 PPI.');
    const factor=unit==='mm'?dpi/25.4:unit==='in'?dpi:1;
    let w=rawW?Math.round(Number(rawW)*factor):originalW, h=rawH?Math.round(Number(rawH)*factor):originalH;
    if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w>12000||h>12000)throw Error('Enter valid dimensions. Converted output must be between 1 and 12,000 pixels per side.');
    if($('ratio').checked){
      if(rawW&&!rawH)h=Math.max(1,Math.round(w*originalH/originalW));
      else if(rawH&&!rawW)w=Math.max(1,Math.round(h*originalW/originalH));
    }
    if(w*h>20000000)throw Error('Output dimensions are too large for safe browser processing (maximum 20 megapixels). Reduce the width or height.');
    return {w,h};
  }
  async function prepare(){
    if(!file)return;
    processBtn.disabled=true;processBtn.textContent='Preparing…';clearResult();
    let tempUrl=null;
    try{
      const im=new Image();tempUrl=URL.createObjectURL(file);
      await new Promise((resolve,reject)=>{im.onload=resolve;im.onerror=()=>reject(Error('The selected image could not be decoded.'));im.src=tempUrl;});
      const d=dimensions();let w=d.w,h=d.h;
      const type=$('format').value, rawLimit=$('maxkb').value.trim(), hasLimit=rawLimit!=='', max=Number(rawLimit);
      if(hasLimit&&(!Number.isFinite(max)||max<5||max>20000))throw Error('Maximum size must be between 5 and 20,000 KB.');
      const canvas=document.createElement('canvas');let ctx;
      function draw(){
        canvas.width=w;canvas.height=h;
        ctx=canvas.getContext('2d');
        if(!ctx)throw Error('Canvas processing is unavailable in this browser.');
        if(type==='image/jpeg'){ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);}
        ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(im,0,0,w,h);
      }
      draw();
      let quality=.92,out=await encode(canvas,type,quality),resized=false;
      if(hasLimit&&type!=='image/png'){
        const cap=max*1024;
        if(out.size>cap){
          let low=.35,high=.92,best=null;
          for(let i=0;i<9;i++){
            const mid=(low+high)/2,candidate=await encode(canvas,type,mid);
            if(candidate.size<=cap){best=candidate;low=mid;}else high=mid;
          }
          if(best){out=best;quality=low;}else quality=.35;
          let attempts=0;
          while(out.size>cap&&attempts<14&&(w>1||h>1)){
            w=Math.max(1,Math.floor(w*.88));h=Math.max(1,Math.floor(h*.88));draw();
            out=await encode(canvas,type,quality);resized=true;attempts++;
          }
        }
      }
      blob=out;resultUrl=URL.createObjectURL(blob);preview.src=resultUrl;preview.hidden=false;empty.hidden=true;
      $('stats').hidden=false;$('dims').textContent=w+' × '+h+' px';$('size').textContent=fmt(blob.size);$('outformat').textContent=type.split('/')[1].toUpperCase();
      const msg=$('message');msg.hidden=false;msg.className='notice';
      if(type==='image/png'&&hasLimit){msg.className='notice warn';msg.textContent='PNG is lossless, so the requested maximum size cannot be enforced here. Try JPG or WebP if the application accepts it.';}
      else if(hasLimit&&blob.size>max*1024){msg.className='notice warn';msg.textContent='The image remains larger than your requested limit, even after reducing dimensions. Try a smaller starting size or a higher limit.';}
      else if(resized){msg.textContent='Dimensions were reduced to fit the requested file-size limit. Review the image carefully before submitting.';}
      else if(hasLimit){msg.textContent='Prepared below your requested maximum file size. Preparation is not certification or a guarantee of acceptance; verify the latest official requirements before submitting.';}
      else{msg.textContent='Prepared locally. This is not certification or a guarantee of acceptance; verify the latest official instructions before submitting.';}
      downloadBtn.disabled=false;
    }catch(e){
      const msg=$('message');msg.hidden=false;msg.className='notice warn';msg.textContent=e.message||'Something went wrong while preparing the image.';
    }finally{
      if(tempUrl)URL.revokeObjectURL(tempUrl);
      processBtn.disabled=!file;processBtn.textContent='Prepare image →';
    }
  }
  const unitSelect=$('dimension-unit'),dpiInput=$('dpi');
  function updateDimensionLabels(){const suffix=unitSelect.value==='px'?'pixels':unitSelect.value==='mm'?'millimetres':'inches';const widthLabel=$('width-unit-label'),heightLabel=$('height-unit-label');if(widthLabel)widthLabel.textContent='('+suffix+')';if(heightLabel)heightLabel.textContent='('+suffix+')';dpiInput.disabled=unitSelect.value==='px';}
  unitSelect.addEventListener('change',updateDimensionLabels);updateDimensionLabels();
  ['width','height','ratio','dimension-unit','dpi','maxkb','format'].forEach(id=>{
    const el=$(id),event=el.type==='checkbox'||el.tagName==='SELECT'?'change':'input';
    el.addEventListener(event,()=>{if(blob)clearResult();});
  });
  processBtn.addEventListener('click',prepare);
  downloadBtn.addEventListener('click',()=>{
    if(!blob||!resultUrl)return;
    const ext=blob.type==='image/jpeg'?'jpg':blob.type.split('/')[1],a=document.createElement('a');
    a.href=resultUrl;a.download=(file.name.replace(/\.[^.]+$/,'')||'image')+'-prepared.'+ext;
    document.body.append(a);a.click();a.remove();
  });
  window.addEventListener('beforeunload',()=>{if(resultUrl)URL.revokeObjectURL(resultUrl);});
  if('serviceWorker'in navigator&&location.protocol.startsWith('http'))window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
})();