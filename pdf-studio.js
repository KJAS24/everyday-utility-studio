(()=> {
  const $=id=>document.getElementById(id), PDF=()=>window.PDFLib;
  const MAX_FILE=25*1024*1024,MAX_TOTAL=60*1024*1024,MAX_PAGES=300,MAX_IMAGE_PIXELS_TOTAL=60000000;
  let mergeFiles=[],imageFiles=[],editFile=null,optFile=null;
  const fmt=n=>n<1024?n+' B':(n/1024).toFixed(1)+' KB';
  function status(id,message,warn=false){const el=$(id);el.hidden=false;el.className='notice'+(warn?' warn':'');el.textContent=message;}
  function hide(id){$(id).hidden=true;}
  function checkFiles(files,allowed){
    if(!files.length)throw Error('Choose at least one file.');
    if(files.some(f=>f.size>MAX_FILE))throw Error('Each file must be 25 MB or smaller.');
    if(files.reduce((s,f)=>s+f.size,0)>MAX_TOTAL)throw Error('The combined input limit is 60 MB.');
    if(files.some(f=>!allowed(f)))throw Error('One or more selected files have an unsupported file type.');
  }
  function download(bytes,name,type='application/pdf'){
    const blob=new Blob([bytes],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=url;a.download=name.replace(/[^a-z0-9._-]+/gi,'-');document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
    return blob.size;
  }
  async function loadPdf(file){
    if(!file||file.size>MAX_FILE)throw Error('Choose a PDF no larger than 25 MB.');
    if(file.type!=='application/pdf'&&!file.name.toLowerCase().endsWith('.pdf'))throw Error('Choose a valid PDF file.');
    const doc=await PDF().PDFDocument.load(await file.arrayBuffer(),{updateMetadata:false});
    if(!doc.getPageCount())throw Error('This PDF contains no pages.');
    if(doc.getPageCount()>MAX_PAGES)throw Error('This PDF exceeds the 300-page safety limit.');
    return doc;
  }
  function busy(id,on,label){const b=$(id);b.disabled=on;b.dataset.label??=b.textContent;if(on)b.textContent=label||'Working…';else b.textContent=b.dataset.label;}
  function renderFiles(){
    const list=$('pdf-merge-list');list.innerHTML='';
    mergeFiles.forEach((f,i)=>{const li=document.createElement('li'),b=document.createElement('button');b.type='button';b.className='pdf-file-choice';b.textContent=(i+1)+'. '+f.name+' · '+fmt(f.size);b.setAttribute('aria-pressed',i===selectedMerge?'true':'false');b.addEventListener('click',()=>{selectedMerge=i;renderFiles();});li.append(b);list.append(li);});
    $('pdf-merge-run').disabled=mergeFiles.length<2;$('pdf-merge-up').disabled=selectedMerge<=0;$('pdf-merge-down').disabled=selectedMerge<0||selectedMerge>=mergeFiles.length-1;
  }
  let selectedMerge=-1;
  $('pdf-merge-files').addEventListener('change',e=>{
    try{const incoming=Array.from(e.target.files||[]);checkFiles(incoming,f=>f.type==='application/pdf'||f.name.toLowerCase().endsWith('.pdf'));mergeFiles=incoming;selectedMerge=mergeFiles.length?0:-1;renderFiles();hide('pdf-merge-status');}
    catch(err){mergeFiles=[];selectedMerge=-1;renderFiles();status('pdf-merge-status',err.message,true);}
    e.target.value='';
  });
  function moveMerge(delta){const to=selectedMerge+delta;if(to<0||to>=mergeFiles.length)return;[mergeFiles[selectedMerge],mergeFiles[to]]=[mergeFiles[to],mergeFiles[selectedMerge]];selectedMerge=to;renderFiles();}
  $('pdf-merge-up').addEventListener('click',()=>moveMerge(-1));$('pdf-merge-down').addEventListener('click',()=>moveMerge(1));
  $('pdf-merge-run').addEventListener('click',async()=>{
    busy('pdf-merge-run',true,'Merging…');hide('pdf-merge-status');
    try{checkFiles(mergeFiles,f=>f.type==='application/pdf'||f.name.toLowerCase().endsWith('.pdf'));
      const out=await PDF().PDFDocument.create();let total=0;
      for(const f of mergeFiles){const src=await loadPdf(f);total+=src.getPageCount();if(total>MAX_PAGES)throw Error('The merged document would exceed 300 pages.');const pages=await out.copyPages(src,src.getPageIndices());pages.forEach(p=>out.addPage(p));}
      const bytes=await out.save();const size=download(bytes,'merged-document.pdf');
      status('pdf-merge-status','Merged '+mergeFiles.length+' PDFs into '+total+' pages · '+fmt(size)+'. Download started.');
    }catch(err){status('pdf-merge-status',err.message||'Could not merge these PDFs.',true);}
    finally{busy('pdf-merge-run',false);}
  });
  $('pdf-edit-file').addEventListener('change',async e=>{
    editFile=e.target.files[0]||null;$('pdf-edit-meta').textContent=editFile?editFile.name+' · '+fmt(editFile.size):'No PDF selected.';
    $('pdf-extract-run').disabled=!editFile;$('pdf-rotate-run').disabled=!editFile;hide('pdf-edit-status');e.target.value='';
    if(editFile){try{const d=await loadPdf(editFile);$('pdf-edit-meta').textContent=editFile.name+' · '+d.getPageCount()+' pages · '+fmt(editFile.size);}
      catch(err){editFile=null;$('pdf-extract-run').disabled=true;$('pdf-rotate-run').disabled=true;status('pdf-edit-status',err.message,true);}}
  });
  function parseRange(input,count){
    const s=input.trim();if(!s)throw Error('Enter the page numbers or ranges to extract.');
    const result=new Set();
    for(const part of s.split(',')){const m=part.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);if(!m)throw Error('Use a format such as 1-3, 5, 8-10.');
      const a=Number(m[1]),b=m[2]?Number(m[2]):a;if(a<1||b<a||b>count)throw Error('Page numbers must be between 1 and '+count+'.');
      for(let n=a;n<=b;n++){result.add(n-1);if(result.size>MAX_PAGES)throw Error('Select no more than 300 pages.');}}
    return [...result].sort((a,b)=>a-b);
  }
  $('pdf-extract-run').addEventListener('click',async()=>{
    busy('pdf-extract-run',true,'Extracting…');hide('pdf-edit-status');
    try{const src=await loadPdf(editFile),indices=parseRange($('pdf-page-range').value,src.getPageCount()),out=await PDF().PDFDocument.create();
      const pages=await out.copyPages(src,indices);pages.forEach(p=>out.addPage(p));const bytes=await out.save();
      const size=download(bytes,(editFile.name.replace(/\.pdf$/i,'')||'document')+'-extracted.pdf');
      status('pdf-edit-status','Extracted '+indices.length+' page(s) · '+fmt(size)+'. Download started.');
    }catch(err){status('pdf-edit-status',err.message||'Could not extract pages.',true);}
    finally{busy('pdf-extract-run',false);}
  });
  $('pdf-rotate-run').addEventListener('click',async()=>{
    busy('pdf-rotate-run',true,'Rotating…');hide('pdf-edit-status');
    try{const doc=await loadPdf(editFile),angle=Number($('pdf-rotate-angle').value);
      doc.getPages().forEach(p=>{const current=p.getRotation().angle;p.setRotation(PDF().degrees((current+angle)%360));});
      const bytes=await doc.save(),size=download(bytes,(editFile.name.replace(/\.pdf$/i,'')||'document')+'-rotated.pdf');
      status('pdf-edit-status','Rotated all '+doc.getPageCount()+' pages by '+angle+'° · '+fmt(size)+'. Download started.');
    }catch(err){status('pdf-edit-status',err.message||'Could not rotate this PDF.',true);}
    finally{busy('pdf-rotate-run',false);}
  });
  $('pdf-image-files').addEventListener('change',e=>{
    try{imageFiles=Array.from(e.target.files||[]);checkFiles(imageFiles,f=>['image/jpeg','image/png','image/webp'].includes(f.type));$('pdf-images-run').disabled=false;
      $('pdf-image-list').innerHTML='';imageFiles.forEach((f,i)=>{const li=document.createElement('li');li.textContent=(i+1)+'. '+f.name+' · '+fmt(f.size);$('pdf-image-list').append(li);});hide('pdf-image-status');}
    catch(err){imageFiles=[];$('pdf-images-run').disabled=true;status('pdf-image-status',err.message,true);}
    e.target.value='';
  });
  async function imageBytes(file){
    const bitmap=await createImageBitmap(file);
    try{if(!bitmap.width||!bitmap.height||bitmap.width*bitmap.height>40000000)throw Error(file.name+' exceeds the 40-megapixel image safety limit.');
      if(file.type==='image/jpeg')return {bytes:new Uint8Array(await file.arrayBuffer()),type:'jpg',w:bitmap.width,h:bitmap.height};
      if(file.type==='image/png')return {bytes:new Uint8Array(await file.arrayBuffer()),type:'png',w:bitmap.width,h:bitmap.height};
      const canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height;const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas is unavailable.');
      ctx.drawImage(bitmap,0,0);const blob=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('Could not convert '+file.name+'.')),'image/png'));
      return {bytes:new Uint8Array(await blob.arrayBuffer()),type:'png',w:bitmap.width,h:bitmap.height};
    }finally{bitmap.close();}
  }
  $('pdf-images-run').addEventListener('click',async()=>{
    busy('pdf-images-run',true,'Creating PDF…');hide('pdf-image-status');
    try{checkFiles(imageFiles,f=>['image/jpeg','image/png','image/webp'].includes(f.type));if(imageFiles.length>MAX_PAGES)throw Error('Choose no more than 300 images.');
      const out=await PDF().PDFDocument.create(),size=$('pdf-page-size').value,orientation=$('pdf-image-orientation').value;let totalImagePixels=0;
      for(const file of imageFiles){const im=await imageBytes(file);totalImagePixels+=im.w*im.h;if(totalImagePixels>MAX_IMAGE_PIXELS_TOTAL)throw Error('The selected images exceed the 60-megapixel combined safety limit. Choose fewer or smaller images.');const embed=im.type==='jpg'?await out.embedJpg(im.bytes):await out.embedPng(im.bytes);
        let w,h;if(size==='image'){w=im.w;h=im.h;}else{const base=size==='a4'?[595.28,841.89]:[612,792];w=base[0];h=base[1];if(orientation==='landscape'||(orientation==='auto'&&im.w>im.h))[w,h]=[h,w];}
        const page=out.addPage([w,h]),margin=size==='image'?0:24,scale=Math.min((w-2*margin)/im.w,(h-2*margin)/im.h),dw=im.w*scale,dh=im.h*scale;
        page.drawImage(embed,{x:(w-dw)/2,y:(h-dh)/2,width:dw,height:dh});
      }
      const bytes=await out.save(),name='images-to-pdf.pdf',outSize=download(bytes,name);
      status('pdf-image-status','Created a '+imageFiles.length+'-page PDF · '+fmt(outSize)+'. Download started.');
    }catch(err){status('pdf-image-status',err.message||'Could not create the PDF.',true);}
    finally{busy('pdf-images-run',false);}
  });
  $('pdf-opt-file').addEventListener('change',async e=>{
    optFile=e.target.files[0]||null;$('pdf-opt-meta').textContent=optFile?optFile.name+' · '+fmt(optFile.size):'No PDF selected.';$('pdf-opt-run').disabled=!optFile;hide('pdf-opt-status');e.target.value='';
    if(optFile){try{const d=await loadPdf(optFile);$('pdf-opt-meta').textContent=optFile.name+' · '+d.getPageCount()+' pages · '+fmt(optFile.size);}
      catch(err){optFile=null;$('pdf-opt-run').disabled=true;status('pdf-opt-status',err.message,true);}}
  });
  $('pdf-opt-run').addEventListener('click',async()=>{
    busy('pdf-opt-run',true,'Re-saving…');hide('pdf-opt-status');
    try{const doc=await loadPdf(optFile),bytes=await doc.save({useObjectStreams:true,addDefaultPage:false}),size=download(bytes,(optFile.name.replace(/\.pdf$/i,'')||'document')+'-resaved.pdf');
      const delta=size-optFile.size,desc=delta<0?'reduced by '+fmt(-delta):delta>0?'increased by '+fmt(delta):'unchanged';
      status('pdf-opt-status','Re-saved '+doc.getPageCount()+' pages. Output '+fmt(size)+'; file size '+desc+'. Embedded images are not recompressed; use this only if the resulting file is useful.');
    }catch(err){status('pdf-opt-status',err.message||'Could not re-save this PDF.',true);}
    finally{busy('pdf-opt-run',false);}
  });

  const compressFileInput=$('pdf-compress-file'),compressCheck=$('pdf-compress-confirm'),compressRun=$('pdf-compress-run');
  if(window.pdfjsLib)pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
  compressFileInput.addEventListener('change',async e=>{
    const f=e.target.files[0]||null;$('pdf-compress-meta').textContent=f?f.name+' · '+fmt(f.size):'No PDF selected.';
    compressRun.disabled=!f||!compressCheck.checked;hide('pdf-compress-status');e.target.value='';
    window.compressSource=f;
    if(f){try{const d=await loadPdf(f);$('pdf-compress-meta').textContent=f.name+' · '+d.getPageCount()+' pages · '+fmt(f.size);if(d.getPageCount()>100)throw Error('Raster compression is limited to 100 pages to protect device memory.');}
      catch(err){window.compressSource=null;compressRun.disabled=true;status('pdf-compress-status',err.message,true);}}
  });
  compressCheck.addEventListener('change',()=>{compressRun.disabled=!window.compressSource||!compressCheck.checked;});
  compressRun.addEventListener('click',async()=>{
    busy('pdf-compress-run',true,'Compressing…');hide('pdf-compress-status');let source=null;
    try{
      if(!window.pdfjsLib)throw Error('The PDF rendering library could not be loaded. Check your connection and reload.');
      if(!window.compressSource)throw Error('Choose a PDF first.');
      if(!compressCheck.checked)throw Error('Confirm that you understand the document changes before compressing.');
      if(window.compressSource.size>MAX_FILE)throw Error('Choose a PDF no larger than 25 MB.');
      const bytes=new Uint8Array(await window.compressSource.arrayBuffer());
      source=await pdfjsLib.getDocument({data:bytes}).promise;
      if(source.numPages>100)throw Error('Raster compression is limited to 100 pages.');
      const out=await PDF().PDFDocument.create(),dpi=Number($('pdf-compress-dpi').value),quality=Number($('pdf-compress-quality').value);
      let totalPixels=0;
      for(let n=1;n<=source.numPages;n++){
        const page=await source.getPage(n),base=page.getViewport({scale:1}),viewport=page.getViewport({scale:dpi/72});
        const pixels=Math.ceil(viewport.width)*Math.ceil(viewport.height);totalPixels+=pixels;
        if(pixels>16000000||totalPixels>60000000)throw Error('This document exceeds the raster safety limit (16 megapixels per page; 60 megapixels total). Choose a lower resolution or fewer pages.');
        const canvas=document.createElement('canvas');canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
        const ctx=canvas.getContext('2d',{alpha:false});if(!ctx)throw Error('Canvas processing is unavailable.');
        ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
        await page.render({canvasContext:ctx,viewport}).promise;
        const jpg=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('Could not encode rendered PDF page.')),'image/jpeg',quality));
        const image=await out.embedJpg(new Uint8Array(await jpg.arrayBuffer()));
        const outPage=out.addPage([base.width,base.height]);outPage.drawImage(image,{x:0,y:0,width:base.width,height:base.height});
        canvas.width=0;canvas.height=0;page.cleanup();
      }
      const result=await out.save(),outSize=result.byteLength,diff=outSize-window.compressSource.size,comparison=diff<0?'reduced by '+fmt(-diff):diff>0?'increased by '+fmt(diff):'unchanged';
      const content='Created '+source.numPages+' rasterised pages at '+dpi+' DPI. Original: '+fmt(window.compressSource.size)+' · Output: '+fmt(outSize)+' · Size '+comparison+'. Review every page: searchable text, form fields, links, bookmarks, vector details and accessibility may not be retained.';
      if(diff>=0){status('pdf-compress-status',content+' The output was not downloaded because it is not smaller. Try a lower resolution or JPEG quality.',true);}
      else{download(result,(window.compressSource.name.replace(/\.pdf$/i,'')||'document')+'-compressed.pdf');status('pdf-compress-status',content+' Download started.');}
    }catch(err){status('pdf-compress-status',err.message||'Could not compress this PDF.',true);}
    finally{if(source)await source.destroy();busy('pdf-compress-run',false);compressRun.disabled=!window.compressSource||!compressCheck.checked;}
  });
  if(!window.PDFLib){document.querySelectorAll('.pdf-workspace button').forEach(b=>b.disabled=true);document.querySelector('.pdf-workspace .note').textContent='PDF library could not be loaded. Check your connection and reload; your files remain on your device.';}
})();