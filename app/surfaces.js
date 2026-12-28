'use strict';
// A separate top or toe kick is a single ordinary board in its own room frame.
// Selection is transient. Joining a row stores no second copy of its cabinets.
const Surfaces=(()=>{
 const title={worktop:'Blat',plinth:'Cokół'},keys=new Set();
 const key=(i,id)=>JSON.stringify([i,id]);
 const marked=(i,id)=>keys.has(key(i,id));
 const active=()=>keys.size>0;
 const piece=c=>c?.panels?.length===1&&Object.hasOwn(title,c.panels[0].role)?c.panels[0]:null;
 const inLayer=(a,k)=>k==='all'||(piece(a.c)?k==='surfaces':(a.row||'lower')===k);
 function clear(){keys.clear()}
 function visible(f,a,side,layout){
   if(facingWall(f,a)===side)return true;
   // A free object can stand against a wall before the user rotates it.
   if(!a.c)return false;
   const [x,y,u,v]=roomBox(f,a,layout),r=project.room;
   const gap={top:y,left:x,bottom:r.h-v,right:r.w-u};
   return Math.abs(gap[side])<=1&&gap[facingWall(f,a)]>80;
 }
 function entry(i,id){
   const f=project.furniture[i];if(!f)return null;
   const l=furnitureLayout(f),a=l.items.find(a=>a.id===id);
   if(!a)return null;
   const b=roomBox(f,a,l),side=facingWall(f,a);
   const vertical=['left','right'].includes(side);
   const [start,end]=vertical?[b[1],b[3]]:[b[0],b[2]];
   const rear=({bottom:b[3],top:b[1],right:b[2],left:b[0]})[side];
   const front=({bottom:b[1],top:b[3],right:b[0],left:b[2]})[side];
   return {i,f,a,side,start,end,rear,front,leg:a.extra?0:supportHeight(a.c)};
 }
 const focus=()=>level==='room'&&(wallEditing()?!wallSelection():!hasRoomSelection())?null:entry(fi,selectedSlot());
 const eligible=e=>e&&e.a.row==='lower'&&!e.a.extra&&!piece(e.a.c)&&!['built','wall'].includes(e.a.c.cabinetConfig?.location);
 const legs=e=>e?.leg>0&&e.a.c.cabinetConfig?.support==='legs';
 function toggle(i,id){
   const e=entry(i,id);
   if(!eligible(e))return notify('Zaznacz sąsiadujące dolne szafki.');
   const k=key(i,id);
   if(keys.has(k))keys.delete(k);else keys.add(k);
   render();
 }
 function list(){
   if(!active())return [focus()].filter(eligible);
   return [...keys].map(k=>entry(...JSON.parse(k))).filter(eligible).sort((a,b)=>a.start-b.start);
 }
 function plan(type,rows=list()){
   const top=type==='worktop';
   if(!rows.length)return null;
   const first=rows[0],{side,start,rear,front,a,leg}=first;
   const line=e=>top?e.rear:e.front,level=e=>top?e.a.top:e.a.z;
   if(top&&rows.some(e=>e.f.layout?.worktop))return {error:'Najpierw wyłącz dotychczasowy blat w ustawieniach zabudowy.'};
   if(!top&&rows.some(e=>!legs(e)))return {error:'Wybierz szafki na nóżkach bez cokołu.'};
   if(rows.some((e,i)=>e.side!==side||Math.abs(line(e)-line(first))>.01||Math.abs(level(e)-level(first))>.01||
     !top&&e.leg!==leg||i&&Math.abs(rows[i-1].end-e.start)>.01))
     return {error:'Wybierz stykające się szafki w jednym rzędzie na tej samej wysokości.'};
   const maxDepth=Math.max(...rows.map(e=>e.a.c.d)),thickness=project.board;
   const d=top?([600,900,1200].find(v=>v>=maxDepth)||maxDepth):thickness;
   return {side,start,rear,front,inset:top?0:RoomFit.inset(rows,d),w:rows.at(-1).end-start,d,h:top?38:Math.max(1,leg-project.gap),
     lift:top?a.top:a.z-leg,material:top?'Dąb naturalny':a.c.material};
 }
 function position(p,d,inset){
   const v=({bottom:1,right:1,top:-1,left:-1})[p.side];
   const edge=inset==null?p.rear:p.front+v*(inset+d);
   const offset=edge-(v>0?d:0);
   return ['left','right'].includes(p.side)?[offset,p.start]:[p.start,offset];
 }
 function menu(){
   if(!['room','furniture'].includes(level)||mode||drag?.moved)return '';
   const e=focus(),p=piece(e?.a.c);
   const button=(act,label)=>'<button data-act="'+act+'">'+label+'</button>';
   if(p)return '<div class="surface-actions">'+button('surface-edit','Edytuj '+title[p.role].toLowerCase())+'</div>';
   const row=list();
   if(active())return '<section class="section multi"><h3>Wybrane szafki · '+row.length+'</h3>'+
     '<p class="subtle">Kliknij kolejne szafki w rzędzie.</p><div class="surface-actions">'+
     button('surface-worktop','Dodaj blat')+(row.every(legs)?button('surface-plinth','Dodaj cokół'):'')+button('surface-cancel','Anuluj')+'</div></section>';
   if(!eligible(e))return '';
   return '<div class="surface-actions">'+button('surface-multi','Zaznacz kilka')+button('surface-worktop','Dodaj blat')+
     (legs(e)?button('surface-plinth','Dodaj cokół'):'')+'</div>';
 }
 function editor(type,edit=false,free=false){
   const top=type==='worktop',e=edit?focus():null,old=piece(e?.a.c);
   if(edit&&!old)return;
   const rows=edit||free?[]:list(),run=plan(type,rows);
   if(run?.error)return notify(run.error);
   const p=edit?{...old,lift:e.a.z}:run||{w:1200,d:top?600:project.board,h:top?38:Math.max(1,100-project.gap),lift:top?820:0,material:top?'Dąb naturalny':'Biały'};
   const number=(k,l,v=p[k],min=1)=>input(k,l,v,min,20000).replace('type="number"','type="number" required step="any"');
   const fields=number('w','Długość')+number('d',top?'Głębokość':'Grubość')+
     (top?'<div class="surface-presets wide">'+[600,900,1200].map(d=>'<button type="button" data-choice="depth-'+d+'">'+d+'</button>').join('')+'</div>':'')+
     number('h',top?'Grubość':'Wysokość')+number('lift','Od podłogi',p.lift,0)+
     (!top&&run?number('inset','Cofnięcie',p.inset,0):'')+
     '<label class="field">Materiał<select name="material">'+Object.keys(palette).map(m=>'<option '+(p.material===m?'selected':'')+'>'+m+'</option>').join('')+'</select></label>';
   modal((edit?'Edytuj ':'Dodaj ')+title[type].toLowerCase()+' · mm',
     (run?'<p class="subtle">Dopasowano do szafek · '+rows.length+'</p>':'')+'<div class="fields">'+fields+'</div>'+
     '<div class="actions"><button data-choice="cancel">Anuluj</button><button class="primary" data-choice="ok">'+(edit?'Zapisz':'Dodaj')+'</button></div>',(v,values)=>{
     if(v.startsWith('depth-')){$('#modalBody').querySelector('[name="d"]').value=Number(v.slice(6));return false}
     if(v!=='ok')return;
     const {w,d,h,lift,material,inset=22}={...p,...values};
     if(![w,d,h,lift,inset].every(n=>Number.isFinite(n)&&n>=0&&n<=20000)||Math.min(w,d,h)<1||!Object.hasOwn(palette,material))return false;
     if(run&&top&&(w<run.w||rows.some(e=>e.a.c.d>d))){
       notify('Podaj długość i głębokość zakrywającą wybrane szafki.');return false;
     }
     const f=edit?e.f:BoardUI.furniture(title[type],w,h,d),c=f.cabinets[0];
     const b={x:0,y:0,z:0,w,d,h};
     const q=edit?{...old,...b,material}:BoardUI.make(title[type],top?'z':'y',b,material);
     const apply=()=>Object.assign(c,{w,d,h,material,lift,panels:[q]});
     if(edit){
       const next={...c,w,h,d,lift,material,panels:[q]};
       const [x,y]=position(e,d,top?null:0),rotated=['left','right'].includes(e.side);
       const maxX=project.room.w-(rotated?d:w),maxY=project.room.h-(rotated?w:d);
       const candidate={...f,x:clamp(x,0,maxX),y:clamp(y,0,maxY),cabinets:[next]};
       if(!BoardUI.valid(next)||maxX<0||maxY<0||roomConflict(candidate,furnitureLayout(candidate),c.id,f)){
         notify(top?'Zmień wymiar lub położenie płyty.':'Brak miejsca na cokół. Sprawdź położenie nóżek i wymiary.');return false;
       }
       return commit(()=>{apply();f.x=candidate.x;f.y=candidate.y},{anchorOrigin:false});
     }
     apply();
     const savedView=view,side=roomSide;
     return commit(()=>{
       if(run){
         f.rotation=wallRotation[run.side];
         [f.x,f.y]=position(run,d,top?null:inset);
         const box=roomBox(f,furnitureLayout(f).items[0]);
         if(box[0]<0||box[1]<0||box[2]>project.room.w||box[3]>project.room.h||roomConflict(f,furnitureLayout(f),c.id)){
           notify(top?'Brak miejsca na element. Sprawdź jego wymiary i wysokość.':'Brak miejsca na cokół. Sprawdź nóżki i zmniejsz cofnięcie.');return false;
         }
         project.furniture.push(f);fi=project.furniture.length-1;ci=0;
       }else{
         if(side)f.rotation=wallRotation[side];
         if(!putRoomFurniture(f))return false;
       }
       clear();level='room';view=savedView;roomSide=side;extraSelected=selected=null;
       selectionType='cell';planLayer='all';kitchenArm=0;resetFrame();
     });
   });
 }
 function action(k){
   if(k==='multi')return toggle(fi,selectedSlot());
   if(k==='cancel'){clear();return render()}
   if(k==='edit')return editor(piece(C())?.role,true);
   if(Object.hasOwn(title,k))return editor(k);
 }
 return {menu,action,editor,piece,inLayer,clear,visible,active,selected:marked,plan,toggle,focus};
})();
