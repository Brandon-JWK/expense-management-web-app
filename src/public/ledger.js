// Pure calculations and mutations shared by the local demo and the Express API.
(function (scope) {
  'use strict';
  const periods = ['monthly', 'weekly', 'daily', 'yearly'];
  const icons = ['food','train','bag','home','film','heart','cart','coffee','book','bolt','plane','tag'];
  const palette = ['#16866d','#8071db','#e79b40','#4887d9','#df7586','#269ab0','#8c735c','#69778f'];
  const assert = (condition, message) => { if (!condition) throw new Error(message); };
  const pad = n => String(n).padStart(2,'0');
  function localDate(now = new Date()) {
    return new Date(now.getTime() + 8 * 3600000).toISOString().slice(0,10);
  }
  function checkDate(s) {
    assert(typeof s==='string' && /^(19|20|21)\d\d-\d\d-\d\d$/.test(s) &&
      Number.isFinite(Date.parse(s)) && new Date(s).toISOString().slice(0,10)===s, 'Choose a valid date between 1900 and 2199.');
    return s;
  }
  function shift(date, days) {
    const d = new Date(date+'T00:00:00Z');
    d.setUTCDate(d.getUTCDate()+days);
    return d.toISOString().slice(0,10);
  }
  function monthStep(m, n) {
    const [year, month] = m.split('-').map(Number);
    return new Date(Date.UTC(year,month-1+n,1)).toISOString().slice(0,7);
  }
  // Ledger dates are Singapore calendar dates. Each end is exclusive.
  function windowFor(date, period) {
    checkDate(date);
    const month=date.slice(0,7);
    switch(period) {
      case 'daily': return [date,shift(date,1)];
      case 'weekly': {
        const start=shift(date,-((new Date(date).getUTCDay()+6)%7));
        return [start,shift(start,7)];
      }
      case 'monthly': return [month+'-01',monthStep(month,1)+'-01'];
      case 'yearly': return [date.slice(0,4)+'-01-01',(+date.slice(0,4)+1)+'-01-01'];
      default: throw new Error('Unknown budget period.');
    }
  }
  function cents(input) {
    assert(typeof input==='string' || typeof input==='number','Enter a numeric amount.');
    const text=String(input).trim();
    assert(/^\d{1,7}(?:\.\d{1,2})?$/.test(text),'Enter a positive amount with up to two decimal places.');
    const [whole,part='']=text.split('.');
    const result=Number(whole)*100+Number(part.padEnd(2,'0'));
    assert(result>0, 'Amount must be greater than zero.');
    return result;
  }
  const sum=entries=>entries.reduce((total,e)=>total+e.cents,0);
  function select(state,date,period='monthly') {
    const [start,end]=windowFor(date,period);
    return state.expenses.filter(e=>!e.deleted && e.date>=start && e.date<end)
      .sort((a,b)=>b.date.localeCompare(a.date)||b.created-a.created);
  }
  function summary(state,date,period='monthly') {
    const entries=select(state,date,period);
    const groups=new Map();
    for (const e of entries) groups.set(e.category,(groups.get(e.category)||0)+e.cents);
    const categories=state.categories.map(c=>{
      const budget=state.budgets.find(b=>b.category===c.id && b.period===period);
      const spent=groups.get(c.id)||0;
      return {...c,spent,budget,ratio:budget ? spent/budget.cents : null};
    });
    const planned=categories.filter(c=>c.budget);
    const limit=planned.reduce((v,c)=>v+c.budget.cents,0);
    const used=planned.reduce((v,c)=>v+c.spent,0);
    return {entries,categories,planned,spent:sum(entries),limit,used,remaining:limit-used,unplanned:sum(entries)-used};
  }
  function empty() {
    const names=['Dining','Transport','Shopping','Housing','Entertainment','Health','Groceries','Other'];
    return {version:0,categories:names.map((name,i)=>({id:'cat'+i,name,color:palette[i],icon:icons[i===7?11:i]})),expenses:[],budgets:[]};
  }
  function label(value,n) {
    assert(typeof value==='string' && value.trim().length>0 && value.trim().length<=n && !/[\u0000-\u001f]/.test(value),'Enter a name of 1 to '+n+' characters.');
    return value.trim();
  }
  function change(state,op,now=Date.now()) {
    assert(op && typeof op==='object','Invalid operation.');
    const next=structuredClone(state);
    const {type,id}=op;
    assert(typeof id==='string' && /^[\w-]{1,64}$/.test(id),'Invalid identifier.');
    const items=type==='category'||type==='removeCategory'?next.categories:
      type==='budget'||type==='removeBudget'?next.budgets:next.expenses;
    const old=items.find(v=>v.id===id);
    const exists=()=>assert(old,'This item no longer exists.');
    const save=item=>{if(old) Object.assign(old,item);else items.push({id,...item});};
    const remove=()=>{exists();items.splice(items.indexOf(old),1);};
    if(type==='category') {
      const name=label(op.name,32);
      assert(!items.some(c=>c.id!==id && c.name.toLowerCase()===name.toLowerCase()),'This category already exists.');
      assert(palette.includes(op.color) && icons.includes(op.icon),'Select an icon and colour.');
      save({name,color:op.color,icon:op.icon});
    } else if(type==='removeCategory') {
      assert(![...next.budgets,...next.expenses].some(v=>v.category===id),'This category is in use. Reassign its expenses, including those in Trash, and remove its budget first.');
      assert(items.length>1,'Keep at least one category.');remove();
    } else if(type==='budget'||type==='expense') {
      assert(next.categories.some(c=>c.id===op.category),'Choose an existing category.');
      const base={category:op.category,cents:cents(op.amount)};
      if(type==='expense') {
        assert(!old?.deleted,'Restore this expense before editing.');
        save({...base,name:label(op.name,80),date:checkDate(op.date),created:old?.created??now,deleted:false});
      } else {
        assert(periods.includes(op.period),'Choose a budget period.');
        assert(!items.some(b=>b.category===op.category && b.id!==id),'This category already has a budget. Edit its existing limit.');
        save({...base,period:op.period});
      }
    } else if(type==='removeBudget') remove();
    else if(type==='trash'||type==='restore'){exists();old.deleted=type==='trash';}
    else throw new Error('Unknown operation.');
    next.version++;
    return next;
  }
  function demo() {
    const s=empty();
    const limits=[480,240,420,850,160,120,330,100];
    s.budgets=limits.map((n,i)=>({id:'b'+i,category:'cat'+i,period:'monthly',cents:n*100}));
    const merchants=[
      ['Tiong Bahru Bakery','Common Man Coffee','Toast Box','Din Tai Fung','Kopitiam','Song Fa Bak Kut Teh'],
      ['SimplyGo','Grab','ComfortDelGro'],['Uniqlo','Shopee','MUJI','Kinokuniya'],
      ['Room rental','SP Utilities'],['Spotify','Golden Village','Netflix'],
      ['Guardian','Watsons'],['FairPrice','Cold Storage','Sheng Siong'],['Postage','Stationery']
    ];
    let seed=127;
    const rand=n=>{seed=seed*16807%2147483647;return seed%n;};
    function add(day,cat,value,name) {
      const n=s.expenses.length;
      s.expenses.push({id:'e'+n,created:n,name:name||merchants[cat][rand(merchants[cat].length)],
        category:'cat'+cat,cents:value,date:day,deleted:false});
    }
    for(let month=6;month<=11;month++){
      const key='2026-'+pad(month)+'-';
      const max=month===11?27:30;
      add(key+'05',3,69000,'Room rental');
      add(key+'19',3,5400+rand(2500),'SP Utilities');
      for(let day=1;day<=max;day++){
        let d=key+pad(day);
        if(day%5!==0) add(d,0,420+rand(2250));
        if(day%2) add(d,1,250+rand(1800));
        if(day%6===2) add(d,6,2400+rand(4800));
        if(day%7===4) add(d,2,3200+rand(8800));
        if(day%10===3) add(d,4,1290+rand(950));
        if(day%13===8) add(d,5,970+rand(1690));
      }
    }
    add('2026-11-28',2,4990,'Uniqlo');
    add('2026-11-29',1,1430,'Grab');
    add('2026-11-29',4,1198,'Spotify');
    add('2026-11-30',6,7435,'FairPrice');
    add('2026-11-30',0,1860,'Tiong Bahru Bakery');
    return s;
  }
  // Spreadsheet exports treat descriptions as text, even if a name resembles a formula.
  function csv(rows,categories) {
    const quote=t=>'"'+(/^[\s]*[=+@-]/.test(t)?"'":'')+t.replaceAll('"','""')+'"';
    return ['Date,Description,Category,Amount (SGD)',...rows.map(e=>
      [e.date,quote(e.name),quote(categories.find(c=>c.id===e.category).name),(e.cents/100).toFixed(2)].join(','))].join('\r\n');
  }
  const api={periods,icons,palette,localDate,checkDate,shift,monthStep,windowFor,cents,sum,select,summary,empty,change,demo,csv};
  if(typeof module!=='undefined') module.exports=api;else scope.Ledger=api;
})(globalThis);
