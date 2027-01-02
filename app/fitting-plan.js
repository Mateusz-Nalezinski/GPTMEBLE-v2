'use strict';
// A machining operation requires a host, a face, a position AND tool dimensions.
// Keep fixing axes (unknown pilot diameter/depth) out of the machining export.
const FittingPlan=(()=>{
 const round=n=>Math.round(n*1e5)/1e5;
 const inside=(p,o)=>PanelModel.fits(p,o.depth?o:{...o,width:0,height:0,depth:0});
 function add(p,o){
   if(!p)return;
   o.u=round(o.u);o.v=round(o.v);
   if(!inside(p,o)){
     p.issues.push(o.source+' · mocowanie poza formatką.');return;
   }
   if(!o.depth){
     if(!p.axes.some(a=>a.face===o.face&&a.u===o.u&&a.v===o.v))p.axes.push(o);
     return;
   }
   if(o.diameter){
     // Keep the automatic hole visible when repairing a conflicting imported edit.
     if(p.holes.some(q=>PanelModel.boreConflict(o,q))){
       p.issues.push(o.source+' · otwory na tej samej stronie nachodzą na siebie.');
       p.boreError=true;p.cutReady=false;
     }
     for(const q of p.autoHoles){
       if(!PanelModel.boreConflict(o,q))continue;
       if(q.u===o.u&&q.v===o.v&&q.depth===o.depth&&q.diameter===o.diameter)return;
       p.issues.push(o.source+' · otwory na tej samej stronie nachodzą na siebie.');return;
     }
     p.autoHoles.push(o);
   }else p.autoMilling.push(o);
 }
 // Local front-to-back Y grows to the right when looking at X+ and to the left on X-.
 function sideAxis(boards,cell,right,y,z,source){
   const b=boards.find(p=>p.uid&&p.axis==='x'&&Math.abs((right?p.x-cell.x-cell.w:p.x+p.w-cell.x))<.01&&
     p.y<=y&&p.y+p.d>=y&&p.z<=z&&p.z+p.h>=z);
   if(b)add(b,{face:right?'X-':'X+',u:right?b.y+b.d-y:y-b.y,v:z-b.z,source});
 }
 function hinge(d,plan,cell,boards){
   if(!plan?.axes?.length||!plan.kit)return;
   const p=d.sheet,right=d.row.side==='right',code=plan.kit.code;
   const gtv=/^ZM-INHC0[789]H04-BE-2BAG$/.test(code);
   let bore=plan.bore,depth;
   if(gtv&&p.d===18){
     // INHC-H04 H0. Do not extrapolate nominal K from the limit of lateral adjustment.
     const k=plan.fa+({overlay:-13,half:-4,inset:6}[plan.fit]);
     if([3,4,5].includes(k))bore={cup:17.5+k,plate:37+(plan.fit==='inset'?p.d+2:0)};
     depth=12;
   }
   if(/^71B3[567]50$/.test(code))depth=13;
   if(code==='71B7550')depth=11.7;
   if(!bore||!depth)return;
   const u=right?bore.cup:p.w-bore.cup;
   const face='Y+',source=code+' · puszka';
   for(const offset of plan.axes){
     const v=p.h-offset;
     const hole={face,u,v,diameter:35,depth,source};
     add(p,hole);
     const mount=p.mounts.find(m=>m.role==='hinge'&&m.fromTop===offset);
     if(mount){mount.fromEdge=bore.cup;mount.drilling=hole}
     for(const sign of [-1,1]){
       add(p,{face,u:u+(right?9.5:-9.5),v:v+sign*22.5,source:code+' · wkręt puszki'});
       sideAxis(boards,cell,right,bore.plate,p.z+v+sign*16,code+' · prowadnik');
       if(gtv)sideAxis(boards,cell,right,bore.plate-14,p.z+v+sign*16,code+' · prowadnik');
     }
   }
 }
 function pattern(d,cell,fit){
   const {p,nl,z,y}=d.build,k=p.v.id.split('-')[0],h=p.v.h;
   const {front,boards}=d.build,back=boards.find(a=>a.role==='drawerBack'),base=boards.find(a=>a.role==='drawerBottom');
   const points=[],anchors=[];
   const mark=(sheet,op)=>points.push({role:sheet.role||'drawerFront',op,valid:inside(sheet,op)});
   const pair=(sheet,x,v,label,diameter,depth,opposite=x)=>{
     for(const u of [x,sheet.w-opposite])mark(sheet,{face:'Y+',u,v,source:p.source+' · '+label,...(diameter?{diameter,depth}:{})});
   };
   const frontRow=(inset,offset,diameter,depth)=>{
     if(fit==='internal')return; // Internal profiles use dedicated connectors.
     // On Y+ the drawing starts at the right edge. A shared divider and an outer
     // wall can have different overlays, so reference each wall independently.
     const right=front.x+front.w-(cell.x+cell.w),left=cell.x-front.x;
     pair(front,right+inset,z+offset-front.z,p.fixing||'front',diameter,depth,left+inset);
   };
   const rail=(stations,up)=>{
     for(const right of [false,true])for(const at of stations){
       anchors.push({right,y:y+at,z:z+up,source:p.source+' · prowadnica'});
       d.build.hardware.push({name:'Mocowanie szyny',fixed:true,x:cell.x+(right?cell.w-3:0),
         y:y+at-6,z,w:3,d:12,h:up+4,color:'#aab5bc'});
     }
   };
   const fromTop=(edge,distances)=>distances.forEach(t=>pair(back,edge,back.h-t,'uchwyt tyłu'));
   if(p.system==='axis'){
     for(const t of h>=168?[47.5,79.5,143.5,175.5]:[47.5,79.5])frontRow(15.5,t,2,12);
     fromTop(9.5,h>=168?[19,83,147]:h===120?[19,51,83]:[19,51]);
     const stations=[37,37+(nl===250?96:nl<=350?128:nl===400?192:224)];
     if(nl===600)stations.push(389);
     rail(stations,44);
   }else if(['modern','square','modernPro'].includes(p.system)){
     for(const t of [47.5,79.5])frontRow(15.5,t,2,12);
     if(h>100)frontRow(15.5,h>=199?207.5:143.5,10,12);
     if(p.system!=='modernPro')rail([37,37+(nl===250?96:nl<=350?128:nl===400?192:224)],33);
     if(p.system==='modernPro'){
       rail([37,37+(nl<=400?192:224)],49);
       fromTop(9,h===84?[20,52]:h===135?[7,39,71]:[7,39,103,135,167]);
     }
   }else if(p.system==='tandem'){
     const first=k==='N'?32.5:47.5;
     for(const t of [first,first+32])frontRow(15.5,t,...(p.fixing?[10,12]:[]));
     if(['K','C','D'].includes(k))frontRow(15.5,{K:111.5,C:175.5,D:207.5}[k],10,12);
     fromTop(9,({N:[22,38],M:[20,52],K:[22,54,86],C:[39,71,103,135],D:[8,40,104,136,168]})[k]);
     // 578 / 30 kg, particleboard screw positions (A), not every punched slot.
     if(nl<=600)rail(nl===270?[37,115,133]:nl<=350?[37,133,165]:
       nl===400?[37,165,229]:nl===450?[37,165,261]:[37,261,293],33);
   }else if(p.system==='legra'){
     const pattern=({N:[45.5,61.5],M:[51,83],K:[51,83],C:[51,83,179],F:[51,83,179,211,243]})[k];
     for(const t of pattern)frontRow(14,t,10,12);
     for(const t of ({N:[19],M:[19,51],K:[19,51,83],C:[19,51,115,131],F:[19,51,147,179]})[k])pair(back,9,t,'uchwyt tyłu');
     for(const u of [0,base.w-38])mark(base,{face:'Z-',u,v:0,width:38,height:base.d,depth:8,source:p.source+' · podcięcie'});
     if(nl<=600)rail(nl===270?[37,69,197]:nl<=350?[37,69,229,261]:
       nl<=500?[37,69,243,261,293]:[37,69,243,261,293,357],38);
   }else if(p.system==='merivo'){
     for(const t of k==='E'?[33.5,65.5,193.5]:[33.5,65.5])frontRow(20.5,t,10,12);
   }else if(p.wood&&!p.ball){
     const mov=p.system==='movento',push=d.row.method==='push';
     if(p.brand==='GTV'||mov||d.row.tandemMount!=='pin'&&!p.v.partial){
       pair(back,7,11,'hak prowadnicy',6,10);
       if(p.brand==='GTV'&&!push)rail([37,69,197,293],37);
       if(p.brand==='Blum'&&fit==='overlay'&&!push)rail([37,69],mov?38:37);
     }
   }
   d.build.pattern={points,anchors};
   return points.every(q=>q.valid);
 }
 // Catalogue dimensions only. No pilot depth is inferred from a metal hole.
 function flap(d,plan,cell,boards){
   const p=d.sheet;
   if(d.step&&p.w>=140&&p.h>=70){
     for(const u of [50,p.w-50])add(p,{face:'Y+',u,v:35,source:'A-WD-PRO · oś wózka, frez wg karty'});
   }else if(plan?.preview==='ZP-SKR-00-80'){
     // 2 mm joint, 14 mm from the edge and 32 mm between fixings.
     for(const centre of plan.centres){
       for(const dx of [-16,16])add(p,{face:'Y+',u:p.w-centre+dx,v:d.panel?p.h-14:14,source:plan.preview});
       if(!d.panel)add(p,{face:'Y+',u:p.w-centre,v:21,source:plan.preview+' · regulacja'});
     }
   }else if(plan?.gas?.mount&&plan.code){
     // GTV 2025 p. 117. The two lower side screws have no dimensioned pitch here.
     const {H,L,C,pitch,side}=plan.gas.mount,top=p.h-(cell.y-d.y);
     sideAxis(boards,cell,false,side,p.z+top-H+10,plan.code+' · górna oś');
     for(const delta of [0,pitch])add(p,{face:'Y+',u:p.x+p.w-cell.x-C,v:top-L-delta,source:plan.code});
   }else if(plan?.vim){
     const {H,L}=plan.vim;
     for(const right of plan.qty===1?[false]:[false,true]){
       for(const y of [35,55])for(const offset of [0,20])
         sideAxis(boards,cell,right,y,p.z+2+H+offset,plan.code);
       const u=right?p.x+p.w-cell.x-cell.w+11: p.x+p.w-cell.x-11;
       for(const v of [L-16,L+16])add(p,{face:'Y+',u,v,source:plan.code});
     }
     // The hinge cup is open at the edge. A full through-circle is not a valid milling operation.
     for(const x of plan.vim.centres)add(p,{face:'Y+',u:p.w-x,v:8.5,source:'PD-MD-ZB-01-KPL · szablon'});
   }else if(d.row.system==='horizon'&&plan?.code){
     // NF is measured independently on each edge. Y+ is viewed from the rear.
     const top=cell.y-d.y;
     for(const x of [cell.x+12,cell.x+cell.w-12])
       for(let i=0;i<4;i++)add(p,{face:'Y+',u:p.x+p.w-x,v:p.h-top-44-32*i,source:plan.code});
   }else if(['mechanical','drop'].includes(d.row.system)&&plan?.code==='PD-PD000-001B'){
     const down=d.row.system==='drop';
     const level=down?p.z+(d.y+d.h-cell.y-cell.h)+159:p.z+p.h-(cell.y-d.y)-164;
     for(const right of plan.qty===1?[false]:[false,true]){
       for(const delta of [0,32])sideAxis(boards,cell,right,37,level+(down?delta:-delta),plan.code);
     }
   }
 }
 function drawer(d,cell,boards){
   const {points,anchors}=d.build.pattern;
   for(const {role,op} of points)add(role==='drawerFront'?d.sheet:d.sheets.find(p=>p.role===role),op);
   for(const a of anchors)sideAxis(boards,cell,a.right,a.y,a.z,a.source);
 }
 const work=p=>[...p.holes,...p.autoHoles,...p.milling,...p.autoMilling,...p.axes];
 return {hinge,flap,pattern,drawer,work};
})();
