const fs=require('fs'),assert=require('assert'),{walk,zip,pdf}=require('../ext/lib.js');
const run=async(ids,wrap,sets={})=>{let i=0;const at=k=>({id:ids[k],set:sets[k]||'pcb.1',url:'u'+ids[k]});
 return walk({read:async()=>at(0),next:()=>wrap||i<ids.length-1,wait:async()=>at(i=(i+1)%ids.length)})};
(async()=>{
 const ids=[...Array(300).keys()];
 let r=await run(ids,true);assert(r.complete&&r.items.length===300&&r.items[299].id===299);
 r=await run([1,2,3,4,5],false);assert(!r.complete&&r.items.length===5);
 r=await run([1,2,3,2],true);assert(!r.complete&&r.items.length===3);
 r=await run([1,2,3],true,{2:'pcb.9'});assert(!r.complete&&r.items.length===2);
 console.log('walk: 4 cases pass');
 const j=['a','b'].map(n=>new Uint8Array(fs.readFileSync(`/tmp/${n}.jpg`)));
 fs.writeFileSync('/tmp/t.zip',Buffer.concat(zip(ids.map(i=>({name:i+'.jpg',data:j[i%2]})))));
 fs.writeFileSync('/tmp/t.pdf',Buffer.concat(pdf(ids.map(i=>j[i%2]))));
})();
