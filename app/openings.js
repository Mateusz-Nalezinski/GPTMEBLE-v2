'use strict';
// Manual openings are bounded by actual board IDs, not a second partition tree.
// A shelf can end just short of a side by the existing adjustable shelf allowance.
const BoardOpenings=(()=>{
 const eps=1e-6,right=p=>p.x+p.w,top=p=>p.z+p.h;
 const overlaps=(a,b)=>right(a)>b.x+eps&&right(b)>a.x+eps&&top(a)>b.z+eps&&top(b)>a.z+eps;
 function detect(c){
   const sides=c.panels.filter(p=>p.axis==='x').sort((a,b)=>a.x-b.x);
   if(sides.length<2)return [];
   const clearance=CabinetUI.constructionPolicy.sideClearance;
   const shelves=c.panels.filter(p=>p.axis==='z').sort((a,b)=>a.z-b.z);
   const fields=[],seen=new Set();
   // An open top or bottom may coincide with the outline. Never invent sides.
   const edge=z=>({id:null,x:0,w:c.w,z,h:0,y:0,d:c.d});
   const floors=[edge(0),...shelves],ceilings=[...shelves,edge(c.h)];
   for(const l of sides)for(const b of floors){
     const x=right(l),z=top(b);
     if(l.z>z+eps||top(l)<=z+eps||b.x>x+clearance+eps||right(b)<=x+eps)continue;
     const r=sides.find(p=>p.x>=x-eps&&p.z<=z+eps&&top(p)>z+eps);
     if(!r||r.x-x<1||right(b)<r.x-clearance-eps)continue;
     const t=ceilings.find(p=>p.z>=z-eps&&p.x<=x+clearance+eps&&right(p)>x+eps);
     if(!t||t.z-z<1||right(t)<r.x-clearance-eps||top(l)<t.z-eps||top(r)<t.z-eps)continue;
     const id='field:'+JSON.stringify([l.id,r.id,b.id,t.id]);
     const op={id,x,z,w:r.x-x,h:t.z-z,l,r,b,t,depth:c.d};
     if(seen.has(id))continue;
     for(const p of c.panels)if(overlaps(op,p)){
       if(p.axis!=='y'){op.depth=0;break}
       op.depth=Math.min(op.depth,p.y);
     }
     op.depth=Math.min(op.depth,l.y+l.d,r.y+r.d);
     if(op.depth<1)continue;
     seen.add(id);fields.push(op);
   }
   return fields.sort((a,b)=>top(b)-top(a)||a.x-b.x);
 }
 const find=(c,id,geometry)=>typeof id==='string'&&id.startsWith('field:')?
   (geometry?.openings||detect(c)).find(a=>a.id===id):null;
 const node=(c,id)=>c.fittings?.find(n=>n.id===id);
 function cell(c,op,settings=project){
   const {x,z,w,h,depth,l,r,b,t}=op,board=settings.board,gap=settings.gap;
   const shared={l:l.x>eps,r:right(r)<c.w-eps,b:b.z>eps,t:top(t)<c.h-eps};
   const ext={l:l.w,r:r.w,b:b.h,t:t.h},edge={};
   for(const k of Object.keys(ext)){
     if(shared[k])ext[k]/=2;
     edge[k]=shared[k]?gap/2:gap;
   }
   const cfg=node(c,op.id)?.frontConfig;
   const tracks=FrontUI.proRows(cfg,{x,w,board});
   const behind=tracks?FrontUI.pro.start+FrontUI.pro.depth:cfg?.fit==='inset'?board:0;
   return {x,y:c.h-z-h,w,h,board,gap,depth,ext,edge,behind,tracks,partial:true,wall:false,cabHeight:c.h,
     panels:c.panels.filter(p=>p.axis!=='y'),sideTop:{l:c.h-top(l),r:c.h-top(r)}};
 }
 function compatible(c,settings=project,checkFit=false){
   if(!Object.hasOwn(c,'fittings'))return true;
   if(!Array.isArray(c.fittings)||c.fittings.length>250)return false;
   if(!c.fittings.length)return true;
   const fields=detect(c),ids=new Set([c.tree.id,...c.panels.map(p=>p.id)]);
   for(const n of c.fittings){
     if(!n||ids.has(n.id)||!['empty','drawers'].includes(n.kind)||
        Object.keys(n).some(k=>!['id','kind','frontConfig','drawerConfig'].includes(k)))return false;
     const op=fields.find(a=>a.id===n.id);
     if(!op||n.kind==='empty'&&!n.frontConfig||(n.kind==='drawers')!==!!n.drawerConfig)return false;
     ids.add(n.id);
     const ctx=cell(c,op,settings);
     if(n.frontConfig){
       if(!['overlay','inset','half'].includes(n.frontConfig.fit)||
          !['swing','lift','drop','fold','over','parallel','slide'].includes(n.frontConfig.type)||
          !Array.isArray(n.frontConfig.rows)||!n.frontConfig.rows.length||
          !FrontUI.layout(FrontUI.config(n),ctx).ok||ctx.behind>=op.depth)return false;
     }
     if(n.drawerConfig){
       if(!['overlay','inset','internal'].includes(n.drawerConfig.fit)||
          !Array.isArray(n.drawerConfig.rows)||!n.drawerConfig.rows.length)return false;
       const cfg=DrawerUI.config(n);
       if(checkFit)ctx.env=DrawerBuild.environment(c,n.id);
       const layout=DrawerUI.layout(cfg,ctx);
       if(n.frontConfig&&cfg.fit!=='internal'||!layout.ok||checkFit&&layout.rows.some(d=>!d.build.mountable)||
          op.depth<=ctx.behind+(cfg.fit==='overlay'?0:ctx.board))return false;
     }
   }
   return true;
 }
 function select(id){
   selected=id;selectionType='opening';
 }
 const current=()=>BoardUI.active()&&selectionType==='opening'?find(C(),selected):null;
 const blocked='Ta zmiana narusza pole z frontem lub szufladami. Zmień wyposażenie albo wybierz inny wymiar.';
 function save(c,n){
   const fittings=(c.fittings||[]).filter(a=>a.id!==n.id);
   if(n.kind==='drawers'||n.frontConfig)fittings.push(n);
   if(!compatible({...c,fittings},project,true)){notify(blocked);return false}
   commit(()=>{
     if(fittings.length)c.fittings=fittings;else delete c.fittings;
     if(n.frontConfig)showFronts=true;
     select(n.id);
   });
   closeModal();
 }
 function tool(key){
   const c=C(),op=current();
   if(!op)return;
   if(key==='panels'){BoardUI.select(null);render();return}
   const n=clone(node(c,op.id)||{id:op.id,kind:'empty'}),ctx=cell(c,op);
   if(key==='front'){
     const cfg=FrontUI.config(n);
     const warning=n.kind==='drawers'&&n.drawerConfig.fit!=='internal'?'Szuflady zostaną umieszczone za drzwiami.':'';
     modal(cfg?'Edytuj front':'Dodaj front','',()=>false);$('#modal').classList.add('drawer-mode');
     if(n.kind==='drawers')ctx.drawerCells=[{x:ctx.x,w:ctx.w}];
     FrontUI.mount($('#modalBody'),cfg||FrontUI.initialFor(ctx),[{id:n.id,cell:ctx,config:cfg,label:'Zaznaczone pole',warning}],{
       apply:config=>{
         n.frontConfig=config;
         if(n.kind==='drawers')n.drawerConfig=DrawerUI.config({drawerConfig:{...n.drawerConfig,fit:'internal'}});
         save(c,n);
       },
       remove:()=>{delete n.frontConfig;save(c,n)},cancel:closeModal
     });
   }else if(key==='drawers'){
     ctx.env=DrawerBuild.environment(c,n.id);
     const exists=n.kind==='drawers',covered=!!n.frontConfig;
     let cfg=DrawerUI.config(n);
     if(covered)cfg=DrawerUI.config({drawerConfig:{...cfg,fit:'internal'}});
     if(!exists)while(cfg.rows.length>1&&DrawerUI.layout(cfg,ctx).problems.length)cfg.rows.pop();
     modal(exists?'Edytuj szuflady':'Dodaj szuflady','',()=>false);$('#modal').classList.add('drawer-mode');
     DrawerUI.mount($('#modalBody'),cfg,ctx,{lockedFit:covered,apply:config=>{
       n.kind='drawers';n.drawerConfig=config;save(c,n);
     },cancel:closeModal});
   }else if(key==='remove-drawers'&&n.kind==='drawers'){
     modal('Usunąć szuflady?','<div class="actions"><button data-choice="cancel">Anuluj</button><button data-choice="ok" class="danger">Usuń</button></div>',v=>{
       if(v==='ok'){delete n.drawerConfig;n.kind='empty';save(c,n)}
     });
   }
 }
 function paint(item){
   const tr=transform;
   for(const op of item.geometry.openings){
     const x=tr.x+op.x*tr.s,y=tr.y+(item.c.h-top(op))*tr.s,w=op.w*tr.s,h=op.h*tr.s;
     const n=BoardMode.active()?item.nodes.get(op.id):node(item.c,op.id),active=selected===op.id;
     hits.push({type:'opening',id:op.id,x,y,w,h});
     if(active)rect(x+1,y+1,w-2,h-2,'#0eac9a1f','#00776c',2);
     if((!n||BoardMode.active()&&n.kind==='empty'&&!FrontUI.config(n))&&Math.min(w,h)>33){
       const cx=x+w/2,cy=y+h/2;
       ctx.save();ctx.beginPath();ctx.arc(cx,cy,12,0,Math.PI*2);ctx.fillStyle=active?'#00776c':'#ffffffdc';ctx.fill();
       const col=active?'#fff':'#46817b';line(cx-5,cy,cx+5,cy,col,1.8);line(cx,cy-5,cx,cy+5,col,1.8);ctx.restore();
     }
   }
 }
 return {detect,find,node,cell,compatible,physical:c=>compatible(c,project,true),blocked,select,current,tool,paint};
})();
