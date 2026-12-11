const {test}=require('node:test');
const assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
const enabled=process.env.EXPENSE_TEST_DATABASE_URL;
test('PostgreSQL sessions, isolation, nested writes and stale versions',{skip:!enabled},async t=>{
  const target=new URL(enabled);
  assert.ok(['postgres:','postgresql:'].includes(target.protocol) &&
    ['127.0.0.1','localhost','[::1]'].includes(target.hostname) &&
    target.pathname==='/expense_test' && !target.search,
    'Use a local disposable expense_test database without connection parameters.');
  const {PrismaClient}=require('@prisma/client');
  const db=new PrismaClient({datasourceUrl:enabled});
  const server=require('../src/server')(db).listen(0,'127.0.0.1');
  await require('node:events').once(server,'listening');
  const base='http://127.0.0.1:'+server.address().port+'/api/';
  const first={email:randomUUID()+'@example.invalid',password:randomUUID()};
  const second={email:randomUUID()+'@example.invalid',password:randomUUID()};
  t.after(async()=>{
    server.close();
    const users=await db.user.findMany({where:{email:{in:[first.email,second.email]}},select:{id:true}});
    const where={userId:{in:users.map(u=>u.id)}};
    await db.$transaction([
      db.expense.deleteMany({where}),db.budget.deleteMany({where}),db.category.deleteMany({where}),
      db.user.deleteMany({where:{id:where.userId}})
    ]);
    await db.$disconnect();
  });
  async function call(path,body,cookie='',status=200){
    const r=await fetch(base+path,{method:body?'POST':'GET',headers:{cookie,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});
    assert.equal(r.status,status,path);
    return {cookie:r.headers.get('set-cookie')?.split(';')[0],data:await r.json()};
  }
  const a=await call('register',first),b=await call('register',second);
  assert.ok(a.cookie && b.cookie && a.cookie!==b.cookie);
  assert.equal(a.data.state.categories.length,8);
  assert.equal(a.data.passwordHash,undefined);
  const write=(version,operation,cookie=a.cookie,status=200)=>call('change',{workspace:cookie===b.cookie?second.email:first.email,version,operation},cookie,status);
  const op={id:'lunch',type:'expense',name:'Noodles',amount:'6.35',category:'cat0',date:'2026-12-11'};
  await write(0,op,'',401);
  await call('change',{workspace:first.email,version:0,operation:op},b.cookie,409);
  await write(0,{...op,amount:'0'},a.cookie,400);
  const res=await write(0,op);
  assert.equal(res.data.state.expenses[0].cents,635);
  await write(0,op,a.cookie,409);
  assert.equal((await call('session',null,b.cookie)).data.state.expenses.length,0);
  await write(0,{type:'trash',id:'lunch'},b.cookie,400);
  await write(0,{...op,amount:'7.00'},b.cookie);
  await write(1,{type:'trash',id:'lunch'});
  assert.equal((await call('session',null,a.cookie)).data.state.expenses[0].deleted,true);
  await write(2,{type:'restore',id:'lunch'});
  await write(3,{type:'category',id:'new',name:'Local',icon:'tag',color:'#16866d'});
  await write(4,{type:'budget',id:'newb',category:'new',period:'weekly',amount:'1.23'});
  await write(5,{type:'removeCategory',id:'new'},a.cookie,400);
  await write(5,{type:'removeBudget',id:'newb'});
  await write(6,{type:'removeCategory',id:'new'});
  await call('logout',{},a.cookie);
  assert.equal((await call('session',null,a.cookie)).data.user,null);
  await call('login',{...first,password:randomUUID()},'',401);
  const again=await call('login',first);
  assert.equal(again.data.state.version,7);
  assert.equal(again.data.state.expenses[0].date,op.date);
  assert.equal(again.data.state.expenses[0].cents,635);
  assert.equal((await call('session',null,b.cookie)).data.state.expenses[0].cents,700);

  // Read the stored dates back over HTTP, including the previous month and a trashed row.
  const Ledger=require('../src/public/ledger');
  const update=(version,operation,status)=>write(version,operation,again.cookie,status);
  await update(7,{type:'budget',category:'cat0',period:'monthly',amount:'100',id:'limit'});
  const nov={...op,id:'nov',date:'2026-11-30',amount:'60'};
  await update(8,{...nov,id:'oct',date:'2026-10-31',amount:'50'});
  await update(9,nov);
  await update(10,{...nov,id:'discard',date:'2026-11-01',amount:'70'});
  await update(11,{type:'trash',id:'discard'});
  await update(12,{...nov,amount:'9.999'},400);
  const stored=(await call('session',null,again.cookie)).data.state;
  assert.equal(stored.version,12);
  const summary=Ledger.summary(stored,'2026-11-15');
  assert.deepEqual([summary.used,summary.remaining,summary.planned[0].ratio],[6000,4000,0.6]);
  assert.deepEqual(summary.entries.map(e=>e.id),['nov']);
  const changed=await update(12,{...nov,amount:'120'});
  assert.equal(Ledger.summary(changed.data.state,'2026-11-30').remaining,-2000);
});
