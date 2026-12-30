const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');

test('UI-30 · kompletność katalogu GTV, wersje plików i dekodowanie 222 brył Lite',async()=>{
 const base=path.join(__dirname,'../app');
 const files=fs.readdirSync(path.join(base,'gtv'));
 assert.ok(files.every(f=>f.endsWith('.bin')));
 let checked=0;
 const library=fs.readFileSync(path.join(base,'gtv-library.js'),'utf8');
 const fetchLocal=async url=>{
   const bytes=fs.readFileSync(path.join(base,url));
   assert.ok(url.endsWith('-'+crypto.createHash('sha256').update(bytes).digest('hex').slice(0,10)+'.bin'),url);
   assert.equal(require('node:zlib').gunzipSync(bytes).toString('ascii',0,4),'GML1');
   return new Response(bytes);
 };
 const api=new Function('fetch','location',library+'\nreturn GtvLibrary;')(fetchLocal,{protocol:'https:'});
 assert.equal(files.length,222);
 // Reference digest from the independently converted geometry (57 Lite v2, 157 GTV1).
 // Include SKU, part boundaries, triangle winding and every expanded float32 position.
 // A changed drilling edge must fail even if the filename and transport hash are updated.
 const original214=crypto.createHash('sha256');
 const added=new Map([['PD-MDLIFT-P2-D-PZ','7e16943e212d5a541f1aea6f98503558fe5aa58b6356b4b633eae01f87899eec'],
   ['PD-MDLIFT-P2-D-PO','db11758d57c061d2ba115bb34a76725cb2f591c6e31d1977154e6824ed7467de'],
   ['PD-MDLIFT-P1-D-PZ','4a88173a3677b44e5676bc266e9c2e73a0942f579d3912a137e0f35b46b6cb33'],
   ['PD-MDLIFT-P1-D-PO','52190eaed0c655f1cb5ac04b326fdd1efab432c0c1304de8c6764535c6dde02f'],
   ['PD-MD-ZB-01-PZ','69e0de965e5099d4da4b80ffe04cc1e3d7a36db7de1b691515b486495cf6d251'],
   ['PD-MD-ZB-01-PO','08306e3946aec1901343f4d19a601a8e706b92fa1749d05b4374ab101154bc60'],
   ['PD-H','ff89923fe55a91b77f511ab97a41b4bd8a30c25a013a052c928bb036e1df68f4'],
   ['ZP-SKR-00-80','68a4e142cbbe00bd973b66029faee79546debafa943d93fdfec8f9eeb6d8dba5']]);
 for(const k of added.keys())assert.ok(api.file(k));
 const keyOf=f=>f.replace(/-[a-f0-9]{10}\.bin$/,'');
 assert.equal(api.file('PB-AXISPRO-KPL500D'),undefined);
 for(const key of files.map(keyOf).sort()){
   const reference=added.has(key)?crypto.createHash('sha256'):original214;
   reference.update(key);

   const entry=api.file(key);
   assert.ok(entry,key);
   const data=await entry.arrayBuffer(),view=new DataView(data);
   assert.equal(view.getUint32(0),0x47545631);
   const kit=/^PB-(AXISPRO|D-|KW-|MBPRO).*?(\d{3})[A-D]?(?:-10)?$/.exec(key);
   const boxes=[];
   let pos=8;
   for(let i=0;i<view.getUint32(4,true);i++){
     const v=view.getUint32(pos,true),t=view.getUint32(pos+4,true);pos+=8;
     const points=new Float32Array(data,pos,v*3);pos+=12*v;
     const index=new Uint32Array(data,pos,t*3);pos+=12*t;
     assert.ok(points.every(Number.isFinite)&&index.every(j=>j<v),key);
     if(kit){
       const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
       for(let j=0;j<points.length;j++){
         const k=j%3;
         lo[k]=Math.min(lo[k],points[j]);hi[k]=Math.max(hi[k],points[j]);
       }
       boxes.push({lo,hi,w:hi[0]-lo[0],h:hi[1]-lo[1],d:hi[2]-lo[2]});
     }
     const expanded=new Float32Array(t*9);
     for(let j=0;j<index.length;j++)for(let d=0;d<3;d++)expanded[j*3+d]=points[index[j]*3+d];
     reference.update(new Uint32Array([t])).update(expanded);
   }
   assert.equal(pos,data.byteLength);
   if(kit){
     // Compare against the actual 16 mm sample sheets, independent of the UI schematic.
     const axis=kit[1]==='AXISPRO',pro=kit[1]==='MBPRO';
     const mid=(Math.min(...boxes.map(b=>b.lo[0]))+Math.max(...boxes.map(b=>b.hi[0])))/2;
     const lw=2*Math.max(...boxes.filter(b=>!axis||b.d>35).map(b=>Math.max(b.hi[0]-mid,mid-b.lo[0])));
     const panels=boxes.filter(b=>b.lo[0]<mid&&b.hi[0]>mid&&b.w>110);
     const floor=panels.find(b=>Math.abs(b.h-16)<.02&&b.d>150);
     const rear=panels.find(b=>Math.abs(b.d-16)<.02&&b.h>60);
     assert.ok(floor&&rear,key);
     assert.ok(Math.abs(lw-floor.w-(axis||pro?75:86))<.02,key);
     assert.ok(Math.abs(floor.d-(Number(kit[2])-24))<.02,key);
     // PRO C sample differs by 0.45 mm. Cutting still uses LW - 87 per card.
     const sampleLoss=pro&&key.endsWith('C')?86.55:axis||pro?87:97;
     assert.ok(Math.abs(lw-rear.w-sampleLoss)<.02,key);
     checked++;
   }
   if(added.has(key))assert.equal(reference.digest('hex'),added.get(key),key);
 }
 assert.equal(checked,114);
 assert.equal(original214.digest('hex'),'9225d50d3453cac92701f9753b69c45bc009be9759c08530f42354a57c41d03d');
 assert.equal(api.file('../test'),undefined);
});
