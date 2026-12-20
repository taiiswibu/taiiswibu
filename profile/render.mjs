import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import sharp from 'sharp';
import * as icons from 'simple-icons';
import subsetFont from 'subset-font';

const root = fileURLToPath(new URL('../',import.meta.url));
const dir = path.join(root,'profile');
const c = JSON.parse(await readFile(path.join(dir,'config.json'),'utf8'));
const out = path.join(dir,'cards');
await mkdir(out,{recursive:true});
const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&apos;');
const rnd = n => {const h = Math.sin(n*127.1+311.7)*43758.5453; return h-Math.floor(h)};
const fmt = n => Number(n).toLocaleString('en-US');
const iso = d => d.toISOString().slice(0,10);
const dateLabel = s => s ? new Date(s+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}) : '—';
const split = (s,n) => {
  const lines=[]; let line='';
  for(const word of String(s).split(/\s+/)) {
    if(line && line.length+word.length+1>n){lines.push(line); line=''}
    if(word.length>n){if(line){lines.push(line);line=''}; for(let i=0;i<word.length;i+=n)lines.push(word.slice(i,i+n));}
    else line+=(line?' ':'')+word;
  }
  if(line)lines.push(line);return lines;
};
function sampleData() {
  const days=[];const end=new Date('2026-12-20T12:00:00Z');
  for(let i=364;i>=0;i--){
    const d=new Date(end);d.setUTCDate(d.getUTCDate()-i);
    const q=rnd(i+31), count=(i>43&&i<65)? 1+Math.floor(q*8) : q<.48?0:1+Math.floor(q*q*10);
    days.push({date:iso(d),weekday:d.getUTCDay(),contributionCount:count,contributionLevel:count===0?'NONE':count<3?'FIRST_QUARTILE':count<5?'SECOND_QUARTILE':count<8?'THIRD_QUARTILE':'FOURTH_QUARTILE'});
  }
  const weeks=[];for(const d of days){if(!weeks.length||d.weekday===0)weeks.push({contributionDays:[]});weeks.at(-1).contributionDays.push(d)}
  return {username:c.username,sample:true,counts:{commits:238,prs:19,issues:8,stars:26,repos:14,followers:12},calendar:{totalContributions:days.reduce((n,d)=>n+d.contributionCount,0),weeks},languages:[{name:'Python',bytes:54,color:'#3478e5'},{name:'SQL',bytes:17,color:'#60a5fa'},{name:'JavaScript',bytes:13,color:'#e9c64e'},{name:'HTML',bytes:8,color:'#e88454'},{name:'Other',bytes:8,color:'#96a4b6'}]};
}
let data;
try {data=JSON.parse(await readFile(path.join(dir,'data/github.json'),'utf8')); if(data.username!==c.username)throw Error('Cached GitHub username mismatch');}
catch(e){if(e.code!=='ENOENT')throw e;data=sampleData();}
const fontSource=path.join(root,'node_modules/@fontsource/jetbrains-mono');
const fontCSS=await readFile(path.join(fontSource,'400.css'),'utf8');
const families=[...fontCSS.matchAll(/@font-face\s*\{([\s\S]*?)\}/g)].map(m=>({
  filename:m[1].match(/url\(\.\/files\/([^)]*\.woff2)\)/)[1],
  ranges:m[1].match(/unicode-range:\s*([^;]+)/)[1].split(',').map(s=>s.trim().replace('U+','').split('-').map(x=>parseInt(x,16)))
})).reverse();
const fontCache=new Map();
async function embedFont(chars){
  const key=[...new Set(chars)].sort().join('');
  if(fontCache.has(key))return fontCache.get(key);
  let remaining=[...key], css='';
  for(const f of families){
    const chars=remaining.filter(ch=>f.ranges.some(([a,b=a])=>ch.codePointAt(0)>=a&&ch.codePointAt(0)<=b));
    if(!chars.length)continue;
    remaining=remaining.filter(ch=>!chars.includes(ch));
    const font=await subsetFont(await readFile(path.join(fontSource,'files',f.filename)),chars.join(''),{targetFormat:'woff2'});
    css+=`@font-face{font-family:Jet;src:url(data:font/woff2;base64,${font.toString('base64')}) format('woff2');font-weight:400;unicode-range:${chars.map(ch=>'U+'+ch.codePointAt(0).toString(16)).join(',')};}\n`;
  }
  fontCache.set(key,css);return css;
}
const pixels = await (async()=>{
 const img=sharp(path.join(root,c.photo.path));const m=await img.metadata(), [x,y,w,h]=c.photo.crop;
 const raw=await img.extract({left:Math.round(x*m.width),top:Math.round(y*m.height),width:Math.round(w*m.width),height:Math.round(h*m.height)}).resize(40,40,{fit:'fill'}).removeAlpha().toColourspace('srgb').raw().toBuffer();
 const masked=(x,y)=>{let on=false;for(let i=0,j=c.photo.mask.length-1;i<c.photo.mask.length;j=i++){let [xi,yi]=c.photo.mask[i],[xj,yj]=c.photo.mask[j];if((yi>y)!=(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)on=!on;}return on;};
 return Array.from({length:1600},(_,i)=>{const x=i%40,y=Math.floor(i/40);if(!masked((x+.5)/40,(y+.5)/40))return -1;const k=i*3;const l=.2126*raw[k]+.7152*raw[k+1]+.0722*raw[k+2];return Math.max(0,Math.min(6,Math.round((l-25)/205*6)));});
})();
const alpha={
 A:['01110','10001','10001','11111','10001','10001','10001'],B:['11110','10001','10001','11110','10001','10001','11110'],C:['01111','10000','10000','10000','10000','10000','01111'],D:['11110','10001','10001','10001','10001','10001','11110'],E:['11111','10000','10000','11110','10000','10000','11111'],F:['11111','10000','10000','11110','10000','10000','10000'],G:['01110','10001','10000','10111','10001','10001','01110'],H:['10001','10001','10001','11111','10001','10001','10001'],I:['11111','00100','00100','00100','00100','00100','11111'],J:['00111','00010','00010','00010','10010','10010','01100'],K:['10001','10010','10100','11000','10100','10010','10001'],L:['10000','10000','10000','10000','10000','10000','11111'],M:['10001','11011','10101','10101','10001','10001','10001'],N:['10001','11001','10101','10011','10001','10001','10001'],O:['01110','10001','10001','10001','10001','10001','01110'],P:['11110','10001','10001','11110','10000','10000','10000'],Q:['01110','10001','10001','10001','10101','10010','01101'],R:['11110','10001','10001','11110','10100','10010','10001'],S:['01111','10000','10000','01110','00001','00001','11110'],T:['11111','00100','00100','00100','00100','00100','00100'],U:['10001','10001','10001','10001','10001','10001','01110'],V:['10001','10001','10001','10001','10001','01010','00100'],W:['10001','10001','10001','10101','10101','11011','10001'],X:['10001','10001','01010','00100','01010','10001','10001'],Y:['10001','10001','01010','00100','00100','00100','00100'],Z:['11111','00001','00010','00100','01000','10000','11111']
};
let t, chars, theme;
const rect=(x,y,w,h,fill,extra='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${fill}" ${extra}/>`;
const square=(x,y,s,fill,delay=0,klass='pop')=>rect(x,y,s,s,fill,`class="${klass}" style="--delay:${delay.toFixed(3)}s"`);
const txt=(x,y,s,size=24,fill=t.text,extra='')=>{chars+=s;return `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" ${extra}>${esc(s)}</text>`};
const lines=(x,y,s,n,size=22,leading=32,fill=t.text)=>split(s,n).map((l,i)=>txt(x,y+i*leading,l,size,fill)).join('');
const group=(s,delay=0,klass='fade')=>`<g class="${klass}" style="--delay:${delay}s">${s}</g>`;
const line=(x1,y1,x2,y2,stroke=t.border,width=2,extra='')=>`<path d="M${x1} ${y1}H${x2}V${y2}" fill="none" stroke="${stroke}" stroke-width="${width}" ${extra}/>`;
const title=(s,sub='',w=1280)=>rect(32,30,11,30,t.accent)+txt(61,56,s,30)+ (sub?txt(w-34,55,sub,18,t.secondary,'text-anchor="end"'):'');
const sampleLabel=(w)=> data.sample?txt(w-32,55,'Sample data',18,t.secondary,'text-anchor="end"'):'';
const logo=(slug,x,y,size,fill=t.accent)=>{
 const icon=Object.values(icons).find(v=>v?.slug===slug);
 if(icon)return `<g transform="translate(${x} ${y}) scale(${size/24})"><path d="${icon.path}" fill="${fill}"/></g>`;
 let p=slug==='linkedin'?'M4 10V21 M4 4V6 M10 21V10 M10 15C10 8 20 9 20 15V21':slug==='powerbi'?'M4 20V12H8V20 M10 20V7H14V20 M16 20V3H20V20':slug==='microsoftazure'?'M2 21L10 3H15L9 16H19L22 21Z':'M3 7L12 2L21 7L12 12Z M3 12L12 17L21 12 M3 17L12 22L21 17';
 return `<g transform="translate(${x} ${y}) scale(${size/24})"><path d="${p}" stroke="${fill}" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`;
};
const css=`
text{font-family:Jet,'JetBrains Mono',monospace;font-weight:400}
.pop,.drop,.flip,.lit{transform-box:fill-box;transform-origin:center}
.pop{animation:pop 12s var(--delay,0s) infinite both}
.fade{animation:fade 12s var(--delay,0s) infinite both}
.drop{animation:drop 12s var(--delay,0s) infinite both}
.flip{animation:flip 12s var(--delay,0s) infinite both}
.lit{animation:lightup 12s var(--delay,0s) infinite both}
.branch{stroke-dasharray:600;animation:branch 12s infinite both}
@keyframes pop{0%,3%{opacity:0;transform:scale(.28)} 11%,88%{opacity:1;transform:scale(1)} 96%,100%{opacity:0;transform:scale(.28)}}
@keyframes fade{0%,4%{opacity:0}12%,89%{opacity:1}96%,100%{opacity:0}}
@keyframes drop{0%,4%{opacity:0;transform:translateY(-28px)}12%,88%{opacity:1;transform:translateY(0)}96%,100%{opacity:0}}
@keyframes flip{0%,4%{opacity:0;transform:scaleX(.05)}12%,88%{opacity:1;transform:scaleX(1)}96%,100%{opacity:0;transform:scaleX(.05)}}
@keyframes lightup{0%,3%{opacity:0;transform:scale(.3)}12%{opacity:1;transform:scale(1);filter:brightness(1)}18%{filter:brightness(1.7)}26%,88%{opacity:1;transform:scale(1);filter:brightness(1)}96%,100%{opacity:0;transform:scale(.3)}}
@keyframes branch{0%,4%{stroke-dashoffset:600;opacity:0}24%,88%{stroke-dashoffset:0;opacity:1}96%,100%{opacity:0;stroke-dashoffset:600}}
@media(prefers-reduced-motion:reduce){.pop,.fade,.drop,.flip,.lit,.branch{animation:none!important;opacity:1!important;transform:none!important;filter:none!important;stroke-dashoffset:0!important}}
`;
const outputs=[];
async function card(id,w,h,alt,body){
 chars='';const content=body();
 const fonts=await embedFont(chars);
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="title"><title id="title">${esc(alt)}</title><style>${fonts}${css}</style><rect x="1" y="1" width="${w-2}" height="${h-2}" rx="16" fill="${t.card}" stroke="${t.border}" stroke-width="2"/>${content}</svg>\n`;
 await writeFile(path.join(out,`${id}-${theme}.svg`),svg);
 if(theme==='light')outputs.push({id,w,h,alt});
}
const calendar=data.calendar.weeks;
const days=calendar.flatMap(w=>w.contributionDays);
const active=days.filter(d=>d.contributionCount>0);
let longest=[],run=[];
for(const d of days){if(d.contributionCount>0){run.push(d);if(run.length>longest.length)longest=[...run]}else run=[];}
let current=[...run];
// Today may still be in progress; a streak up to yesterday is current.
if(days.at(-1)?.contributionCount===0 && days.length>1){let i=days.length-2;current=[];while(i>=0&&days[i].contributionCount>0)current.unshift(days[i--]);}
const streakDates = a=>a.length?`${dateLabel(a[0].date)} – ${dateLabel(a.at(-1).date)}`:'No active days';
const level={NONE:0,FIRST_QUARTILE:1,SECOND_QUARTILE:2,THIRD_QUARTILE:3,FOURTH_QUARTILE:4};
const palette=['#4088F4','#65B9E8','#8195F9','#4BC7B5','#E5B76D','#B6A9F0','#91A4BD'];
const sorted=data.languages.filter(x=>x.bytes>0).sort((a,b)=>b.bytes-a.bytes), shown=sorted.slice(0,5);
if(sorted.length>5)shown.push({name:'Other',bytes:sorted.slice(5).reduce((a,b)=>a+b.bytes,0)});
const totalBytes=shown.reduce((a,b)=>a+b.bytes,0);
const lang=shown.map((l,i)=>({...l,color:palette[i],exact:totalBytes?l.bytes/totalBytes*100:0,units:totalBytes?Math.floor(l.bytes/totalBytes*100):0}));
if(totalBytes){let left=100-lang.reduce((a,b)=>a+b.units,0);const order=[...lang].sort((a,b)=>(b.exact-b.units)-(a.exact-a.units));for(let i=0;i<left;i++)order[i].units++;}
for(theme of ['light','dark']){
 t=c.themes[theme];
 await card('header',1280,420,`${c.greeting} | ${c.role} | ${c.location} | ${c.summary}`,()=>{
  let s=rect(49,49,322,322,t.levels[0]);
  for(let i=0;i<1600;i++){const x=i%40,y=Math.floor(i/40),p=pixels[i];s+=square(55+x*7.8,55+y*7.8,6.35,p<0?t.levels[0]:t.portrait[p],(x+y)*.012,p<0?'':'pop');}
  s+=txt(430,57,'HI THERE, I\'M',21,t.secondary)+txt(1240,57,'@'+c.username,21,t.secondary,'text-anchor="end"');
  const name=c.shortName.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().slice(0,8);
  const cols=Math.max(33,name.length*6+3), unit=Math.min(21,770/cols), dx=430,dy=76, start=1;
  for(let y=0;y<9;y++)for(let x=0;x<cols;x++){const r=rnd(y*cols+x+20);s+=square(dx+x*unit,dy+y*unit,unit-3,t.levels[r>.9?2:r>.62?1:0],0,'');}
  for(let i=0;i<name.length;i++)for(let y=0;y<7;y++)for(let x=0;x<5;x++){if(alpha[name[i]]?.[y][x]==='1'){let xx=start+i*6+x;s+=square(dx+xx*unit,dy+(y+1)*unit,unit-3,t.accent,xx*.045+y*.012,'lit');}}
  const y=dy+unit*9+25;
  s+=group(txt(430,y,c.name,29)+txt(430,y+36,c.role,22,t.accent)+txt(430,y+71,c.location,21,t.secondary)+(unit<18?lines(430,y+101,c.summary,67,17,23,t.secondary):''),.2);
  return s;
 });
 // The first log is dated using public repository push dates; its short hashes
 // are generated from the messages, not claimed to be actual Git commit SHAs.
 const entries=c.about.map(a=>({...a,lines:split(a.message,93)}));
 const activity=[...(c.activity??[])].sort((a,b)=>b.date.localeCompare(a.date));
 const activityHeight=activity.length?62+activity.length*46:0;
 let h=108+activityHeight+entries.reduce((n,a)=>n+62+27*a.lines.length,0);
 await card('about',1280,h,'About — '+activity.map(a=>a.date+' '+a.message).join(' | ')+' | '+c.about.map(a=>a.label+': '+a.message).join(' | '),()=>{
  let s=title('About & '+c.aboutHeading,'git log --graph');let y=103;
  if(activity.length){
   s+=txt(98,y,'RECENT PUBLIC REPO UPDATES',18,t.secondary);y+=43;
   s+=`<path class="branch" d="M66 ${y-6}V${y+(activity.length-1)*46-6}" stroke="${t.accent}" stroke-width="4" fill="none"/>`;
   activity.forEach((a,i)=>{
    const hash=createHash('sha256').update(a.message).digest('hex').slice(0,7);
    s+=square(57,y-17,18,t.accent,i*.13)+group(txt(98,y,hash,19,t.accent)+txt(217,y,a.message,21)+txt(1235,y,a.date,18,t.secondary,'text-anchor="end"')+(i===0?txt(98,y+23,'(HEAD -> main)',14,t.accent):''),i*.13);
    y+=46;
   });
   s+=line(32,y-5,1248,y-5,t.border,2);y+=19;
  }
  s+=`<path class="branch" d="M66 ${y-8}V${h-54}" stroke="${t.accent}" stroke-width="4" fill="none"/>`;
  entries.forEach((a,i)=>{
    const hash=createHash('sha256').update(a.message).digest('hex').slice(0,7);
    s+=square(57,y-17,18,t.accent,i*.17)+group(txt(98,y,hash,19,t.accent)+txt(217,y,a.label==='HEAD'?'Current focus':a.label,23)+txt(1235,y,a.label==='HEAD'?'':'Core capability',17,t.secondary,'text-anchor="end"')+a.lines.map((l,j)=>txt(98,y+35+j*27,l,21,t.secondary)).join(''),i*.17);
    y+=62+27*a.lines.length;
  });return s;
 });
 // 8 columns, keeping every existing tool and its domain label.
 const tiles=c.stack.flatMap(g=>g.tools.map(([name,icon])=>({name,icon,domain:g.domain})));
 const domainShort={'Languages':'LANG','Data Engineering & Lakehouse':'DATA','AI, GenAI & ML':'AI','Analytics & BI':'BI','Databases, Cloud & Infra':'INFRA'};
 await card('stack',1280,110+Math.ceil(tiles.length/8)*145,'Technical Stack — '+c.stack.map(g=>g.domain+': '+g.tools.map(x=>x[0]).join(', ')).join('; '),()=>{
  let s=title('Technical Stack',`${tiles.length} tools`);
  s+=txt(32,84,'LANG / Languages   DATA / Data Engineering & Lakehouse   AI / AI, GenAI & ML   BI / Analytics & BI   INFRA / Cloud & DB',15,t.secondary);
  tiles.forEach((a,i)=>{
    const x=32+i%8*153,y=104+Math.floor(i/8)*145;
    const label=split(a.name,14);let p=rect(x,y,140,132,t.levels[0])+logo(a.icon,x+49,y+15,42)+label.map((l,j)=>txt(x+70,y+81+j*17,l,16,t.text,'text-anchor="middle"')).join('')+txt(x+70,y+122,domainShort[a.domain],13,t.secondary,'text-anchor="middle"');
    s+=group(p,i*.038,'flip');
  });return s;
 });
 await card('stats',630,375,'GitHub Analytics. '+(data.sample?'Sample data. ':'')+Object.entries(data.counts).map(([k,v])=>k+': '+v).join(', '),()=>{
  let s=title('GitHub stats','',630)+sampleLabel(630);
  const items=[['Commits','commits'],['PRs','prs'],['Issues','issues'],['Stars','stars'],['Repos','repos']];
  const max=Math.max(1,...items.map(a=>data.counts[a[1]]));let base=290;
  items.forEach(([label,key],i)=>{
    const x=31+i*114, n=data.counts[key]??0, blocks=n?Math.max(1,Math.round(Math.log1p(n)/Math.log1p(max)*9)):0;
    for(let j=0;j<9;j++)s+=rect(x+15,base-(j+1)*21,79,17,t.levels[0]);
    for(let j=0;j<blocks;j++)s+=rect(x+15,base-(j+1)*21,79,17,t.levels[Math.min(4,1+Math.floor(j*4/9))],`class="drop" style="--delay:${(i*.07+j*.065).toFixed(2)}s"`);
    s+=group(txt(x+54,base-blocks*21-8,fmt(n),23,t.text,'text-anchor="middle"')+txt(x+54,319,label,18,t.secondary,'text-anchor="middle"'),.65);
  });
  s+=txt(32,351,'Past year: commits / PRs / issues',15,t.secondary)+txt(598,351,fmt(data.counts.followers)+' followers',15,t.secondary,'text-anchor="end"');return s;
 });
 await card('languages',630,375,'Languages by non-fork public repository bytes. '+(data.sample?'Sample data. ':'')+lang.map(a=>a.name+' '+a.units+'%').join(', '),()=>{
  let s=title('Languages','',630)+sampleLabel(630),colors=lang.flatMap(a=>Array(a.units).fill(a.color));
  for(let i=0;i<100;i++)s+=square(34+i%10*25,87+Math.floor(i/10)*25,21,colors[i]??t.levels[0],i*.012,'pop');
  lang.forEach((a,i)=>{
    let label=split(a.name,19)[0];s+=group(rect(313,95+i*39,15,15,a.color)+txt(340,108+i*39,label,18)+txt(598,108+i*39,a.units+'%',18,t.secondary,'text-anchor="end"'),i*.12);
  });
  if(!totalBytes)s+=txt(313,110,'No language data',18,t.secondary);
  s+=txt(34,356,'Each square = 1% of public code bytes',16,t.secondary);return s;
 });
 await card('streak',1280,330,'Contribution calendar. '+(data.sample?'Sample data. ':'')+`Total contributions ${data.calendar.totalContributions}; current streak ${current.length} days; longest streak ${longest.length} days`,()=>{
  let s=title('Contribution streak','')+sampleLabel(1280);
  const cell=14, gx=55, gy=108, lookup=new Map(longest.map((a,i)=>[a.date,i]));
  ['Mon','Wed','Fri'].forEach((a,i)=>s+=txt(14,gy+(1+i*2)*cell+10,a,11,t.secondary));
  calendar.forEach((week,wi)=>{
   const d=week.contributionDays[0], month=d?.date.slice(0,7);
   if(wi===0||month!==calendar[wi-1].contributionDays[0]?.date.slice(0,7)){
     if(wi===0||wi>1) s+=txt(gx+wi*cell,94,new Date(d.date+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',timeZone:'UTC'}),13,t.secondary);
   }
   week.contributionDays.forEach(d=>{
    const x=gx+wi*cell,y=gy+d.weekday*cell;
    s+=square(x,y,11,t.levels[level[d.contributionLevel]??0],wi*.018+d.weekday*.011);
    if(lookup.has(d.date))s+=rect(x,y,11,11,t.accent,`class="lit" stroke="${t.text}" stroke-width="0.75" style="--delay:${(1.65+lookup.get(d.date)/Math.max(1,longest.length)*1.6).toFixed(3)}s"`);
   });
  });
  s+=txt(gx,246,'Less',15,t.secondary);
  t.levels.forEach((p,i)=>s+=rect(gx+54+i*20,232,16,16,p));
  s+=txt(gx+162,246,'More',15,t.secondary)+rect(gx+239,232,16,16,t.accent)+txt(gx+263,246,'Longest streak',15,t.secondary);
  s+=line(817,78,817,298,t.border,2);
  const nums=[['Total contributions',fmt(data.calendar.totalContributions),`${dateLabel(days[0]?.date)} – ${dateLabel(days.at(-1)?.date)}`],['Current streak',current.length+' day'+(current.length===1?'':'s'),streakDates(current)],['Longest streak',longest.length+' day'+(longest.length===1?'':'s'),streakDates(longest)]];
  nums.forEach(([label,num,dates],i)=>{
    let y=90+i*78;s+=group(txt(850,y,label,18,t.secondary)+txt(850,y+30,num,29,t.accent)+txt(850,y+52,dates,15,t.secondary),i*.3);
  });return s;
 });
 await card('projects-heading',1280,82,'Selected Projects',()=>title('Selected Projects','Public repositories'));
 for(let i=0;i<c.projects.length;i++){
  const p=c.projects[i];
  await card('project-'+(i+1),630,264,`${p.name}: ${p.description} | ${p.language} | ${p.tags.join(', ')}`,()=>{
    let s=group(rect(30,25,36,36,t.levels[0])+logo('github',37,32,22)+txt(79,50,p.name,25)+txt(599,50,'↗',24,t.accent,'text-anchor="end"'),0);
    s+=group(lines(31,91,p.description,45,21,29),.15);
    let x=31;const y=197; s+=group(rect(x,y-13,13,13,t.accent)+txt(x+22,y,p.language,17,t.secondary),.4);x+=Math.max(112,p.language.length*10.3+40);
    for(const tag of p.tags){const w=tag.length*10+24;s+=group(rect(x,y-24,w,32,t.levels[0])+txt(x+w/2,y-3,tag,16,t.text,'text-anchor="middle"'),.5);x+=w+8;}
    s+=txt(31,242,p.repo,15,t.secondary);return s;
  });
 }
 for(let i=0;i<c.links.length;i++){
  const l=c.links[i];await card('link-'+(i+1),302,96,l.label,()=>group(rect(17,17,62,62,t.levels[0])+logo(l.icon,31,31,34)+txt(94,58,l.label,23)+txt(278,57,'↗',18,t.accent,'text-anchor="end"'),i*.1,'flip'));
 }
 await card('footer',1280,118,c.footer.command+' — '+c.footer.success,()=>{
  let s=txt(30,43,'$ '+c.footer.command,23)+group(txt(1250,43,c.footer.success,22,t.accent,'text-anchor="end"'),1.2);
  for(let i=0;i<61;i++)s+=square(31+i*20,67,15,t.levels[0],0,'')+square(31+i*20,67,15,t.accent,i*.025,'pop');return s;
 });
}
const cardMap=new Map(outputs.map(a=>[a.id,a]));
function picture(id,width,url){
 const a=cardMap.get(id);const pic=`<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/${id}-dark.svg"><source media="(prefers-color-scheme: light)" srcset="profile/cards/${id}-light.svg"><img src="profile/cards/${id}-light.svg" width="${width}" alt="${esc(a.alt)}"></picture>`;
 return url?`<a href="${esc(url)}">${pic}</a>`:pic;
}
const rows=[[picture('header','100%')],[picture('about','100%')],[picture('stack','100%')],[picture('stats','49%'),picture('languages','49%')],[picture('streak','100%')],[picture('projects-heading','100%')]];
for(let i=0;i<c.projects.length;i+=2)rows.push(c.projects.slice(i,i+2).map((p,j)=>picture('project-'+(i+j+1),'49%',p.url)));
rows.push(c.links.map((l,i)=>picture('link-'+(i+1),'23%',l.url)),[picture('footer','100%')]);
await writeFile(path.join(root,'README.md'),`<!-- Generated by profile/render.mjs. Edit profile/config.json. -->\n\n<div align="center">\n\n${rows.map(row=>row.join(' ')).join('\n\n')}\n\n</div>\n`);
await writeFile(path.join(dir,'manifest.json'),JSON.stringify({cards:outputs,rows:rows.length},null,2)+'\n');
console.log(`Rendered ${outputs.length*2} SVG cards (${data.sample?'sample':'live'} stats) and README.md`);
