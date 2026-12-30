const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');

test('UI-30 · kompletność katalogu GTV, wersje plików i dekodowanie 214 brył Lite',async()=>{
 const base=path.join(__dirname,'../app');
 const files=fs.readdirSync(path.join(base,'gtv')).filter(f=>f.endsWith('.bin'));
 const library=fs.readFileSync(path.join(base,'gtv-library.js'),'utf8');
 const fetchLocal=async url=>{
   const bytes=fs.readFileSync(path.join(base,url));
   assert.ok(url.endsWith('-'+crypto.createHash('sha256').update(bytes).digest('hex').slice(0,10)+'.bin'),url);
   return new Response(bytes);
 };
 const api=new Function('fetch','location',library+'\nreturn GtvLibrary;')(fetchLocal,{protocol:'https:'});
 assert.equal(files.length,214);
 // Reference digest from the independently converted geometry (57 Lite v2, 157 GTV1).
 // Include SKU, part boundaries, triangle winding and every expanded float32 position.
 // A changed drilling edge must fail even if the filename and transport hash are updated.
 const reference=crypto.createHash('sha256');
 const keyOf=f=>f.replace(/-[a-f0-9]{10}\.bin$/,'');
 assert.equal(api.file('PB-AXISPRO-KPL500D'),undefined);
 for(const key of files.map(keyOf).sort()){
   reference.update(key);

   const entry=api.file(key);
   assert.ok(entry,key);
   const data=await entry.arrayBuffer(),view=new DataView(data);
   assert.equal(view.getUint32(0),0x47545631);
   let pos=8;
   for(let i=0;i<view.getUint32(4,true);i++){
     const v=view.getUint32(pos,true),t=view.getUint32(pos+4,true);pos+=8;
     const points=new Float32Array(data,pos,v*3);pos+=12*v;
     const index=new Uint32Array(data,pos,t*3);pos+=12*t;
     assert.ok(points.every(Number.isFinite)&&index.every(j=>j<v),key);
     const expanded=new Float32Array(t*9);
     for(let j=0;j<index.length;j++)for(let d=0;d<3;d++)expanded[j*3+d]=points[index[j]*3+d];
     reference.update(new Uint32Array([t])).update(expanded);
   }
   assert.equal(pos,data.byteLength);
 }
 assert.equal(reference.digest('hex'),'9225d50d3453cac92701f9753b69c45bc009be9759c08530f42354a57c41d03d');
 assert.equal(api.file('../test'),undefined);
});
