const {test,before,after}=require('node:test');
const assert=require('node:assert/strict');
const createApp=require('../src/server');
let server,url;
before(async()=>{
  server=createApp().listen(0,'127.0.0.1');
  await require('node:events').once(server,'listening');
  url='http://127.0.0.1:'+server.address().port;
});
after(()=>server.close());
test('browser demo works without a database and serves only public assets',async()=>{
  const home=await fetch(url);
  assert.equal(home.status,200);
  assert.match(home.headers.get('content-security-policy'),/frame-ancestors 'none'/);
  for(const path of ['/server.js','/prisma/schema.prisma','/.env','/.git/config'])assert.equal((await fetch(url+path)).status,404);
  assert.deepEqual(await (await fetch(url+'/api/session')).json(),{accounts:false,user:null});
});
test('disallows cross-origin writes and disabled database actions',async()=>{
  for(const [origin,status] of [['https://example.org',403],[url,503]]){
    const r=await fetch(url+'/api/change',{method:'POST',headers:{origin,'Content-Type':'application/json'},body:'{}'});
    assert.equal(r.status,status);
  }
});
