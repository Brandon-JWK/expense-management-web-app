const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../src/public/ledger');
const add = { type:'expense', id:'e', name:'Lunch', amount:'4.25', date:'2026-11-30', category:'cat0' };

test('parses money exactly and rejects invalid or fractional cents', () => {
  assert.equal(L.cents('0.1')+L.cents('0.20'),30);
  for (const bad of ['0','0.00','1.001','1e3','-20','NaN','10000000','',null,['23']]) assert.throws(()=>L.cents(bad));
});
test('Singapore midnight, leap day and invalid dates', () => {
  assert.equal(L.localDate(new Date('2026-12-31T16:00:00Z')),'2027-01-01');
  assert.equal(L.checkDate('2024-02-29'),'2024-02-29');
  for(const bad of ['2026-02-29','2026-04-31','2026-13-01','2026-01-01T03:00']) assert.throws(()=>L.checkDate(bad));
});
test('windows include the start and exclude the end across years', () => {
  assert.deepEqual(L.windowFor('2027-01-01','weekly'),['2026-12-28','2027-01-04']);
  assert.deepEqual(L.windowFor('2026-12-31','daily'),['2026-12-31','2027-01-01']);
  assert.deepEqual(L.windowFor('2024-02-01','monthly'),['2024-02-01','2024-03-01']);
  assert.deepEqual(L.windowFor('2026-11-22','yearly'),['2026-01-01','2027-01-01']);
});
test('sample figures reconcile across transactions, categories and limits', () => {
  const s=L.summary(L.demo(),'2026-11-30');
  assert.deepEqual([s.entries.length,s.spent,s.limit,s.remaining],[57,205350,270000,64650]);
  assert.equal(s.spent,s.categories.reduce((v,c)=>v+c.spent,0));
  assert.deepEqual(L.demo(),L.demo());
});
test('expense edits preserve creation time and deletion is reversible', () => {
  const initial=L.empty(), s=L.change(initial,add,123);
  const edited=L.change(s,{...add,amount:'8'});
  assert.equal(initial.expenses.length,0);
  assert.equal(edited.expenses[0].created,123);
  const trash=L.change(edited,{type:'trash',id:'e'});
  assert.equal(L.summary(trash,add.date).spent,0);
  assert.throws(()=>L.change(trash,add),/Restore/);
  assert.throws(()=>L.change(trash,{type:'removeCategory',id:'cat0'}),/in use/);
  assert.equal(L.summary(L.change(trash,{type:'restore',id:'e'}),add.date).spent,800);
});
test('a weekly limit spanning two months excludes other categories and reports overruns', () => {
  const budget={type:'budget',id:'b',period:'weekly',category:'cat0',amount:'5'};
  let s=L.change(L.empty(),budget);
  for(const op of [add,{...add,id:'f',date:'2026-12-01'},{...add,id:'g',category:'cat1'},{...add,id:'h',date:'2026-12-07'}]) s=L.change(s,op);
  const week=L.summary(s,add.date,'weekly');
  assert.deepEqual([week.spent,week.used,week.unplanned,week.remaining],[1275,850,425,-350]);
  assert.equal(L.summary(s,add.date).limit,0);
  assert.throws(()=>L.change(s,{...budget,id:'another'}),/already/);
  assert.equal(L.change(s,{type:'removeBudget',id:'b'}).expenses.length,4);
});
test('reject duplicate names, missing categories and unknown operations', () => {
  const s=L.empty();
  assert.throws(()=>L.change(s,{...s.categories[1],type:'category',name:' DINING '}),/already/);
  assert.throws(()=>L.change(s,{...add,category:'no'}),/category/);
  assert.throws(()=>L.change(s,{type:'admin',id:'e'}),/Unknown/);
});
test('CSV quotes commas, double quotes and formula prefixes', () => {
  const s=L.change(L.empty(),{...add,name:'=TOTAL("a,b")'});
  assert.equal(L.csv(s.expenses,s.categories).split('\r\n')[1],'2026-11-30,"\'=TOTAL(""a,b"")","Dining",4.25');
});

test('only in-month purchases use the repeating monthly limit, even at the boundary', () => {
  let s=L.change(L.empty(),{type:'budget',id:'b',period:'monthly',category:'cat0',amount:'100'});
  s=L.change(s,{...add,amount:'60'});
  s=L.change(s,{...add,id:'prior',date:'2026-10-31',amount:'50'});
  const nov=L.summary(s,'2026-11-01');
  assert.deepEqual([nov.used,nov.remaining,nov.planned[0].ratio],[6000,4000,0.6]);
  const over=L.summary(L.change(s,{...add,amount:'120'}),'2026-11-30');
  assert.deepEqual([over.used,over.remaining,over.planned[0].ratio],[12000,-2000,1.2]);
});
