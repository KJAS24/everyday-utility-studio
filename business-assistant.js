(() => {
  const $ = id => document.getElementById(id);
  const items = $('biz-items');
  if (!items) return;
  const money = value => new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'}).format(value);
  const localDateString = (date=new Date()) => [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
  const safe = value => String(value || '').trim();
  const text = (id,value,fallback='') => { $(id).textContent=safe(value)||fallback; };
  const dateInput=$('biz-date');
  if(dateInput&&!dateInput.value)dateInput.value=localDateString();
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
    text('biz-preview-delivery-address',$('biz-delivery-address').value?'Delivery address: '+safe($('biz-delivery-address').value):'');
    text('biz-preview-customer-gstin',$('biz-customer-gstin').value?'GSTIN: '+safe($('biz-customer-gstin').value):'');
    text('biz-preview-date',$('biz-date').value?'Date: '+$('biz-date').value:'');
    text('biz-preview-due',$('biz-due-date').value?($('biz-document-type').value==='Invoice'?'Due: ':'Valid until: ')+$('biz-due-date').value:'');
    text('biz-preview-notes',$('biz-notes').value,'—');
    const placeText=safe($('biz-place').value),placeCode=safe($('biz-place-code').value);
    text('biz-preview-place',placeText?'Place of supply: '+placeText+(placeCode?' ('+placeCode+')':''):'');
    text('biz-preview-reverse-charge',$('biz-reverse-charge').value==='yes'?'Reverse charge: Yes':'Reverse charge: No');
    text('biz-preview-signatory',$('biz-signatory').value);
    $('biz-convert-quotation').hidden=$('biz-document-type').value!=='Quotation';
  }
  $('biz-add-item').addEventListener('click',()=>addItem());
  ['biz-document-type','biz-document-number','biz-date','biz-due-date','biz-seller','biz-seller-address','biz-seller-gstin','biz-place','biz-place-code','biz-reverse-charge','biz-customer','biz-customer-address','biz-delivery-address','biz-customer-gstin','biz-tax-mode','biz-discount','biz-notes','biz-signatory'].forEach(id=>$(id).addEventListener('input',update));
  $('biz-print').addEventListener('click',()=>{
    const rows=readItems(),mode=$('biz-tax-mode').value,discount=Number($('biz-discount').value);
    const gstinPattern=/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
    const sellerGstin=safe($('biz-seller-gstin').value).toUpperCase(),customerGstin=safe($('biz-customer-gstin').value).toUpperCase();
    let error='';
    if(!safe($('biz-seller').value)||!safe($('biz-customer').value))error='Enter your business name and customer name before printing.';
    else if(!safe($('biz-document-number').value))error='Enter a document number before printing.';
    else if(!safe($('biz-date').value))error='Enter the document issue date.';
    else if(rows.length<1||!rows.every(r=>r.description&&Number.isFinite(r.quantity)&&r.quantity>0&&Number.isFinite(r.rate)&&r.rate>=0&&Number.isFinite(r.gst)&&r.gst>=0&&r.gst<=100))error='Add at least one item with a description, valid quantity, unit price and GST rate (0–100%).';
    else if(!Number.isFinite(discount)||discount<0||discount>100)error='Discount must be between 0 and 100 percent.';
    else if(sellerGstin&&!gstinPattern.test(sellerGstin))error='The supplier GSTIN format appears invalid. Check all 15 characters.';
    else if(customerGstin&&!gstinPattern.test(customerGstin))error='The customer GSTIN format appears invalid. Check all 15 characters.';
    else if(mode!=='none'&&rows.some(r=>r.gst>0)&&!sellerGstin)error='A supplier GSTIN is needed when preparing a GST-taxed tax invoice. If you are not GST-registered, choose No GST calculation.';
    else if(mode==='inter'&&(!safe($('biz-place').value)||!/^\d{2}$/.test(safe($('biz-place-code').value))))error='For inter-state GST, enter the place-of-supply state name and its two-digit state code.';
    else if($('biz-due-date').value&&$('biz-date').value&&$('biz-due-date').value<$('biz-date').value)error='The due date / quotation validity date cannot be earlier than the document date.';
    if(error){saveStatus(error,true);return;}
    $('biz-status').hidden=true;window.print();
  });
  $('biz-convert-quotation').addEventListener('click',()=>{
    if($('biz-document-type').value!=='Quotation')return;
    $('biz-document-type').value='Invoice';$('biz-document-number').value='';
    $('biz-date').value=new Date().toISOString().slice(0,10);$('biz-due-date').value='';
    update();saveStatus('Quotation converted into an invoice draft. Enter a new invoice number and due date, then review every detail before printing.');
  });
  addItem('Item / service','','1','Nos','0','18');
  const DRAFTS_KEY='eus.businessAssistant.drafts.v1',PROFILE_KEY='eus.businessAssistant.profile.v1';
  const fieldIds=['biz-document-type','biz-document-number','biz-date','biz-due-date','biz-seller','biz-seller-address','biz-seller-gstin','biz-place','biz-place-code','biz-reverse-charge','biz-customer','biz-customer-address','biz-delivery-address','biz-customer-gstin','biz-tax-mode','biz-discount','biz-notes','biz-signatory'];
  const sellerIds=['biz-seller','biz-seller-address','biz-seller-gstin','biz-place'];
  const backwardCompatibleFieldIds=['biz-place-code','biz-reverse-charge','biz-delivery-address','biz-signatory'];
  function saveStatus(message,error=false){const el=$('biz-status');el.hidden=false;el.className=error?'notice warn':'notice';el.textContent=message;}
  function readSaved(key,fallback){try{const raw=localStorage.getItem(key);return raw?JSON.parse(raw):fallback;}catch{return fallback;}}
  function writeSaved(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true;}catch{return false;}}
  function draftSnapshot(){return{version:1,fields:Object.fromEntries(fieldIds.map(id=>[id,$(id).value])),items:readItems()};}
  function validDraft(data){
    if(!data||data.version!==1||!data.fields||!Array.isArray(data.items)||data.items.length<1||data.items.length>100)return false;
    if(!fieldIds.every(id=>(typeof data.fields[id]==='string'&&data.fields[id].length<=1000)||(backwardCompatibleFieldIds.includes(id)&&data.fields[id]===undefined)))return false;
    return data.items.every(r=>r&&typeof r.description==='string'&&r.description.length<=180&&typeof r.hsn==='string'&&r.hsn.length<=12&&typeof r.unit==='string'&&r.unit.length<=12&&Number.isFinite(r.quantity)&&r.quantity>0&&Number.isFinite(r.rate)&&r.rate>=0&&Number.isFinite(r.gst)&&r.gst>=0&&r.gst<=100);
  }
  function refreshSavedDrafts(selected=''){
    const select=$('biz-saved-drafts');select.replaceChildren();
    const first=document.createElement('option');first.value='';first.textContent='Choose a saved draft';select.append(first);
    const drafts=readSaved(DRAFTS_KEY,[]);
    if(Array.isArray(drafts))drafts.forEach(d=>{if(!d||typeof d.id!=='string'||typeof d.name!=='string')return;const o=document.createElement('option');o.value=d.id;o.textContent=d.name+' · '+new Date(d.savedAt).toLocaleString();select.append(o);});
    select.value=selected;
  }
  $('biz-save-draft').addEventListener('click',()=>{
    const name=safe($('biz-draft-name').value)||'Untitled draft';
    if(name.length>60){saveStatus('Draft name must be 60 characters or fewer.',true);return;}
    const stored=readSaved(DRAFTS_KEY,[]),drafts=Array.isArray(stored)?stored.filter(d=>d&&typeof d.id==='string'&&d.data):[];
    const id='draft-'+Date.now();drafts.unshift({id,name,savedAt:new Date().toISOString(),data:draftSnapshot()});
    if(!writeSaved(DRAFTS_KEY,drafts.slice(0,20))){saveStatus('Could not save this draft. Check available browser storage.',true);return;}
    refreshSavedDrafts(id);saveStatus('Draft saved on this device in this browser. It is not uploaded or synced.');
  });
  $('biz-load-draft').addEventListener('click',()=>{
    const id=$('biz-saved-drafts').value;if(!id){saveStatus('Choose a saved draft to load.',true);return;}
    const stored=readSaved(DRAFTS_KEY,[]),draft=Array.isArray(stored)?stored.find(d=>d&&d.id===id):null,data=draft&&draft.data;
    if(!validDraft(data)){saveStatus('This saved draft is invalid or from an unsupported version.',true);return;}
    fieldIds.forEach(fid=>{$(fid).value=typeof data.fields[fid]==='string'?data.fields[fid]:(fid==='biz-reverse-charge'?'no':'');});
    items.replaceChildren();data.items.forEach(r=>addItem(r.description,r.hsn,String(r.quantity),r.unit,String(r.rate),String(r.gst)));
    $('biz-draft-name').value=draft.name;update();saveStatus('Draft loaded from this browser.');
  });
  $('biz-profile-save').addEventListener('click',()=>{
    const profile=Object.fromEntries(sellerIds.map(id=>[id,$(id).value]));
    if(!safe(profile['biz-seller'])){saveStatus('Enter your business name before saving the business profile.',true);return;}
    if(!writeSaved(PROFILE_KEY,{version:1,profile})){saveStatus('Could not save the business profile in browser storage.',true);return;}
    saveStatus('Business profile saved locally on this device.');
  });
  $('biz-profile-apply').addEventListener('click',()=>{
    const saved=readSaved(PROFILE_KEY,null);
    if(!saved||saved.version!==1||!saved.profile||!sellerIds.every(id=>typeof saved.profile[id]==='string')){saveStatus('No valid saved business profile was found in this browser.',true);return;}
    sellerIds.forEach(id=>{$(id).value=saved.profile[id];});update();saveStatus('Saved business details applied to this document.');
  });
  refreshSavedDrafts();

})();