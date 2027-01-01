(() => {
  const hub=document.querySelector('.tool-hub');
  const hero=document.querySelector('.hero');
  const back=document.getElementById('workspace-back');
  const views=['application-guide','photo-resizer','signature-studio','pdf-studio','business-assistant','finance-planner'];
  const financeSections=['finance-overview','finance-investments','finance-properties','finance-records','finance-budget','finance-goals','finance-simulator','finance-protection','finance-data'];
  const sections=views.map(id=>document.getElementById(id)).filter(Boolean);
  const hide=el=>el&&el.classList.add('view-hidden');
  const show=el=>el&&el.classList.remove('view-hidden');
  function render(id,targetId=null){
    const valid=views.includes(id)?id:null;
    const home=!valid;
    show(hub);
    if(home){show(hero);sections.forEach(hide);}
    else{hide(hero);hide(hub);sections.forEach(el=>el.id===valid?show(el):hide(el));}
    const finance=document.getElementById('finance-planner');
    if(valid==='finance-planner'){
      const active=financeSections.includes(targetId)?targetId:'finance-overview';
      financeSections.forEach(sectionId=>{
        const section=document.getElementById(sectionId);
        if(section)section.classList.toggle('finance-section-current',sectionId===active || (active==='finance-simulator'&&sectionId==='finance-goals'));
      });
      finance.querySelectorAll('.finance-nav a').forEach(link=>{
        const selected=link.getAttribute('href')==='#'+active || (active==='finance-simulator'&&link.getAttribute('href')==='#finance-goals');
        if(selected)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');
      });
    }
    if(valid==='application-guide')show(document.getElementById('document-disclaimer'));
    else hide(document.getElementById('document-disclaimer'));
    back.hidden=home;
    document.title=home?'Everyday Utility Studio | Private browser tools':(document.querySelector('#'+valid+' h2')?.textContent||'Document tool')+' | Everyday Utility Studio';
    if(targetId)requestAnimationFrame(()=>document.getElementById(targetId)?.scrollIntoView({behavior:'smooth',block:'start'}));
    else window.scrollTo(0,0);
  }
  function routeFromHash(){
    const id=location.hash.replace(/^#/,'');
    if(views.includes(id)){render(id);return;}
    if(financeSections.includes(id)){render('finance-planner',id);return;}
    render(null);
  }
  document.querySelectorAll('.tool-tile').forEach(tile=>tile.addEventListener('click',event=>{
    const href=tile.getAttribute('href')||'';
    // Only handle in-page workspace routes. Let standalone workspaces such as
    // Creator Studio follow their normal document navigation.
    if(!href.startsWith('#'))return;
    event.preventDefault();
    const id=href.slice(1);
    if(!views.includes(id))return;
    history.pushState({toolView:id},'', '#'+id);
    render(id);
  }));
  back.addEventListener('click',()=>{
    if(history.state&&history.state.toolView)history.back();
    else{history.pushState({},'',location.pathname+location.search);render(null);}
  });
  window.addEventListener('popstate',routeFromHash);
  window.addEventListener('hashchange',routeFromHash);
  routeFromHash();
})();
