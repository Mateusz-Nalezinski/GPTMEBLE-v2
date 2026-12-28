'use strict';
// A body's space below the floor panel is free, except where a real leg stands.
// Both the drag sweep and placement use world millimetres, including rotated runs.
const RoomFit=(()=>{
 const toe=a=>Surfaces.piece(a.c)?.role==='plinth';
 const feet=c=>!c.cabinetConfig?[]:(CabinetUI.geometry(c,project.board)||[]).filter(p=>p.kind==='support');
 const inset=(rows,d)=>Math.max(0,Math.min(40,...rows.flatMap(e=>feet(e.a.c).map(p=>p.y)))-d);
 function entry(f,a,l,relative=false){
   const bounds=p=>roomBox(f,a,l,p).map((v,i)=>relative?v-(i%2?f.y:f.x):v);
   let cached;
   return {a,box:bounds(),legs:()=>cached??=feet(a.c).map(p=>({
     a:{c:a.c,z:a.z+p.z,top:a.z+p.z+p.h},box:bounds(p),leg:true
   }))};
 }
 function* pairs(b,c){
   yield [b,c];
   if(toe(b.a))for(const leg of c.legs())yield [b,leg];
   if(toe(c.a))for(const leg of b.legs())yield [leg,c];
 }
 function prepare(d){
   d.contacts=[];
   for(const b of d.boxes)for(const c of d.obstacles)
     if(c.a.c.type!=='gap')for(const pair of pairs(b,c))d.contacts.push(pair);
   return d;
 }
 function conflict(b,c){
   for(const [{box:x,a:p},{box:y,a:q}] of pairs(b,c))
     if(p.top>q.z&&q.top>p.z&&x[0]<y[2]&&x[2]>y[0]&&x[1]<y[3]&&x[3]>y[1])return true;
   return false;
 }
 // Only align neighbours, never a distant row with a coincident axis.
 function snap(d,goal){
   const reach=25,result=goal.slice(),best=[reach+.001,reach+.001];
   for(const {a,box:b} of d.boxes)for(const {a:n,box:c} of d.obstacles){
     if(n.c.type==='gap'||a.c.type==='gap'||n.top<=a.z+d.rise||n.z>=a.top+d.rise)continue;
     for(const i of [0,1]){
       const j=1-i;
       if(b[j]+goal[j]>c[j+2]+reach||b[j+2]+goal[j]<c[j]-reach)continue;
       for(const u of [i,i+2])for(const v of [i,i+2]){
         const target=c[v]-b[u],dist=Math.abs(target-goal[i]);
         if(dist<best[i]){result[i]=target;best[i]=dist}
       }
     }
   }
   return result;
 }
 return {entry,prepare,pairs,conflict,snap,inset};
})();
