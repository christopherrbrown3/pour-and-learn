const {JSDOM}=require('jsdom');const fs=require('fs');const path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
exports.load=async(storage)=>{
 const dom=new JSDOM(html,{url:'http://localhost/#test',runScripts:'dangerously',pretendToBeVisual:true,
  beforeParse(w){w.ResizeObserver=class{observe(){}};w.matchMedia=()=>({matches:true});
   if(storage)for(const k in storage)w.localStorage.setItem(k,storage[k]);}});
 const w=dom.window;const errs=[];w.addEventListener('error',e=>errs.push(e.message));
 return {w,d:w.document,errs,click:el=>el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
};
