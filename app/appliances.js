'use strict';
// A device is one movable object. The visible fascia is centred on its body.
// Stock dimensions come from the old visual presets, never a manufacturer's spec.
const ApplianceUI=(()=>{
 const labels={microwave:'Mikrofala',oven:'Piekarnik',fridge:'Lodówka',other:'Sprzęt'};
 const sizes=['w','h','d','faceW','faceH','faceD'],coords=['x','y','z'];
 const fields=['id','type',...sizes,...coords];
 let focus=null;
 const builtin=d=>d.id.startsWith('builtin-');
 const canEdit=c=>c?.tree&&!c.reference&&!CornerUI.has(c)&&!Surfaces.piece(c);
 function valid(c){
   if(!Object.hasOwn(c,'appliances'))return true;
   const list=c.appliances;
   return canEdit(c)&&Array.isArray(list)&&list.length<=32&&new Set(list.map(d=>d?.id)).size===list.length&&
    list.every(d=>d&&typeof d.id==='string'&&/^(builtin-(microwave|oven|fridge)|unit-[a-z0-9_-]{1,60})$/.test(d.id)&&
       (!builtin(d)||d.id==='builtin-'+d.type&&(c.cabinetConfig?.purpose===d.type||c.cabinetConfig?.purpose==='stack'&&['oven','microwave'].includes(d.type)))&&Object.hasOwn(labels,d.type)&&typeof d.type==='string'&&
       Object.keys(d).every(k=>fields.includes(k))&&sizes.every(k=>Number.isFinite(d[k])&&d[k]>=1&&d[k]<=20000)&&
       coords.every(k=>Number.isFinite(d[k]))&&BoardUI.inside(c,d));
 }
 function resolve(c,shell,t){
   if(!c.appliances&&!shell.some(p=>p.deviceType))return shell;
   const overrides=new Map((c.appliances||[]).map(d=>[d.id,d]));
   const parts=[];
   function add(d,p={},offset=0){
     const {x,y,z,w,h,d:depth,faceW,faceH,faceD}=d;
     const fascia={x:x+(w-faceW)/2,y:y-faceD-offset,z:z+(h-faceH)/2,w:faceW,d:faceD,h:faceH};
     parts.push({...p,id:c.id+'/device/'+d.id,name:labels[d.type],kind:'appliance',device:d,
       x,y,z,w,h,d:depth,fascia,color:p.color||'#5e6a70'});
   }
   for(const p of shell){
     if(!p.deviceType){parts.push(p);continue}
     const type=p.deviceType,id='builtin-'+type,fridge=type==='fridge';
     const base={id,type,x:p.x,y:fridge?Math.max(t,p.y):p.y,z:p.z,w:p.w,h:p.h,
       d:fridge?Math.min(p.d,c.d-Math.max(t,p.y)):p.d,
       faceW:fridge?p.w:Math.max(1,c.w-2*project.gap),faceH:Math.max(1,p.h-4),faceD:t};
     const d=overrides.get(id)||base;
     add(d,p,fridge?0:p.y);
     const support=parts.find(q=>q.kind==='reference'&&q.name.startsWith('Podparcie urządzenia'));
     if(support)support.z=Math.max(0,d.z-support.h);
   }
   for(const d of overrides.values())if(!builtin(d))add(d);
   return parts;
 }
 function bodies(c){
   if(!c.appliances&&!['oven','microwave','stack','fridge'].includes(c.cabinetConfig?.purpose))return [];
   return resolve(c,CabinetUI.geometry(c,project.board)||[],cabBoard(c)).filter(p=>p.device);
 }
 const active=()=>focus&&C()&&focus.c===C().id?focus.id:null;
 function clear(){focus=null}
 function select(id){
   focus={c:C().id,id};pickedPanelId=null;
   if(BoardUI.active())BoardUI.select(null);
 }
 const item=()=>lastScene?.groups.find(g=>g.index===fi)?.items.find(i=>i.c===C());
 const obstacles=(model,id)=>model.boards.filter(p=>p.device?p.device.id!==id:
   ['panel','manual','hdf'].includes(p.kind)&&p.role!=='filler');
 function write(c,d,remove=false){
   const list=(c.appliances||[]).filter(v=>v.id!==d.id);
   if(!remove)list.push(d);
   if(list.length)c.appliances=list;else delete c.appliances;
 }
 function suggestion(model){
   const c=model.c,t=cabBoard(c);
   const fields=model.geometry.openings.filter(o=>!model.nodes.get(o.id)?.axis);
   const op=fields.find(o=>o.id===selected)||fields[0];
   const span=op?.w||Math.max(1,c.w-2*t),height=op?.h||Math.max(1,c.h-2*t);
   const w=Math.min(span,c.w),h=Math.min(height,Math.max(1,Math.round(c.h/3)));
   const back=model.boards.find(p=>p.name?.startsWith('Plecy'))?.y??c.d;
   const d=Math.max(1,Math.min(back,op?.depth??c.d));
   return {id:'unit-'+uid(),type:'microwave',w,d,h,x:op?.x??(c.w-w)/2,y:0,
     z:clamp(op?.z??t,0,c.h-h),faceW:Math.max(1,Math.min(c.w-2*project.gap,w+2*t)),faceH:h,faceD:t};
 }
 function edit(id){
   const model=item();if(!model||!canEdit(model.c))return;
   const c=model.c,old=model.boards.find(p=>p.device?.id===id)?.device;
   if(id&&id!=='new'&&!old)return;
   const d=old||suggestion(model);
   const number=(k,l,min=1)=>input(k,l,Math.round(d[k]*1e6)/1e6,min,20000).replace('type="number"','type="number" required step="any"');
   const group=(title,html)=>'<fieldset class="device-fields"><legend>'+title+'</legend>'+html+'</fieldset>';
   const size=(a,b,f)=>number(a,'Szerokość')+number(b,'Wysokość')+number(f,f==='d'?'Głębokość':'Grubość');
   const picker=builtin(d)?'':'<label class="field">Rodzaj<select name="type">'+Object.entries(labels).map(([v,n])=>
     '<option value="'+v+'"'+(v===d.type?' selected':'')+'>'+n+'</option>').join('')+'</select></label>';
   const reset=old&&(!builtin(d)||c.appliances?.some(q=>q.id===id));
   modal((old?labels[d.type]:'Dodaj sprzęt')+' · mm',picker+
     group('Wewnątrz zabudowy',size('w','h','d'))+group('Panel zewnętrzny',size('faceW','faceH','faceD'))+
     group('Położenie urządzenia',number('x','Od lewej',0)+number('y','Od przodu',0)+number('z','Od dołu',0))+
     '<p class="subtle">Panel jest wyśrodkowany. Sprawdź wymiary i wentylację w instrukcji sprzętu.</p>'+
     '<p id="deviceError" role="alert"></p><div class="actions">'+
     (reset?'<button data-choice="remove">'+(builtin(d)?'Przywróć wzór':'Usuń sprzęt')+'</button>':'')+
     '<button data-choice="cancel">Anuluj</button><button class="primary" data-choice="ok">'+(old?'Zapisz':'Dodaj')+'</button></div>',
     (choice,values)=>{
       if(choice==='cancel')return;
       const next={...d,...values,id:d.id},remove=choice==='remove';
       if(!remove&&choice!=='ok')return false;
       if(next.w!==d.w&&Math.abs(next.x-d.x)<.00001)next.x=clamp(d.x+(d.w-next.w)/2,0,Math.max(0,c.w-next.w));
       const test={...c};write(test,next,remove);
       const error=s=>{$('#deviceError').textContent=s;return false};
       if(!valid(test))return error('Sprawdź wymiary i położenie wewnątrz mebla.');
       const check=remove?bodies(test).find(p=>p.device.id===id):next;
       if(check&&obstacles(model,d.id).some(p=>BoardUI.overlap(check,p)))return error('W tym miejscu jest płyta lub drugi sprzęt.');
       return commit(()=>{write(c,next,remove);if(remove)clear();else select(next.id)});
     });
 }
 function start(h,p,e){
   if(e.button>0||drag||mode||!h||h.type!=='device')return false;
   const model=item(),d=model?.boards.find(q=>q.device?.id===h.id)?.device;
   if(!d)return false;
   const before=capture();select(d.id);
   drag={type:'device',before,point:p,source:{...d},p:{...d},scale:transform.s,
     others:obstacles(model,d.id),moved:false,axis:transform.axis};
   canvas.setPointerCapture(e.pointerId);render();return true;
 }
 function move(d,p,e){
   const dx=(p.x-d.point.x)/d.scale,dy=(p.y-d.point.y)/d.scale;
   if(!d.moved&&Math.hypot(dx,dy)*d.scale<3)return;
   const delta=d.axis==='plan'?{x:dx,y:dy}:d.axis==='left'?{y:dx,z:-dy}:{x:dx,z:-dy};
   const q=BoardUI.moveBox(C(),d,d.others,delta,e.altKey?0:Math.min(30,6/d.scale));
   if(!BoardUI.inside(C(),q)||d.others.some(a=>BoardUI.overlap(q,a)))return;
   d.p=q;d.moved=coords.some(k=>q[k]!==d.source[k]);
   if(d.moved)write(C(),q);
   else{
     const initial=d.before.project.furniture[fi].cabinets[ci].appliances;
     if(initial)C().appliances=clone(initial);else delete C().appliances;
   }
   draw();
 }
 function paint(scene,live){
   const tools=$('#deviceTools'),model=item(),c=model?.c;
   const devices=model?.boards?.filter(p=>p.device)||[];
   if(active()&&!devices.some(p=>p.device.id===active()))clear();
   tools.hidden=!canEdit(c)||!!mode||!!extraSelected||!scene.single&&!devices.length;
   if(!tools.hidden&&!drag?.moved){
     const icon='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M5 8h10v8H5zM18 9h1m-1 3h1m-1 3h1"/></svg>';
     const html=devices.map(({device:d,name})=>'<button data-act="device-'+d.id+'" aria-pressed="'+(active()===d.id)+'" title="Edytuj sprzęt">'+icon+name+'</button>').join('')+
       (scene.single?'<button data-act="device-new" title="Dodaj sprzęt" aria-label="Dodaj sprzęt">'+(devices.length?'＋':icon+'＋ Sprzęt')+'</button>':'');
     if(tools.lastMarkup!==html){tools.innerHTML=html;tools.lastMarkup=html}
   }
   if(!scene.single||!scene.locked||mode||!devices.length)return;
   const t=transform,top=t.axis==='plan',side=t.axis==='left';
   const covers=showFronts&&!side&&!top?[...model.kit,...model.faces.flatMap(f=>f.l.panels.map(d=>d.sheet))].filter(p=>!ViewTools.panel(p)):[];
   const projectBox=q=>({x:t.x+(side?q.y:q.x)*t.s,y:t.y+(top?q.y:c.h-q.z-q.h)*t.s,w:(side?q.d:q.w)*t.s,h:(top?q.d:q.h)*t.s});
   for(const p of devices){
     const d=p.device,key={...model.part,deviceId:d.id};
     const hidden=ViewTools.faded(key);
     const selected=active()===d.id;
     for(const q of [p,p.fascia]){
       const b=projectBox(q);
       if(!live&&(side||top)){
         ctx.save();if(hidden)ctx.globalAlpha=.14;
         rect(b.x,b.y,b.w,b.h,q===p?p.color:'#26383e','#566a6c');ctx.restore();
       }
       if(hidden)continue;
       if(selected)rect(b.x,b.y,b.w,b.h,'#0ebaaa19','#008478',2);
       if(!covers.some(k=>k.x<=q.x+q.w/2&&k.x+k.w>=q.x+q.w/2&&k.z<=q.z+q.h/2&&k.z+k.h>=q.z+q.h/2))
         hits.push({type:'device',id:d.id,...b});
     }
     if(selected&&!hidden){
       const b=projectBox(p);
       if(b.w>88&&b.h>23)text(labels[d.type],b.x+b.w/2,b.y+b.h/2,12,'#fff');
     }
   }
 }
 return {resolve,valid,active,clear,select,edit,start,move,paint,bodies};
})();
