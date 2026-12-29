// PROTOTYPE: side-by-side sheets. node sheet.mjs out.png height name name ...
import { chromium } from 'playwright'; import { readFileSync } from 'node:fs';
const [out,h,...names]=process.argv.slice(2); const b=await chromium.launch(); const p=await b.newPage({viewport:{width:400,height:300}});
await p.setContent(`<body style="margin:0;display:inline-flex;gap:14px;padding:14px;background:#777;font:15px system-ui">${names.map((n)=>`<figure style="margin:0"><figcaption>${n}</figcaption><img style="display:block;height:${h}px" src="data:image/png;base64,${readFileSync(`captures/${n}.png`).toString('base64')}"></figure>`).join('')}</body>`);
await p.locator('body').screenshot({path:out}); await b.close();
