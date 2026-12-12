// Build a portable browser-only example from the same UI. No server code or data files.
const fs=require('node:fs');
const path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,'../src/public',file),'utf8');
const svg='data:image/svg+xml;base64,'+Buffer.from(read('mark.svg')).toString('base64');
let html=read('index.html').replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+read('style.css')+'</style>');
const scripts=[];
html=html.replace(/<script defer src="([\w.]+)"><\/script>/g,(_,file)=>{
  scripts.push('<script>'+read(file).replaceAll('</script>', '<\\/script>')+'</script>');
  return '';
});
html=html.replace('</body>',()=>scripts.join('\n')+'\n</body>').replaceAll('mark.svg',svg);
fs.mkdirSync('dist',{recursive:true});
fs.writeFileSync('dist/Expense-Manager.html',html);
