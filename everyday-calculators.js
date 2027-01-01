(() => {
  const ids=['calc-unit-cost','calc-unit-price','calc-fixed-cost','calc-monthly-volume'];
  const el=id=>document.getElementById(id);
  const money=n=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2}).format(Number.isFinite(n)?n:0);
  const pct=n=>Number.isFinite(n)?n.toFixed(1)+'%':'—';
  function update(){
    const [cost,price,fixed,volume]=ids.map(id=>Number(el(id).value));
    const status=el('calc-status');
    if(ids.some(id=>el(id).value.trim()==='')||[cost,price,fixed,volume].some(n=>!Number.isFinite(n)||n<0)||!Number.isInteger(volume)){
      status.textContent='Enter valid non-negative values. Monthly sales must be a whole number.';return;
    }
    const contribution=price-cost,margin=price>0?contribution/price*100:NaN,markup=cost>0?contribution/cost*100:NaN;
    el('calc-contribution').textContent=money(contribution);
    el('calc-margin').textContent=pct(margin);
    el('calc-markup').textContent=pct(markup);
    el('calc-revenue').textContent=money(price*volume);
    el('calc-result').textContent=money(contribution*volume-fixed);
    el('calc-breakeven').textContent=contribution>0?Math.ceil(fixed/contribution).toLocaleString('en-IN')+' units':(fixed===0?'0 units':'Not reachable');
    status.textContent=contribution>0?'Contribution is positive. Break-even assumes the entered unit cost and fixed monthly costs remain constant.':'Selling price must exceed variable cost to reach break-even with positive contribution.';
  }
  ids.forEach(id=>el(id).addEventListener('input',update));
  update();
})();