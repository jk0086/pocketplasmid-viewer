import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {dna,gb,fasta} from './fixtures.mjs';
const base=path.resolve(import.meta.dirname,'../dist/web');
const server=http.createServer((req,res)=>{
 const f=path.join(base,new URL(req.url,'http://localhost').pathname);
 const target=f===base||f===base+path.sep?path.join(base,'index.html'):f;
 if(!target.startsWith(base+path.sep)||!fs.existsSync(target)){res.writeHead(404);res.end();return;}
 const type={'.js':'text/javascript','.html':'text/html','.css':'text/css'}[path.extname(target)];
 res.writeHead(200,{'content-type':type||'application/octet-stream'});fs.createReadStream(target).pipe(res);
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser;
try{
 browser=await chromium.launch({channel:process.env.POCKET_BROWSER||'msedge',headless:true});
 const page=await browser.newPage({locale:'en-US',viewport:{width:390,height:844}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:'+server.address().port);
 const fixture=async(name,data)=>{await page.locator('input[type=file]').setInputFiles({name,mimeType:'application/octet-stream',buffer:Buffer.from(data)});};
 const widths=[];
 const dense=['LOCUS       Dense 4096 bp DNA circular SYN 01-JAN-2020','FEATURES             Location/Qualifiers'];
 for(let i=0;i<64;i++)dense.push('     misc_feature    '+(1+64*i)+'..'+(4+64*i),'                     /label="Annotation '+(i+1)+'"');
 dense.push('ORIGIN','        1 '+'acgt'.repeat(1024),'//');
 await fixture('Dense.gb',new TextEncoder().encode(dense.join('\n')));
 for(const width of [360,393,412]){
  await page.setViewportSize({width,height:800});await page.locator('[data-render-id]').first().waitFor();
  const dimensions=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth-innerWidth,arcs:document.querySelectorAll('[data-render-id]').length,ring:document.querySelector('.art svg').getBoundingClientRect().width*432/528}));
  assert.equal(dimensions.overflow,0);assert.equal(dimensions.arcs,64);assert.ok(dimensions.ring>width*.68);widths.push({width,...dimensions});
 }
 const zh=await browser.newContext({locale:'zh-CN'});const auto=await zh.newPage();await auto.goto('http://127.0.0.1:'+server.address().port);await auto.getByRole('button',{name:'打开文件',exact:true}).waitFor();await zh.close();
 console.log(JSON.stringify({widths,automaticLocale:'zh-CN'}));
 for(const [name,data] of [['公开.DNA',dna()],['Example.gb',gb],['Example.fa',fasta]]){
  await fixture(name,data);await page.getByRole('heading',{level:1,name,exact:true}).waitFor({timeout:7000});await page.locator('svg').waitFor();
 }
 await fixture('bad.dna',new Uint8Array(55));await page.getByRole('alert').waitFor();assert.equal(await page.locator('svg').count(),0);
 await page.getByRole('button',{name:'Paste sequence',exact:true}).waitFor({timeout:3000}).catch(async e=>{throw Error(e.message+' page: '+await page.locator('main').innerText());});
 await page.getByRole('button',{name:'Paste sequence',exact:true}).click();await page.getByLabel('DNA sequence',{exact:true}).fill('ACTGGT');
 await page.getByRole('button',{name:'View sequence'}).click();await page.getByRole('heading',{name:'Pasted sequence',exact:true}).waitFor();
 await page.getByRole('button',{name:'Search',exact:true}).click();await page.locator('#search').fill('ACC');await page.getByRole('button',{name:/Reverse complement/}).click();
 assert.equal(await page.locator('b.marked').count(),3);assert.deepEqual(errors,[]); console.log('PASS • 3 real formats, paste, error clearing, reverse search and sequence selection');
}finally{await browser?.close();server.close();}
