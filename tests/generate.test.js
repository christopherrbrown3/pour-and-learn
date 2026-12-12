// Generates every level many times and checks each deal is solvable, not already solved, and fast.
const {load}=require('./harness');
(async()=>{
 const {w}=await load();const P=w.PL;let bad=0;
 const N=+process.env.N||30;
 for(const lv of P.ALL){let fails=0,opts=[],t0=Date.now(),solved=0,slow=0;
  for(let k=0;k<N;k++){const s=Date.now();const g=P.gen(lv,k%3===0?1:0);if(Date.now()-s>1500)slow++;if(!g){fails++;continue}opts.push(g.opt);
   const toks=g.tubes.map(t=>t.map(x=>x.tok));if(P.won(toks,lv.cap,g.kind,g.targets))solved++;
   const n=toks.flat().length;if(n%lv.cap)fails++;}
  const ms=((Date.now()-t0)/N).toFixed(1);
  const ok=!fails&&!solved&&!slow;if(!ok)bad++;
  console.log((ok?'ok  ':'FAIL')+' '+(lv.w+(lv.i+1)).padEnd(4)+lv.name.padEnd(20)+' d'+lv.d+' g'+lv.g+'  best moves '+Math.min(...opts)+'-'+Math.max(...opts)+'  '+ms+' ms');}
 if(bad){console.log(bad+' level(s) failed');process.exit(1)}console.log('All levels generate solvable puzzles.');process.exit(0)})();
