import { readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url));
const c=JSON.parse(await readFile(path.join(root,'profile/config.json'),'utf8'));
const man=JSON.parse(await readFile(path.join(root,'profile/manifest.json'),'utf8'));
const rows=[['header'],['about'],['stack'],['stats','languages'],['streak'],['projects-heading']];
for(let i=0;i<c.projects.length;i+=2)rows.push(c.projects.slice(i,i+2).map((_,j)=>'project-'+(i+j+1)));
rows.push(c.links.map((_,i)=>'link-'+(i+1)),['footer']);
const lookup=Object.fromEntries(man.cards.map(x=>[x.id,x]));
const esc=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
const themeHTML=async theme=>{
 let html='';
 for(const row of rows){
  const children=await Promise.all(row.map(async id=>{
    const svg=await readFile(path.join(root,'profile/cards',id+'-'+theme+'.svg'));
    const img='<img alt="'+esc(lookup[id].alt)+'" src="data:image/svg+xml;base64,'+svg.toString('base64')+'" style="width:'+(id.startsWith('link-')?'23%':row.length===2?'49%':'100%')+'">';
    // Wrapper must retain the same width while the image fills it.
    const item=id.startsWith('project-')?c.projects[Number(id.slice(8))-1]:id.startsWith('link-')?c.links[Number(id.slice(5))-1]:null;
    return item?'<a style="width:'+(id.startsWith('link-')?'23%':'49%')+'" href="'+esc(item.url)+'" target="_blank" rel="noopener">'+img.replace(/style="width:[^"]+"/,'style="width:100%"')+'</a>':img;
  }));
  html+='<div class="readme-row">'+children.join('')+'</div>';
 }
 return '<section class="'+theme+'"><div class="label">'+theme.toUpperCase()+' MODE <span>GitHub README · 830px</span></div><div class="readme">'+html+'</div></section>';
};
const page='<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Tài · animated profile preview</title><style>*{box-sizing:border-box}body{margin:0;background:#101827;font:14px system-ui;color:#dbe9fa}header{max-width:1760px;margin:auto;padding:22px 24px;display:flex;align-items:center;justify-content:space-between;gap:16px}h1{font-size:19px;margin:0}header p{color:#96acc6;margin:5px 0 0}button{font:inherit;background:#152b47;border:1px solid #385d88;color:#edf5ff;padding:8px 13px;border-radius:7px;cursor:pointer}main{max-width:1770px;margin:auto;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;padding:0 18px 24px}section{min-width:0;padding:22px;border:1px solid #253a54;border-radius:12px}.dark{background:#0d1117;color:#e6edf3}.light{background:white;color:#1f2328}.label{display:flex;justify-content:space-between;font-size:12px;letter-spacing:.08em;font-weight:700;margin-bottom:18px}.label span{opacity:.6;font-weight:400;letter-spacing:0}.readme{max-width:830px;margin:auto}.readme-row{display:flex;justify-content:center;align-items:flex-start;gap:1%;margin-bottom:12px}.readme-row img,.readme-row a{display:block;height:auto;max-width:100%}.readme-row a img{width:100%}.readme-row a:hover{opacity:.85}body[data-mode="dark"] main,body[data-mode="light"] main{grid-template-columns:1fr;max-width:920px}body[data-mode="dark"] .light,body[data-mode="light"] .dark{display:none}@media(max-width:1000px){main{grid-template-columns:1fr}header{align-items:flex-start;flex-direction:column}}</style><header><div><h1>Animated GitHub profile · @'+esc(c.username)+'</h1><p>12-second loops · light and dark previews</p></div><div><button onclick="document.body.dataset.mode=\'both\'">Both</button> <button onclick="document.body.dataset.mode=\'light\'">Light</button> <button onclick="document.body.dataset.mode=\'dark\'">Dark</button></div></header><main>'+await themeHTML('dark')+await themeHTML('light')+'</main></html>';
const dest=path.join(root,'profile-preview.html');
await writeFile(dest,page);
if(process.argv.includes('--build')) { console.log('Wrote '+dest);process.exit(0); }
const port=Number(process.env.PORT||4173);
const server=createServer((req,res)=>{if(req.url==='/'||req.url==='/profile-preview.html'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(page)}else{res.writeHead(404);res.end('Not found')}});
server.listen(port,'127.0.0.1',()=>console.log('Preview: http://localhost:'+port));
