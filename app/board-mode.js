'use strict';
// A temporary workspace for the existing plate tools. Only edits are saved.
// The cabinet remains in its assembly, with its construction, equipment and ID.
const BoardMode=(()=>{
 const dims=['x','y','z','w','d','h'],round=n=>Math.round(n*1e6)/1e6;
 let origin=null,workspace=null,originals=null;
 const active=()=>!!origin&&level==='cabinet'&&origin.id===C()?.id&&!C()?.reference;
 const work=()=>active()?workspace:C();
 const context=()=>active()?origin:null;
 function restore(state=null){
   origin=typeof state?.id==='string'&&['room','furniture','cabinet'].includes(state.level)&&['plan','iso'].includes(state.view)?state:null;
   workspace=originals=null;
 }
 function open(){
   const c=C();
   if(!c||extraSelected||drag||mode||c.reference)return;
   if(BoardUI.has(c))return enterCabinet();
   origin={id:c.id,level,view,side:roomSide,returnWall,selected,selectionType,showFronts,showMounts};
   level='cabinet';roomSide=null;showFronts=showMounts=false;
   view=view==='iso'?'iso':'plan';
   BoardUI.view('front');resetFrame();
   selected=selectionType==='partition'?'interior/'+selected:null;
   selectionType=selected?'panel':'cell';
   render();saveDraft();
 }
 function close(){
   if(!active()||drag)return;
   const old=origin;
   restore();
   level=old.level;view=old.view;roomSide=old.side;returnWall=old.returnWall;
   selected=old.selected;selectionType=old.selectionType;showFronts=old.showFronts;showMounts=old.showMounts;
   resetFrame();render();saveDraft();
 }
 function valid(c,settings){
   if(c.boardEdits===undefined&&c.freePanels===undefined)return true;
   if(c.reference||BoardUI.has(c))return false;
   if(c.freePanels!==undefined){
     const body={id:c.id,w:c.w,h:c.h,d:c.d,tree:{id:c.tree.id,kind:'empty'},material:c.material,panels:c.freePanels};
     if(!BoardUI.valid(body,settings)||body.panels.some(p=>/^(shell|interior|corner|legacy)\//.test(p.id)))return false;
   }
   if(c.boardEdits===undefined)return true;
   const edits=c.boardEdits;
   const ok=Array.isArray(edits)&&edits.length<=500&&edits.every(e=>
     e&&typeof e.key==='string'&&e.key.length<=1024&&/^(shell|interior|corner|legacy)\/.+/.test(e.key)&&
     Object.keys(e).every(k=>k==='key'||k==='hidden'&&e.hidden===true||
       k==='name'&&typeof e.name==='string'&&e.name.trim().length&&e.name.length<=80||
       k==='axis'&&['x','y','z'].includes(e.axis)||dims.includes(k)&&Number.isFinite(e[k])&&Math.abs(e[k])<=20000))&&
     new Set(edits.map(e=>e.key)).size===edits.length;
   if(!ok||edits.some(e=>e.key.startsWith('interior/')&&(e.hidden||e.axis)))return false;
   if(!edits.length||!c.cabinetConfig||CornerUI.has(c))return true;
   const g=CabinetUI.resolveConstruction(c,settings.board);
   return [...g.shell,...g.interior].every(p=>!edits.some(e=>e.key===p.boardKey)||inside(c,p));
 }
 function apply(c,p,key,axis){
   const edit=c.boardEdits?.find(e=>e.key===key);
   if(!edit)return p;
   if(edit.hidden)return null;
   const q={...p,thicknessAxis:edit.axis||axis};
   for(const k of dims)if(edit[k])q[k]=round(q[k]+edit[k]);
   if(edit.name)q.displayName=edit.name;
   if((q.cut&&['w','d','h'].some(k=>edit[k]))||edit.axis){
     q.cut=PanelModel.cut({...q,axis:q.thicknessAxis});
     if(p.kind==='wall'&&axis==='y')q.cut.reverse();
   }
   return q;
 }
 function resolve(c,parts){
   if(!c.boardEdits)return parts;
   const order=new Map(),output=[];
   for(const p of parts){
     if(!['panel','hdf'].includes(p.kind)){output.push(p);continue}
     const i=order.get(p.name)||0;order.set(p.name,i+1);
     const {key,thickness}=PanelModel.body(c,p,i);
     const next=apply(c,p,key,thickness);
     if(next){next.boardKey=key;output.push(next)}
   }
   return output;
 }
 function manual(p){
   const q={id:p.key,name:p.name,role:p.role,material:p.material,axis:p.axis,grain:p.grain,edges:[...p.edges]};
   for(const k of dims)q[k]=p[k];
   if(p.holes.length)q.holes=p.holes;
   if(p.milling.length)q.milling=p.milling;
   return q;
 }
 function model(c){
   const f=F(),full=furnitureLayout(f),a={...full.items.find(a=>a.c.id===c.id),c};
   return PanelModel.item(f,full,a,CabinetUI.resolveConstruction(c,project.board),PanelModel.skipToe(a,full));
 }
 const isBody=p=>p.uid&&p.cutReady&&!p.drawerBox&&(p.kind==='manual'||!['front','drawerFront','plinth','filler'].includes(p.role));
 function sync(){
   if(!active()){restore();return}
   if(drag?.type==='panel'&&workspace)return;
   const c=C(),item=model(c);
   originals=new Map();
   const panels=[];
   for(const p of item.panels){
     if(!isBody(p))continue;
     const q=manual(p);
     if(p.kind==='manual')q.id=p.id;
     originals.set(q.id,{p,initial:clone(q),ratio:p.nodeId?getNode(p.nodeId)?.ratio:null});
     panels.push(q);
   }
   workspace={id:c.id,name:c.name,w:c.w,h:c.h,d:c.d,material:c.material,tree:c.tree,panels,
     edits:clone(c.boardEdits||[]),fields:item.geometry.openings.filter(o=>!item.nodes.get(o.id)?.axis)};
 }
 function paint(item){
   BoardOpenings.paint({...item,geometry:{openings:fields()}});
 }
 function fields(){return workspace?.fields||[]}
 function linked(id){return originals?.get(id)?.p}
 function panelId(p){return p.kind==='manual'?p.id:p.key}
 function splitField(key){
   const available=fields().filter(o=>getNode(o.id)?.kind==='empty');
   const field=available.find(o=>o.id===selected&&selectionType==='opening')||
     available.sort((a,b)=>b.w*b.h-a.w*a.h)[0];
   if(!field)return notify('Brak pustego pola. Wybierz „Inna płyta”, aby podać własne położenie.');
   addSplit(key==='divider'?'x':'y',2,field.id);
 }
 function fieldTool(key){
   const n=getNode(selected);
   if(key==='panels'){BoardUI.select(null);render();return}
   if(!n||n.axis)return;
   if(key==='front')return frontEditor();
   if(key==='drawers')return drawerEditor();
   if(key==='remove-drawers')return deleteEquipment();
   if(key==='remove-front')return deleteFront();
   if(key==='divider'||key==='shelf')return splitField(key);
 }
 function resize(changes,name){
   const c=C(),next={w:c.w,h:c.h,d:c.d,...changes};
   for(const k of ['w','h','d']){
     const [lo,hi]=CabinetUI.sizeRange(c.cabinetConfig,k);
     if(next[k]!==c[k]&&(!Number.isFinite(next[k])||next[k]<lo||next[k]>hi)){
       notify('Podaj wymiar od '+lo+' do '+hi+' mm.');return false;
     }
   }
   if(c.cabinetConfig?.purpose==='corner45'){
     if(next.w!==c.w)next.d=next.w;else if(next.d!==c.d)next.w=next.d;
   }
   const error=CabinetUI.kitError({...c,...next},cabBoard(c),project.gap);
   if(error){notify(error);return false}
   return commit(()=>{Object.assign(c,next);if(name)c.name=name},{resize:true});
 }
 function inside(c,p){
   return dims.every(k=>Number.isFinite(p[k]))&&Math.min(p.w,p.d,p.h)>=1&&
     p.x>=-.001&&p.y>=-.001&&p.z>=-.001&&p.x+p.w<=c.w+.001&&p.y+p.d<=c.d+.001&&p.z+p.h<=c.h+.001;
 }
 function problem(c){
   if(!c.boardEdits&&!c.freePanels)return '';
   const panels=model(c).panels.filter(isBody);
   const blocks=panels.filter(p=>!p.points&&!p.angle);
   for(const p of panels){
     if(!inside(c,p))
       return 'Płyta „'+p.name+'” wychodzi poza obrys szafki.';
     if(p.notch&&(p.w<=p.notch||p.d<=p.notch))return 'Za mało miejsca na wycięcie.';
   }
   const intersects=(a,b)=>a.x<b.x+b.w-1e-6&&b.x<a.x+a.w-1e-6&&a.y<b.y+b.d-1e-6&&b.y<a.y+a.d-1e-6&&a.z<b.z+b.h-1e-6&&b.z<a.z+a.h-1e-6;
   for(const [i,p] of blocks.entries())for(const q of blocks.slice(i+1)){
     if(!intersects(p,q))continue;
     if((p.kind==='hdf'||q.kind==='hdf')&&c.cabinetConfig?.back==='groove')continue;
     return 'Płyty „'+p.name+'” i „'+q.name+'” nachodzą na siebie.';
   }
   return '';
 }
 function movePartition(p,q){
   if(!p.nodeId)return true;
   const n=getNode(p.nodeId),a=n?.axis;
   if(!a)return false;
   const axis=a==='x'?'x':'z',span=a==='x'?'w':'h';
   const op=fieldsForSplit(p.nodeId);
   if(!op)return false;
   const offset=a==='x'?q.x-op.x+q.w/2:op.z+op.h-q.z-q.h/2;
   if(!CabinetUI.partition(op[span],offset/op[span],cabBoard(C())).valid){
     if(!drag)notify('Brak miejsca na sąsiednie pole.');
     return false;
   }
   n.ratio=offset/op[span];
   return true;
 }
 function fieldsForSplit(id){return CabinetUI.resolveConstruction(C(),project.board).openings.find(o=>o.id===id)}
 function save(){
   const c=C(),w=work(),edits=clone(w.edits);
   const free=[];
   for(const q of w.panels)if(!originals.has(q.id)||linked(q.id).kind==='manual')free.push(q);
   if(free.length)c.freePanels=clone(free);else delete c.freePanels;
   for(const [id,{p,initial,ratio}] of originals){
     if(p.kind==='manual')continue;
     const q=w.panels.find(a=>a.id===id);
     const index=edits.findIndex(e=>e.key===id);
     if(!q){
       if(p.nodeId){
         const n=getNode(p.nodeId);
         if(!removablePartition(n)){notify('Opróżnij sąsiednie pola przed usunięciem podziału.');return false}
         const merged=leaf();
         if(n.frontConfig)merged.frontConfig=clone(n.frontConfig);else if(n.front)merged.front=n.front;
         replaceNode(n.id,merged);
         if(index>=0)edits.splice(index,1);
       }else{
         const e={key:id,hidden:true};
         if(index>=0)edits[index]=e;else edits.push(e);
       }
       continue;
     }
     if(p.nodeId&&drag?.type==='panel'&&drag.p.id===id)getNode(p.nodeId).ratio=ratio;
     if(JSON.stringify(q)===JSON.stringify(initial))continue;
     const finish={};
     for(const k of ['grain','edges','material'])if(JSON.stringify(initial[k])!==JSON.stringify(q[k]))finish[k]=q[k];
     if(Object.keys(finish).length&&!PanelModel.set(p,finish))return false;
     const edit=index>=0?edits[index]:{key:id};
     const split=p.nodeId?(p.axis==='x'?'x':'z'):null;
     if(split&&q[split]!==initial[split]&&!movePartition(p,q))return false;
     if(q.name!==initial.name)edit.name=q.name;
     if(q.axis!==initial.axis){
       if(p.points||p.nodeId){notify('Nie można obrócić tej płyty.');return false}
       edit.axis=q.axis;
     }
     for(const k of dims){
       if(k===split||q[k]===initial[k])continue;
       if(p.points&&k!=='z'||p.nodeId&&k===({x:'w',z:'h'})[split]){
         notify('Kształt i grubość tej płyty zmienisz w ustawieniach korpusu.');return false;
       }
       const value=round((edit[k]||0)+q[k]-initial[k]);
       if(value)edit[k]=value;else delete edit[k];
     }
     if(Object.keys(edit).length>1){if(index<0)edits.push(edit)}
     else if(index>=0)edits.splice(index,1);
   }
   if(edits.length)c.boardEdits=edits;else delete c.boardEdits;
   return true;
 }
 function update(fn){
   if(!active())return commit(fn);
   return commit(()=>{
     if(fn()===false||!save())return false;
     const error=CabinetSize.contentsError(C());
     if(error){notify(error);return false}
   });
 }
 function clear(){
   const c=C();
   if(!active()||(!c.boardEdits&&!c.freePanels))return;
   modal('Przywrócić płyty korpusu?','<p>Usuniesz ręczne zmiany wymiarów i położenia płyt oraz dodatkowe płyty. Zachowasz podziały, wyposażenie i wykończenie.</p>'+
    '<div class="actions"><button data-choice="cancel">Anuluj</button><button data-choice="ok" class="primary">Przywróć</button></div>',
    v=>{if(v==='ok')commit(()=>{delete c.boardEdits;delete c.freePanels;BoardUI.select(null)})});
 }
 return {active,work,context,restore,open,close,sync,valid,resolve,apply,fields,paint,linked,panelId,fieldTool,splitField,resize,problem,update,save,clear};
})();
