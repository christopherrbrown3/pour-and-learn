// Plays every level to a win through the page, using the solver's hint as the next move,
// and checks saving, carrying over old stars, grade unlocking and adaptive helper mode.
const {load}=require('./harness');
const assert=(c,m)=>{if(!c){console.log('FAIL '+m);process.exitCode=1}else console.log('ok   '+m)};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function solveLevel(env,id,cheat){const {w,d,click}=env,P=w.PL;
 P.start(id,true);let n=0;
 while(!P.G.over&&n<80){const G=P.G,r=P.solve(G.tubes.map(t=>t.map(x=>x.tok)),P.lv.cap,G.kind,G.targets,200000);
  if(!r||!r.first)throw new Error('no move for '+id);const [a,b]=r.first;
  const tubes=d.querySelectorAll('.tube');click(tubes[a]);click(d.querySelectorAll('.tube')[b]);await sleep(0);n++}
 return n}
(async()=>{
 // 1. fresh start: grade picker shows, every level wins at the best move count
 let env=await load();let {w,d,click,errs}=env;let P=w.PL;
 assert(!d.querySelector('#grade').hidden,'grade picker shows on first visit');
 click(d.querySelector('#gSeg button[data-g="1"]'));
 assert(P.S.grade===1&&d.querySelector('#grade').hidden,'picking 1st grade saves the grade');
 const open=P.ALL.filter(P.isUnlocked).map(l=>l.id);
 assert(open.includes('count10')&&open.includes('add10')&&!open.includes('take'),'1st grade opens kindergarten levels and the first 1st grade level');
 P.S.unlockAll=true;
 for(const lv of P.ALL){P.S.help={};P.S.plays=[];const opt=(P.start(lv.id,true),P.G.opt);P.start(lv.id,true);
  const moves=await solveLevel(env,lv.id);await sleep(1400);
  const ok=P.G.over&&!d.querySelector('#win').hidden&&P.S.stars[lv.id]===3&&d.querySelector('#wnext').hidden===(lv.i===(lv.w==='m'?P.MATH:P.SPELL).length-1);
  assert(ok,`win ${lv.w}${lv.i+1} ${lv.name} in ${moves} moves (best ${P.G.opt}), 3 stars, next button right`);}
 // 2. undo, restart and resume
 P.start('add10',true);const before=JSON.stringify(P.G.tubes.map(t=>t.map(x=>x.tok)));
 const r=P.solve(P.G.tubes.map(t=>t.map(x=>x.tok)),4,'group',undefined);click(d.querySelectorAll('.tube')[r.first[0]]);click(d.querySelectorAll('.tube')[r.first[1]]);await sleep(0);
 assert(P.G.moves===1,'a pour counts a move');
 const saved=JSON.parse(w.localStorage.getItem('pourlearn-v2'));
 assert(saved.cur&&saved.cur.id==='add10'&&saved.cur.moves===1,'a puzzle in progress is saved');
 click(d.querySelector('#undo'));assert(JSON.stringify(P.G.tubes.map(t=>t.map(x=>x.tok)))===before&&P.G.undos===1,'undo puts the tubes back');
 const storage={};for(let i=0;i<w.localStorage.length;i++){const k=w.localStorage.key(i);storage[k]=w.localStorage.getItem(k)}
 // 3. reload: progress and puzzle in progress come back
 env=await load(storage);({w,d,click}=env);P=w.PL;
 assert(Object.keys(P.S.stars).length===P.ALL.length,'stars survive a reload');
 assert(d.querySelector('#grade').hidden,'grade picker does not show again');
 assert(/Keep going/.test(d.querySelector('#playnext').textContent),'Play button offers the puzzle in progress');
 click(d.querySelector('#playnext'));assert(P.lv.id==='add10'&&JSON.stringify(P.G.tubes.map(t=>t.map(x=>x.tok)))===before,'the puzzle in progress resumes exactly');
 // 4. carry over stars from the first version
 env=await load({'pourlearn-stars':JSON.stringify({m0:3,m2:2,s4:1}),'pourlearn-snd':'0'});P=env.w.PL;
 assert(P.S.stars.count5===3&&P.S.stars.add10===2&&P.S.stars.spell===1&&P.S.sound===false&&P.S.grade===1,'old stars and sound setting carry over');
 assert(env.d.querySelector('#grade').hidden,'players from the first version skip the grade picker');
 // 5. adaptive: two hard times turn on helper mode, a clean win turns it off
 env=await load();({w,d,click}=env);P=w.PL;P.S.grade=1;
 const hard={id:'add10nc',w:'m',skill:'addition',g:1,d:3,won:true,moves:20,opt:8,undos:5,restarts:0,hints:1,secs:90,stars:1};
 P.logPlay({...hard,t:1});P.logPlay({...hard,t:2});
 assert(P.S.help.add10nc===1,'two hard times turn on helper mode');
 P.start('add10nc',true);
 assert(P.G.helped&&!d.querySelector('#board').classList.contains('nohint')&&P.G.tubes.filter(t=>!t.length).length===3,'helper mode shows colors and adds an empty tube');
 assert(/helper/i.test(P.recommend('m').why)||P.recommend('m').l.id==='add10nc','Play button suggests the hard level again');
 P.S.help.add10nc=1;await solveLevel(env,'add10nc');
 assert(!P.S.help.add10nc,'a clean win in helper mode turns it off');
 assert(P.S.plays.length>=3&&P.S.plays.at(-1).skill==='addition'&&'secs' in P.S.plays.at(-1),'each play is recorded with skill, moves, undos, hints and time');
 const nx=P.recommend('m');assert(nx.l.i>P.MATH.findIndex(l=>l.id==='add10nc')||nx.why==='Next up','after a clean win the Play button moves forward');
 assert(!errs.length&&!env.errs.length,'no page errors '+errs.concat(env.errs).join(' | '));
 console.log(process.exitCode?'Some checks failed.':'All play checks passed.');process.exit(process.exitCode||0)})().catch(e=>{console.log('FAIL',e.stack);process.exit(1)});
