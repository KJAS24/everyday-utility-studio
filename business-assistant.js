(() => {
  const $ = id => document.getElementById(id);
  const items = $('biz-items');
  if (!items) return;
  const money = value => new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'}).format(value);
  const safe = value => String(value || '').trim();
  const text = (id,value,fallback='') => { $(id).textContent=safe(value)||fallback; };
  const dateInput=$('biz-date');
  if(dateInput&&!dateInput.value)dateInput.value=new Date().toISOString().slice(0,10);
  const round2=value=>Math.round((value+Number.EPSILON)*100)/100;
  function addItem(description='',hsn='',quantity='1',unit='Nos',rate='0',gst='18'){
    const row=document.createElement('div');row.className='business-item';
    const fields=document.createElement('div');fields.className='business-item-fields';
    const remove=document.createElement('button');remove.type='button';remove.className='business-remove';remove.textContent='×';remove.setAttribute('aria-label','Remove item');remove.addEventListener('click',()=>{row.remove();update();});
    [['description','Description',description,'text'],['hsn','HSN / SAC',hsn,'text'],['quantity','Qty',quantity,'number'],['unit','Unit',unit,'text'],['rate','Rate ₹',rate,'number']].forEach(([key,label,value,type])=>{
      const wrap=document.createElement('div'),lab=document.createElement('label'),input=document.createElement('input');
      lab.textContent=label;input.type=type;input.dataset.field=key;input.value=value;
      if(key==='quantity'){input.min='0.001';input.step='any';}
      if(key==='rate'){input.min='0';input.step='0.01';}
      if(key==='description')input.maxLength=180;
      if(key==='hsn')input.maxLength=12;
      if(key==='unit')input.maxLength=12;
      wrap.append(lab,input);fields.append(wrap);input.addEventListener('input',update);
    });
    const taxWrap=document.createElement('div'),taxLabel=document.createElement('label'),taxInput=document.createElement('input');
    taxLabel.textContent='GST %';taxInput.type='number';taxInput.min='0';taxInput.max='100';taxInput.step='0.01';taxInput.dataset.field='gst';taxInput.value=gst;taxWrap.append(taxLabel,taxInput);fields.append(taxWrap);taxInput.addEventListener('input',update);
    row.append(fields,remove);items.append(row);update();
  }
  function readItems(){return [...items.querySelectorAll('.business-item')].map(row=>({description:safe(row.querySelector('[data-field="description"]').value),hsn:safe(row.querySelector('[data-field="hsn"]').value),quantity:Number(row.querySelector('[data-field="quantity"]').value),unit:safe(row.querySelector('[data-field="unit"]').value),rate:Number(row.querySelector('[data-field="rate"]').value),gst:Number(row.querySelector('[data-field="gst"]').value)}));}
  function update(){
    const rows=readItems(),subtotal=round2(rows.reduce((s,r)=>s+r.quantity*r.rate,0)),discountPct=Number($('biz-discount').value),discount=round2(subtotal*discountPct/100),taxable=round2(subtotal-discount);
    const mode=$('biz-tax-mode').value,ratio=subtotal>0?taxable/subtotal:1;
    let cgst=0,sgst=0,igst=0,tax=0;
    $('biz-preview-rows').replaceChildren();
    rows.forEach(r=>{
      const gross=round2(r.quantity*r.rate),base=round2(gross*ratio),lineTax=mode==='none'?0:round2(base*r.gst/100);
      tax=round2(tax+lineTax);if(mode==='intra'){const half=round2(lineTax/2);cgst=round2(cgst+half);sgst=round2(sgst+lineTax-half);}if(mode==='inter')igst=round2(igst+lineTax);
      const tr=document.createElement('tr');
      [r.description||'Item / service',r.hsn||'—',String(r.quantity)+' '+(r.unit||''),money(r.rate),money(base),r.gst+'%',money(lineTax),money(base+lineTax)].forEach(v=>{const td=document.createElement('td');td.textContent=v;tr.append(td);});
      $('biz-preview-rows').append(tr);
    });
    if(!rows.length){const tr=document.createElement('tr'),td=document.createElement('td');td.colSpan=8;td.textContent='Add an item or service';tr.append(td);$('biz-preview-rows').append(tr);}
    $('biz-subtotal').textContent=money(subtotal);$('biz-discount-total').textContent=money(discount);$('biz-taxable').textContent=money(taxable);$('biz-tax-total').textContent=money(tax);
    $('biz-cgst').textContent=money(cgst);$('biz-sgst').textContent=money(sgst);$('biz-igst').textContent=money(igst);$('biz-total').textContent=money(taxable+tax);
    $('biz-cgst-row').hidden=mode!=='intra';$('biz-sgst-row').hidden=mode!=='intra';$('biz-igst-row').hidden=mode!=='inter';
    text('biz-preview-type',$('biz-document-type').value.toUpperCase());text('biz-preview-number',$('biz-document-number').value,'—');
    text('biz-preview-seller',$('biz-seller').value,'Your business name');text('biz-preview-seller-address',$('biz-seller-address').value,'Business address');
    text('biz-preview-seller-gstin',$('biz-seller-gstin').value?'GSTIN: '+safe($('biz-seller-gstin').value):'');
    text('biz-preview-customer',$('biz-customer').value,'Customer name');text('biz-preview-customer-address',$('biz-customer-address').value);
    text('biz-preview-customer-gstin',$('biz-customer-gstin').value?'GSTIN: '+safe($('biz-customer-gstin').value):'');
    text('biz-preview-date',$('biz-date').value?'Date: '+$('biz-date').value:'');
    text('biz-preview-due',$('biz-due-date').value?($('biz-document-type').value==='Invoice'?'Due: ':'Valid until: ')+$('biz-due-date').value:'');
    text('biz-preview-notes',$('biz-notes').value,'—');text('biz-preview-place',$('biz-place').value?'Place of supply: '+safe($('biz-place').value):'');
  }
  $('biz-add-item').addEventListener('click',()=>addItem());
  ['biz-document-type','biz-document-number','biz-date','biz-due-date','biz-seller','biz-seller-address','biz-seller-gstin','biz-place','biz-customer','biz-customer-address','biz-customer-gstin','biz-tax-mode','biz-discount','biz-notes'].forEach(id=>$(id).addEventListener('input',update));
  $('biz-print').addEventListener('click',()=>{
    const rows=readItems(),valid=rows.length&&rows.every(r=>Number.isFinite(r.quantity)&&r.quantity>0&&Number.isFinite(r.rate)&&r.rate>=0&&Number.isFinite(r.gst)&&r.gst>=0);
    if(!safe($('biz-seller').value)||!safe($('biz-customer').value)){$('biz-status').hidden=false;$('biz-status').textContent='Enter your business name and customer name before printing.';return;}
    if(!valid){$('biz-status').hidden=false;$('biz-status').textContent='Add at least one item with a valid quantity, unit price and GST rate.';return;}
    const discount=Number($('biz-discount').value);
    if(!Number.isFinite(discount)||discount<0||discount>100){$('biz-status').hidden=false;$('biz-status').textContent='Discount must be between 0 and 100 percent.';return;}
    $('biz-status').hidden=true;window.print();
  });
  addItem('Item / service','','1','Nos','0','18');
})();
