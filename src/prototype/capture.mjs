// PROTOTYPE check: captures, axe, overflow, print pages and ramp contrast, in parallel.
import { chromium } from 'playwright'; import { AxeBuilder } from '@axe-core/playwright'; import { mkdirSync, readFileSync } from 'node:fs';
const url = process.env.URL ?? 'http://localhost:5199'; mkdirSync('captures', { recursive: true });
const states = ['passa','sobra','notempo','parcial','semtempo','vazia','erro','naosalvo','desfazer','editar','colar','colarvazio','mover','copia','ilegivel','apagada'];
const only = process.env.ONLY?.split(',');
const L = (h) => [1,3,5].map((k)=>parseInt(h.slice(k,k+2),16)/255).map((v)=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);
const CR = (a,b)=>{const [x,y]=[L(a),L(b)].sort((p,q)=>q-p);return (x+.05)/(y+.05)};
const ramps = JSON.parse(readFileSync('src/prototype/ramps.json')); 
for (const [k,{ink,stops}] of Object.entries(ramps)) { let lo=99; for(let t=0;t<=1;t+=.01){const x=Math.min(.9999,t)*(stops.length-1),i=Math.floor(x),f=x-i,c=(h)=>[1,3,5].map((q)=>parseInt(h.slice(q,q+2),16)),a=c(stops[i]),b=c(stops[i+1]);lo=Math.min(lo,CR(ink,'#'+a.map((v,q)=>Math.round(v+(b[q]-v)*f).toString(16).padStart(2,'0')).join('')))} console.log(`ramp ${k}: lowest contrast ${lo.toFixed(2)}`); }
const b = await chromium.launch(); const jobs=[];
for (const v of (process.env.V ?? 'DABC')) { for (const st of states) jobs.push([v,st,'',390,844]); jobs.push([v,'passa','',1280,800],[v,'naosalvo','',1280,800],[v,'passa','listas',390,844],[v,'passa','folha',390,844],[v,'passa','',320,640]); }
const run = async ([v,st,scr,w,h]) => { const n=`${v}-${scr||st}-${w}`; if(only&&!only.some((o)=>n.includes(o)))return;
  const c = await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:w>1000?1:2,hasTouch:w<1000,isMobile:w<1000,reducedMotion:'reduce'}); const p = await c.newPage(); const errs=[]; p.on('pageerror',(e)=>errs.push(e.message));
  await p.goto(`${url}/?variant=${v}&state=${st}&screen=${scr}&bar=0`); await p.locator('main').waitFor(); await p.evaluate(()=>document.fonts.ready); await p.waitForTimeout(250); await p.screenshot({path:`captures/${n}.png`});
  const over = await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth); const ax=(await new AxeBuilder({page:p}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze()).violations;
  const clip=await p.evaluate(()=>[...document.querySelectorAll('.actions,.verdict,.facts,.composer')].filter((e)=>e.scrollWidth>e.clientWidth+1).map((e)=>e.className).join());if(clip)errs.push('clipped '+clip); if(st==='passa'&&!scr){await p.evaluate(()=>{const e=document.querySelector('.scroll');e.scrollTop=e.scrollHeight});await p.waitForTimeout(100);await p.screenshot({path:`captures/${n}-fim.png`})}
  if(over>0||ax.length||errs.length) console.log(n, over>0?`overflow ${over}`:'', ...errs, ...ax.map((x)=>`${x.id}: ${x.nodes.slice(0,2).map((q)=>q.target+' '+(q.any[0]?.message??'')).join(' | ')}`)); await c.close(); };
const q=[...jobs]; await Promise.all(Array.from({length:5},async()=>{while(q.length)await run(q.shift())})); console.log('done',jobs.length); await b.close();
