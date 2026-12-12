// Takes screenshots in real Safari (WebKit) and Chrome engines at phone and tablet sizes.
// Run in CI after "npx playwright install --with-deps webkit chromium". Saves to docs/screenshots.
const {webkit,chromium,devices}=require('playwright');
const http=require('http'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..'),out=path.join(root,'docs','screenshots');fs.mkdirSync(out,{recursive:true});
const types={'.html':'text/html','.js':'text/javascript','.png':'image/png','.webmanifest':'application/manifest+json'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0].split('#')[0]);if(p.endsWith('/'))p+='index.html';
 const f=path.join(root,p);fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'});r.end(b)})});
const seed={v:2,grade:1,adapt:true,sound:false,voice:false,world:'m',help:{},plays:[],best:{},
 stars:{count5:3,shapes:3,count10:3,add10:2,take:3,add10nc:1,tens:2,letters:3,fam:3,vow:2,spell:3,famnc:2}};
const errors=[];
async function shoot(browserType,dev,tag){
 const b=await browserType.launch();const ctx=await b.newContext({...dev});const pg=await ctx.newPage();
 pg.on('pageerror',e=>{if(!/ResizeObserver loop/.test(e.message))errors.push(`${tag}: ${e.message}`)});
 pg.on('console',m=>{if(m.type()==='error'&&!/fonts|favicon|sw\.js/.test(m.text()))errors.push(`${tag}: ${m.text()}`)});
 const url=`http://localhost:${srv.address().port}/#test`;
 const snap=async n=>{await pg.waitForTimeout(700);await pg.screenshot({path:path.join(out,`${tag}-${n}.png`)});console.log('saved',`${tag}-${n}.png`)};
 // first visit: grade picker
 await pg.goto(url);await pg.evaluate(()=>document.fonts.ready);await snap('grade');
 await pg.evaluate(s=>{localStorage.setItem('pourlearn-v2',JSON.stringify(s))},seed);
 await pg.reload();await pg.evaluate(()=>document.fonts.ready);await snap('map-math');
 await pg.click('.tab[data-w="s"]');await snap('map-spelling');
 const play=async(id,n,moves)=>{await pg.evaluate(i=>{PL.start(i,true)},id);
  for(let k=0;k<moves;k++){const done=await pg.evaluate(()=>{const G=PL.G,r=PL.solve(G.tubes.map(t=>t.map(x=>x.tok)),PL.lv.cap,G.kind,G.targets,200000);if(!r||!r.first)return true;const t=document.querySelectorAll('.tube');t[r.first[0]].click();return r.first[1]});
   if(done===true)break;await pg.waitForTimeout(80);await pg.click(`.tube[data-i="${done}"]`);await pg.waitForTimeout(950)}
  await snap(n)};
 await play('add10',`play-add10`,3);
 await play('tens',`play-tens`,2);
 await play('spellpics',`play-spellpics`,4);
 await play('shapes',`play-shapes`,2);
 await play('digraph',`play-digraph`,0);
 await play('clock',`play-clock`,1);
 await play('clap',`play-clap`,1);
 await play('hundreds',`play-hundreds`,1);
 await play('caps',`play-caps`,1);
 await play('spell5',`play-spell5`,2);
 // pour in action
 await pg.evaluate(()=>{PL.start('fam',true)});await pg.waitForTimeout(400);
 const mv=await pg.evaluate(()=>{const G=PL.G,r=PL.solve(G.tubes.map(t=>t.map(x=>x.tok)),PL.lv.cap,G.kind,G.targets);return r.first});
 await pg.click(`.tube[data-i="${mv[0]}"]`);await pg.click(`.tube[data-i="${mv[1]}"]`);await pg.waitForTimeout(470);
 await pg.screenshot({path:path.join(out,`${tag}-pour.png`)});console.log('saved',`${tag}-pour.png`);await pg.waitForTimeout(800);
 // win
 await play('count5','dummy',0);fs.rmSync(path.join(out,`${tag}-dummy.png`),{force:true});
 for(let k=0;k<30;k++){const r=await pg.evaluate(()=>{const G=PL.G;if(G.over)return null;const s=PL.solve(G.tubes.map(t=>t.map(x=>x.tok)),PL.lv.cap,G.kind,G.targets);return s.first});if(!r)break;
  await pg.click(`.tube[data-i="${r[0]}"]`);await pg.click(`.tube[data-i="${r[1]}"]`);await pg.waitForTimeout(950)}
 await pg.waitForTimeout(1600);await snap('win');
 await pg.click('#wmap');await pg.click('#grown');await snap('grownups');
 await b.close()}
srv.listen(0,async()=>{
 try{
  const retry=async(...a)=>{const n=errors.length;try{await shoot(...a)}catch(e){console.log('retrying',a[2],String(e).split('\n')[0]);errors.length=n;await shoot(...a)}};
  await retry(webkit,devices['iPhone 14'],'iphone');
  await retry(webkit,devices['iPad Pro 11'],'ipad');
  await retry(webkit,{...devices['iPad Pro 11 landscape']},'ipad-landscape');
  await retry(chromium,devices['Pixel 7'],'android');
 }catch(e){errors.push(String(e.stack||e))}
 srv.close();
 if(errors.length){console.log('Errors:\n'+errors.join('\n'));process.exit(1)}
 console.log('Screenshots done, no page errors.')});
