'use strict';
// Manual sync for this checkout only. Never create a repository or push archive refs.
const fs=require('node:fs');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const owner='Brandon-JWK';
const name='expense-management-web-app';
const repo=owner+'/'+name;
const url='https://github.com/'+repo+'.git';
const cwd=path.resolve(__dirname,'..','..','..');
const root='857c87e811d0085e4c078ecc069fe8d667a77e8a';

function run(program,args) {
  return execFileSync(program,args,{cwd,encoding:'utf8',windowsHide:true,
    env:{...process.env,GH_HOST:'github.com',GH_PROMPT_DISABLED:'1',GIT_TERMINAL_PROMPT:'0'},
    stdio:['ignore','pipe','inherit']}).trim();
}
function verify(ok,message){if(!ok)throw new Error(message);}
function sync(git,gh,dry=false){
  verify(git('symbolic-ref','--short','HEAD')==='main','Check out main first.');
  verify(!git('status','--porcelain'),'Review all local changes and commit the intended files first.');
  verify(git('rev-list','--max-parents=0','main')===root && !git('rev-list','--merges','main'),
    'Use the original, reviewed local checkout. Archives and merged histories cannot be sent.');
  verify(git('remote')==='origin' && git('remote','get-url','--all','origin')===url &&
    git('remote','get-url','--push','--all','origin')===url,
    'Use the verified expense app origin only. No remote was changed.');
  const head=git('rev-parse','refs/heads/main');
  verify(!git('log','--format=%H','main','--',':(glob)**/.github/workflows/**',':(glob)**/.env*',':(glob)**/.qa/**',
    ':(glob)**/test-results/**',':(glob)**/uploads/**',':(exclude,glob)**/.env.example'),
    'Review sensitive or automated files before syncing.');
  if(dry)return 'Local checks passed. No network access requested.';
  verify(gh('api','user','--jq','.login')===owner,'Sign in to the intended GitHub account first.');
  const meta=JSON.parse(gh('repo','view',repo,'--json','nameWithOwner,visibility'));
  verify(meta.nameWithOwner===repo && meta.visibility==='PRIVATE','Private destination could not be verified. Nothing pushed.');
  verify(git('rev-parse','refs/heads/main')===head,'Local branch changed. Nothing pushed.');
  verify(git('remote','get-url','--push','--all','origin')===url,'Unexpected push URL. Nothing pushed.');
  git('-c','push.followTags=false','push','--no-follow-tags','-u','origin','refs/heads/main:refs/heads/main');
  const remote=gh('api','repos/'+repo+'/commits/main','--jq','.sha');
  verify(remote===head,'The remote commit could not be verified.');
  return 'Verified private repository at https://github.com/'+repo;
}
if(require.main===module){
  const portable=path.join(process.env.LOCALAPPDATA||'','BrandonPortfolio','FinancialRisk','github-cli','bin','gh.exe');
  const gh=process.env.GH_PATH||(process.env.LOCALAPPDATA&&fs.existsSync(portable)?portable:'gh');
  try{
    // Some PowerShell npm wrappers strip flags. Missing arguments must stay offline.
    const args=process.argv.slice(2);
    verify(args.length===0 || (args.length===1 && ['--dry-run','--push'].includes(args[0])),
      'Use --dry-run or --push.');
    console.log(sync((...a)=>run('git',a),(...a)=>run(gh,a),args[0]!=='--push'));
  }catch(err){
    console.error(err.code==='ENOENT'?'Git or GitHub CLI unavailable. Set GH_PATH to the GitHub CLI executable.':err.message);
    process.exitCode=1;
  }
}
module.exports=sync;
