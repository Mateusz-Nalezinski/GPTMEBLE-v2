'use strict';
// Visual state only. Hidden boards keep their geometry, pricing and collisions.
const ViewTools=(()=>{
 const ghosts=new Set(),marks=new Map();
 let scope='',measuring=false,start=null,hover=null,press=null,target=null;
 const slotKey=(i,slot)=>JSON.stringify(['slot',project.furniture[i]?.id??i,slot??null]);
 const whole=i=>slotKey(i,null);
 function faded(data){
   if(!data||!ghosts.size)return false;
   if(data.panelId&&ghosts.has(data.panelId))return true;
   if(data.deviceId&&ghosts.has(JSON.stringify(['device',data.slot,data.deviceId])))return true;
   return level!=='cabinet'&&data.fi!=null&&(ghosts.has(whole(data.fi))||ghosts.has(slotKey(data.fi,data.slot)));
 }
 function panel(p){return !!p?.uid&&ghosts.has(p.uid)}
 function board(item,id){
   const p=BoardMode.active()?BoardMode.linked(id):item.panels.find(q=>q.id===id);
   return panel(p);
 }
 function selection(scene){
   if(mode||Surfaces.active())return null;
   const group=scene.groups.find(g=>g.index===fi),slot=selectedSlot();
   if(scene.room&&scene.locked){
     if(!group?.items.some(i=>i.a.id===slot))return null;
     return isKitchen(group.f)||scene.side?slotKey(fi,slot):whole(fi);
   }
   if(scene.single&&ApplianceUI.active())return JSON.stringify(['device',slot,ApplianceUI.active()]);
   const picked=selectedPanel(scene);
   if(picked?.uid)return picked.uid;
   if(!scene.single&&group?.items.some(i=>i.a.id===slot))return slotKey(fi,slot);
   return null;
 }
 function cancel(){
   if(measuring)canvas.style.cursor='default';
   measuring=false;start=hover=press=null;
 }
 function reset(){cancel();ghosts.clear();marks.clear();scope='';target=null}
 function action(key){
   switch(key){
     case 'hide':
       if(target){if(ghosts.has(target))ghosts.delete(target);else ghosts.add(target)}
       break;
     case 'restore':ghosts.clear();break;
     case 'ruler':
       if(measuring)cancel();
       else if(view==='plan'&&!mode&&!drag){measuring=true;canvas.style.cursor='crosshair'}
       break;
     case 'clear':marks.delete(scope);start=hover=press=null;break;
     case 'drawers':return PreviewMotion.drawers(rows(lastScene));
     default:return;
   }
   render();
 }
 function rows(scene){
   if(!scene||scene.locked||extraSelected)return [];
   const selected=scene.groups.find(g=>g.index===fi)?.items.find(i=>i.c===C());
   const result=[];
   for(const [id,stack] of selected?.drawers||[])
     for(const d of stack.rows)result.push({id,index:d.index});
   return result;
 }
 function button(id,on,label,pressed){
   const el=$('#'+id);el.hidden=!on;
   if(!on)return;
   if(label&&el.querySelector('span').textContent!==label){el.title=label;el.querySelector('span').textContent=label}
   if(pressed!=null)el.setAttribute?.('aria-pressed',String(pressed));
 }
 function controls(scene){
   const key=JSON.stringify([level,view,scene.axis,scene.room?null:F()?.id??fi,scene.single?C().id:scene.room?null:kitchenArm]);
   if(scope!==key||mode||Surfaces.active()){scope=key;cancel()}
   target=selection(scene);
   const drawerRows=rows(scene),out=PreviewMotion.extended();
   const ruler=scene.locked&&!mode&&!Surfaces.active();
   button('hideItem',!!target,ghosts.has(target)?'Pokaż':'Ukryj',ghosts.has(target));
   button('showAll',ghosts.size>0&&(!ghosts.has(target)||ghosts.size>1),'Pokaż wszystko');
   button('drawersMotion',drawerRows.length,out?'Wsuń szuflady':'Wysuń szuflady',out);
   button('rulerTool',ruler,null,measuring);
   button('clearRuler',ruler&&marks.has(scope));
   $('#measureTools').hidden=!target&&!ghosts.size&&!drawerRows.length&&!ruler&&$('#measureTool').hidden;
   if(scene.room)$('#liftTool').hidden=measuring||!!mode||Surfaces.active();
   $('#rulerHint').hidden=!measuring;
   if(measuring)$('#rulerHint').textContent=start?'Wskaż koniec':'Wskaż początek';
 }
 // Store view-plane coordinates in mm, not pixels. Elevations use floor Z.
 function screen([a,b]){
   const t=transform;
   return [t.x+t.s*a,t.y+t.s*(t.axis==='plan'?b:t.top-b)];
 }
 function locate(p,e){
   const t=transform;
   let x=p.x,y=p.y,dx=8,dy=8;
   function edge(l,r,u,b){
     if(p.x<l-8||p.x>r+8||p.y<u-8||p.y>b+8)return;
     for(const v of [l,r])if(Math.abs(v-p.x)<dx){x=v;dx=Math.abs(v-p.x)}
     for(const v of [u,b])if(Math.abs(v-p.y)<dy){y=v;dy=Math.abs(v-p.y)}
   }
   if(!e.altKey){
     const w=lastScene.room&&lastScene.plan?project.room.w:t.w,h=lastScene.room&&lastScene.plan?project.room.h:t.h;
     edge(t.x,t.x+t.s*w,t.y,t.y+t.s*h);
     for(const q of hits)if(q.type!=='boardHandle')edge(q.x,q.x+q.w,q.y,q.y+q.h);
     if(lastScene.single&&!BoardUI.active()&&!lastScene.plan)for(const q of lastScene.groups[0].items[0].boards){
       if(!panel(q))edge(t.x+t.s*q.x,t.x+t.s*(q.x+q.w),t.y+t.s*(t.top-q.z-q.h),t.y+t.s*(t.top-q.z));
     }
   }
   const d=(y-t.y)/t.s,point=[(x-t.x)/t.s,t.axis==='plan'?d:t.top-d];
   if(e.shiftKey&&start){const i=Math.abs(point[0]-start[0])>Math.abs(point[1]-start[1])?1:0;point[i]=start[i]}
   return point;
 }
 const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 function finish(end){
   if(distance(start,end)<.1)return;
   if(!marks.has(scope))marks.set(scope,[]);
   marks.get(scope).push([start,end]);start=hover=press=null;
 }
 function pointer(kind,e){
   if(!measuring||view!=='plan'||e.button>0&&kind==='down')return false;
   if(kind==='cancel'){press=start=hover=null;draw(true);return true}
   const p=point(e),q=locate(p,e);
   if(kind==='down'){
     if(start)finish(q);
     else{start=hover=q;press=p;canvas.setPointerCapture?.(e.pointerId)}
   }else if(kind==='up'&&press){
     if(Math.hypot(p.x-press.x,p.y-press.y)>5)finish(q);
     press=null;
   }else if(kind==='move')hover=q;
   draw(true);return true;
 }
 function paint(scene){
   controls(scene);
   if(!scene.locked)return;
   const color='#065fa7';
   function mark(a,b){
     const [x,y]=screen(a),[u,v]=screen(b);
     const label=String(Math.round(distance(a,b)*10)/10).replace('.',',')+' mm',w=label.length*7+14;
     line(x,y,u,v,'#fff',3.5);line(x,y,u,v,color,1.6);
     for(const [i,j] of [[x,y],[u,v]])rect(i-3,j-3,6,6,color,'#fff');
     if(distance(a,b)<.1)return;
     const l=clamp((x+u)/2,w/2+2,W-w/2-2),t=clamp((y+v)/2-15,12,H-12);
     rect(l-w/2,t-10,w,20,'#f4faff',color);
     text(label,l,t,12,color);
   }
   for(const [a,b] of marks.get(scope)||[])mark(a,b);
   if(start&&hover)mark(start,hover);
   else if(hover){const [x,y]=screen(hover);rect(x-3,y-3,6,6,color,'#fff')}
 }
 return {action,paint,reset,cancel,pointer,panel,board,faded,measuring:()=>measuring,lines:()=>marks.get(scope)||[]};
})();
