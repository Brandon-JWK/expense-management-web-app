const {test}=require('node:test');
const assert=require('node:assert/strict');
const sync=require('../scripts/github-private');
const name='Brandon-JWK/expense-management-web-app';
const url='https://github.com/'+name+'.git';
const root='857c87e811d0085e4c078ecc069fe8d667a77e8a';

// No real Git or GitHub commands are run here.
function fake({origin=url,visibility='PRIVATE',archive=false}={}){
  const pushes=[];
  const git=(...args)=>{
    if(args.includes('push')){pushes.push(args);return '';}
    if(args[0]==='remote')return args.length===1?'origin':origin;
    if(args[0]==='rev-list')return args[1]==='--merges'?'':archive?'other-root':root;
    return {'symbolic-ref':'main','rev-parse':'tip',status:'',log:''}[args[0]];
  };
  const gh=(...args)=>{
    if(args[0]==='repo'&&args[1]==='view')return JSON.stringify({nameWithOwner:name,visibility});
    if(args[0]==='api')return args[1]==='user'?'Brandon-JWK':'tip';
    throw Error('Unexpected GitHub operation');
  };
  return {git,gh,pushes};
}
test('private sync refuses another origin, a public destination or archive history',()=>{
  for(const options of [{origin:'different'},{visibility:'PUBLIC'},{archive:true}]){
    const {git,gh,pushes}=fake(options);
    assert.throws(()=>sync(git,gh));
    assert.equal(pushes.length,0);
  }
});
test('private sync dry run stays offline and the normal path sends main only',()=>{
  const {git,gh,pushes}=fake();
  sync(git,()=>assert.fail('went online'),true);
  assert.equal(pushes.length,0);
  sync(git,gh);
  assert.equal(pushes.length,1);
  assert.ok(pushes[0].includes('--no-follow-tags'));
  assert.deepEqual(pushes[0].slice(-2),['origin','refs/heads/main:refs/heads/main']);
});
