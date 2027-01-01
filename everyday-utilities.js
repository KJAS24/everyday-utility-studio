(() => {
  const $ = id => document.getElementById(id);
  const KEY = 'eus.everydayUtilities.ledger.v1';
  const today = () => { const d=new Date(); return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-'); };
  const currentMonth = () => today().slice(0,7);
  const money = paise => new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2}).format((paise||0)/100);
  const safeText = value => String(value ?? '').trim();
  const validDate = value => { if(!/^\\d{4}-\\d{2}-\\d{2}$/.test(value||''))return false;const d=new Date(value+'T00:00:00Z');return !Number.isNaN(d.getTime())&&d.toISOString().slice(0,10)===value; };
  const valid = r => r && typeof r.id==='string' && r.id.length>0 && r.id.length<=100 && ['income','expense'].includes(r.type) && Number.isSafeInteger(r.amountPaise) && r.amountPaise>0 && r.amountPaise<=99999999900 && validDate(r.date) && typeof r.category==='string' && r.category.trim().length>0 && r.category.length<=80 && typeof r.description==='string' && r.description.length<=160 && ['one-off','recurring'].includes(r.frequency) && typeof r.payment==='string' && r.payment.length>0 && r.payment.length<=40;
  function read(){try{const d=JSON.parse(localStorage.getItem(KEY)||'null');return d&&d.version===1&&Array.isArray(d.entries)?d.entries.filter(valid):[];}catch{return [];}}
  let entries=read();
  const write=next=>{try{localStorage.setItem(KEY,JSON.stringify({version:1,entries:next}));return true;}catch{return false;}};
  const selectedMonth=()=>$('eu-month').value||currentMonth();
  const inMonth=r=>r.date.slice(0,7)===selectedMonth() || (r.frequency==='recurring'&&r.date.slice(0,7)<=selectedMonth());
  function status(message,error=false){const el=$('eu-status');el.textContent=message;el.style.color=error?'#a34e43':'#176b62';}
  function render(){
    const monthRows=entries.filter(inMonth), income=monthRows.filter(r=>r.type==='income').reduce((s,r)=>s+r.amountPaise,0), expense=monthRows.filter(r=>r.type==='expense').reduce((s,r)=>s+r.amountPaise,0);
    $('eu-month-income').textContent=money(income);$('eu-month-expense').textContent=money(expense);$('eu-month-balance').textContent=money(income-expense);
    const count=$('eu-entry-count');count.textContent=entries.length+' entr'+(entries.length===1?'y':'ies');
    const body=$('eu-entry-list');body.replaceChildren();
    const ordered=[...entries].sort((a,b)=>b.date.localeCompare(a.date)||b.id.localeCompare(a.id));
    if(!ordered.length){const tr=document.createElement('tr'),td=document.createElement('td');td.colSpan=7;td.textContent='No transactions yet. Add your first entry above.';tr.append(td);body.append(tr);}
    ordered.forEach(r=>{
      const tr=document.createElement('tr');
      [r.date,r.type==='income'?'Income':'Expense',r.category,r.description||'—',r.frequency==='recurring'?'Recurring monthly':'One-off',money(r.amountPaise)].forEach(v=>{const td=document.createElement('td');td.textContent=v;tr.append(td);});
      const actions=document.createElement('td'),edit=document.createElement('button'),del=document.createElement('button');
      edit.type=del.type='button';edit.className=del.className='button secondary eu-action';edit.textContent='Edit';del.textContent='Delete';del.className='button danger eu-action';
      edit.addEventListener('click',()=>loadEdit(r));del.addEventListener('click',()=>{const next=entries.filter(x=>x.id!==r.id);if(!write(next)){status('Could not delete this entry because browser storage is unavailable.',true);return;}entries=next;render();status('Entry deleted.');});
      actions.append(edit,del);tr.append(actions);body.append(tr);
    });
    const totals=new Map();monthRows.filter(r=>r.type==='expense').forEach(r=>totals.set(r.category,(totals.get(r.category)||0)+r.amountPaise));
    const breakdown=$('eu-category-breakdown');breakdown.replaceChildren();
    if(!totals.size){const p=document.createElement('p');p.className='muted';p.textContent='No expense entries for this month.';breakdown.append(p);}
    [...totals.entries()].sort((a,b)=>b[1]-a[1]).forEach(([name,amount])=>{const row=document.createElement('div');row.className='eu-breakdown-row';const label=document.createElement('span'),value=document.createElement('strong');label.textContent=name;value.textContent=money(amount);row.append(label,value);breakdown.append(row);});
  }
  function clearForm(){ $('eu-entry-form').reset();$('eu-edit-id').value='';$('eu-date').value=today();$('eu-frequency').value='one-off';$('eu-form-title').textContent='Add a transaction';$('eu-save').textContent='+ Add transaction';$('eu-cancel-edit').hidden=true; }
  function loadEdit(r){$('eu-edit-id').value=r.id;$('eu-type').value=r.type;$('eu-amount').value=(r.amountPaise/100).toFixed(2);$('eu-date').value=r.date;$('eu-category').value=r.category;$('eu-description').value=r.description;$('eu-frequency').value=r.frequency;$('eu-payment').value=r.payment;$('eu-form-title').textContent='Edit transaction';$('eu-save').textContent='Save changes';$('eu-cancel-edit').hidden=false;window.scrollTo({top:$('eu-entry-form').getBoundingClientRect().top+window.scrollY-80,behavior:'smooth'});}
  $('eu-date').value=today();$('eu-month').value=currentMonth();
  $('eu-entry-form').addEventListener('submit',event=>{
    event.preventDefault();const amount=Number($('eu-amount').value),paise=Math.round(amount*100);
    if(!Number.isFinite(amount)||amount<=0||!Number.isSafeInteger(paise)){status('Enter a valid amount greater than zero.',true);return;}
    const id=$('eu-edit-id').value,old=entries.find(r=>r.id===id);
    const record={id:id||'eu-'+Date.now()+'-'+Math.random().toString(36).slice(2,8),type:$('eu-type').value,amountPaise:paise,date:$('eu-date').value,category:$('eu-category').value,description:safeText($('eu-description').value),frequency:$('eu-frequency').value,payment:$('eu-payment').value};
    if(!record.date||!valid(record)){status('Please check the date and entry details.',true);return;}
    const next=old?entries.map(r=>r.id===id?record:r):[...entries,record];
    if(!write(next)){status('Could not save this entry. Check available browser storage.',true);return;}
    entries=next;clearForm();render();status(old?'Changes saved on this device.':'Entry saved on this device.');
  });
  $('eu-cancel-edit').addEventListener('click',clearForm);$('eu-month').addEventListener('change',render);
  function download(name,type,data){const blob=new Blob([data],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  $('eu-export-json').addEventListener('click',()=>download('everyday-utilities-backup.json','application/json',JSON.stringify({app:'Everyday Utility Studio',module:'Everyday Utilities',version:1,entries},null,2)));
  $('eu-export-csv').addEventListener('click',()=>{const quote=v=>'"'+String(v??'').replace(/"/g,'""')+'"';const rows=[['Date','Type','Category','Description','Frequency','Payment method','Amount INR'],...entries.map(r=>[r.date,r.type,r.category,r.description,r.frequency,r.payment,(r.amountPaise/100).toFixed(2)])];download('everyday-utilities-entries.csv','text/csv;charset=utf-8',rows.map(r=>r.map(quote).join(',')).join('\r\n'));});
  $('eu-import-file').addEventListener('change',async event=>{const file=event.target.files[0];if(!file)return;try{const data=JSON.parse(await file.text());if(!data||data.app!=='Everyday Utility Studio'||data.module!=='Everyday Utilities'||data.version!==1||!Array.isArray(data.entries)||data.entries.length>20000||!data.entries.every(valid)||new Set(data.entries.map(r=>r.id)).size!==data.entries.length)throw new Error('invalid');if(!confirm('Replace the current Everyday Utilities records with '+data.entries.length+' imported entries? Export a backup first if you need the current records.'))return;if(!write(data.entries))throw new Error('storage');entries=data.entries;render();status('Backup restored on this device.');}catch{status('Could not restore this file. Choose a valid Everyday Utilities JSON backup.',true);}finally{event.target.value='';}});
  render();
})();