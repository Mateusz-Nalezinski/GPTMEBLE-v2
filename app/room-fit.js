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
 // Oriented board from movingFace corner order. Test in world millimetres.
 const sub=(a,b)=>a.map((v,i)=>v-b[i]);
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
 function oriented(p){
   const edges=[1,3,4].map(i=>sub(p[i],p[0]).map(v=>v/2));
   return {edges,center:p[0].map((v,i)=>(v+p[6][i])/2)};
 }
 function intersects(a,b){
   const delta=sub(a.center,b.center);
   const separated=n=>{
     const len=Math.hypot(...n);
     if(len<1e-8)return false;
     const radius=o=>o.edges.reduce((r,e)=>r+Math.abs(dot(n,e)),0);
     return Math.abs(dot(n,delta))>=radius(a)+radius(b)-.01*len;
   };
   // Face normals and all edge products. Contact alone is allowed.
   return !a.edges.some(separated)&&!b.edges.some(separated)&&
     !a.edges.some(e=>b.edges.some(g=>separated(cross(e,g))));
 }
 function motion(f,c){
   const l=furnitureLayout(f),a=l.items.find(item=>item.c===c),r=project.room;
   if(!a)return;
   const body=p=>oriented(p.map(([x,y,z])=>{
     const [u,v]=rotatePlan(f,...itemPoint(a,x,y),l);
     return [f.x+u,f.y+v,a.z+z];
   }));
   const obstacles=project.furniture.flatMap(g=>{
     const full=g===f?l:furnitureLayout(g);
     return full.items.filter(b=>b.c!==c&&b.c.type!=='gap').map(b=>{
       const [x,y,u,v]=roomBox(g,b,full);
       return {center:[(x+u)/2,(y+v)/2,(b.z+b.top)/2],edges:[[(u-x)/2,0,0],[0,(v-y)/2,0],[0,0,(b.top-b.z)/2]],name:b.c.name||'sąsiedni mebel'};
     });
   });
   // Interior walls are vertical segments in plan. Use a vanishingly thin
   // rectangle to retain the perpendicular separating axis.
   for(const {x1,y1,x2,y2} of r.walls){
     const x=(x2-x1)/2,y=(y2-y1)/2,n=Math.hypot(x,y);
     if(n)obstacles.push({center:[x1+x,y1+y,0],edges:[[x,y,0],[-y/n*.001,x/n*.001,0],[0,0,1e6]],name:'ściana wewnętrzna'});
   }
   function hit(q){
     for(const [i,span] of [r.w,r.h].entries()){
       const half=q.edges.reduce((s,e)=>s+Math.abs(e[i]),0);
       if(q.center[i]-half<-.01||q.center[i]+half>span+.01)return 'ściana pomieszczenia';
     }
     return obstacles.find(b=>intersects(q,b))?.name;
   }
   return {body,hit,intersects};
 }
 return {entry,prepare,pairs,conflict,snap,inset,motion};
})();
