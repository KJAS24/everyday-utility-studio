(() => {
  const $ = id => document.getElementById(id);
  const canvas = $('creator-collage-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const state = [];
  const maxFiles = 6;
  const roundRect = (c,x,y,w,h,r) => {
    const q=Math.max(0,Math.min(r,w/2,h/2));c.beginPath();c.moveTo(x+q,y);c.arcTo(x+w,y,x+w,y+h,q);c.arcTo(x+w,y+h,x,y+h,q);c.arcTo(x,y+h,x,y,q);c.arcTo(x,y,x+w,y,q);c.closePath();
  };
  const layoutFor = count => {
    const choice=$('creator-collage-layout').value;
    if(choice!=='auto') return Number(choice);
    return count<=2?2:count===3?3:count<=4?4:6;
  };
  function cells(count) {
    const type=layoutFor(count), out=[];
    if(type===2) {
      for(let i=0;i<Math.min(count,2);i++)out.push({x:i*.5,y:0,w:.5,h:1});
    } else if(type===3) {
      if(count>0)out.push({x:0,y:0,w:.5,h:1});
      if(count>1)out.push({x:.5,y:0,w:.5,h:.5});
      if(count>2)out.push({x:.5,y:.5,w:.5,h:.5});
    } else {
      const cols=type===6?3:2,rows=type===6?2:2;
      for(let i=0;i<Math.min(count,type);i++)out.push({x:(i%cols)/cols,y:Math.floor(i/cols)/rows,w:1/cols,h:1/rows});
    }
    return out;
  }
  function draw() {
    const W=canvas.width,H=canvas.height,gap=Number($('creator-collage-gap').value),radius=Number($('creator-collage-radius').value);
    ctx.clearRect(0,0,W,H);ctx.fillStyle=$('creator-collage-background').value;ctx.fillRect(0,0,W,H);
    const boxes=cells(state.length);
    boxes.forEach((b,i)=>{
      const x=b.x*W+gap/2,y=b.y*H+gap/2,w=b.w*W-gap,h=b.h*H-gap,img=state[i]?.image;
      if(!img||w<=0||h<=0)return;
      ctx.save();roundRect(ctx,x,y,w,h,radius);ctx.clip();
      const fit=$('creator-collage-fit').value,ir=img.width/img.height,br=w/h;
      let sx=0,sy=0,sw=img.width,sh=img.height;
      if(fit==='cover'){if(ir>br){sw=img.height*br;sx=(img.width-sw)/2;}else{sh=img.width/br;sy=(img.height-sh)/2;}}
      else {const scale=Math.min(w/img.width,h/img.height);sw=w/scale;sh=h/scale;sx=(img.width-sw)/2;sy=(img.height-sh)/2;}
      ctx.drawImage(img,sx,sy,sw,sh,x,y,w,h);ctx.restore();
    });
    $('creator-collage-export').disabled=!state.length;
    $('creator-collage-clear').disabled=!state.length;
  }
  function renderThumbs() {
    const root=$('creator-collage-thumbs');root.replaceChildren();
    state.forEach((item,index)=>{
      const wrap=document.createElement('div');wrap.className='creator-collage-thumb';
      const img=document.createElement('img');img.src=item.url;img.alt=item.name;
      const remove=document.createElement('button');remove.type='button';remove.textContent='×';remove.setAttribute('aria-label','Remove photo '+(index+1));
      remove.addEventListener('click',()=>{URL.revokeObjectURL(item.url);state.splice(index,1);renderThumbs();draw();status();});
      wrap.append(img,remove);root.append(wrap);
    });
  }
  function status(message) {
    $('creator-collage-status').textContent=message||state.length+' of '+maxFiles+' photos selected. Change the layout, spacing or framing, then export.';
  }
  $('creator-collage-files').addEventListener('change',async e=>{
    const incoming=Array.from(e.target.files||[]);
    if(state.length+incoming.length>maxFiles){status('You can use up to six photos. Remove a photo before adding more.');e.target.value='';return;}
    for(const file of incoming){
      if(!file.type.startsWith('image/')||file.size>15*1024*1024){status('Skipped '+file.name+': choose an image under 15 MB.');continue;}
      const url=URL.createObjectURL(file);
      try{const image=new Image();await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=reject;image.src=url;});state.push({name:file.name,url,image});}
      catch{URL.revokeObjectURL(url);}
    }
    e.target.value='';renderThumbs();draw();status();
  });
  ['creator-collage-layout','creator-collage-gap','creator-collage-radius','creator-collage-background','creator-collage-fit'].forEach(id=>{
    $(id).addEventListener('input',()=>{if(id==='creator-collage-gap')$('creator-collage-gap-value').textContent=$('creator-collage-gap').value+' px';if(id==='creator-collage-radius')$('creator-collage-radius-value').textContent=$('creator-collage-radius').value+' px';draw();});
    $(id).addEventListener('change',draw);
  });
  $('creator-collage-clear').addEventListener('click',()=>{state.forEach(x=>URL.revokeObjectURL(x.url));state.length=0;renderThumbs();draw();status('Photos cleared. Choose new images to create another collage.');});
  $('creator-collage-export').addEventListener('click',()=>{
    if(!state.length)return;
    const format=$('creator-export-format')?.value||'png',mime={png:'image/png',jpeg:'image/jpeg',webp:'image/webp'}[format]||'image/png',quality=format==='png'?undefined:Number($('creator-export-quality')?.value||90)/100;
    canvas.toBlob(blob=>{
      if(!blob){status('This browser could not create the image. Try a smaller image set.');return;}
      const ext=blob.type==='image/jpeg'?'jpg':blob.type==='image/webp'?'webp':'png',url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='creator-collage.'+ext;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
      status('Collage exported as a 1200 × 1200 '+ext.toUpperCase()+'.');
    },mime,quality);
  });
  draw();status('Choose photos to start. Maximum six images; files are processed locally.');
  window.addEventListener('beforeunload',()=>state.forEach(x=>URL.revokeObjectURL(x.url)));
})();