import { readFile, readdir, access } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
const root=fileURLToPath(new URL('../',import.meta.url));
const config=JSON.parse(await readFile(path.join(root,'profile/config.json'),'utf8'));
const manifest=JSON.parse(await readFile(path.join(root,'profile/manifest.json'),'utf8'));
const md=await readFile(path.join(root,'README.md'),'utf8');
const dir=path.join(root,'profile/cards');
const files=await readdir(dir);
const expected=manifest.cards.flatMap(c=>['light','dark'].map(t=>c.id+'-'+t+'.svg'));
if(expected.some(n=>!files.includes(n)))throw new Error('Missing card');
for(const card of manifest.cards)for(const theme of ['light','dark']){
  const file=card.id+'-'+theme+'.svg', buffer=await readFile(path.join(dir,file));
  const string=buffer.toString();
  if(/<script\b|<foreignObject\b|(?:href|src)\s*=\s*["']https?:/i.test(string))throw new Error('External or scripted SVG '+file);
  if(!string.includes('prefers-reduced-motion')||!string.includes('data:font/woff2;base64,'))throw new Error('Missing animation/font support '+file);
  const m=await sharp(buffer).metadata();
  if(m.width!==card.w||m.height!==card.h)throw new Error('Incorrect dimensions: '+file);
  // Decode full SVG with libxml/librsvg (not merely the SVG header).
  await sharp(buffer).resize({width:Math.min(card.w,320)}).png().toBuffer();
  if(!md.includes('profile/cards/'+file))throw new Error('README missing '+file);
}
for(const x of [...config.projects,...config.links])if(!md.includes(x.url))throw new Error('README missing link '+x.url);
for(const x of ['100%','49%','23%'])if(!md.includes('width="'+x+'"'))throw new Error('Incorrect README widths');
console.log('PASS: '+expected.length+' SVGs decoded; dimensions, embedded fonts, motion preferences, links and README references verified.');
