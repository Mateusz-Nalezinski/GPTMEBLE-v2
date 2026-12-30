'use strict';
// Prefer local overrides, then built-in GTV files. Keep geometry and visual settings outside project JSON.
const GtvCad=(()=>{
 const models=new Map(),limit=32*1024*1024;
 // Visual reference finish only. Never feed an inferred index to the ordering or drilling code.
 function drawerKey(d){
   const {row:r,build:b}=d;
   if(r.brand!=='GTV'||!b?.ok||!b.nl)return null;
   const n=b.nl,push=r.method==='push',k=r.variant;
   const letter=({H86:'A',H120:'B',H168:'C',H200:'D',H83:'A',H146:'B',H210:'C',H84:'A',H135:'B',H199:'C'})[k];
   switch(r.system){
     case 'axis':return 'PB-AXISPRO-'+(push?'P2O-':'')+'KPL'+(k==='H69'?'69-'+n+'-10':n+letter);
     case 'modern':return 'PB-D-'+(push?'P2O':'KPL')+n+letter;
     case 'modernPro':return 'PB-MBPRO-KPL'+n+letter;
     case 'square':return 'PB-KW-KPL'+n+letter;
     case 'metal':return 'MP-'+k.slice(1).padStart(3,'0')+n+'-10';
     case 'wood':return 'PB-3D0'+(push?'FPO':'SHX')+'18-'+n+'-PRO';
     case 'ball':return ({soft45:'PK-L-H45-'+n+'-B',plain45:'PK-0-H45-'+n,pro45:'PK-PRO-H45-'+n,
       heavy53:'PK-0-H53-'+n,pushSoft45:'PK-L-P2O-H45-'+n,push45:'PK-P-H45-'+n+'-GX'})[k];
   }
 }
 function frontKey(cfg,d,plan){
   if(d.row.brand!=='GTV')return null;
   if(plan?.visuals)return plan.visuals[0];
   if(plan?.preview)return plan.preview;
   if(plan?.reason)return null;
   if(cfg.type==='swing'&&plan?.axes?.length)return plan.kit?.code;
   if(['lift','drop'].includes(cfg.type)&&plan?.qty)return plan.code;
   return null;
 }
 function list(){
   const keys=new Set();
   for(const c of activeCabs()){
     if(['cornerFold','cornerL'].includes(c.cabinetConfig?.purpose))keys.add('ZM-HCKT165-3DBEO-S');
     for(const {cfg,l} of frontGroups(c))for(const d of l.panels){
       const plan=l.plans[d.index];
       for(const key of plan?.visuals||[frontKey(cfg,d,plan)])keys.add(key);
     }
     visitEquipment(c,n=>{
       if(!n.axis&&n.kind==='drawers')for(const d of drawerGeometry(c,n)?.rows||[])keys.add(drawerKey(d));
     });
     for(const k of CabinetUI.resolveConstruction(c,project.board).kit||[])if(k.count&&k.sku)keys.add(k.sku.replace(/^GTV /,''));
   }
   return [...keys].filter(Boolean);
 }
 // The source SKU is shown next to the selected one. Keep commercial and technical selections unchanged.
 function visualKey(key){
   // Same nominal height and length only. Prefer the selected index if available.
   if(/^PB-AXISPRO-P2O-KPL69-(450|500)-10$/.test(key))return key.replace('-P2O-','-');
   if(key==='PK-0-H45-650'||key==='PK-L-P2O-H45-700')return 'PK-PRO-H45-'+key.slice(-3);
   const inh=/^ZM-INHC0([789])H04-BE-2BAG$/.exec(key);
   if(inh)return 'ZM-INHC0'+inh[1]+'BEO';
   if(/^PD-H-(?:LIGHT|MEDIUM|STRONG|STRONG-PLUS)-10$/.test(key))return 'PD-H';
   if(/^PD-G0(050|060|080|100|120|150)-02-N02$/.test(key))return 'PD-G0_-N02_full_extension';
   return ({'ZM-HCKT165-3DBEO-S':'ZM-HCKT165BE-S','ZP-COCA450-BE-F':'ZP-COCA450-BE',
     'ZP-COCA8450-BE-F':'ZM-INHC08BEO','ZP-COCAKT165H2-ZE':'ZM-HCKT165BE-S',
     'PD-PD000-001B':'PD-PD000-001'})[key]||key;
 }
 const fail=msg=>{throw Error(msg)};
 function matches(key,name){
   key=key.toUpperCase();
   const stem=name.split(/[\\/]/).pop().toUpperCase().replace(/\.(STP|STEP|OBJ|GTV)$/,'').replace(/ \d+$/,'');
   const suffix=stem.slice(key.length);
   return (stem.startsWith(key)&&/^(?:_(?:[A-D]?\d+|KPL))*(?: \(\d+\))?$/.test(suffix))||
     (/^PB-AXISPRO-KPL69-\d+-10$/.test(key)&&stem===key.slice(0,-3)+'_1');
 }
 // Read the central directory first. Never unpack the whole GTV catalogue or write archive paths to disk.
 const crcTable=Uint32Array.from({length:256},(_,c)=>{
   for(let b=0;b<8;b++)c=(c>>>1)^((c&1)?0xedb88320:0);
   return c;
 });
 function checked(buffer,size,expected){
   let crc=0xffffffff;
   for(const b of new Uint8Array(buffer))crc=(crc>>>8)^crcTable[(crc^b)&255];
   if(buffer.byteLength!==size||(~crc>>>0)!==expected)fail('Błąd sumy kontrolnej ZIP.');
   return buffer;
 }
 async function entries(file){
   if(!/\.zip$/i.test(file.name))return [file];
   const read=async(a,n)=>new DataView(await file.slice(a,a+n).arrayBuffer());
   const tail=await read(Math.max(0,file.size-65557),65557);
   let i=tail.byteLength-22;
   while(i>=0&&tail.getUint32(i,true)!==0x06054b50)i--;
   if(i<0)fail('Niepoprawny ZIP.');
   const bytes=tail.getUint32(i+12,true),offset=tail.getUint32(i+16,true);
   if(bytes>8*1024*1024||offset+bytes>file.size)fail('Rozpakuj ZIP przed importem.');
   const dir=await read(offset,bytes),items=[];
   for(let p=0;p<bytes;){
     if(dir.getUint32(p,true)!==0x02014b50)fail('Uszkodzony katalog ZIP.');
     const get=n=>dir.getUint16(p+n,true),get32=n=>dir.getUint32(p+n,true);
     const name=new TextDecoder().decode(new Uint8Array(dir.buffer,p+46,get(28)));
     const start=get32(42),crc=get32(16),packed=get32(20),size=get32(24),method=get(10),flags=get(8);
     p+=46+get(28)+get(30)+get(32);
     if(!/\.(stp|step|obj|gtv)$/i.test(name)||name.includes('__MACOSX/'))continue;
     items.push({name,size,async arrayBuffer(){
       if(flags&1||![0,8].includes(method)||packed>limit||size>limit)fail('Rozpakuj wybrany plik ręcznie.');
       const h=await read(start,30);
       if(h.getUint32(0,true)!==0x04034b50)fail('Niepoprawny nagłówek ZIP.');
       const at=start+30+h.getUint16(26,true)+h.getUint16(28,true);
       const part=file.slice(at,at+packed);
       if(!method&&size===packed)return checked(await part.arrayBuffer(),size,crc);
       const reader=part.stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
       const out=new Uint8Array(size);
       let n=0;
       for(;;){
         const {done,value}=await reader.read();if(done)break;
         if(n+value.length>size){await reader.cancel();fail('Niewłaściwy rozmiar ZIP.')}
         out.set(value,n);n+=value.length;
       }
       if(n!==size)fail('Niepełny plik w ZIP.');
       return checked(out.buffer,size,crc);
     }});
   }
   return items;
 }
 // GTV1 is our private viewer format. Little-endian, positions in mm, one index buffer per solid.
 function parseMesh(buffer){
   const view=new DataView(buffer),n=buffer.byteLength;
   const bad=()=>fail('Uszkodzony model GTV.');
   if(n<8||view.getUint32(0)!==0x47545631)bad();
   const count=view.getUint32(4,true),chunks=[];
   if(!count||count>8192)bad();
   let pos=8,vertices=0,triangles=0;
   for(let i=0;i<count;i++){
     if(pos+8>n)bad();
     const v=view.getUint32(pos,true),t=view.getUint32(pos+4,true);pos+=8;
     vertices+=v;triangles+=t;
     if(!v||!t||vertices>1000000||triangles>500000||pos+12*(v+t)>n)bad();
     const points=new Float32Array(buffer,pos,3*v);pos+=12*v;
     const indices=new Uint32Array(buffer,pos,3*t);pos+=12*t;
     if(!points.every(x=>Number.isFinite(x)&&Math.abs(x)<1e7)||!indices.every(j=>j<v))bad();
     chunks.push({points,indices});
   }
   if(pos!==n)bad();
   return chunks;
 }
 function parseObj(text){
   const points=[],indices=[];
   for(const raw of text.split(/\r?\n/)){
     const [kind,...v]=raw.split('#')[0].trim().split(/\s+/);
     if(kind==='v'){
       if(v.length<3)fail('Błąd współrzędnych OBJ.');
       points.push(+v[0],+v[1],+v[2]);
     }else if(kind==='f'){
       const f=v.map(t=>{const a=Number(t.split('/')[0]);return a<0?points.length/3+a:a-1});
       if(f.length!==3&&f.length!==4)fail('OBJ wymaga trójkątów lub czworokątów.');
       indices.push(f[0],f[1],f[2]);if(f.length===4)indices.push(f[0],f[2],f[3]);
     }
     if(indices.length>1500000||points.length>3000000)fail('Model jest zbyt złożony.');
   }
   return [{points,indices}];
 }
 // Optional STEP reader (occt-import-js, LGPL-2.1). Fetch only version-pinned code, never upload CAD.
 async function stepWorker(){
   const base='https://cdn.jsdelivr.net/npm/occt-import-js@0.0.23/dist/occt-import-js.';
   const get=async(ext,hash)=>{
     const response=await fetch(base+ext,{credentials:'omit',referrerPolicy:'no-referrer'});
     if(!response.ok)throw Error();
     const bytes=await response.arrayBuffer();
     const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
     if(Array.from(digest,x=>x.toString(16).padStart(2,'0')).join('')!==hash)throw Error();
     return bytes;
   };
   const [js,wasm]=await Promise.all([
     get('js','3fb44ce11d00611f9b3f3c5775d520ebab48930c1f08279b7b1316f05f0d3379'),
     get('wasm','33391fc9d94ea5c869a6718488bf0a9a464222bac9bdc764dfe1690cef281952')
   ]);
   const run=()=>{
     let reader;
     self.onmessage=async({data})=>{
       try{
         reader??=await occtimportjs({wasmBinary:data.wasm});
         const r=reader.ReadStepFile(new Uint8Array(data.file),{linearUnit:'millimeter'});
         if(!r.success)throw Error();
         const chunks=r.meshes.map(m=>({points:new Float32Array(m.attributes.position.array),indices:new Uint32Array(m.index.array)}));
         self.postMessage(chunks,chunks.flatMap(c=>[c.points.buffer,c.indices.buffer]));
       }catch{self.postMessage(null)}
     };
   };
   const url=URL.createObjectURL(new Blob([js,'\n;('+run.toString()+')();'],{type:'text/javascript'}));
   try{
     const worker=new Worker(url);
     return {close:()=>worker.terminate(),read:file=>new Promise((resolve,reject)=>{
       const timer=setTimeout(()=>{worker.terminate();reject(Error('Przekroczono czas odczytu STEP.'))},180000);
       worker.onmessage=e=>{clearTimeout(timer);e.data?resolve(e.data):reject(Error('Nie udało się odczytać STEP.'))};
       worker.onerror=()=>{clearTimeout(timer);reject(Error('Błąd czytnika STEP.'))};
       worker.postMessage({file,wasm},[file]);
     })};
   }finally{URL.revokeObjectURL(url)}
 }
 function prepare(chunks){
   let count=0,total=0;
   for(const {points,indices} of chunks){
     if(points.length%3||indices.length%3||!points.every(x=>Number.isFinite(x)&&Math.abs(x)<1e7)||
       !indices.every(i=>Number.isInteger(i)&&i>=0&&i<points.length/3))fail('Błąd geometrii CAD.');
     count+=points.length;total+=indices.length;
   }
   if(!total||count>3000000||total>1500000)fail('Pusta lub zbyt złożona bryła.');
   const vertices=new Float32Array(count),index=new Uint32Array(total);
   let v=0,t=0;
   for(const {points,indices} of chunks){
     vertices.set(points,v);
     for(const i of indices)index[t++]=v/3+i;
     v+=points.length;
   }
   const lo=[Infinity,Infinity,Infinity],hi=lo.map(x=>-x);
   for(let i=0;i<count;i++){
     const a=i%3;lo[a]=Math.min(lo[a],vertices[i]);hi[a]=Math.max(hi[a],vertices[i]);
   }
   const size=hi.map((x,a)=>x-lo[a]);
   if(size.some(x=>x<=0||x>3000))fail('Sprawdź bryłę i jednostki w mm.');
   for(let i=0;i<count;i++)vertices[i]-=(hi[i%3]+lo[i%3])/2;
   return {vertices,index,size,lo,hi,axes:[1,2,3],shift:[0,0,0],bytes:4*(count*2+total)};
 }
 // The original STEP assemblies use Y up, -Z into the cabinet. Keep the manufacturer's
 // separate solids intact. Omit demo boards and width-specific crossbars spanning both sides.
 function assembly(key,chunks){
   if(chunks.length<4||!/^(PB-|PK-|MP-)/.test(key))return;
   const pieces=chunks.map(c=>{
     const lo=[Infinity,Infinity,Infinity],hi=lo.map(x=>-x);
     c.points.forEach((v,i)=>{const a=i%3;lo[a]=Math.min(lo[a],v);hi[a]=Math.max(hi[a],v)});
     return {lo,hi,c};
   });
   const left=Math.min(...pieces.map(q=>q.lo[0])),right=Math.max(...pieces.map(q=>q.hi[0]));
   const mid=(left+right)/2;
   if(right-left<150)return;
   const axis=key.startsWith('PB-AXIS'),ball=key.startsWith('PK-'),metal=key.startsWith('MP-');
   const wood=key.startsWith('PB-3D');
   const sides=[[],[]],groups=[];
   for(const q of pieces){
     if(q.lo[0]<mid&&q.hi[0]>mid)continue;
     sides[Number(q.lo[0]>=mid)].push(q);
   }
   for(const [side,items] of sides.entries()){
     if(!items.length)return;
     // AXIS fixing screws extend outside the mounting plane. Find the bracket, not the screw tips.
     const reach=q=>side?q.hi[0]-mid:mid-q.lo[0];
     const plane=Math.max(...items.filter(q=>!axis||q.hi[2]-q.lo[2]>35).map(reach));
     if(!Number.isFinite(plane)||plane<70)return;
     const buckets=[[],[],[]];
     for(const q of items){
       const [,y,z]=q.hi.map((v,i)=>v-q.lo[i]),gap=plane-reach(q);
       // Relative motion is illustrative. Only translate components, never rescale the imported geometry.
       let movement;
       if(ball)movement=gap<1?0:gap<4?1:2;
       else if(metal)movement=gap<1&&y<45?0:2;
       else if(wood)movement=gap<10?0:y<22&&z>75?1:2;
       else if(axis&&z<35&&gap>30)movement=2; // floor/back screws follow the drawer
       else if(gap<2||q.hi[1]<20)movement=0;
       else if(y<30&&q.hi[1]<38&&z>60&&q.lo[1]<15)movement=1;
       else movement=2;
       buckets[movement].push(q.c);
     }
     if(!buckets[0].length||!buckets[2].length)return;
     for(const [motion,parts] of buckets.entries())if(parts.length){
       const m=prepare(parts),[cx,cy,cz]=m.lo.map((v,i)=>(v+m.hi[i])/2);
       m.axes=[1,-3,2];
       groups.push({m,side,motion,offset:[cx-mid+(side?-plane:plane),-cz,cy]});
     }
   }
   const ys=pieces.map(q=>q.lo[1]),zs=pieces.map(q=>q.hi[2]);
   // The kit may include a protruding release or screw. Use the front of
   // the 16 mm sample floor as datum, never its width as a cutting rule.
   const sample=pieces.find(q=>q.lo[0]<mid&&q.hi[0]>mid&&Math.abs(q.hi[1]-q.lo[1]-16)<.02&&q.hi[2]-q.lo[2]>150);
   const floor=Math.min(...ys),front=sample?.hi[2]??(axis?11.5:metal?10:Math.max(...zs));
   for(const group of groups){
     group.offset[1]+=front;
     group.offset[2]-=floor;
   }
   const size=[right-left,front-Math.min(...pieces.map(q=>q.lo[2])),Math.max(...pieces.map(q=>q.hi[1]))-floor];
   if(size.some(x=>!Number.isFinite(x)||x<=0||x>3000))return;
   return {groups,size,shift:[0,0,0],bytes:groups.reduce((n,g)=>n+g.m.bytes,0)};
 }
 // The embedded STEP assemblies have separate cup and arm solids. Both use the
 // same local origin so the closed pose is exactly the original assembly.
 function splitHinge(m,chunks){
   const fixed=[],cup=[];
   for(const c of chunks){
     let moving=true;
     for(let i=0;i<c.points.length;i+=3){
       if(m.axes[1]===3?c.points[i+2]>m.lo[2]+46:c.points[i]<m.hi[0]-27){moving=false;break}
     }
     (moving?cup:fixed).push(c);
   }
   if(!cup.length||!fixed.length)return;
   function centred(parts){
     const a=prepare(parts);
     const delta=m.lo.map((v,i)=>(a.lo[i]+a.hi[i]-v-m.hi[i])/2);
     for(let i=0;i<a.vertices.length;i++)a.vertices[i]+=delta[i%3];
     a.axes=m.axes;a.shift=m.shift;a.source=m.source;
     return a;
   }
   const frame=centred(fixed);
   m.vertices=frame.vertices;m.index=frame.index;m.cup=centred(cup);
 }
 // Measured ball centres of the bundled GTV INDUSTRY assembly in its own frame.
 // Retain every solid. The tube slides over the rod, brackets rotate independently.
 function splitGas(m,chunks){
   if(chunks.length!==8)return;
   function rigid(ids,pivot){
     const piece=prepare(ids.map(i=>chunks[i]));
     for(let i=0;i<piece.vertices.length;i++){
       const a=i%3;
       piece.vertices[i]+=(piece.lo[a]+piece.hi[a])/2-pivot[a];
     }
     piece.axes=m.axes;piece.source=m.source;
     return piece;
   }
   const side=[0,0,-18.05],lid=[-9.9,-248.8,-18.05];
   m.gas=[rigid([4],side),rigid([0,1,2],side),rigid([3,5,6],lid),rigid([7],lid)];
   m.bytes+=m.gas.reduce((n,a)=>n+a.bytes,0);
 }
 function remove(key){
   const m=models.get(key);m?.shape?.dispose();m?.cup?.shape?.dispose();
   for(const a of m?.wings||m?.gas||[])a.shape?.dispose();
   for(const g of m?.groups||[])g.m.shape?.dispose();
   models.delete(key);
 }
 function install(key,model){
   let bytes=model.bytes;
   for(const [k,m] of models)if(k!==key)bytes+=m.bytes;
   if(bytes>96*1024*1024)fail('Limit pamięci modeli. Usuń nieużywaną bryłę.');
   remove(key);models.set(key,model);
 }
 function dimensions(m){return m.groups?m.size:m.axes.map(a=>m.size[Math.abs(a)-1])}
 function rotate(m,i){
   const a=(i+1)%3,b=(i+2)%3;
   [m.axes[a],m.axes[b]]=[-m.axes[b],m.axes[a]];
 }
 function mesh(T,key){
   const m=models.get(key);
   if(!m)return;
   if(m.groups)return {size:m.size,shift:m.shift,groups:m.groups.map(g=>({...g,asset:shapeFor(T,g.m)}))};
   const asset=shapeFor(T,m);
   if(m.gas)asset.gas=m.gas.map(w=>shapeFor(T,w));
   if(m.wings)asset.wings=m.wings.map(w=>shapeFor(T,w));
   if(m.cup)asset.cup=shapeFor(T,m.cup);
   return asset;
 }
 function shapeFor(T,m){
   if(!m.shape){
     // ThreeView exposes BoxGeometry but not BufferAttribute. Its typed subclasses would
     // cast indices to floats or truncate them at 65535 on larger fittings.
     const shape=new T.BoxGeometry(),Attr=Object.getPrototypeOf(shape.index.constructor);
     shape.clearGroups();shape.deleteAttribute('uv');shape.deleteAttribute('normal');
     shape.setAttribute('position',new Attr(m.vertices,3));
     shape.setIndex(new Attr(m.index,1));shape.computeVertexNormals();shape.computeBoundingSphere();
     m.shape=shape;
   }
   // Rigid rotations only. Source axes are X right, Y into cabinet, Z up.
   const basis=[1,2,3].map(i=>{
     const [x,y,z]=m.axes.map(a=>Math.abs(a)===i?Math.sign(a):0);
     return new T.Vector3(x,z,-y);
   });
   return {centre:m.lo.map((v,i)=>(v+m.hi[i])/2),source:m.source,wallOffset:m.wallOffset,extended:m.extended,shape:m.shape,rotation:new T.Matrix4().makeBasis(...basis),shift:m.shift,size:dimensions(m)};
 }
 async function load(files,keys,progress){
   let reader,loaded=0;
   const errors=[],items=[];
   try{
     for(const f of files)items.push(...await entries(f));
     for(const key of keys){
       const exact=items.filter(f=>matches(key,f.name));
       const source=exact.length?key:visualKey(key);
       const matchesKey=exact.length?exact:items.filter(f=>matches(source,f.name));
       if(!matchesKey.length)continue;
       const options=matchesKey.filter(f=>/\.st(e)?p$/i.test(f.name));
       const ready=matchesKey.filter(f=>/\.gtv$/i.test(f.name));
       let chosen=ready.length?ready:options.length?options:matchesKey;
       if(chosen.length>1){
         const plain=chosen.filter(f=>f.name.split('/').pop().replace(/( \d+)?\.[^.]+$/,'').toUpperCase()===source.toUpperCase());
         if(plain.length===1)chosen=plain;
       }
       if(chosen.length!==1){errors.push(key+' · wybierz jeden plik');continue}
       const f=chosen[0];progress(key);
       try{
         if(f.size>limit)fail('Limit 32 MB na model.');
         const buffer=await f.arrayBuffer();
         let chunks;
         if(/\.gtv$/i.test(f.name))chunks=parseMesh(buffer);
         else if(/\.obj$/i.test(f.name))chunks=parseObj(new TextDecoder().decode(buffer));
         else{
           if(!reader)reader=await stepWorker().catch(()=>fail('Brak czytnika STEP. Sprawdź internet lub wybierz OBJ.'));
           chunks=await reader.read(buffer);
         }
         const grouped=assembly(key,chunks);
         if(!grouped&&/^(PB-|PK-|MP-)/.test(key)&&/\.gtv$/i.test(f.name))fail('Nie rozpoznano stron kompletu.');
         const m=grouped||prepare(chunks);
         if(m.groups){
           const nl=Number(key.match(/(\d{3,4})(?=[A-D]?(?:-10|-PRO|-B|-GX)?$)/)?.[1]);
           if(!key.startsWith('MP-')&&nl&&Math.abs(m.size[1]-nl)>15)fail('Niezgodna głębokość CAD '+Math.round(m.size[1])+' mm. Pozostaje schemat.');
         }
         m.converted=/\.gtv$/i.test(f.name);
         m.builtin=!!f.builtin;
         m.source=source;
         for(const g of m.groups||[])g.m.source=source;
         if(/^(ZP-BIDI|ZM-INHC|ZP-COCA)/.test(source)&&chunks.length>1)m.axes=[2,-1,3];
         if(source==='ZM-HCKT165BE-S')m.axes=[2,3,1];
         if(m.axes?.[0]===2)m.wallOffset=(m.lo[1]+m.hi[1])/2+(source==='ZM-HCKT165BE-S'?13:0);
         if(m.builtin&&m.wallOffset!=null)splitHinge(m,chunks);
         if(m.builtin&&source==='ZP-SKR-00-80'){
           // The two wings share one axis 8.5 mm behind the face. Keep the
           // original STEP origin along the joint, including the centre pin.
           if(chunks.length!==6)fail('Nieznana wersja SKR.');
           const wing=ids=>{
             const part=prepare(ids.map(i=>chunks[i]));
             for(let i=0;i<part.vertices.length;i++){
               const a=i%3;
               part.vertices[i]+=(part.lo[a]+part.hi[a])/2-(a===1?8.5:0);
             }
             part.axes=[3,2,-1];part.source=source;
             return part;
           };
           m.wings=[wing([0,1,5]),wing([2,3,4])];
         }
         if(source.startsWith('PD-MDLIFT-'))m.axes=[-3,-1,2];
         if(source.startsWith('PD-MD-ZB-'))m.axes=[-1,-3,-2];
         if(source==='PD-H')m.axes=[-3,-1,2];
         if(source==='PD-PD000-001')m.axes=[-3,1,-2];
         if(source==='PD-G0_-N02_full_extension'){m.axes=[-3,2,1];m.extended=true;if(m.builtin)splitGas(m,chunks)}
         install(key,m);loaded++;
       }catch(e){errors.push(key+' · '+e.message);reader?.close();reader=null}
     }
   }finally{reader?.close()}
   return loaded||errors.length?['Wczytano '+loaded,...errors].join(' • '):'Brak zgodnych nazw GTV, STEP lub OBJ. Sprawdź indeks, długość i zawartość ZIP.';
 }
 let status='',busy=false,pack=[];
 const attempted=new Set(),failed=new Set();
 // Do not fetch a catalogue at startup. Resolve the visible project's indices only.
 function candidates(key){
   for(const k of new Set([key,visualKey(key)])){
     const local=pack.filter(f=>matches(k,f.name));
     if(local.length)return local;
     const built=GtvLibrary.file(k);
     if(built)return [built];
   }
   return [];
 }
 async function sync(){
   if(busy||(!pack.length&&typeof fetch!=='function'))return;
   const keys=list();
   const batch=[];
   for(const key of keys){
     if(models.has(key)||attempted.has(key))continue;
     const files=candidates(key);
     if(!files.length)continue;
     attempted.add(key);batch.push({key,files});
     if(batch.length===4)break;
   }
   if(!batch.length)return;
   busy=true;
   try{
     for(const [k,m] of models)if(!keys.includes(k)&&m.converted){
       remove(k);attempted.delete(k);
     }
     await Promise.all(batch.map(async({key,files})=>{
       try{await load(files,[key],()=>{})}catch{/* Keep the previous visual if loading fails. */}
       if(!models.has(key))failed.add(key);
     }));
   }finally{
     busy=false;
     if(view==='hardware'||view==='iso')render();
   }
 }
 async function attach(files){
   const items=[];
   for(const f of files)items.push(...await entries(f));
   const ready=items.filter(f=>/\.gtv$/i.test(f.name));
   if(ready.length){
     pack=ready;attempted.clear();failed.clear();
     for(const [k,m] of models)if(m.converted)remove(k);
   }
   const keys=list();
   const result=await load(items,keys,key=>{if(view==='hardware')$('#gtvStatus').textContent='Wczytuję '+key});
   for(const k of keys)if(models.has(k))failed.delete(k);else if(ready.length)attempted.delete(k);
   return ready.length?'Paczka GTV · '+ready.length+' modeli. '+(keys.length?result:'Dodaj okucie GTV.'):result;
 }
 function panel(){
   const keys=list();

   const row=key=>{
     const m=models.get(key);
     const draft=key==='PD-G0_-N02_full_extension';
     const url=draft?'https://gtv.com.pl/baza-wiedzy/bryly-3d/':'https://gtv.com.pl/produkt/'+encodeURIComponent(key)+'/';
     const actions=m?'<div>'+(m.builtin?'GPTMEBLE Lite · ':'')+(m.source===key?'':'Model poglądowy GTV '+esc(m.source)+' · ')+dimensions(m).map(x=>Math.round(x*10)/10).join(' × ')+' mm '+(m.groups?'· osobne strony i prowadnice':'· Obróć o 90° '+
       ['X','Y','Z'].map((a,i)=>'<button data-rotate="'+i+'">'+a+'</button>').join(' '))+
       '<div>Przesuń w mm '+['X','Y','Z'].map((a,i)=>'<label>'+a+' <input style="width:5em" type="number" step="0.5" min="-500" max="500" data-shift="'+i+'" value="'+m.shift[i]+'"></label>').join(' ')+
       ' <button data-remove-cad>Ukryj model w tej sesji</button></div></div>':failed.has(key)?' · błąd pobierania <button data-reload-cad>Spróbuj ponownie</button>':attempted.has(key)&&!busy?' <button data-reload-cad>Przywróć model</button>':busy?' · wczytywanie…':' · schemat';
     return '<p><a href="'+url+'" target="_blank" rel="noopener noreferrer">'+(draft?'Podnośnik gazowy · szkic bez doboru siły':esc(key))+'</a></p><div data-cad-key="'+esc(key)+'">'+actions+'</div>';
   };
   return '<details id="gtvCad" '+(status||failed.size?'open':'')+'><summary>Modele 3D GTV · '+keys.filter(k=>models.has(k)).length+' / '+keys.length+' wczytano</summary>'+
     '<p><a href="https://gtv.com.pl/baza-wiedzy/bryly-3d/" target="_blank" rel="noopener noreferrer">Pobierz z GTV</a> · Modele GPTMEBLE Lite na podstawie GTV wczytują się automatycznie w widoku 3D. Opcjonalnie zastąp je w tej karcie własnym ZIP lub plikami GTV, STEP, STP albo OBJ (mm). Tylko import STEP wymaga czytnika z jsDelivr.</p>'+
     '<p>Kody pomocnicze do podglądu. Sprawdź ustawienie w 3D. Modele zastępcze dotyczą tylko wyglądu. Puszki wbudowanych zawiasów poruszają się z drzwiami. Siłownik gazowy i dwa poglądowe zawiasy widać także podczas otwierania. Przy braku dopasowania wraca schemat.</p>'+
     '<input type="file" id="gtvFiles" aria-label="Wczytaj modele GTV" multiple accept=".gtv,.stp,.step,.obj,.zip" '+(busy?'disabled':'')+'><output id="gtvStatus" aria-live="polite">'+esc(status)+'</output>'+
     [...new Set([...keys,...models.keys()])].map(row).join('')+'<button data-view="iso">Pokaż w 3D</button></details>';
 }
 function bind(){
   const doc=$('#doc');
   doc.onchange=async e=>{
     const el=e.target;
     if(el.id==='gtvFiles'&&el.files?.length&&!busy){
       busy=true;el.disabled=true;
       try{status=await attach([...el.files])}
       catch{status='Nie udało się otworzyć paczki. Spróbuj wypakować pliki.'}
       finally{busy=false;if(view==='hardware'||view==='iso')render()}
     }else if(el.dataset.shift!==undefined){
       const model=models.get(el.closest('[data-cad-key]').dataset.cadKey);
       if(model)model.shift[+el.dataset.shift]=clamp(Number(el.value)||0,-500,500);
       renderDoc();
     }
   };
   doc.addEventListener('click',e=>{
     const el=e.target.closest('[data-rotate],[data-remove-cad],[data-reload-cad]');
     if(!el)return;
     const key=el.closest('[data-cad-key]').dataset.cadKey;
     if(el.dataset.reloadCad!==undefined){
       attempted.delete(key);failed.delete(key);render();return;
     }
     if(el.dataset.rotate!==undefined)rotate(models.get(key),+el.dataset.rotate);
     else{remove(key);attempted.add(key);status=''}
     renderDoc();
   });
 }
 return {drawerKey,frontKey,mesh,bind,panel,load,sync,attach};
})();
