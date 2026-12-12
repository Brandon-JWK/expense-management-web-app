'use strict';
(() => {
  const L=window.Ledger, i=window.icon, $=q=>document.querySelector(q);
  const rail=$('#rail'), main=$('#main'), dialog=$('#modal'), notice=$('#notice');
  const mobileHeader=$('#mobile'), scrim=$('#nav-scrim'), skip=$('.skip');
  const mobile=matchMedia('(max-width: 860px)');
  const STORAGE='expenses.sgd.v1', SAMPLE='2026-11-30';
  const money=n=>(n<0?'−':'')+'S$'+(Math.abs(n)/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
  const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
  const cap=s=>s[0].toUpperCase()+s.slice(1);
  const fmt=(d,options)=>new Date(d).toLocaleDateString('en-GB',{...options,timeZone:'UTC'});
  const dateName=d=>fmt(d,{day:'numeric',month:'short',year:'numeric'});
  const monthName=d=>fmt(d,{month:'long',year:'numeric'});
  const month=d=>d.slice(0,7);
  const last=m=>L.shift(L.monthStep(m,1)+'-01',-1);
  const today=()=>L.localDate();
  const anchor=m=>month(today())===m?today():last(m);
  const validMonth=m=>/^(19|20|21)\d\d-(0[1-9]|1[0-2])$/.test(m);
  const glyph=c=>`<span class="glyph" style="--tint:${c.color}">${i(c.icon,19)}</span>`;
  const dot=c=>`<span class="dot" style="background:${c.color}"></span>`;
  const btn=(action,text,cls='',attrs='')=>`<button type="button" data-action="${action}" class="${cls}" ${attrs}>${text}</button>`;
  const mini=(action,key,label,attrs='')=>btn(action,i(key,18),'mini',`aria-label="${label}" title="${label}" ${attrs}`);
  const link=(action,label,attrs='')=>btn(action,label+i('arrow',16),'link',attrs);
  const options=(items,id)=>items.map(c=>`<option value="${c.id}" ${id===c.id?'selected':''}>${esc(c.name)}</option>`).join('');
  const periods=L.periods.map(id=>({id,name:cap(id)}));
  const pages=['overview','transactions','budgets','categories','insights','trash'];
  let state, sample=true, date=SAMPLE, page='overview', period='monthly', filter='', query='', index=0;
  let accounts=false, user=null, busy=false, timer, noticeUndo, storageOK=true, sessionError=false;
  const category=id=>state.categories.find(v=>v.id===id);
  const bySpend=s=>s.categories.filter(c=>c.spent).sort((a,b)=>b.spent-a.spent);
  const meter=(spent,limit)=>`<div class="meter" aria-hidden="true"><span style="width:${Math.min(100,spent/limit*100)}%"></span></div>`;
  const nothing=(text,cta='')=>`<div class="empty">${i('layers',28)}<p>${text}</p>${cta}</div>`;
  const monthPicker=()=>`<div class="picker">
    ${mini('prev','left','Previous month',month(date)==='1900-01'?'disabled':'')}
    ${btn('jump',i('calendar',17)+monthName(date),'jump')}
    ${mini('next','right','Next month',month(date)==='2199-12'?'disabled':'')}</div>`;
  function toast(text,undo){
    clearTimeout(timer); noticeUndo=undo;
    notice.innerHTML=esc(text)+(undo?btn('undo','Undo'):'');
    timer=setTimeout(()=>{notice.textContent='';},5500);
  }
  function navigation(){
    const brand=`<div class="brand"><img src="mark.svg" alt="" width="35" height="35">Expense<span>Manager</span></div>`;
    mobileHeader.innerHTML=brand+mini('menu','menu','Open navigation','aria-controls="rail" aria-expanded="false"');
    const nav=k=>btn('go',i(k)+cap(k),'nav',`data-page="${k}" ${page===k?'aria-current="page"':''}`);
    rail.innerHTML=`<div class="row">${brand}${mini('close-menu','close','Close navigation')}</div>
      <nav aria-label="Main"><p class="eyebrow">Workspace</p>${pages.slice(0,-1).map(nav).join('')}</nav>
      <div class="bottom">${nav('trash')}
      ${btn('workspace',`<span class="avatar">${i(user?'user':'layers')}</span><span class="identity"><b>${user?esc(user):sample?'Demo workspace':'My workspace'}</b><small>${user?'Signed in':sample?'Sample data':'This browser'}</small></span>${i('right',16)}`,'profile')}</div>`;
  }
  function setMenu(open,restoreFocus=false){
    const trigger=mobileHeader.querySelector('button');
    if(!trigger)return;
    rail.classList.toggle('open',open);
    rail.inert=mobile.matches&&!open;
    main.inert=mobileHeader.inert=skip.inert=notice.inert=open;
    trigger.setAttribute('aria-expanded',String(open));
    if(open)rail.querySelector('button').focus();
    else if(restoreFocus&&mobile.matches)trigger.focus();
  }
  function heading(){
    const actions={
      overview:['expense','Add expense'],transactions:['expense','Add expense'],
      budgets:['budget','Set budget'],categories:['category','Add category'],insights:['expense','Add expense']
    };
    const a=actions[page];
    return `<div class="heading"><h1>${cap(page)}</h1><div class="actions">
      ${a?monthPicker()+btn(a[0],i('plus',18)+a[1],'primary'):''}</div></div>
      ${storageOK?'':'<p class="warn">Browser storage is unavailable. Export your entries before closing this tab.</p>'}
      ${sessionError?'<p class="warn">Accounts are offline. Showing local data. Reload to retry.</p>':''}`;
  }
  function compare(n,prev){
    if(!n) return '<small>No expenses recorded</small>';
    if(!prev) return '<small>No previous spending</small>';
    const d=(n-prev)/prev;
    return `<small><strong class="change ${d>0?'up':''}">${i(d>0?'rise':d<0?'drop':'minus',14)}<span class="sr">${d>0?'Up':d<0?'Down':'Unchanged'} </span>${(Math.abs(d)*100).toFixed(1)}%</strong> vs last month</small>`;
  }
  function metrics(s,p){
    const days=Number(last(month(date)).slice(-2));
    const waves=Array.from({length:16},(_,j)=>`<path d="M${240+j*5} -15 Q${165+j*5} 65 ${280+j*6} 96 T400 182"/>`).join('');
    const card=(key,label,value,footer)=>btn('entries',`<span class="stat-label">${label}<span>${i(key,19)}</span></span><b>${value}</b>${footer}`,'stat box');
    return `<div class="metrics">
      ${btn('limits',`<svg class="waves" viewBox="0 0 360 170" preserveAspectRatio="none" aria-hidden="true">${waves}</svg>
        <span class="stat-label">Budget ${s.remaining<0?'exceeded':'remaining'}<span>${i('wallet',19)}</span></span>
        <b>${s.limit?money(Math.abs(s.remaining)):'Set a budget'}</b>
        ${s.limit?meter(s.used,s.limit)+`<small>${(100*s.used/s.limit).toFixed(0)}% used <span>of ${money(s.limit)}</span></small>`:'<small>Plan your monthly limits</small>'}`,'stat hero box')}
      ${card('receipt','Total spent',money(s.spent),compare(s.spent,p.spent))}
      ${card('calendar','Daily average',money(Math.round(s.spent/days)),`<small>Across ${days} calendar days</small>`)}
    </div>${s.unplanned?`<p class="hint">${money(s.unplanned)} spent outside monthly budgets. ${link('limits','Review budgets')}</p>`:''}`;
  }
  function daily(entries,m){
    const sums=Array(Number(last(m).slice(-2))).fill(0);
    for(const e of entries) sums[Number(e.date.slice(-2))-1]+=e.cents;
    return sums.map((n,j)=>sums[j]=n+(sums[j-1]||0));
  }
  function trend(s,p){
    const m=month(date), a=daily(s.entries,m), b=daily(p.entries,L.monthStep(m,-1));
    const compact=window.innerWidth<580, w=compact?330:580, h=222, left=compact?45:60, right=w-16;
    const step=Math.max(1,Math.ceil(Math.max(s.spent,p.spent)/4/100));
    const unit=Math.pow(10,Math.floor(Math.log10(step)));
    const gap=Math.ceil(step/unit)*unit*100;
    // Keep the same day scale as the data table. Each line ends on its own last day.
    const days=Math.max(a.length,b.length);
    const x=j=>left+(right-left)*j/(days-1), y=n=>190-n/(gap*4)*170;
    const line=series=>'M'+series.map((n,j)=>x(j)+','+y(n)).join(' L');
    const axis=n=>n>=1e8?(n/1e8).toFixed(1)+'m':n>=1e5?+(n/1e5).toFixed(1)+'k':n/100;
    const grid=[0,1,2,3,4].map(j=>`<line x1="${left}" x2="${right}" y1="${y(j*gap)}" y2="${y(j*gap)}"/><text x="${left-10}" y="${y(j*gap)+4}" text-anchor="end">${axis(j*gap)}</text>`).join('');
    const ticks=[1,5,10,15,20,25,days].map(n=>`<text x="${x(n-1)}" y="215" text-anchor="middle">${n}</text>`).join('');
    const targets=a.map((v,j)=>`<g class="point"><line x1="${x(j)}" x2="${x(j)}" y1="15" y2="190"/><circle cx="${x(j)}" cy="${y(v)}" r="4"/><rect x="${x(j)-x(1)/2+left/2}" y="0" width="${x(1)-left}" height="195" fill="transparent" data-tip="${j+1} ${fmt(date,{month:'short'})} · ${money(v)}" data-x="${x(j)/w*100}"/></g>`).join('');
    return `<section class="box chart"><div class="row"><h2>Spending trend</h2>${btn('daily','View data','link')}</div>
      <div class="legend"><span>${monthName(date)}</span><span>${monthName(L.monthStep(m,-1)+'-01')}</span></div>
      ${s.spent||p.spent?`<div class="plot"><svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Cumulative spending in SGD by day. Use View data for figures.">
        <defs><linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#25b28f" stop-opacity=".23"/><stop offset="1" stop-color="#25b28f" stop-opacity=".01"/></linearGradient></defs>
        ${grid}${ticks}<path class="trend-area" d="${line(a)} L${x(a.length-1)},190 L${left},190Z" fill="url(#fade)"/>
        <path d="${line(b)}" fill="none" stroke="#99a6b5" stroke-dasharray="5 5" stroke-width="2.2"/>
        <path class="trend-line" pathLength="1" d="${line(a)}" fill="none" stroke="#098769" stroke-linejoin="round" stroke-width="3"/>
        <circle class="trend-end" cx="${x(a.length-1)}" cy="${y(s.spent)}" r="5"/>${targets}</svg><output hidden></output></div>`:nothing('No spending in either month.')}</section>`;
  }
  function breakdown(s){
    const list=bySpend(s);
    let offset=0;
    const slices=list.slice(0,5);
    if(list.length>5) slices.push({color:'#87939c',spent:list.slice(5).reduce((v,c)=>v+c.spent,0)});
    const arcs=slices.map(c=>{
      const len=c.spent/s.spent*100;
      const arc=`<circle r="44" cx="55" cy="55" pathLength="100" stroke="${c.color}" stroke-dasharray="${Math.max(.01,len-(list.length===1?0:Math.min(len*.15,.9)))} 100" stroke-dashoffset="-${offset}"/>`;
      offset+=len;return arc;
    }).join('');
    return `<section class="box breakdown"><div class="row"><h2>By category</h2>${link('go','View all','data-page="categories"')}</div>
      ${s.spent?`<div class="composition"><div class="ring"><svg viewBox="0 0 110 110" aria-hidden="true">${arcs}</svg><div><b>${s.entries.length}</b><small>Expenses</small></div></div>
      <div class="key">${list.slice(0,5).map(c=>btn('entries',dot(c)+`<span>${esc(c.name)}</span><b>${money(c.spent)}</b>`,'keyitem',`data-id="${c.id}"`)).join('')}
      ${list.length>5?btn('others',`<span class="dot"></span><span>Others</span><b>${money(slices[5].spent)}</b>`,'keyitem'):''}</div></div>`:nothing('No expenses this month.',link('expense','Record an expense'))}</section>`;
  }
  function rows(list,trash=false){
    return `<div class="table"><div class="entry titles"><span>Description</span><span>Category</span><span>Date</span><span>Amount</span></div>
      ${list.map(e=>{
        const c=category(e.category);
        return btn(trash?'restore':'expense',`<span class="name">${glyph(c)}<b>${esc(e.name)}</b></span>
          <span class="tag">${dot(c)}${esc(c.name)}</span><span class="when">${dateName(e.date)}</span>
          <b class="amount">${money(e.cents)}</b>${i(trash?'restore':'right',16)}`,'entry',`data-id="${e.id}" title="${trash?'Restore':'Edit'} expense"`);
      }).join('')}</div>`;
  }
  function overview(s,p){
    return metrics(s,p)+`<div class="charts">${trend(s,p)}${breakdown(s)}</div>
      <section class="box history"><div class="row"><h2>Recent expenses</h2>${link('entries','View all')}</div>
      ${s.entries.length?rows(s.entries.slice(0,5)):nothing('No expenses for '+monthName(date)+'.',link('expense','Record an expense'))}</section>`;
  }
  function matching(){
    return L.select(state,date).filter(e=>(!filter||filter===e.category)&&e.name.toLowerCase().includes(query.trim().toLowerCase()));
  }
  function results(){
    const list=matching(), start=index*10;
    return `<div class="row results"><b>${list.length} expenses · ${money(L.sum(list))}</b>
      ${btn('export',i('export',16)+'Export CSV','secondary',list.length?'':'disabled')}</div>
      ${list.length?rows(list.slice(start,start+10))+`<div class="pager">${mini('back','left','Previous page',index?'':'disabled')}Page ${index+1} of ${Math.ceil(list.length/10)}${mini('more','right','Next page',start+10>=list.length?'disabled':'')}</div>`:nothing('No matching expenses.',filter||query?link('entries','Clear filters'):link('expense','Record an expense'))}`;
  }
  function updateResults(enter=false){
    const container=$('#results');
    container.innerHTML=results();
    if(enter)container.querySelector('.table,.empty').classList.add('enter');
  }
  function transactions(){
    return `<section class="box history"><div class="tools"><label class="search">${i('search',18)}
      <input id="query" type="search" value="${esc(query)}" placeholder="Search expenses" aria-label="Search expenses"></label>
      <select id="filter" aria-label="Filter by category"><option value="">All categories</option>${options(state.categories,filter)}</select></div>
      <div id="results">${results()}</div></section>`;
  }
  function budgets(){
    const s=L.summary(state,date,period);
    const [a,b]=L.windowFor(date,period);
    return `<div class="tools"><select aria-label="Budget period" id="period">${options(periods,period)}</select>
      <label>As of <input type="date" id="asof" min="1900-01-01" max="2199-12-31" value="${date}"></label></div>
      <p class="hint">${dateName(a)} – ${dateName(L.shift(b,-1))} · ${money(s.used)} used of ${money(s.limit)}. ${money(s.unplanned)} outside these budgets. Limits repeat each period.</p>
      ${s.planned.length?`<div class="cards">${s.planned.map(c=>`<section class="box tile ${c.ratio>1?'over':''}">
        <div class="row"><h2>${glyph(c)}${esc(c.name)}</h2>${mini('budget','edit','Edit '+esc(c.name)+' budget',`data-id="${c.budget.id}"`)}</div>
        <p><b>${money(c.spent)}</b> of ${money(c.budget.cents)}</p>${meter(c.spent,c.budget.cents)}
        <div class="row"><strong>${Math.round(c.ratio*100)}%</strong><span>${money(Math.abs(c.budget.cents-c.spent))} ${c.ratio>1?'over':'left'}</span></div>
        ${link('budget-items','View expenses',`data-id="${c.id}"`)}</section>`).join('')}</div>`:nothing('No '+period+' budgets.',link('budget','Set a budget'))}`;
  }
  function categories(s){
    return `<div class="cards">${s.categories.map(c=>`<section class="box tile">
      <div class="row"><h2>${glyph(c)}${esc(c.name)}</h2>${mini('category','edit','Edit '+esc(c.name),`data-id="${c.id}"`)}</div>
      <p><b>${money(c.spent)}</b> · ${s.spent?(100*c.spent/s.spent).toFixed(1):0}% of spending</p>
      ${link('entries','View expenses',`data-id="${c.id}"`)}</section>`).join('')}</div>`;
  }
  function insights(s,p){
    if(!s.entries.length) return `<section class="box">${nothing('No expenses recorded for '+monthName(date)+'.',link('expense','Record an expense'))}</section>`;
    const changes=s.categories.map(c=>({...c,diff:c.spent-p.categories.find(v=>v.id===c.id).spent})).sort((a,b)=>Math.abs(b.diff)-Math.abs(a.diff));
    const top=changes[0], over=s.planned.filter(c=>c.ratio>1);
    const close=s.planned.filter(c=>c.ratio>=0.8&&c.ratio<=1).sort((a,b)=>b.ratio-a.ratio);
    const alerts=close.map(c=>btn('entries',glyph(c)+esc(c.name)+' · '+money(c.budget.cents-c.spent)+' left'+i('right',16),'item','data-id="'+c.id+'"')).join('');
    return `<section class="box"><h2>Monthly review</h2>
      <p>${!p.spent?'No prior spending to compare.':s.spent===p.spent?'Spending is unchanged from last month.':`Spending is ${money(Math.abs(s.spent-p.spent))} ${s.spent>p.spent?'higher':'lower'} than in ${monthName(L.shift(month(date)+'-01',-1))}.`}
      ${p.spent&&top.diff?`The largest change was in ${esc(top.name)} (${top.diff>0?'+':''}${money(top.diff)}).`:''}</p>
      <p>${over.length?`Over budget in ${over.map(c=>esc(c.name)+' by '+money(c.spent-c.budget.cents)).join(', ')}.`:'No monthly limits exceeded.'}
      ${s.unplanned?money(s.unplanned)+' spent without a monthly limit.':''} ${link('limits','Review limits')}</p>${close.length?'<h2>At least 80% used</h2>'+alerts:''}</section>
      <section class="box"><h2>Change by category</h2><p>Selected month compared with the full previous month</p>
      ${changes.map(c=>btn('entries',`<span class="name">${glyph(c)}${esc(c.name)}</span><span>${money(c.spent)}</span><b class="${c.diff>0?'red':'green'}">${c.diff>0?'+':''}${money(c.diff)}</b>`,'insight',`data-id="${c.id}"`)).join('')}</section>`;
  }
  function trash(){
    const list=state.expenses.filter(e=>e.deleted).sort((a,b)=>b.date.localeCompare(a.date));
    return `<section class="box history"><div class="row"><h2>Deleted expenses · all dates</h2></div>${list.length?'<p>Choose an expense to restore it.</p>'+rows(list,true):nothing('Trash is empty.')}</section>`;
  }
  function render(enter=false){
    // Full renders replace controls. Keep focus on the equivalent control when it survives.
    const active=document.activeElement;
    const focusMatches=()=>active.id?[main.querySelector('#'+CSS.escape(active.id))]:
      [...main.querySelectorAll('button[data-action]')].filter(button=>
        ['action','id','page'].every(key=>button.dataset[key]===active.dataset[key]));
    const focusIndex=main.contains(active)&&active!==main?focusMatches().indexOf(active):-1;
    const s=L.summary(state,date), prev=L.shift(month(date)+'-01',-1);
    const p=validMonth(month(prev))?L.summary(state,prev):L.summary({...state,expenses:[]},'1900-01-01');
    main.innerHTML=heading()+({overview,transactions,budgets,categories,insights,trash})[page](s,p);
    if(enter)main.querySelectorAll(':scope > :not(.heading,.tools,.warn)').forEach(section=>section.classList.add('enter'));
    if(focusIndex>=0){
      const replacement=focusMatches()[focusIndex];
      const fallback=active.closest('.picker')?main.querySelector('.jump'):main;
      (replacement&&!replacement.disabled?replacement:fallback).focus({preventScroll:true});
    }
    document.title=cap(page)+' · Expense Management Web App';
  }
  function go(next,id=''){
    page=next;index=0;filter=id;query='';
    navigation();render(true);main.focus({preventScroll:true});window.scrollTo(0,0);
  }
  function modal(title,body,action='',save='Save',id='',remove=''){
    dialog.innerHTML=`<form data-kind="${action}" data-id="${id}"><div class="row"><h2 id="modal-title">${title}</h2>${mini('close','close','Close')}</div>${body}
      <p id="error" role="alert"></p>${action?`<footer>${remove?btn(remove,'Remove','danger',`data-id="${id}"`):''}${btn('close','Cancel','secondary')}<button class="primary" type="submit">${save}</button></footer>`:''}</form>`;
    const initial=dialog.querySelector('input,select')||dialog.querySelector('button');
    initial.autofocus=true;
    if(dialog.open)initial.focus();
    else dialog.showModal();
    dialog.scrollTop=0;
  }
  function editor(kind,id){
    const obj=state[kind==='category'?'categories':kind+'s'].find(v=>v.id===id);
    const label=(name,html)=>`<label>${name}${html}</label>`;
    const name=(title,len)=>label(title,`<input required name="name" maxlength="${len}" value="${esc(obj?.name||'')}">`);
    const amount=label('Amount (SGD)',`<input required name="amount" inputmode="decimal" placeholder="0.00" value="${obj?(obj.cents/100).toFixed(2):''}">`);
    const cats=state.categories.filter(c=>kind==='expense'||!state.budgets.some(b=>b.category===c.id&&b.id!==id));
    const select=label('Category',`<select name="category">${options(cats,obj?.category||filter)}</select>`);
    const title=(id?'Edit ':kind==='budget'?'Set ':'Add ')+kind;
    if(kind==='expense') modal(title,name('Description',80)+amount+select+label('Date',`<input name="date" type="date" required min="1900-01-01" max="2199-12-31" value="${obj?.date||date}">`),kind,'Save expense',id,id?'trash':'');
    if(kind==='budget'){
      if(!cats.length)return modal('All categories have a budget','<p>Edit an existing limit or create another category.</p>'+link('category','Add category'));
      modal(title,select+amount+label('Repeats',`<select name="period">${options(periods,obj?.period||period)}</select>`)+'<small>One repeating limit per category. Changes also apply to past periods.</small>',kind,'Save budget',id,id?'removeBudget':'');
    }
    if(kind==='category'){
      const choices=(title,key,values,selected)=>`<fieldset><legend>${title}</legend>${values.map(v=>`<label class="choice"><input type="radio" name="${key}" value="${v}" aria-label="${v}" ${v===selected?'checked':''}><span>${key==='icon'?i(v):dot({color:v})}</span></label>`).join('')}</fieldset>`;
      modal(title,name('Category name',32)+choices('Icon','icon',L.icons,obj?.icon||'tag')+choices('Colour','color',L.palette,obj?.color||L.palette[0]),kind,'Save category',id,id?'removeCategory':'');
    }
  }
  function dailyTable(){
    const m=month(date), before=L.monthStep(m,-1);
    const a=daily(L.select(state,date),m), b=daily(validMonth(before)?L.select(state,before+'-01'):[],before);
    modal('Cumulative spending',`<table><caption>Running totals in SGD</caption><thead><tr><th>Day</th><th>${monthName(date)}</th><th>${monthName(before+'-01')}</th></tr></thead><tbody>
      ${Array.from({length:Math.max(a.length,b.length)},(_,j)=>`<tr><td>${j+1}</td><td>${a[j]==null?'—':money(a[j])}</td><td>${b[j]==null?'—':money(b[j])}</td></tr>`).join('')}</tbody></table>`);
  }
  function workspace(){
    modal('Workspace',user?`<p>Signed in as ${esc(user)}. Data is saved in the connected database.</p>${btn('logout','Sign out','secondary')}`:
      `<p>${sample?'Explore six months of fictional expenses.':'Records stay in this browser on this device.'} Browser storage is unencrypted. Use sample data on shared devices.</p>
        ${btn('switch',sample?'Open personal workspace':'Open sample data','secondary')} ${sample?btn('reset','Reset demo','link'):''}
        ${accounts?`<p>Use a separate database account. Local records stay in this browser.</p>${btn('login','Sign in','primary')} ${btn('register','Create account','secondary')}`:'<p>Local mode · SGD · Singapore time</p>'}`);
  }
  function storageKey(){return STORAGE+(sample?'.sample':'.personal');}
  function loadLocal(){
    user=null;storageOK=true;
    try{
      sample=localStorage.getItem(STORAGE+'.mode')!=='personal';
      const raw=localStorage.getItem(storageKey());
      state=raw?JSON.parse(raw):sample?L.demo():L.empty();
      if(!Array.isArray(state.expenses)||!Array.isArray(state.categories)||!Array.isArray(state.budgets)) throw Error();
    }catch{storageOK=false;sample=true;state=L.demo();}
    date=sample?SAMPLE:today();
  }
  function persist(next){
    if(storageOK){
      try{
        const saved=JSON.parse(localStorage.getItem(storageKey())||'null');
        if((saved?.version||0)!==state.version)throw new Error('stale');
        localStorage.setItem(storageKey(),JSON.stringify(next));
      }catch(err){throw Error(err.message==='stale'?'Changed in another tab. Reload before saving.':'Could not save. Check browser storage.');}
    }
    state=next;
  }
  async function api(path,body){
    const res=await fetch('/api/'+path,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{cache:'no-store'});
    const data=await res.json();
    if(!res.ok)throw Error(data.error||'Could not save. Please retry.');
    return data;
  }
  function showError(e){
    if(dialog.open)$('#error').textContent=e.message;
    else toast(e.message);
  }
  async function save(op){
    if(busy)return;
    busy=true;
    try{
      const next=L.change(state,op);
      if(user)state=(await api('change',{workspace:user,version:state.version,operation:op})).state;
      else persist(next);
      if(op.type==='expense' && month(op.date)!==month(date))date=op.date;
      if(op.type==='budget')period=op.period;
      if(op.type==='expense'&&page==='transactions'&&(!matching().some(e=>e.id===op.id))){
        query='';filter='';index=0;
      }
      if(op.type==='removeCategory'&&op.id===filter)filter='';
      if(page==='transactions' && index && index*10>=matching().length)index--;
      dialog.close();render();
      toast(({trash:'Moved to Trash',restore:'Expense restored',removeCategory:'Category removed',removeBudget:'Budget removed'})[op.type]||cap(op.type)+' saved',op.type==='trash'?op.id:null);
    }catch(e){showError(e);}finally{busy=false;}
  }
  function chooseMonth(m){
    if(!validMonth(m))throw Error('Select a month from January 1900 to December 2199.');
    date=anchor(m);index=0;dialog.close();render(true);
  }
  async function action(el){
    const {action:k,id='',page:next}=el.dataset;
    if(busy)return;
    switch(k){
      case 'menu':setMenu(true);break;
      case 'close-menu':setMenu(false,true);break;
      case 'close':dialog.close();break;
      case 'go':go(next);break;
      case 'limits':period='monthly';go('budgets');break;
      case 'entries':dialog.close();go('transactions',id);break;
      case 'others':{
        const groups=bySpend(L.summary(state,date)).slice(5);
        modal('Other categories',`<p>${monthName(date)} · ${money(groups.reduce((sum,c)=>sum+c.spent,0))} spent</p>`+
          groups.map(c=>btn('entries',`<span class="name">${glyph(c)}${esc(c.name)}</span><b>${money(c.spent)}</b>`,'item',`data-id="${c.id}"`)).join(''));
        break;
      }
      case 'budget-items':{
        const r=L.select(state,date,period).filter(e=>e.category===id);
        modal(esc(category(id).name)+' · '+cap(period),r.length?`<p>${money(L.sum(r))} spent</p>`+r.map(e=>btn('expense',`<span>${esc(e.name)} · ${dateName(e.date)}</span><b>${money(e.cents)}</b>`,'item',`data-id="${e.id}"`)).join(''):nothing('No expenses in this period.'));
        break;
      }
      case 'prev':case 'next':chooseMonth(L.monthStep(month(date),k==='prev'?-1:1));break;
      case 'jump':modal('Select month',`<label>Month<input type="month" required name="month" value="${month(date)}" min="1900-01" max="2199-12"></label>${btn('today','Current month','link')}`,'jump','Apply');break;
      case 'today':chooseMonth(month(today()));break;
      case 'daily':dailyTable();break;
      case 'back':case 'more':{
        index+=k==='more'?1:-1;
        updateResults(true);
        const same=$('.pager [data-action="'+k+'"]');
        (same.disabled?$('.pager button:not(:disabled)'):same).focus({preventScroll:true});
        break;
      }
      case 'expense':case 'budget':case 'category':editor(k,id);break;
      case 'removeCategory':case 'removeBudget':modal('Remove '+(k==='removeBudget'?'budget':'category')+'?','<p>This change cannot be undone. Existing expenses are kept.</p>',k,'Remove',id);break;
      case 'trash':case 'restore':await save({type:k,id});break;
      case 'undo':if(noticeUndo)await save({type:'restore',id:noticeUndo});break;
      case 'export':{
        const a=document.createElement('a');
        a.download='expenses-'+month(date)+'.csv';
        a.href=URL.createObjectURL(new Blob([L.csv(matching(),state.categories)],{type:'text/csv;charset=utf-8'}));
        a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);break;
      }
      case 'workspace':workspace();break;
      case 'reset':modal('Reset sample data?','<p>This replaces changes to the sample ledger. Personal records stay untouched.</p>','reset','Reset demo');break;
      case 'switch':
        localStorage.setItem(STORAGE+'.mode',sample?'personal':'sample');loadLocal();dialog.close();notice.textContent='';go('overview');break;
      case 'login':case 'register':{
        const title=k==='login'?'Sign in':'Create account';
        modal(title,`<label>Email<input type="email" name="email" autocomplete="email" required maxlength="200"></label>
          <label>Password<input type="password" name="password" autocomplete="${k==='login'?'current':'new'}-password" minlength="12" maxlength="128" required></label><small>Use 12 to 128 characters.</small>`,k,title);break;
      }
      case 'logout':await api('logout',{});loadLocal();dialog.close();notice.textContent='';go('overview');break;
    }
  }
  document.addEventListener('click',e=>{
    const el=e.target.closest('button[data-action]');
    if(!el)return;
    if(rail.classList.contains('open')&&el.dataset.action!=='close-menu')setMenu(false,true);
    action(el).catch(showError);
  });
  scrim.addEventListener('click',()=>setMenu(false,true));
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&rail.classList.contains('open'))setMenu(false,true);
  });
  dialog.addEventListener('submit',async e=>{
    e.preventDefault();if(busy)return;
    const {kind,id}=e.target.dataset;
    const data=Object.fromEntries(new FormData(e.target));
    try{
      if(kind==='jump')return chooseMonth(data.month);
      if(kind==='reset'){
        const demo=L.demo();demo.version=state.version+1;persist(demo);date=SAMPLE;dialog.close();go('overview');toast('Sample data reset');return;
      }
      if(kind==='login'||kind==='register'){
        busy=true;
        const r=await api(kind,data);
        state=r.state;user=r.user;date=today();sample=false;dialog.close();notice.textContent='';go('overview');return;
      }
      await save({...data,type:kind,id:id||crypto.randomUUID()});
    }catch(err){showError(err);}finally{busy=false;}
  });
  main.addEventListener('input',e=>{
    if(e.target.id==='query'){query=e.target.value;index=0;updateResults();}
  });
  main.addEventListener('change',e=>{
    const {id,value}=e.target;
    if(id==='filter'){filter=value;index=0;updateResults(true);}
    if(id==='period'){period=value;render(true);}
    if(id==='asof'){if(e.target.validity.valid&&value)date=value;render(true);}
  });
  main.addEventListener('pointerover',e=>{
    const out=$('.plot output');
    if(!out)return;
    const {tip,x}=e.target.dataset;
    out.hidden=!tip;
    if(tip){out.textContent=tip;out.style.left=Math.max(22,Math.min(78,Number(x)))+'%';}
  });
  main.addEventListener('pointerleave',()=>{const out=$('.plot output');if(out)out.hidden=true;});
  mobile.addEventListener('change',()=>setMenu(false,rail.contains(document.activeElement)));
  matchMedia('(max-width: 579px)').addEventListener('change',()=>{if(page==='overview'&&state){const chart=$('.chart');if(chart){const prev=L.shift(month(date)+'-01',-1);chart.outerHTML=trend(L.summary(state,date),validMonth(month(prev))?L.summary(state,prev):{entries:[],spent:0});}}});
  async function start(){
    loadLocal();
    if(location.protocol!=='file:'){
      try{
        const r=await api('session');
        accounts=r.accounts;
        if(r.user){state=r.state;user=r.user;date=today();sample=false;}
      }catch{sessionError=true;}
    }
    navigation();
    setMenu(false);
    render(true);
  }
  start();
})();
