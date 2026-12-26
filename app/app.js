'use strict';
const $=s=>document.querySelector(s), clone=o=>JSON.parse(JSON.stringify(o)), uid=()=>Math.random().toString(36).slice(2,10), clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const extraTypes={dishwasher:['Zmywarka do zabudowy',600,820,510],washer:['Pralka',600,820,510],fridge:['Lodówka wolnostojąca',600,1900,600],gap:['Wolne miejsce',300,820,510],filler:['Blenda',50,720,510]};
const labels={room:'Pomieszczenie',furniture:'Mebel',cabinet:'Korpus',plan:'2D',iso:'3D',parts:'Formatki',hardware:'Okucia',assembly:'Montaż',cost:'Wycena'};
const en={Pomieszczenie:'Room',Mebel:'Furniture',Korpus:'Cabinet',Wyposażenie:'Interior',Półka:'Shelf',Przegroda:'Divider',Szuflady:'Drawers',Drążek:'Rail',Front:'Front',Opróżnij:'Clear',Podział:'Split',Ściana:'Wall',Drzwi:'Door',Okno:'Window',Przesuń:'Move',Obróć:'Rotate',Powiel:'Duplicate',Usuń:'Delete',Wymiary:'Dimensions',Formatki:'Parts',Okucia:'Hardware',Montaż:'Assembly',Wycena:'Estimate',Zaawansowane:'Advanced',Szerokość:'Width',Wysokość:'Height',Głębokość:'Depth',Nowy:'New',Otwórz:'Open',Zapisz:'Save',Blenda:'Filler',Cokół:'Plinth',Materiał:'Material'};
const roomSides={top:'Północ',right:'Wschód',bottom:'Południe',left:'Zachód'};
const wallRotation={bottom:0,left:90,top:180,right:270};
const facingWall=(f,a)=>Object.keys(wallRotation).find(k=>wallRotation[k]===((f.rotation+90*(a.arm||0))%360+360)%360);
const wallEditing=()=>level==='room'&&view==='plan'&&!!roomSide;
function wallEntries(side){return project.furniture.flatMap((f,i)=>furnitureLayout(f).items.filter(a=>facingWall(f,a)===side).map(a=>({f,i,a})));}
function wallSelection(){return wallEditing()&&wallEntries(roomSide).find(e=>e.i===fi&&e.a.id===selectedSlot());}
function selectWallEntry(e){if(!e)return;fi=e.i;ci=e.a.extra?0:e.a.i;extraSelected=e.a.extra?e.a.id:null;kitchenArm=e.a.arm||0;selected=null;selectionType='cell';}
let roomSide=null,planLayer='all';
function roomControls(){
 const visible=level==='room'&&view==='plan';
 $('#roomNav').hidden=!visible;
 if(!visible)return;
 $('#roomNav').innerHTML=roomSide?'<button class="backPlan" data-act="room-topview">↑ Rzut z góry</button>':
 Object.entries(roomSides).map(([side,label])=>'<button class="'+side+'" data-act="room-'+side+'" aria-label="Pokaż ścianę · '+label+'">Pokaż ścianę · '+label+'</button>').join('');
 if(roomSide){
  Object.assign($('#roomNav').style,{left:'0',right:'0',top:'50px',bottom:'0'});
  $('#stageLabel').textContent='ŚCIANA · '+roomSides[roomSide].toUpperCase();
  $('#hint').textContent='Edytuj szafki bezpośrednio • dwuklik otwiera wnętrze';
 }else if(!mode)$('#hint').textContent='Przeciągnij element • dwuklik otwiera mebel';
}
function planFrame(r){
 const s=Math.min(Math.max(1,W-112)/r.w,Math.max(1,H-168)/r.h)*zoom;
 const x=(W-r.w*s)/2,y=(H-r.h*s)/2-12;
 const nav=$('#roomNav');
 nav.style.left=Math.max(50,x)+'px';nav.style.right=Math.max(50,x)+'px';
 nav.style.top=Math.max(48,y)+'px';nav.style.bottom=Math.max(48,H-y-r.h*s)+'px';
 return {x,y,s};
}
function drawRoomSide(){
 const r=project.room,side=roomSide,vertical=side==='left'||side==='right';
 const span=vertical?r.h:r.w,reverse=side==='left'||side==='bottom';
 const entries=[];
 project.furniture.forEach((f,i)=>{
  for(const a of furnitureLayout(f).items){
   if(facingWall(f,a)!==side)continue;
   const [x,y,u,v]=roomBox(f,a);
   const depth={top:y,right:r.w-u,bottom:r.h-v,left:x}[side];
   const start=vertical?y:x,end=vertical?v:u;
   entries.push({i,f,a,depth,start:reverse?span-end:start,w:end-start});
  }
 });
 const height=Math.max(2400,...entries.map(e=>e.a.top));
 transform=fit(span,height,156);
 const {x,y,s}=transform,base=y+height*s;
 rect(x,y,span*s,height*s,'#fdfcf8','#536d65',2);
 for(const o of r.openings.filter(o=>o.side===side)){
  const start=vertical?o.y:o.x;
  text((o.kind==='door'?'Drzwi ':'Okno ')+o.w,x+(reverse?span-start-o.w/2:start+o.w/2)*s,y-15,11);
 }
 for(const {a,i,f,start,w} of entries.sort((a,b)=>a.depth-b.depth)){
  const bx=x+start*s,by=base-a.top*s;
  if(a.z>0&&a.row==='lower'&&!a.extra){const cfg=CabinetUI.config(a.c);if(cfg?.support==='legs'||cfg?.support==='plinth'){for(const xx of [bx+8,bx+w*s-14])rect(xx,by+a.c.h*s,6,a.z*s,'#87958c',null)}}
  if(a.extra)drawExtra({...a,c:{...a.c,w}},bx,by,s);
  else drawCab(a.c,bx,by,s,false);
  if(i===fi&&a.id===selectedSlot())rect(bx,by,w*s,a.c.h*s,'transparent','#08796d',2);
  hits.push({type:'module',fi:i,id:a.id,arm:a.arm,extra:a.extra,i:a.i,x:bx,y:by,w:w*s,h:a.c.h*s});
 }
 for(const f of project.furniture){
  const l=furnitureLayout(f);
  for(const t of [...l.worktops,...l.plinths]){
   if(facingWall(f,t)!==side)continue;
   const [u,v]=rotatePlan(f,...itemPoint(t,0,0)),[q,j]=rotatePlan(f,...itemPoint(t,t.w,t.d));
   const lo=vertical?Math.min(v,j)+f.y:Math.min(u,q)+f.x,hi=vertical?Math.max(v,j)+f.y:Math.max(u,q)+f.x;
   rect(x+(reverse?span-hi:lo)*s,base-(t.z+t.h)*s,(hi-lo)*s,t.h*s,l.worktops.includes(t)?'#c39d6c':'#b4a78e','#9b8a72');
  }
 }
 dim(x,base+18,x+span*s,base+18,span+' mm');
}
// Sweep one axis at a time so a cabinet can slide along an obstacle even on fast pointer moves.
function beginPlanDrag(d){
 const moving=d.a?[d.a]:furnitureLayout(d.f).items;
 d.boxes=moving.map(a=>({a,box:roomBox(d.f,a)}));d.obstacles=[];
 for(const f of project.furniture)for(const a of furnitureLayout(f).items){
  if(f===d.f&&(!d.a||a.id===d.a.id))continue;
  d.obstacles.push({a,box:roomBox(f,a)});
 }
 d.dx=d.dy=0;d.startDepth=d.src?.planDepth||0;
 d.originPoint=rotatePlan(d.f,0,0);
 return d;
}
function movePlan(d,p){
 const goal=d.wallAxis?d.wallAxis.map(v=>Math.round(v*(p.x-d.x)/d.frame.s)):[Math.round((p.x-d.x)/d.frame.s),Math.round((p.y-d.y)/d.frame.s)];
 const pos=[d.dx,d.dy],r=project.room;
 for(const axis of [0,1]){
  const other=1-axis;
  let lo=-Infinity,hi=Infinity;
  for(const {a,box:b} of d.boxes){
   lo=Math.max(lo,Math.min(0,-b[axis]));
   hi=Math.min(hi,Math.max(0,(axis?r.h:r.w)-b[axis+2]));
   for(const {a:n,box:c} of d.obstacles){
    if(n.top<=a.z||n.z>=a.top||b[other]+pos[other]>=c[other+2]||b[other+2]+pos[other]<=c[other])continue;
    if(b[axis+2]+pos[axis]<=c[axis])hi=Math.min(hi,c[axis]-b[axis+2]);
    if(b[axis]+pos[axis]>=c[axis+2])lo=Math.max(lo,c[axis+2]-b[axis]);
   }
  }
  pos[axis]=clamp(goal[axis],lo,hi);
 }
 [d.dx,d.dy]=pos;d.blocked=pos.some((v,i)=>v!==goal[i]);d.moved=!!(d.dx||d.dy);
 if(!d.a){d.f.x=d.fx+d.dx;d.f.y=d.fy+d.dy;return}
 const [cos,sin]=d.axis;
 const along=d.a.x+Math.round(d.dx*cos+d.dy*sin);
 const depth=d.startDepth+Math.round(d.dy*cos-d.dx*sin);
 d.src.wallX=clamp(along,0,d.a.arm?d.span-d.a.c.w:100000);
 d.src.planOffset=along-d.src.wallX;
 d.src.planDepth=depth;
 const anchor=rotatePlan(d.f,0,0);
 d.f.x=d.origin[0]+d.originPoint[0]-anchor[0];d.f.y=d.origin[1]+d.originPoint[1]-anchor[1];
}

let kitchenArm=0;let showMounts=false;let lang='pl'; const t=s=>lang==='en'?(en[s]||s):s;
const leaf=(kind='empty')=>({id:uid(),kind,front:null,count:3});
const split=(axis,a,b,ratio=.5)=>({id:uid(),axis,ratio,a,b});
const newCab=(w=600,h=2100,d=580)=>({id:uid(),name:'Korpus',w,h,d,material:'Dąb naturalny',tree:leaf(),plinth:0,filler:0});
function sample(){const a=newCab(600),b=newCab(600),c=newCab(600);for(const q of [a,b,c])q.cabinetConfig={...CabinetUI.defaults('floor'),support:'floor'};a.tree=split('y',leaf(),split('y',leaf(),split('y',leaf(),leaf()),.5),.25);b.tree=split('y',leaf(),split('y',leaf('rail'),leaf('drawers'),.74),.23);c.tree=split('y',leaf(),split('y',leaf(),leaf('drawers'),.50),.30);return {version:2,name:'Szafa w sypialni',board:18,gap:3,room:{w:4400,h:3400,walls:[],openings:[{x:0,y:2100,side:'left',kind:'door',w:850},{x:1850,y:0,side:'top',kind:'window',w:1100}]},furniture:[{id:uid(),name:'Szafa',x:900,y:250,rotation:0,cabinets:[a,b,c]}]}}
let project=sample(),level='cabinet',view='plan',fi=0,ci=1,extraSelected=null,selected=null,selectionType='cell',mode=null,copySource=null,zoom=1,advanced=false,showFronts=false,wallStart=null,drag=null,undoStack=[],redoStack=[],hits=[],segments=[],transform=null;let canvas=$('#canvas'),ctx=canvas.getContext('2d'),W=0,H=0,dpr=1;
function F(){return project.furniture[fi]}function C(){return F()?.cabinets[ci]}function visit(n,fn){if(!n)return;fn(n);if(n.axis){visit(n.a,fn);visit(n.b,fn)}}function getNode(id){let result;visit(C()?.tree,n=>{if(n.id===id)result=n});return result}function first(n){return n.axis?first(n.a):n}function capture(){return {project:clone(project),level,fi,ci,extraSelected,selected,selectionType,showFronts,kitchenArm,roomSide}}function snap(){undoStack.push(capture());if(undoStack.length>80)undoStack.shift();redoStack=[]}function restore(s){project=s.project;level=s.level;fi=s.fi;ci=s.ci;extraSelected=s.extraSelected||null;selected=s.selected;selectionType=s.selectionType||'cell';showFronts=!!s.showFronts;kitchenArm=s.kitchenArm||0;roomSide=s.roomSide||null;mode=null;copySource=null;render();saveDraft()}function commit(fn){
 const prev=F(),check=isKitchen(prev)&&!furnitureLayout(prev).collision,wall=wallSelection();
 const oldAnchor=wall&&rotatePlan(prev,0,0).map((v,i)=>v+(i?prev.y:prev.x)),oldBox=wall&&roomBox(prev,wall.a);
 const wasClear=wall&&!roomConflict(prev,furnitureLayout(prev),wall.a.id);

 const history=redoStack;snap();if(fn()===false){undoStack.pop();redoStack=history;return false;}
 if(wall&&F()===prev&&slotEntries(prev).some(e=>e.id===wall.a.id)){
  const next=rotatePlan(prev,0,0);prev.x=oldAnchor[0]-next[0];prev.y=oldAnchor[1]-next[1];
 }
 const current=wall&&F()===prev&&furnitureLayout(prev).items.find(a=>a.id===wall.a.id);
 const bounds=current&&roomBox(prev,current),r=project.room;
 const outside=bounds&&(bounds[0]<Math.min(0,oldBox[0])||bounds[1]<Math.min(0,oldBox[1])||bounds[2]>Math.max(r.w,oldBox[2])||bounds[3]>Math.max(r.h,oldBox[3]));
 if((check&&F()===prev&&furnitureLayout(prev).collision)||(current&&(outside||wasClear&&roomConflict(prev,furnitureLayout(prev),current.id)))){
  const before=undoStack.pop();redoStack=history;restore(before);
  notify('Brak miejsca. Zmiana spowodowałaby nałożenie elementów.');return false;
 }
 render();saveDraft();return true
}function undo(){if(undoStack.length){redoStack.push(capture());restore(undoStack.pop())}}function redo(){if(redoStack.length){undoStack.push(capture());restore(redoStack.pop())}}
function normalize(){for(const f of project.furniture){const seen=new Set();for(const c of f.cabinets){if(typeof c.id!=='string'||seen.has(c.id))c.id=uid();seen.add(c.id)}}fi=clamp(fi,0,Math.max(0,project.furniture.length-1));ci=clamp(ci,0,Math.max(0,(F()?.cabinets.length||1)-1));if(!F())level='room';if(!['furniture','room'].includes(level)||!selectedExtra())extraSelected=null;if(level==='cabinet'&&!C())level='furniture';if(C()&&!getNode(selected)){selected=first(C().tree).id;selectionType='cell'}if(selectionType==='front'&&(!showFronts||!getNode(selected)||!FrontUI.config(getNode(selected)))){if(getNode(selected)?.axis)selected=first(getNode(selected)).id;selectionType='cell'}if(selectionType==='partition'&&!getNode(selected)?.axis)selectionType='cell'}
const DRAFT_KEY='gptmeble-v2-draft-1'+(typeof location!=='undefined'&&/\/dev(?:\/|$)/.test(location.pathname)?'-preview':'');let draftStatus='Brak lokalnego zapisu';
function validProject(p){
 const finite=(v,min,max)=>Number.isFinite(v)&&v>=min&&v<=max;
 function equipment(n){
   for(const [key,max] of [['frontConfig',4],['drawerConfig',12]]){
     const x=n[key];if(x==null)continue;
     if(!Array.isArray(x.rows)||!x.rows.length||x.rows.length>max||
       !x.rows.every(r=>r&&typeof r==='object'&&!Array.isArray(r)))return false;
     if(x.version!=null&&x.version!==1)return false;
     if(key==='drawerConfig'&&x.fit==='internal'&&x.rows.some(r=>r.method==='push'))return false;
     if(key==='frontConfig'&&x.type&&x.type!=='swing'&&x.fit&&x.fit!=='overlay')return false;
   }
   return true;
 }
 function tree(n,ids=new Set(),depth=0){if(!n||typeof n.id!=='string'||ids.has(n.id)||depth>80||!equipment(n))return false;ids.add(n.id);return n.axis?['x','y'].includes(n.axis)&&finite(n.ratio,.001,.999)&&(!n.shelfConfig||(n.axis==='y'&&n.shelfConfig.version===1&&['fixed','adjustable'].includes(n.shelfConfig.kind)&&finite(n.shelfConfig.front,0,200)))&&tree(n.a,ids,depth+1)&&tree(n.b,ids,depth+1):['empty','drawers','rail'].includes(n.kind)}
 return p?.version===2&&typeof p.name==='string'&&finite(p.board,1,100)&&finite(p.gap,0,100)&&finite(p.room?.w,1,100000)&&finite(p.room?.h,1,100000)&&Array.isArray(p.room.walls)&&Array.isArray(p.room.openings)&&Array.isArray(p.furniture)&&p.furniture.every(f=>f&&typeof f.name==='string'&&Number.isFinite(f.x)&&Number.isFinite(f.y)&&Number.isFinite(f.rotation)&&validLayout(f,finite)&&Array.isArray(f.cabinets)&&f.cabinets.every(c=>c&&finite(c.w,1,20000)&&finite(c.h,1,20000)&&finite(c.d,1,20000)&&(!c.cabinetConfig?.joinery||['screw','hidden'].includes(c.cabinetConfig.joinery))&&tree(c.tree)));
}
function loadDraft(){try{const raw=localStorage.getItem(DRAFT_KEY);if(!raw)return;const d=JSON.parse(raw);if(!validProject(d.project))throw Error();project=d.project;level=['room','furniture','cabinet'].includes(d.level)?d.level:'cabinet';fi=Number.isInteger(d.fi)?d.fi:0;ci=Number.isInteger(d.ci)?d.ci:0;extraSelected=d.extraSelected||null;selected=d.selected;selectionType=['cell','front','partition'].includes(d.selectionType)?d.selectionType:'cell';showFronts=!!d.showFronts;kitchenArm=d.kitchenArm||0;roomSide=Object.hasOwn(roomSides,d.roomSide)?d.roomSide:null;draftStatus='Przywrócono zapis lokalny'}catch{draftStatus='Zapis lokalny niedostępny lub uszkodzony'}}
function saveDraft(){try{localStorage.setItem(DRAFT_KEY,JSON.stringify(capture()));draftStatus='Zapisano lokalnie'}catch{draftStatus='Brak zapisu lokalnego · zapisz plik'}$('#draftStatus').textContent=draftStatus}
loadDraft();normalize();
const iconPaths={addExtra:'M4 5h24v22H4zM4 11h24M9 8h1M13 8h1M10 15h12v8H10z',addFiller:'M5 4h22v24H5zM5 4h5v24H5zM22 4h5v24h-5z',dishwasher:'M5 4h22v24H5zM5 10h22M10 8h1M14 8h1',washer:'M5 4h22v24H5zM5 10h22M16 19a6 6 0 1 0 .1 0',fridge:'M6 3h20v26H6zM6 20h20M10 9v8',gap:'M4 4h24v24H4zM4 16h24',upperCabinet:'M5 4h22v15H5zM16 4v15M5 25h22M13 25h6',cabLeft:'M26 16H6M13 9l-7 7 7 7',cabRight:'M6 16h20M19 9l7 7-7 7',wall:'M4 5h24v22H4z M4 12h24M4 20h24M12 5v7M20 12v8M12 20v7',door:'M7 28V4h18v24M7 4l13 4v20L7 28M16 17h1',window:'M5 5h22v22H5zM16 5v22M5 16h22',furniture:'M3 5h26v23H3zM16 5v23M6 17h7M19 11h7M19 19h7',cabinet:'M7 3h18v26H7zM10 6h12v20H10zM10 16h12',shelf:'M4 6v21M28 6v21M4 16h24v4H4z',divider:'M4 5h24v22H4zM14 5h4v22h-4z',drawers:'M5 5h22v23H5zM5 12h22M5 20h22M12 9h8M12 16h8M12 24h8',rail:'M3 7h26M16 7v4q4 0 3 3l-3 2-11 7h22l-11-7',front:'M5 4h22v24H5zM16 4v24M12 15v4M20 15v4',clear:'M7 20L20 7l7 7-13 13H7zM14 27h14',split:'M5 5h22v22H5zM5 16h22M16 5v22',move:'M16 3v26M3 16h26M12 7l4-4 4 4M12 25l4 4 4-4M7 12l-4 4 4 4M25 12l4 4-4 4',rotate:'M26 9a12 12 0 1 0 1 14M26 3v7h-7',copy:'M5 5h16v16H5zM12 12h16v16H12z',delete:'M6 8h20M12 8V4h8v4M9 8l2 20h10l2-20M14 12v12M18 12v12',filler:'M5 4h22v24H5zM5 4h5v24H5zM22 4h5v24h-5z',plinth:'M5 4h22v24H5zM5 23h22v5H5z',material:'M5 5h22v22H5zM10 5q-5 10 2 22M17 5q8 11 0 22M24 5q-6 10 0 22',size:'M4 10h24v12H4zM9 10v5M14 10v7M19 10v5M24 10v7'};
function icon(k){k=({kitchenFurniture:'cabinet',removeEquipment:'delete',removeFront:'delete',removePartition:'delete',copyEquipment:'copy',partitionSize:'size',shelfSettings:'shelf',frontVisibility:'front'})[k]||k;return '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="'+(iconPaths[k]||iconPaths.size)+'"/></svg>'}
const tools={room:[['wall','Ściana'],['door','Drzwi'],['window','Okno'],['furniture','Dodaj mebel'],['kitchenFurniture','Dodaj mebel kuchenny'],['move','Przesuń'],['rotate','Obróć'],['copy','Powiel'],['delete','Usuń']],furniture:[['cabinet','Korpus'],['copy','Powiel'],['filler','Blenda'],['plinth','Cokół'],['material','Materiał'],['delete','Usuń']],cabinet:[['shelf','Półka'],['divider','Przegroda'],['drawers','Szuflady'],['rail','Drążek'],['front','Front'],['split','Podział'],['clear','Opróżnij'],['material','Materiał']]};
function removablePartition(n){return !!(n?.axis&&[n.a,n.b].every(x=>!x.axis&&x.kind==='empty'&&!FrontUI.config(x)))}
function cabinetTools(){
 if(CornerUI.has(C())||hasBaskets(C())||C()?.cabinetConfig?.purpose==='hood')return [['frontVisibility',showFronts?'Pokaż wnętrze':'Pokaż fronty'],['material','Materiał']];
 const n=getNode(selected),front=frontAncestors(C(),selected).find(x=>FrontUI.config(x)),f=['front',front?'Edytuj front':'Front'];let free=false;visit(C().tree,x=>{if(!x.axis&&x.kind==='empty'&&x.id!==selected)free=true});
 if(selectionType==='front')return [['front','Edytuj front'],['frontVisibility','Pokaż wnętrze'],['removeFront','Usuń front']];
 if(n?.axis)return [['partitionSize','Położenie'],...(n.axis==='y'?[['shelfSettings','Rodzaj półki']]:[]),...(removablePartition(n)?[['removePartition',n.axis==='y'?'Usuń półkę':'Usuń przegrodę']]:[]),f];
 if(n?.kind==='drawers')return [['drawers','Edytuj szuflady'],...(free?[['copyEquipment','Powiel szuflady']]:[]),f,['removeEquipment','Usuń szuflady']];
 if(n?.kind==='rail')return [...(free&&!applianceCabinet(C())?[['copyEquipment','Powiel drążek']]:[]),f,['removeEquipment','Usuń drążek']];
 return [['shelf','Półka'],['divider','Przegroda'],['drawers','Szuflady'],...(!applianceCabinet(C())?[['rail','Drążek']]:[]),f,['split','Podział']];
}
function field(label,key,val,min=1,max=10000){return '<label class="field">'+t(label)+' [mm]<input type="number" min="'+min+'" max="'+max+'" step="1" data-field="'+key+'" value="'+val+'"></label>'}
function render(){normalize();if(level==='furniture'&&isKitchen(F())){level='room';view='plan';roomSide=Object.keys(wallRotation).find(k=>wallRotation[k]===((F().rotation+90*((selectedExtra()||C())?.arm||0))%360+360)%360)||'bottom';}if(level!=='room'||view!=='plan')roomSide=null;
PreviewMotion.sync();
$('#projectName').textContent=project.name;$('#levels').innerHTML=['room','furniture','cabinet'].map((l,i)=>isKitchen(F())&&l==='furniture'?'':'<button data-level="'+l+'" class="'+(level===l?'active':'')+'" '+(i===1&&!F()||i===2&&(!C()||extraSelected)?'disabled':'')+'>'+['⌂','▤','▥'][i]+' &nbsp;'+t(l==='cabinet'&&isKitchen(F())?'Szafka':labels[l])+(i===1&&F()?' · '+esc(F().name):i===2&&C()?(isKitchen(F())?'':' '+(ci+1)):'')+'</button>').filter(Boolean).join('<span class="sep">/</span>');
$('#views').innerHTML=(level!=='room'?'<button data-level="room">Rzut z góry</button>':'')+Object.entries(labels).slice(3).map(([v,n])=>'<button data-view="'+v+'" class="'+(view===v?'active':'')+'">'+t(n)+'</button>').join('');
$('#panelLabel').textContent=t(labels[level]).toUpperCase();$('#panelTitle').textContent=t(level==='room'?'Plan pomieszczenia':level==='furniture'?'Budowa mebla':'Wyposażenie');$('#panelHint').textContent=level==='room'?'Dodaj element lub zaznacz mebel. Dwuklik otwiera edycję.':level==='furniture'?'Przeciągnij element wzdłuż ściany. Dwuklik otwiera wnętrze.':'Zaznacz wolną przestrzeń, a następnie wybierz element.';
const hasAppliance=level==='cabinet'&&applianceCabinet(C()),n=level==='cabinet'?getNode(selected):null;
if(level==='cabinet'){const title=CornerUI.has(C())?CornerUI.names[C().cabinetConfig.purpose]:selectionType==='front'?'Front':n?.axis?(n.axis==='y'?'Półka':'Przegroda'):n?.kind==='drawers'?'Szuflady':n?.kind==='rail'?'Drążek':'Wyposażenie';$('#panelTitle').textContent=title;$('#panelHint').textContent=mode==='copyEquipment'?'Kliknij puste pole docelowe lub Anuluj.':n?.axis?'Przeciągnij krawędź lub wpisz położenie.'+(!removablePartition(n)?' Aby usunąć podział, opróżnij oba pola.':''):selectionType==='front'?'Edytuj front lub pokaż wnętrze.':n?.kind==='empty'?'Wybierz, co dodać do zaznaczonego pola.':'Wybierz działanie dla zaznaczonego elementu.'}
$('#panelHint').classList[hasAppliance?'add':'remove']('appliance-warning');if(hasAppliance)$('#panelHint').textContent+=' Sprawdź, czy nie koliduje z urządzeniem lub instalacją.';
if(level==='cabinet'&&C()){const g=CabinetUI.resolveConstruction(C(),project.board),w=g.warnings.filter(w=>!['legacy','wall','back','board','appliance'].includes(w.id));for(const message of equipmentProblems(C()))w.push({message});if(w.length){$('#panelHint').classList.add('appliance-warning');$('#panelHint').textContent+=' '+w[0].message+' Sprawdź Montaż.'}}
if(level==='furniture'&&F()&&furnitureLayout(F()).notes.length){$('#panelHint').classList.add('appliance-warning');$('#panelHint').textContent=furnitureLayout(F()).notes.join(' · ')}
if(level==='cabinet'&&CornerUI.has(C())&&!equipmentProblems(C()).length)$('#panelHint').textContent='Zmień ramiona i półki w ustawieniach korpusu.';
const tileList=wallEditing()?(wallSelection()? [['kitchenFurniture','Dodaj mebel kuchenny'],['cabinet','Korpus dolny +'],['upperCabinet','Korpus górny +'],['addExtra','AGD / wnęka +'],['addFiller','Blenda +'],['copy','Powiel'],['delete','Usuń']]:[['kitchenFurniture','Dodaj mebel kuchenny'],['cabinet','Korpus dolny +'],['upperCabinet','Korpus górny +']]):level==='furniture'?furnitureTools():level==='cabinet'?(mode==='copyEquipment'?[['cancelCopy','Anuluj']]:cabinetTools()):tools[level].filter(([key])=>!isKitchen(F())||!['rotate','move','copy','delete'].includes(key));
$('#tools').innerHTML=tileList.map(([k,label])=>'<button class="tile '+(mode===k?'active':'')+'" data-tool="'+k+'">'+icon(k)+esc(t(label))+'</button>').join('');
const openingButton=$('#openingButton');
openingButton.hidden=!(view==='iso'&&level==='cabinet'&&C()&&(frontGroups(C()).some(g=>g.cfg.type!=='slide')||kitFaces(C()).some(f=>f.action!=='fixed')));
openingButton.textContent=PreviewMotion.opening()?'Zamknij':'Otwórz fronty';
const frontToggle=$('#frontVisibility');frontToggle.hidden=level==='room'&&!wallEditing()||level==='cabinet'&&selectionType==='front'||!activeCabs().some(c=>frontGroups(c).length||kitFaces(c).length)&&!(level==='furniture'&&F()&&layoutConfig(F()).extras.some(e=>e.integrated));frontToggle.textContent=showFronts?'Pokaż wnętrze':'Pokaż fronty';$('#draftStatus').textContent=draftStatus;

let p='';if(level==='room'&&!wallEditing()){p='<section class="section"><h3>Wymiary pomieszczenia</h3><div class="fields">'+field('Szerokość','room.w',project.room.w,800,20000)+field('Długość','room.h',project.room.h,800,20000)+'</div></section>';if(F())p+='<section class="section"><h3>'+esc(isKitchen(F())?'Szafka':F().name)+'</h3><button class="primary" data-act="editFurniture">'+(isKitchen(F())?'Edytuj szafkę':'Edytuj mebel')+'</button></section>'}else if((level==='furniture'||wallSelection())&&F()){const c=selectedSlot()?C():null,e=selectedSlot()?selectedExtra():null,l=layoutConfig(F());if(e){p='<section class="section"><h3>'+extraTypes[e.type][0]+'</h3><div class="fields">'+field('Szerokość','extra.w',e.w,e.type==='filler'?10:100,e.type==='filler'?300:3000)+(e.type!=='filler'?field('Wysokość','extra.h',e.h,100,4000)+field('Głębokość','extra.d',e.d,100,1500):'')+'</div>'+(e.type==='dishwasher'?'<div class="drawer-brand"><button data-act="dish45">45 cm</button><button data-act="dish60">60 cm</button></div><button data-act="integrate">'+(e.integrated?'✓ ':'')+'Front meblowy</button>'+(e.integrated?field('Wys. frontu','extra.panelHeight',extraPanel(e)?.h||714,50,Math.max(50,e.h-2*project.gap)):'')+'<small>Sprawdź szablon i ruch frontu przy cokole.</small>':'')+(e.type==='gap'&&e.row==='lower'?'<button data-act="toggleCover">'+(e.cover?'✓ ':'')+'Blat nad wnęką</button>':'')+(e.type==='filler'&&e.row==='lower'?'<button data-act="fitFiller">Dopasuj do ściany</button>':'')+'<p class="subtle">'+(e.type==='filler'?'Wysokość dopasowana do sąsiedniego elementu. Mocuj od wnętrza do dodatkowej listwy lub kątowników; sprawdź dostęp i długość wkrętów.':(e.type==='gap'?'Wnęka bez formatek korpusu.':'Wymiary, wentylację i front sprawdź wg urządzenia.'))+'</p></section>'}else if(c)p='<section class="section"><h3>'+ (cabRow(c)==='upper'?'Szafka górna':'Szafka dolna')+'</h3><div class="fields">'+field('Szerokość','cab.w',c.w,c.cabinetConfig?.purpose==='cargo'?150:200,3000)+field('Wysokość','cab.h',c.h,200,4000)+field('Głębokość','cab.d',c.d,150,1500)+'</div><button class="primary" data-act="editCabinet">Edytuj wnętrze</button><button data-act="editConstruction">Ustawienia korpusu</button></section>';if(!wallEditing()&&furnitureLayout(F()).items.some(a=>a.row==='upper'))p+='<section class="section"><h3>Górny rząd</h3><div class="fields">'+field('Od podłogi',kitchenArm?'layout.upperHeightB':'layout.upperHeight',kitchenArm?l.upperHeightB:l.upperHeight,0,5000)+field('Od lewej',kitchenArm?'layout.upperOffsetB':'layout.upperOffset',kitchenArm?l.upperOffsetB:l.upperOffset,0,10000)+'</div></section>';if(!wallEditing())p+=kitchenPrefs(F())}
if(level==='cabinet'&&C())p+='<section class="section"><button data-act="editConstruction">Ustawienia korpusu</button></section>';if(level==='cabinet'&&C()?.reference==='gtv18-v1')p+='<button data-act="leaveReference">Przejdź do zwykłego projektu</button>';
 if(view==='iso'&&level==='cabinet'&&C()){
   const finish=(title,key,value)=>'<h3>'+title+'</h3><div class="finishes">'+Object.entries(palette).map(([name,color],i)=>
     '<button data-act="'+key+'-'+i+'" aria-pressed="'+(value===name)+'" style="--decor:'+color+'">'+name+'</button>').join('')+'</div>';
   p+='<section class="section">'+finish('Korpus','finish',C().material)+
     (C().material==='Dąb naturalny'?'<button data-act="bodyGrain">Obróć słoje korpusu ↻</button>':'')+
     finish('Fronty','faceColor',frontFinish(C()))+
     (frontFinish(C())==='Dąb naturalny'?'<button data-act="grain">Słoje frontów '+(C().grain==='horizontal'?'↔':'↕')+'</button>':'')+
     (!C().reference?'<button data-act="bandAll">'+(C().allEdges?'✓ ':'')+'Oklej wszystkie krawędzie</button>':'')+'</section>';
 }
 if(view==='iso')p='<section class="section"><button title="Pokaż lub ukryj czerwone krawędzie bez okleiny" data-act="raw" aria-pressed="'+showRaw+'">'+(showRaw?'🔴':'○')+' Bez okleiny</button></section>'+p;
 if((level==='furniture'||level==='room')&&F()&&(isKitchen(F())||kitchenArm)){
 if(level==='room'&&view==='plan'&&!roomSide)p='<section class="section"><h3>Wybieraj na rzucie</h3><div class="choices">'+[['all','Wszystkie'],['lower','Dolne i słupki'],['upper','Wiszące']].map(([key,title])=>'<button data-act="layer-'+key+'" aria-pressed="'+(planLayer===key)+'">'+title+'</button>').join('')+'</div></section>'+p;
 const a=level==='furniture'&&activeElevation(F()).items.find(x=>x.id===selectedSlot());
 p=(view==='plan'&&level==='furniture'?armControls(F()):'')+(a?'<section class="section">'+field('Pozycja na ścianie '+(a.arm?'B':'A'),'wallX',a.x,0,100000)+'</section>':'')+p;
}
 if(wallEditing()){$('#panelTitle').textContent='Edycja ściany · '+roomSides[roomSide];$('#panelHint').textContent=wallSelection()?'Zmień wymiary, przeciągnij szafkę albo otwórz jej wnętrze.':'Dodaj szafkę do wybranej ściany.';}
 if(level==='room'&&view==='plan'&&F()&&isKitchen(F())&&(!roomSide||wallSelection()))p+='<section class="section"><h3>Przenieś wybrany moduł</h3><div class="choices">'+Object.entries(roomSides).map(([side,name])=>'<button data-act="place-'+side+'">'+name+'</button>').join('')+'</div></section>';
 $('#properties').innerHTML=p;$('#advancedContent').hidden=!advanced;$('#advancedContent').innerHTML='<div class="section fields">'+field('Płyta','board',project.board,12,40)+field('Szczelina','gap',project.gap,1,10)+(level==='furniture'&&F()?field('Grubość blatu','layout.topThickness',layoutConfig(F()).topThickness,12,80)+field('Wysuw blatu','layout.overhang',layoutConfig(F()).overhang,0,100):'')+ (C()&&!extraSelected?'<label class="field wide">Materiał<select data-field="material">'+['Dąb naturalny','Biały','Krem','Grafit'].map(m=>'<option '+(C().material===m?'selected':'')+'>'+m+'</option>').join('')+'</select></label>':'')+(level==='cabinet'&&C()?'<button style="grid-column:span 2" data-act="toggleMounts">'+(showMounts?'Ukryj mocowania 3D':'Pokaż mocowania 3D')+'</button>':'')+'<div class="subtle" style="grid-column:span 2">Dobór okuć: automatyczny (planowany)</div></div>';$('#advanced').innerHTML='⚙ &nbsp; '+t('Zaawansowane')+' <span>'+(advanced?'⌃':'⌄')+'</span>';
$('#stageLabel').textContent=level==='room'?'RZUT Z GÓRY':level==='furniture'?'ŚCIANA '+(kitchenArm?'B':'A')+' · '+(F()?.name||''): 'EDYTOR PRZESTRZENI · KORPUS '+(ci+1);$('#hint').textContent=mode==='wall'?'Kliknij początek i koniec ściany. Esc anuluje.':mode==='door'||mode==='window'?'Kliknij przy krawędzi pomieszczenia.':level==='cabinet'?'Kliknij pole, dodaj moduł • przeciągnij krawędź podziału':level==='room'?'Przeciągnij mebel • dwuklik, aby edytować': 'Przeciągnij szafkę • dwuklik otwiera wnętrze';$('#zoomLevel').textContent=Math.round(zoom*100)+'%';$('#selection').textContent=level==='cabinet'?(selectionType==='front'?'Front':getNode(selected)?.axis?(getNode(selected).axis==='y'?'Półka':'Przegroda'):'Pole '+(getNode(selected)?.kind==='drawers'?'szuflad':getNode(selected)?.kind==='rail'?'drążka':'wnętrza')):F()?.name||'';document.querySelector('[data-act=undo]').disabled=!undoStack.length;document.querySelector('[data-act=redo]').disabled=!redoStack.length;
const isDoc=!['plan','iso'].includes(view);$('#doc').hidden=!isDoc;canvas.hidden=isDoc;$('#hint').hidden=isDoc;$('#stageLabel').hidden=isDoc;if(view!=='iso')Studio3D.hide();roomControls();if(isDoc)renderDoc();else draw();
}
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function notify(s){$('#toast').textContent=s;$('#toast').style.opacity=1;clearTimeout(notify.timer);notify.timer=setTimeout(()=>$('#toast').style.opacity=0,2100);$('#status').textContent=s}
function modal(title,body,fn){$('#modal').classList.remove('drawer-mode');$('#modalBody').oninput=null;$('#modalBody').onchange=null;$('#modalBody').onkeydown=null;$('#modalTitle').textContent=title;$('#modalBody').innerHTML=body;$('#modal').hidden=false;$('#modalBody').onclick=e=>{const b=e.target.closest('button[data-choice]');if(b){const value=b.dataset.choice;let vals={};$('#modalBody').querySelectorAll('input,select').forEach(x=>vals[x.name]=x.type==='number'?Number(x.value):x.value);if(fn(value,vals)!==false)closeModal()}}}
function closeModal(){$('#modal').hidden=true;$('#modalBody').oninput=null;$('#modal').classList.remove('drawer-mode');$('#modalBody').onchange=null;$('#modalBody').onkeydown=null;}
function input(name,label,value,min=1,max=10000){return '<label class="field">'+label+'<input name="'+name+'" type="number" min="'+min+'" max="'+max+'" value="'+value+'"></label>'}
function formModal(title,fields,fn){modal(title,'<div class="fields">'+fields+'</div><div class="actions"><button data-choice="cancel">Anuluj</button><button class="primary" data-choice="ok">Zatwierdź</button></div>',(v,vals)=>{if(v==='ok')return fn(vals)})}
function replaceNode(id,replacement){function rr(n){if(n.id===id)return replacement;if(n.axis){n.a=rr(n.a);n.b=rr(n.b)}return n}C().tree=rr(C().tree)}
function addSplit(axis,count=2){const n=getNode(selected);if(!n||n.axis||n.kind!=='empty')return notify('Najpierw wybierz puste pole. Wyposażenie nie zostało zmienione.');
 const cell=drawerContext(C(),n.id),span=axis==='x'?cell?.w:cell?.h;if(!span||span<(count-1)*cabBoard(C())+count*2)return notify('Za mało miejsca na płyty o tej grubości.');
 const path=frontAncestors(C(),n.id),supports={};if(axis==='x')for(let i=0;i<path.length-1;i++){const a=path[i];if(a.axis==='y')supports[path[i+1]===a.a?'bottom':'top']=a}
 const promote=Object.values(supports).filter(a=>CabinetUI.shelfSettings(a).kind==='adjustable');
 commit(()=>{for(const a of promote)a.shelfConfig={version:1,kind:'fixed',front:CabinetUI.shelfSettings(a).front};const thickness=cabBoard(C()),clear=(span-(count-1)*thickness)/count;
 function build(k){if(k===1)return leaf();const p=split(axis,leaf(),build(k-1),(clear+thickness/2)/(clear*k+thickness*(k-1)));if(axis==='y')p.shelfConfig={version:1,kind:'adjustable',front:20};return p}const tree=build(count);if(n.frontConfig)tree.frontConfig=clone(n.frontConfig);else if(n.front)tree.front=n.front;replaceNode(n.id,tree);selected=first(tree).id;selectionType='cell'});if(promote.length)notify('Półka pod przegrodą została zamocowana na stałe.')}
function shelfEditor(){const n=getNode(selected);if(n?.axis!=='y')return;const cfg=CabinetUI.shelfSettings(n);
 const art=(fixed)=>'<svg viewBox="0 0 120 64" width="100%" aria-hidden="true"><path d="M12 5H25V59H12ZM95 5H108V59H95Z" fill="#d2b798"/><rect x="'+(fixed?25:27)+'" y="29" width="'+(fixed?70:66)+'" height="9" fill="#e1ceb2" stroke="#a99373"/>'+(fixed?'<path d="M12 33H40M80 33H108" stroke="#536970" stroke-width="4"/>':'<path d="M23 39H34M86 39H97" stroke="#536970" stroke-width="4"/>')+'</svg>';
 const g=CabinetUI.resolveConstruction(C(),project.board),p=g.interior.find(p=>p.nodeId===n.id),supportsDivider=g.interior.some(q=>q.axis==='x'&&q.supports.includes(p?.id));
 modal('Rodzaj półki','<div class="drawer-cards cabinet-cards"><button class="drawer-card" data-choice="adjustable" '+(supportsDivider?'disabled':'')+' aria-pressed="'+(cfg.kind==='adjustable')+'">'+art(false)+'<span>Wyjmowana</span></button><button class="drawer-card" data-choice="fixed" aria-pressed="'+(cfg.kind==='fixed')+'">'+art(true)+'<span>Na stałe</span></button></div><details><summary>Zaawansowane</summary>'+input('front','Cofnięcie od przodu',cfg.front,0,200)+'</details>'+(supportsDivider?'<p class="subtle">Ta półka podpiera przegrodę, dlatego musi być stała.</p>':''),(kind,v)=>{if(!['adjustable','fixed'].includes(kind)||kind==='adjustable'&&supportsDivider)return;commit(()=>n.shelfConfig={version:1,kind,front:clamp(Number.isFinite(v.front)?v.front:cfg.front,0,200)})})
}
function addEquipment(kind,count=3){const n=getNode(selected);if(!n||n.axis||n.kind!=='empty')return notify('Najpierw wybierz puste pole.');commit(()=>{n.kind=kind;n.count=count;if(kind!=='drawers'){delete n.drawerConfig;delete n.system}})}
function deleteEquipment(){const n=getNode(selected);if(!n||n.axis||n.kind==='empty')return;const label=n.kind==='drawers'?'szuflady':'drążek';modal('Usunąć '+label+'?','<div class="notice">Fronty i podziały pozostaną bez zmian.</div><div class="actions"><button data-choice="cancel">Anuluj</button><button class="primary" data-choice="ok">Usuń</button></div>',v=>{if(v==='ok')commit(()=>{n.kind='empty';delete n.drawerConfig;delete n.system;n.count=3;selectionType='cell'})})}
function deleteFront(){const n=frontAncestors(C(),selected).find(x=>FrontUI.config(x));if(!n)return;modal('Usunąć front?','<div class="notice">Wyposażenie wewnątrz pozostanie bez zmian.</div><div class="actions"><button data-choice="cancel">Anuluj</button><button class="primary" data-choice="ok">Usuń</button></div>',v=>{if(v==='ok')commit(()=>{delete n.frontConfig;n.front=null;selected=first(n).id;selectionType='cell'})})}
function deletePartition(){const n=getNode(selected);if(!removablePartition(n))return notify('Najpierw opróżnij oba sąsiednie pola i usuń ich oddzielne fronty.');commit(()=>{const merged=leaf();if(n.frontConfig)merged.frontConfig=clone(n.frontConfig);else if(n.front)merged.front=n.front;replaceNode(n.id,merged);selected=merged.id;selectionType='cell'})}
function copyEquipmentTo(id){const n=getNode(id),source=getNode(copySource);if(!source||!n||n.axis||n.kind!=='empty'||id===copySource)return notify('Wybierz inne, puste pole.');if(source.kind==='rail'&&applianceCabinet(C()))return notify('Drążek nie jest dostępny dla tego korpusu.');let cfg;if(source.kind==='drawers'){cfg=clone(DrawerUI.config(source));if(frontAncestors(C(),id).some(x=>FrontUI.config(x)))cfg=DrawerUI.config({...source,drawerConfig:{...cfg,fit:'internal'}});const cell=drawerContext(C(),id);if(!cell||DrawerUI.layout(cfg,cell).problems.length)return notify('Szuflady nie mieszczą się w tym polu.');}commit(()=>{n.kind=source.kind;n.count=source.count;if(cfg){n.drawerConfig=cfg;n.count=cfg.rows.length}selected=id;selectionType='cell';mode=null;copySource=null});notify('Powielono wyposażenie')}
function applianceCabinet(c){return ['sink','hob','oven','fridge','hood','microwave','cargo','stack'].includes(CabinetUI.config(c)?.purpose)}
let showRaw=true;
function hasBaskets(c){return c.cabinetConfig?.purpose==='corner'&&['swing','slide'].includes(c.cabinetConfig.baskets)}
function cornerModel(c){return CornerUI.model(c,cabBoard(c),project.gap)}
function kitFaces(c){return CabinetUI.kitchen(c,project.board,project.gap).faces}
function frontFinish(c){return Object.hasOwn(palette,c.frontMaterial)?c.frontMaterial:c.material}
function extraPanel(c){
 const g=project.gap,t=project.board;
 if(c.type==='filler')return {name:'Blenda',x:0,z:0,w:c.w,h:c.h,d:t};
 if(c.type==='dishwasher'&&c.integrated&&c.w>2*g&&c.h>100+2*g){
   const h=Math.min(c.h-2*g,Number.isFinite(c.panelHeight)?c.panelHeight:c.h-100-2*g);
   return {name:'Front zmywarki',x:g,z:c.h-h-g,w:c.w-2*g,h,d:t};
 }
}
function cabBoard(c){return CabinetUI.board(c,project.board)}
function addWallCabinet(c,extra=false){
 const side=roomSide,span=['top','bottom'].includes(side)?project.room.w:project.room.h,vertical=['left','right'].includes(side);
 const z=wallSelection()?layoutConfig(F())[kitchenArm?'upperHeightB':'upperHeight']:1400;
 const f={id:uid(),name:'Kuchnia',x:0,y:0,rotation:wallRotation[side],cabinets:extra?[]:[c]};
 setLayout(f,{worktop:true,continuousPlinth:true,upperHeight:z,extras:extra?[c]:[]});
 const a=furnitureLayout(f).items[0],box=roomBox(f,a);
 const reverse=side==='bottom'||side==='left';
 const candidates=[reverse?span-c.w:0,...project.furniture.flatMap(g=>furnitureLayout(g).items.filter(b=>b.z<a.top&&b.top>a.z).map(b=>{const q=roomBox(g,b);return reverse?q[vertical?1:0]-c.w:q[vertical?3:2]}))].sort((a,b)=>reverse?b-a:a-b);
 for(const start of candidates){
  if(start<0||start+c.w>span)continue;
  const target=wallTarget(side,c.w,c.d,start+c.w/2);if(!target)continue;
  f.x=target[0]-box[0];f.y=target[1]-box[1];
  if(!roomConflict(f,furnitureLayout(f),c.id)){
   // Extend a compatible straight run without changing its existing world coordinates.
   for(const g of project.furniture){
    if(g.rotation!==f.rotation||!isKitchen(g))continue;
    const gl=furnitureLayout(g),gPrefs=layoutConfig(g);
    if(gl.arms[1].items.length||!gl.items.length||gPrefs.upperHeight!==layoutConfig(f).upperHeight)continue;
    const anchor=rotatePlan(g,0,0),gx=g.x+anchor[0],gy=g.y+anchor[1];
    const along=side==='bottom'?target[0]-gx:side==='top'?gx-target[0]-c.w:side==='left'?target[1]-gy:gy-target[1]-c.w;
    const rear=side==='bottom'?gy+gl.depth:side==='top'?gy-gl.depth:side==='left'?gx-gl.depth:gx+gl.depth;
    if(along<0||Math.abs(rear-({bottom:project.room.h,top:0,left:0,right:project.room.w}[side]))>.01||furnitureLayout(f).depth>gl.depth)continue;
    // Keep auto-spacing frozen for existing elements; new modules are placed exactly at the free spot.
    for(const e of slotEntries(g))e.c.wallX=gl.items.find(b=>b.id===e.id).x-(e.c.planOffset||0);
    c.wallX=along;
    if(extra)setLayout(g,{extras:[...gPrefs.extras,c],order:[...slotEntries(g).filter(e=>e.id!==c.id).map(e=>e.id),c.id]});
    else{g.cabinets.push(c);setLayout(g,{order:[...slotEntries(g).filter(e=>e.id!==c.id).map(e=>e.id),c.id]});}
    setLayout(g,{fixedDepthA:gl.depth});
    const newAnchor=rotatePlan(g,0,0);g.x=gx-newAnchor[0];g.y=gy-newAnchor[1];
    fi=project.furniture.indexOf(g);ci=extra?0:g.cabinets.indexOf(c);kitchenArm=0;extraSelected=extra?c.id:null;return true;
   }
   project.furniture.push(f);fi=project.furniture.length-1;ci=0;kitchenArm=0;extraSelected=extra?c.id:null;return true;
  }
 }
 return false;
}
function cabinetEditor(existing=null,newProject=false,initialLocation='counter'){
 modal(existing?'Edytuj korpus':'Dodaj korpus','',()=>false);$('#modal').classList.add('drawer-mode');CabinetUI.mount($('#modalBody'),existing,project.board,{gap:project.gap,apply:cfg=>{const ok=commit(()=>{const apply=c=>{if(existing&&cfg.material!==c.material)c.frontMaterial=frontFinish(c);c.w=cfg.w;c.h=cfg.h;c.d=cfg.d;if(hasBaskets(cfg)&&c.tree.axis)c.tree=leaf();if((!existing||hasBaskets(c))&&cfg.cabinetConfig.purpose==='corner'&&!hasBaskets(cfg)){c.tree=split('y',leaf(),leaf());c.tree.shelfConfig={version:1,kind:'adjustable',front:10}}if(cfg.material==='Biały'&&c.material!=='Biały'&&!c.frontMaterial)c.frontMaterial=c.material;
c.material=cfg.material;c.cabinetConfig=cfg.cabinetConfig;c.plinth=cfg.cabinetConfig.support==='plinth'?cfg.cabinetConfig.leg:0;return c};if(newProject){roomSide=null;kitchenArm=0;project=sample();project.name=newProject==='kitchen'?'Nowa kuchnia':'Nowy mebel';project.furniture[0].name=newProject==='kitchen'?'Kuchnia':'Mebel';project.furniture[0].cabinets=[apply(newCab())];if(newProject==='kitchen')setLayout(project.furniture[0],{worktop:true,continuousPlinth:true});fi=0;ci=0;}else if(existing){apply(existing)}else if(wallEditing()){if(!addWallCabinet(apply(newCab()))){notify('Brak miejsca na wybranej ścianie.');return false}}else{const f=F(),items=slotEntries(f),old=items.find(a=>a.id===selectedSlot()),c=apply(newCab());if(kitchenArm)c.arm=1;f.cabinets.push(c);ci=f.cabinets.length-1;if(f.layout?.order?.length){const order=items.map(a=>a.id);let at=old?.row===cabRow(c)&&old.arm===kitchenArm?order.indexOf(old.id)+1:order.length;if(old?.c.type==='filler'&&old===items.filter(a=>a.row===cabRow(c)&&a.arm===kitchenArm).at(-1))at=items.indexOf(old);order.splice(at,0,c.id);setLayout(f,{order})}}extraSelected=null;if(cfg.cabinetConfig.kit)showFronts=true;if(!existing&&(newProject||!wallEditing())){level=newProject==='kitchen'?'furniture':'cabinet';view='plan';zoom=1;selected=null;selectionType='cell';wallStart=null}mode=null;copySource=null});if(!ok)return;closeModal();notify('Zapisano korpus · dane demonstracyjne')},cancel:closeModal,initialLocation,addDishwasher:!existing?width=>{commit(()=>{
 if(newProject){roomSide=null;kitchenArm=0;project=sample();project.name='Nowa kuchnia';fi=ci=0;F().name='Kuchnia';F().cabinets=[];setLayout(F(),{worktop:true});level='furniture';view='plan';extraSelected=null}
 if(wallEditing()&&!newProject){if(!addWallCabinet({id:uid(),type:'dishwasher',row:'lower',w:width,h:820,d:510,integrated:true},true)){notify('Brak miejsca na wybranej ścianie.');return false}}else{insertExtra('dishwasher','lower');selectedExtra().w=width}showFronts=true;
 });closeModal()}:null})}
function drawerContext(c,id){const f=project.furniture.find(f=>f.cabinets.includes(c)),peers=f?furnitureLayout(f).items.filter(a=>a.row===cabRow(c)&&a.arm===(c.arm||0)):[],i=peers.findIndex(a=>a.c.id===c.id),a=peers[i],overlaps=n=>!!(a&&n&&!n.extra&&a.z<n.top&&n.z<a.top&&(Math.abs(a.x+a.c.w-n.x)<.01||Math.abs(n.x+n.c.w-a.x)<.01));const cell=DrawerUI.cell(c,id,cabBoard(c),project.gap,{left:overlaps(peers[i-1]),right:overlaps(peers[i+1])});
 if(!cell)return null;
 const rear=CabinetUI.geometry(c,project.board)?.find(p=>p.name.startsWith('Plecy'));
 const behind=frontAncestors(c,id).some(n=>FrontUI.config(n)?.fit==='inset')?cell.board:0;
 return {...cell,depth:rear?.y??c.d,behind};
}
function drawerGeometry(c,n){const cell=drawerContext(c,n.id);return cell?DrawerUI.layout(DrawerUI.config(n),cell):null}
function frontAncestors(c,id){let result=[];function walk(n,path){if(n.id===id){result=[...path,n];return true}return n.axis&&(walk(n.a,[...path,n])||walk(n.b,[...path,n]))}walk(c.tree,[]);return result}
function frontContext(c,id){
 const cell=drawerContext(c,id);if(!cell)return null;
 const geometry=CabinetUI.resolveConstruction(c,project.board),panels=geometry.interior;
 const top=(x,side)=>{
   const divider=panels.find(p=>p.axis==='x'&&Math.abs((side==='l'?p.x+p.w:p.x)-x)<.01&&c.h-p.z-p.h<=cell.y+.01&&c.h-p.z>=cell.y+cell.h-.01);
   const p=divider||geometry.shell.find(p=>p.id.endsWith(side==='l'?'/left':'/right'));
   return p?c.h-p.z-p.h:cell.board;
 };
 return {...cell,panels,wall:CabinetUI.config(c)?.location==='wall',partial:c.tree.id!==id,cabHeight:c.h,sideTop:{l:top(cell.x,'l'),r:top(cell.x+cell.w,'r')}};
}
function frontGroups(c){const out=[];function walk(n){const cfg=FrontUI.config(n);if(cfg){const cell=frontContext(c,n.id);if(cell)out.push({n,cfg,l:FrontUI.layout(cfg,cell)});return}if(n.axis){walk(n.a);walk(n.b)}}walk(c.tree);return out}
function frontEditor(){const c=C(),path=frontAncestors(c,selected);if(!path.length)return;const existing=path.find(n=>FrontUI.config(n)),start=existing||path.at(-1),ordered=[start];if(!existing)for(const n of path.slice(0,-1).reverse())if(!ordered.includes(n))ordered.push(n);
const scopes=ordered.map(n=>{let descendants=0,drawers=0;visit(n,x=>{if(x!==n&&FrontUI.config(x))descendants++;if(x.kind==='drawers'&&DrawerUI.config(x).fit!=='internal')drawers++});return {id:n.id,cell:frontContext(c,n.id),config:FrontUI.config(n),label:n===c.tree?'Cały korpus':n.axis?'Zespół pól':'Zaznaczone pole',warning:[descendants?'Zatwierdzenie zastąpi '+descendants+' istniejących grup frontów w tym zakresie.':'',drawers?'Szuflady zostaną umieszczone za drzwiami.':''].filter(Boolean).join(' ')}});
modal(existing?'Edytuj drzwiczki':'Dodaj drzwiczki','',()=>false);$('#modal').classList.add('drawer-mode');FrontUI.mount($('#modalBody'),FrontUI.config(start)||FrontUI.normalize({}),scopes,{apply:(cfg,id)=>{commit(()=>{const n=getNode(id);visit(n,x=>{delete x.frontConfig;x.front=null;if(x.kind==='drawers'){const d=DrawerUI.config(x);x.drawerConfig=DrawerUI.config({...x,drawerConfig:{...d,fit:'internal'}});x.count=x.drawerConfig.rows.length}});n.frontConfig=cfg;if(c.reference==='gtv18-v1')delete c.reference;showFronts=true;if(selectionType==='front')selected=n.id});closeModal();notify('Zapisano drzwiczki · dane demonstracyjne')},remove:id=>{if(FrontUI.config(getNode(id)))commit(()=>{const n=getNode(id);delete n.frontConfig;n.front=null;selected=first(n).id;selectionType='cell'});closeModal()},cancel:closeModal})}
function drawerEditor(){const n=getNode(selected);if(!n||n.axis||!['empty','drawers'].includes(n.kind))return notify('Wybierz puste pole lub istniejące szuflady.');const cell=drawerContext(C(),n.id);if(!cell)return notify('Nie udało się wyznaczyć pola szuflad.');const covered=frontAncestors(C(),n.id).some(x=>FrontUI.config(x));modal(n.kind==='drawers'?'Edytuj szuflady':'Dodaj szuflady','',()=>false);$('#modal').classList.add('drawer-mode');DrawerUI.mount($('#modalBody'),covered?DrawerUI.config({...n,drawerConfig:{...DrawerUI.config(n),fit:'internal'}}):DrawerUI.config(n),cell,{lockedFit:covered,apply:cfg=>{commit(()=>{n.kind='drawers';selectionType='cell';n.drawerConfig=cfg;n.count=cfg.rows.length;delete n.system;if(cfg.fit!=='internal'){n.front=null;delete n.frontConfig}});closeModal();notify('Zapisano szuflady · dane demonstracyjne')},cancel:closeModal})}

function cabRow(c){return CabinetUI.config(c)?.location==='wall'?'upper':'lower'}

function layoutConfig(f){return {version:1,upperHeight:1400,upperOffset:0,upperHeightB:1400,upperOffsetB:0,worktop:false,continuousPlinth:false,topThickness:38,overhang:25,targetWidth:3000,targetWidthB:3000,extras:[],order:[],...f?.layout}}
function validLayout(f,finite){if(!Array.isArray(f.cabinets)||!f.cabinets.every(c=>c&&validPosition(c)&&(c.arm===undefined||[0,1].includes(c.arm))))return false;if(!f.layout)return true;const l=f.layout;if(!['fixedDepthA','fixedDepthB'].every(k=>l[k]===undefined||finite(l[k],0,100000)))return false;if((l.spanB!==undefined&&!finite(l.spanB,0,100000))||l.version!==1||!finite(l.upperHeight,0,5000)||!finite(l.upperOffset,0,10000)||(l.upperHeightB!==undefined&&!finite(l.upperHeightB,0,5000))||(l.upperOffsetB!==undefined&&!finite(l.upperOffsetB,0,10000)))return false;
 if(['worktop','continuousPlinth'].some(k=>l[k]!==undefined&&typeof l[k]!=='boolean')||[['topThickness',12,80],['overhang',0,100],['targetWidth',100,20000],['targetWidthB',100,20000]].some(([k,a,b])=>l[k]!==undefined&&!finite(l[k],a,b)))return false;
 const e=l.extras===undefined?[]:l.extras,o=l.order===undefined?[]:l.order;if(!Array.isArray(e)||!Array.isArray(o)||!Array.isArray(f.cabinets))return false;
 if(!e.every(x=>x&&validPosition(x)&&typeof x.id==='string'&&Object.hasOwn(extraTypes,x.type)&&(x.arm===undefined||[0,1].includes(x.arm))&&['lower','upper'].includes(x.row)&&(x.row==='lower'||['gap','filler'].includes(x.type))&&finite(x.w,10,3000)&&finite(x.h,100,4000)&&finite(x.d,100,1500)&&(x.integrated===undefined||typeof x.integrated==='boolean')&&(x.panelHeight===undefined||finite(x.panelHeight,50,4000))&&(x.cover===undefined||typeof x.cover==='boolean')))return false;
 if(!e.length&&!o.length)return true;const ids=[...f.cabinets.map(c=>c?.id),...e.map(x=>x.id)];return ids.every(id=>typeof id==='string')&&new Set(ids).size===ids.length&&new Set(o).size===o.length&&o.every(id=>typeof id==='string'&&ids.includes(id))}
function supportHeight(c){const cfg=CabinetUI.config(c);return cfg?(['legs','plinth'].includes(cfg.support)?cfg.leg:0):(c.plinth||0)}
function slotEntries(f){const l=layoutConfig(f),all=[...f.cabinets.map((c,i)=>({c,i,id:c.id,row:cabRow(c),arm:c.arm||0,extra:false})),...l.extras.map(e=>({c:e,i:e.id,id:e.id,row:e.row,arm:e.arm||0,extra:true}))],byId=new Map(all.map(a=>[a.id,a])),ids=[...new Set([...l.order,...all.map(a=>a.id)])];return ids.map(id=>byId.get(id)).filter(Boolean)}
function selectedExtra(){return F()&&layoutConfig(F()).extras.find(e=>e.id===extraSelected)}
function selectedSlot(){const c=selectedExtra()||C();return c&&(level!=='furniture'||(c.arm||0)===kitchenArm)?c.id:null}
function rowItems(f,row){return slotEntries(f).filter(a=>a.row===row&&a.arm===kitchenArm)}
function setLayout(f,patch){f.layout={...layoutConfig(f),...patch}}
function insertExtra(type,row){if(wallEditing()){const def=extraTypes[type],a=wallSelection()?.a,e={id:uid(),type,row,w:def[1],h:type==='filler'&&a?a.c.h:row==='upper'?720:def[2],d:row==='upper'?320:def[3],integrated:type==='dishwasher',cover:false};if(!addWallCabinet(e,true)){notify('Brak miejsca na wybranej ścianie.');return false}return true}const f=F(),l=layoutConfig(f),def=extraTypes[type],id=uid(),items=slotEntries(f),current=items.find(a=>a.id===selectedSlot()),e={id,type,row,arm:kitchenArm,w:def[1],h:row==='upper'?720:def[2],d:row==='upper'?320:def[3],cover:false};if(type==='dishwasher'){e.integrated=true;showFronts=true}let at=current?.row===row&&current.arm===kitchenArm?items.indexOf(current)+1:items.length;const order=items.map(a=>a.id);if(current?.c.type==='filler'&&current===items.filter(a=>a.row===row&&a.arm===kitchenArm).at(-1)&&type!=='filler')at=items.indexOf(current);order.splice(at,0,id);setLayout(f,{extras:[...l.extras,e],order});extraSelected=id;selected=null;selectionType='cell'}
function copySlot(){const f=F(),e=selectedExtra(),items=slotEntries(f),order=items.map(a=>a.id),at=order.indexOf(selectedSlot());if(e){const n={...e,id:uid()};delete n.wallX;delete n.planOffset;order.splice(at+1,0,n.id);setLayout(f,{extras:[...layoutConfig(f).extras,n],order});extraSelected=n.id}else{const n=clone(C());delete n.wallX;delete n.planOffset;n.id=uid();visit(n.tree,x=>x.id=uid());f.cabinets.splice(ci+1,0,n);ci++;if(f.layout?.order?.length){order.splice(at+1,0,n.id);setLayout(f,{order})}selected=null}}
function removeSlot(){const f=F(),e=selectedExtra(),id=selectedSlot();if(e){setLayout(f,{extras:layoutConfig(f).extras.filter(x=>x.id!==id),order:slotEntries(f).map(a=>a.id).filter(x=>x!==id)});extraSelected=null}else{f.cabinets.splice(ci,1);if(f.layout?.order?.length)setLayout(f,{order:f.layout.order.filter(x=>x!==id)});ci=0;selected=null}}
function moveSlot(target){const f=F(),all=slotEntries(f),id=selectedSlot(),from=all.find(a=>a.id===id),to=all.find(a=>a.i===target);if(!from||!to||from.row!==to.row||from.arm!==to.arm||from.id===to.id)return;
 if(from.c.wallX!=null||to.c.wallX!=null){
  const l=furnitureLayout(f),a=l.items.find(x=>x.id===id),b=l.items.find(x=>x.id===to.id);
  const x=Math.min(a.x,b.x),end=Math.max(a.x+a.c.w,b.x+b.c.w);
  from.c.wallX=a.x<b.x?end-a.c.w:x;to.c.wallX=a.x<b.x?x:end-b.c.w;
 }
 const peers=all.filter(a=>a.row===from.row&&a.arm===from.arm),row=peers.map(a=>a.id),i=row.indexOf(id),j=row.indexOf(to.id);row.splice(j,0,row.splice(i,1)[0]);let n=0;const order=all.map(a=>a.row===from.row&&a.arm===from.arm?row[n++]:a.id);
 const map=new Map(f.cabinets.map(c=>[c.id,c]));f.cabinets=order.filter(x=>map.has(x)).map(x=>map.get(x));if(f.layout?.order?.length||layoutConfig(f).extras.length)setLayout(f,{order});if(!extraSelected)ci=f.cabinets.findIndex(c=>c.id===id);selected=null;selectionType='cell'}
function furnitureTools(){const list=[['cabinet','Korpus dolny +'],['upperCabinet','Korpus górny +'],['addExtra','AGD / wnęka +'],['addFiller','Blenda +']];if(!selectedSlot())return list;if(isKitchen(F()))list.push(['otherWall',kitchenArm?'Przenieś na A':'Przenieś na B']);const e=selectedExtra(),peers=rowItems(F(),e?.row||cabRow(C())),i=peers.findIndex(a=>a.id===selectedSlot());if(i>0)list.push(['cabLeft','W lewo']);if(i<peers.length-1)list.push(['cabRight','W prawo']);list.push(['copy','Powiel']);if(!e){if(cabRow(C())==='lower')list.push(['plinth','Nóżki / cokół']);list.push(['material','Materiał'])}return [...list,['delete','Usuń']]}
function transferWall(){
 const f=F(),id=selectedSlot(),l=furnitureLayout(f),entries=slotEntries(f);
 const a=l.items.find(x=>x.id===id),target=1-a.arm;
 const others=l.items.filter(x=>x.arm===target&&a.z<x.top&&x.z<a.top);
 const x=Math.max(0,...others.map(b=>b.x+b.c.w));
 for(const e of entries){
  if(e.id===id){e.c.arm=target;delete e.c.planOffset;delete e.c.planDepth;e.c.wallX=x}
  else e.c.wallX=l.items.find(b=>b.id===e.id).x-(e.c.planOffset||0);
 }
 if(l.arms[1].items.length)setLayout(f,{spanB:Math.max(f.layout?.spanB||0,l.arms[1].width)});
 kitchenArm=target;
}
function validPosition(c){if(![c.planDepth,c.planOffset].every(v=>v===undefined||Number.isFinite(v)&&Math.abs(v)<=100000))return false;return c.wallX===undefined||Number.isFinite(c.wallX)&&c.wallX>=0&&c.wallX<=100000}
function isKitchen(f){return !!f&&(!!f.layout||f.cabinets.some(c=>c.arm||['counter','wall'].includes(c.cabinetConfig?.location)))}
// Freeze automatic spacing only when a module is first moved. Keep UI state outside JSON.
function startSingle(f,id){
 const layout=furnitureLayout(f),a=layout.items.find(x=>x.id===id);
 if(!a)return null;
 const entries=slotEntries(f),src=entries.find(x=>x.id===id).c;
 const before=capture(),frame=transform;
 for(const x of entries)x.c.wallX=layout.items.find(y=>y.id===x.id).x-(x.c.planOffset||0);
 if(layout.arms[1].items.length)setLayout(f,{spanB:Math.max(f.layout?.spanB||0,layout.arms[1].width)});
 const limits=layout.items.filter(x=>x.y<a.y+a.c.d&&a.y<x.y+x.c.d&&x.arm===a.arm&&x.id!==id&&a.z<x.top&&x.z<a.top);
 let min=a.arm?-Math.max(0,layoutConfig(f).targetWidthB-f.layout.spanB):0,max=(a.arm?f.layout.spanB:100000)-a.c.w;
 for(const n of limits){
  if(n.x+n.c.w<=a.x)min=Math.max(min,n.x+n.c.w);
  if(n.x>=a.x+a.c.w)max=Math.min(max,n.x-a.c.w);
 }
 const second=entries.filter(x=>x.arm).map(x=>[x.c,x.c.wallX]);
 return {type:'single',before,frame,src,f,a,min,max,moved:false,second,span:f.layout?.spanB,origin:[f.x,f.y]};
}
function slideSingle(d,delta){
 if(!d||!Number.isFinite(delta)||d.max<d.min)return;
 const goal=Math.round(d.a.x+delta),position=clamp(goal,d.min,d.max);
 function apply(x){
  delete d.src.planOffset;
  if(d.a.arm){
   // Grow B at its free end while keeping the room coordinates of the other units.
   const pad=Math.max(0,-x),rot=(d.f.rotation%360+360)%360;
   d.f.layout.spanB=d.span+pad;
   for(const [c,initial] of d.second)c.wallX=initial+pad;
   d.f.x=d.origin[0]-(rot===270?pad:0);d.f.y=d.origin[1]-(rot===0?pad:0);
   d.src.wallX=x+pad;d.pad=pad;
  }else d.src.wallX=x;
 }
 apply(position);
 const next=furnitureLayout(d.f);
 if(next.collision||roomConflict(d.f,next,d.a.id))apply(d.last??d.a.x);
 else d.last=position;
 d.blocked=d.last!==goal;d.moved=(d.last??d.a.x)!==d.a.x;
}
function roomBox(f,a){
 const p=itemPoint(a,0,0),q=itemPoint(a,a.c.w,a.c.d);
 const [x,y]=rotatePlan(f,...p),[u,v]=rotatePlan(f,...q);
 return [f.x+Math.min(x,u),f.y+Math.min(y,v),f.x+Math.max(x,u),f.y+Math.max(y,v)];
}
// A room-wall move creates an independent straight run, preserving the old run's anchor and IDs.
function wallTarget(side,w,d,center,clearance=0){
 const r=project.room,vertical=side==='left'||side==='right',span=vertical?r.h:r.w;
 if(w>span||d>(vertical?r.w:r.h))return null;
 const along=clamp(Math.round(center-w/2),0,span-w);
 return side==='top'?[along,clearance]:side==='bottom'?[along,r.h-d-clearance]:side==='left'?[clearance,along]:[r.w-d-clearance,along];
}
function nearestRoomWall(f,a){
 const [x,y,u,v]=roomBox(f,a),r=project.room;
 const distances={top:y,right:r.w-u,bottom:r.h-v,left:x},current=facingWall(f,a);
 const side=Object.keys(distances).sort((a,b)=>distances[a]-distances[b]||(a===current?-1:b===current?1:0))[0];
 return distances[side]<=80&&distances[side]>=-1&&distances[current]>80?side:null;
}
function relocateWall(f,id,side){
 const l=furnitureLayout(f),a=l.items.find(x=>x.id===id),entry=slotEntries(f).find(x=>x.id===id);
 if(!a||!entry||!Object.hasOwn(wallRotation,side))return false;
 const box=roomBox(f,a),vertical=side==='left'||side==='right',center=vertical?(box[1]+box[3])/2:(box[0]+box[2])/2;
 const c=clone(entry.c);delete c.arm;delete c.wallX;delete c.planOffset;delete c.planDepth;
 const prefs=layoutConfig(f),next={id:uid(),name:f.name,x:0,y:0,rotation:wallRotation[side],cabinets:entry.extra?[]:[c]};
 setLayout(next,{worktop:prefs.worktop,continuousPlinth:prefs.continuousPlinth,topThickness:prefs.topThickness,overhang:prefs.overhang,upperHeight:a.row==='upper'?a.z:prefs.upperHeight,extras:entry.extra?[c]:[]});
 const na=furnitureLayout(next).items[0],target=wallTarget(side,na.c.w,na.c.d,center);
 if(!target)return false;
 const nb=roomBox(next,na);next.x=target[0]-nb[0];next.y=target[1]-nb[1];
 if(project.furniture.some(g=>furnitureLayout(g).items.some(b=>{
  if(g===f&&b.id===id||b.top<=a.z||b.z>=a.top||b.c.type==='gap')return false;
  const [x,y,u,v]=roomBox(g,b),q=roomBox(next,na);
  return x<q[2]&&q[0]<u&&y<q[3]&&q[1]<v;
 })))return false;
 const left=slotEntries(f).filter(e=>e.id!==id),first=left[0],oldItem=first&&l.items.find(e=>e.id===first.id),oldBox=oldItem&&roomBox(f,oldItem);
 if(first){
  for(const e of left)e.c.wallX=l.items.find(b=>b.id===e.id).x-(e.c.planOffset||0);
  setLayout(f,{fixedDepthA:l.arms[0].depth,fixedDepthB:l.arms[1].depth,spanB:l.arms[1].items.length?Math.max(f.layout?.spanB||0,l.arms[1].width):0,extras:prefs.extras.filter(e=>e.id!==id),order:left.map(e=>e.id)});
  f.cabinets=f.cabinets.filter(e=>e.id!==id);
  const now=furnitureLayout(f).items.find(e=>e.id===first.id),b=roomBox(f,now);f.x+=oldBox[0]-b[0];f.y+=oldBox[1]-b[1];
 }else project.furniture.splice(project.furniture.indexOf(f),1);
 project.furniture.push(next);fi=project.furniture.length-1;ci=0;extraSelected=entry.extra?id:null;kitchenArm=0;selected=null;selectionType='cell';
 return true;
}
function repairLegacyWallOffsets(){
 const chosen=selectedSlot(),oldLevel=level;
 const moved=project.furniture.flatMap(f=>isKitchen(f)?furnitureLayout(f).items.filter(a=>(a.c.planDepth||a.c.planOffset)&&!CornerUI.has(a.c)).map(a=>({f,id:a.id})):[]);
 let changed=false;
 for(const {f,id} of moved){
  if(!project.furniture.includes(f))continue;
  const a=furnitureLayout(f).items.find(e=>e.id===id),side=a&&nearestRoomWall(f,a);
  if(side&&relocateWall(f,id,side))changed=true;
 }
 if(changed){
  const found=project.furniture.flatMap((f,i)=>furnitureLayout(f).items.map(a=>({f,i,a}))).find(e=>e.a.id===chosen);
  if(found)selectWallEntry(found);
  level=oldLevel;
 }
 return changed;
}
function roomConflict(f,l,id){
 if(!project.furniture.length)return false;
 const a=l.items.find(x=>x.id===id),[x,y,u,v]=roomBox(f,a);
 return project.furniture.some(g=>g!==f&&furnitureLayout(g).items.some(b=>{
  if(b.z>=a.top||b.top<=a.z||b.c.type==='gap')return false;
  const [i,j,k,m]=roomBox(g,b);return x<k&&i<u&&y<m&&j<v;
 }));
}
function endSingle(d,cancel=false){
 if(!d)return;
 if(cancel||!d.moved){project=d.before.project}else{
  undoStack.push(d.before);if(undoStack.length>80)undoStack.shift();redoStack=[];saveDraft();
 }
 render();if(!cancel&&d.blocked)notify('Ruch zatrzymany przy przeszkodzie lub końcu ściany.');
}
function straightLayout(f,raw=slotEntries(f)){
 const prefs=layoutConfig(f),l=raw[0]?.arm?{...prefs,upperHeight:prefs.upperHeightB,upperOffset:prefs.upperOffsetB}:prefs,target=raw[0]?.arm?l.targetWidthB:l.targetWidth,offset={lower:0,upper:l.upperOffset},items=raw.map((a,i)=>{let c=a.c,z=a.row==='upper'?l.upperHeight:a.extra?0:supportHeight(c);if(a.extra&&c.type==='filler'){const peers=raw.filter(b=>b.row===a.row),j=peers.indexOf(a),near=[...peers.slice(0,j).reverse(),...peers.slice(j+1)].find(b=>!b.extra||!['gap','filler'].includes(b.c.type));if(near){
 const panel=near.extra?extraPanel(near.c):null;
 z=a.row==='upper'?l.upperHeight:near.extra?(panel?Math.max(0,panel.z-project.gap):0):supportHeight(near.c);
 // A filler on the outgoing arm follows its front, not the corner's bounding box.
 const outgoing=CornerUI.has(near.c)&&peers.indexOf(near)<j;
 const d=outgoing?CornerUI.settings(near.c.cabinetConfig).arm:near.c.d;
 c={...c,h:panel?near.c.h-z:near.c.h,d}
}}const x=c.wallX??offset[a.row];offset[a.row]=Math.max(offset[a.row],x+c.w);return {...a,c,x,z,top:z+c.h}});
 const lower=items.filter(a=>a.row==='lower'),upper=items.filter(a=>a.row==='upper'),notes=[],tops=[],kicks=[];let run=null;
 // Reserve full column widths for tall units, including their adjacent fillers.
 const tall=a=>a.top>l.upperHeight&&(CabinetUI.config(a.c)?.location==='built'||a.extra&&a.c.type==='fridge');
 const blocked=lower.filter(a=>tall(a)||a.c.type==='filler'&&a.top>l.upperHeight&&lower.some(b=>tall(b)&&(b.x+b.c.w===a.x||a.x+a.c.w===b.x)));
 let upperX=l.upperOffset;
 for(const a of upper){if(a.c.wallX!=null){upperX=Math.max(upperX,a.x+a.c.w);continue}let next;do{next=blocked.find(b=>upperX<b.x+b.c.w&&b.x<upperX+a.c.w&&a.top>b.z&&b.top>a.z);if(next)upperX=next.x+next.c.w;}while(next);a.x=upperX;upperX+=a.c.w}
 offset.upper=upperX;
 for(const a of items){a.x+=a.c.planOffset||0;a.shift=a.c.planDepth||0}
 lower.sort((a,b)=>a.x-b.x);upper.sort((a,b)=>a.x-b.x);
 const overlap=[lower,upper].some(row=>row.some((a,i)=>row.slice(0,i).some(b=>b.x+b.c.w>a.x+.001&&a.shift-a.c.d<b.shift&&b.shift-b.c.d<a.shift)));

 const counter=a=>!a.extra&&CabinetUI.config(a.c)?.location==='counter';
 const base=a=>counter(a)&&!CornerUI.has(a.c);
 const cornerFiller=(a,kick=false)=>a.c.type==='filler'&&lower.some(b=>counter(b)&&CornerUI.has(b.c)&&b.top===a.top&&b.x+b.c.w===a.x&&(!kick||CabinetUI.config(b.c).support==='plinth'));
 for(const a of lower){const adjacent=a.c.type==='filler'&&lower.some(b=>base(b)&&b.top===a.top&&(b.x+b.c.w===a.x||a.x+a.c.w===b.x)),eligible=base(a)||cornerFiller(a)||a.extra&&(['dishwasher','washer'].includes(a.c.type)||a.c.type==='gap'&&a.c.cover||adjacent);
 if(!eligible){run=null;continue}if(!run||run.shift!==a.shift||run.z!==a.top||run.x+run.w!==a.x){if(run&&run.z!==a.top&&l.worktop)notes.push('Różne wysokości – blat rozdzielony.');run={shift:a.shift,x:a.x,w:a.c.w,z:a.top,d:a.c.d,hasCab:base(a)||cornerFiller(a),members:[a]};tops.push(run)}else{run.w+=a.c.w;run.d=Math.max(run.d,a.c.d);run.hasCab||=base(a);run.members.push(a)}}
 const worktops=l.worktop?tops.filter(t=>t.hasCab).map(t=>({...t,d:t.d+l.overhang,h:l.topThickness})):[];if(l.worktop&&tops.some(t=>!t.hasCab))notes.push('Wnęka bez podparcia blatu.');if(l.worktop&&worktops.some(t=>!base(t.members[0])&&t.members[0].c.type!=='filler'||!base(t.members.at(-1))&&t.members.at(-1).c.type!=='filler'))notes.push('Sprawdź podparcie końca blatu.');
 run=null;for(const a of lower){const cfg=!a.extra&&CabinetUI.config(a.c),ok=base(a)&&cfg?.support==='plinth'||cornerFiller(a,true)&&a.z>0||a.extra&&a.c.type==='filler'&&a.z>0&&lower.some(b=>base(b)&&b.z===a.z&&(b.x+b.c.w===a.x||a.x+a.c.w===b.x));if(!ok){run=null;continue}if(!run||run.shift!==a.shift||run.x+run.w!==a.x||run.h!==a.z||run.d!==a.c.d){run={shift:a.shift,x:a.x,w:a.c.w,h:a.z,d:a.c.d};kicks.push(run)}else run.w+=a.c.w}
 if(l.worktop)for(const a of lower){
   if(!CornerUI.has(a.c)||a.c.cabinetConfig.location!=='counter')continue;
   const m=cornerModel(a.c);if(m.error)continue;
   const contour=CornerUI.slab('Blat narożny',m.top(l.overhang),0,l.topThickness,[],true);
   const pts=contour.points;
   contour.name+=' · '+(m.diag?'skos ':'wycięcie L ')+(a.c.w-pts[2][0])+' × '+pts.at(-2)[1];
   worktops.push({shift:a.shift,x:a.x,z:a.top,w:a.c.w,d:a.c.d,h:l.topThickness,members:[a],contour});
 }
 const plinths=l.continuousPlinth?kicks:[],depth=Math.max(raw[0]?.arm?(l.fixedDepthB||100):(l.fixedDepthA||100),...items.map(a=>a.c.d),...worktops.map(t=>t.d));
 for(const a of items)a.y=depth-a.c.d+a.shift;for(const t of worktops)t.y=depth-t.d+t.shift;for(const t of plinths){
 const member=lower.find(a=>!a.extra&&a.x>=t.x&&a.x<t.x+t.w);
 const panel=member&&CabinetUI.geometry(member.c,project.board)?.find(p=>p.name==='Cokół');
 t.y=depth-t.d+t.shift+(panel?.y??40);t.d=panel?.d??18;t.z=0;t.h=panel?.h??t.h;
}
 const width=Math.max(1,offset.lower,upper.length?offset.upper:0),height=Math.max(1,...items.map(a=>a.top),...worktops.map(t=>t.z+t.h));
 const collision=overlap||lower.some(a=>a.c.type!=='gap'&&upper.some(b=>b.c.type!=='gap'&&a.x<b.x+b.c.w&&b.x<a.x+a.c.w&&a.y<b.y+b.c.d&&b.y<a.y+a.c.d&&a.top>b.z&&b.top>a.z))||worktops.some(a=>upper.some(b=>b.c.type!=='gap'&&a.x<b.x+b.c.w&&b.x<a.x+a.w&&a.y<b.y+b.c.d&&b.y<a.y+a.d&&a.z+a.h>b.z&&b.top>a.z));
 if(collision)notes.push('Szafki nachodzą na siebie. Zmień wysokość lub przesunięcie górnego rzędu.');if(f.layout?.targetWidth!==undefined&&width>target)notes.push('Brakuje '+Math.round(width-target)+' mm miejsca.');return {items,depth,width,height,upperHeight:l.upperHeight,lowerWidth:offset.lower,worktops,plinths,collision,notes}
}
// A and B have independent straight rows. B terminates at the left end of the corner.
function furnitureLayout(f){
 const all=slotEntries(f),a=straightLayout(f,all.filter(x=>!x.arm)),b=straightLayout(f,all.filter(x=>x.arm));
 const corner=a.items.find(x=>x.row==='lower'&&CornerUI.has(x.c)&&x.x===0);
 const left=b.items.length?(Math.max(f.layout?.spanB||0,b.width)):0;
 if(!left)return {...a,arms:[a,b]};
 // B ends at the near edge of A, with or without a corner cabinet.
 const shift=left,depth=b.depth;
 const tagged=(list,arm)=>list.map(x=>({...x,arm,worldX:arm?depth-x.y:x.x,worldY:arm?x.x:shift+x.y,angle:arm?90:0}));
 const items=[...tagged(a.items,0),...tagged(b.items,1)],worktops=[...tagged(a.worktops,0),...tagged(b.worktops,1)],plinths=[...tagged(a.plinths,0),...tagged(b.plinths,1)];
 // Preserve member identity used in front elevation and countertop previews.
 for(const t of worktops)t.members=t.members.map(m=>items.find(x=>x.id===m.id));
 const notes=[...a.notes,...b.notes];

 if(corner) {const k=CornerUI.settings(corner.c.cabinetConfig);
  const last=b.items.filter(x=>x.row==='lower').at(-1);
  if(last&&last.c.d!==k.arm)notes.push('Dopasuj głębokość ramienia B do boku narożnika ('+k.arm+' mm).');
 }
 return {items,worktops,plinths,width:Math.max(a.width,depth),depth:a.depth+shift,height:Math.max(a.height,b.height),lowerWidth:a.lowerWidth,arms:[a,b],notes,collision:a.collision||b.collision};
}
function itemPoint(a,x,y){return a.angle===90?[a.worldX-y,a.worldY+x]:[(a.worldX??a.x)+x,(a.worldY??a.y)+y]}
function activeElevation(f){return furnitureLayout(f).arms[kitchenArm]}
function armControls(f){
 const a=kitchenArm===0,ink='#08796d',muted='#a3b3ad';
 return '<section class="section wall-map"><h3>Edytuj rząd kuchni</h3>'+
 '<div><button data-act="armA" aria-pressed="'+a+'">Ściana A</button>'+
 '<button data-act="armB" aria-pressed="'+!a+'">Ściana B</button>'+
 '<div class="wall-plan"><button aria-label="Pokaż ścianę A" data-act="armA"></button><button aria-label="Pokaż ścianę B" data-act="armB"></button><svg viewBox="0 0 170 82" aria-hidden="true"><path d="M25 14H158V70H25Z" fill="#f3f6f4" stroke="#d3ddd8"/>'+
 '<path d="M25 14V70" stroke="'+(a?muted:ink)+'" stroke-width="6"/><path d="M25 70H158" stroke="'+(a?ink:muted)+'" stroke-width="6"/>'+
 '<text x="88" y="61" fill="'+(a?ink:muted)+'">A</text><text x="34" y="43" fill="'+(a?muted:ink)+'">B</text></svg></div></div></section>';
}
function fillerMounts(f){
 const l=furnitureLayout(f),items=l.items;
 return items.filter(a=>a.extra&&a.c.type==='filler').map(a=>{
  const adjacent=items.filter(b=>!b.extra&&b.arm===a.arm&&b.row===a.row&&a.z<b.top&&b.z<a.top);
  const left=adjacent.find(b=>Math.abs(b.x+b.c.w-a.x)<.01),right=adjacent.find(b=>Math.abs(a.x+a.c.w-b.x)<.01);
  const host=left||right;
  return {a,host:host?.c,side:left?'prawy':right?'lewy':null};
 });
}
function fillerInstructions(){
 if(level==='cabinet')return '';
 return (level==='room'?project.furniture:[F()]).flatMap(f=>fillerMounts(f)).map(({a,host,side})=>'<section><h3>Blenda · ściana '+(a.arm?'B':'A')+' · '+a.c.w+' × '+a.c.h+' mm</h3><p>'+(host?'Mocowanie do '+esc(cabCode(host))+' · bok '+side+'. Od wewnątrz przykręć listwę montażową lub kątowniki, następnie zamocuj blendę od tyłu.':'Brak sąsiedniego korpusu. Zaplanuj niezależne podparcie blendy; nie mocuj do AGD.')+' Nie przebijaj frontu; dobierz liczbę i długość wkrętów do rzeczywistej listwy/okucia. Sprawdź luz ruchu frontu.</p></section>').join('');
}
function furnitureWidth(f){return furnitureLayout(f).width}function furnitureDepth(f){return furnitureLayout(f).depth}
function moveCabinetTo(target){moveSlot(target)}
function extraEditor(){const row=selectedSlot()?(selectedExtra()?.row||cabRow(C())):'lower',choices=Object.entries(extraTypes).filter(([k])=>k!=='filler');modal('Dodaj AGD lub wolne miejsce','<div class="choices extra-choices">'+choices.map(([k,v])=>'<button data-choice="'+k+'">'+icon(k)+' '+v[0]+'</button>').join('')+'</div><p class="subtle">Miejsce bez korpusu. Zmywarka może mieć front meblowy.</p>',v=>{if(extraTypes[v])commit(()=>insertExtra(v,v==='gap'?row:'lower'))})}
function kitchenPrefs(f){const l=layoutConfig(f);return '<section class="section"><h3>Zabudowa</h3><div class="choices"><button data-act="toggleWorktop" aria-pressed="'+l.worktop+'">'+(l.worktop?'✓ ':'')+'Blat automatyczny</button><button data-act="togglePlinth" aria-pressed="'+l.continuousPlinth+'">'+(l.continuousPlinth?'✓ ':'')+'Wspólny cokół</button></div><div class="fields">'+field('Miejsce na zabudowę',kitchenArm?'layout.targetWidthB':'layout.targetWidth',kitchenArm?l.targetWidthB:l.targetWidth,100,20000)+'</div><p class="subtle">Szerokość '+Math.round(activeElevation(f).width)+' mm · blat '+Math.round(activeElevation(f).worktops.reduce((s,t)=>s+t.w,0))+' mm</p></section>'}
function referenceProject(roof){
 const p=sample(),f=p.furniture[0],c=newCab(600,720,510);
 p.name=roof==='full'?'Wzorzec · pełna góra':'Wzorzec · pod blat';
 f.name=p.name;f.cabinets=[c];p.room.openings=[];
 c.reference='gtv18-v1';
 c.cabinetConfig={...CabinetUI.defaults('counter'),roof,support:'legs',board:18};
 c.tree=split('y',leaf(),leaf());
 c.tree.shelfConfig={version:1,kind:'adjustable',front:20};
 return p;
}
function referenceChoices(){
 return '<p class="subtle">Wzorce 600 × 720 × 510 mm · płyta 18 mm</p><div class="choices">'+
 ['full','rails'].map(roof=>'<button data-choice="'+roof+'"><svg aria-hidden="true" viewBox="0 0 96 92" width="72" style="display:block;margin:auto">'+
 '<g stroke="#365d55" stroke-linejoin="round"><path fill="#f3e7d6" d="M12 76V18L34 5H84V63L62 76Z"/><path fill="#d2bd9d" d="M12 76V18L34 5V63Z"/><path fill="#789990" d="M59 76V18L81 5V63Z"/>'+
 '<path fill="#e1cfb1" d="M12 76L34 63H81L59 76ZM16 46L34 35H81L62 46Z"/><path fill="#6fb895" d="'+(roof==='full'?'M12 18L34 5H84L62 18Z':'M12 18L17 15H67L62 18ZM29 8L34 5H84L79 8Z')+'"/><path d="M16 77V86M56 77V86M78 66V75" stroke-width="4"/></g></svg>'+
 (roof==='full'?'Pełna góra':'Pod blat · dwa paski')+'</button>').join('')+'</div>';
}
function kitchenDemo(){const p=sample(),f=p.furniture[0];p.name='Kuchnia demonstracyjna';f.name='Kuchnia';f.cabinets=[];const add=(location,purpose='general',kind='empty')=>{const c=newCab(600,location==='built'?2000:720,location==='wall'?320:510);c.cabinetConfig=CabinetUI.defaults(location,purpose);c.plinth=location==='wall'?0:100;c.tree=leaf(kind);if(kind!=='drawers'&&!['oven','hood','fridge'].includes(purpose))c.tree.front='Nakładany';f.cabinets.push(c);return c};let a=add('counter','sink'),b=add('counter','general','drawers'),c=add('counter','oven'),d=add('built','fridge'),u=add('wall'),v=add('wall'),w=add('wall','hood'),x=add('wall');const extra=(type,id,w,h,d)=>({type,id,row:'lower',w,h,d,cover:false}),left=extra('filler',uid(),50,720,510),dish=extra('dishwasher',uid(),600,820,510),right=extra('filler',uid(),50,2000,510);dish.integrated=true;d.cabinetConfig=CabinetUI.normalize({...d.cabinetConfig,kit:true});for(const c of f.cabinets){c.frontMaterial=c.material;c.material='Biały'}setLayout(f,{worktop:true,continuousPlinth:true,targetWidth:3100,upperOffset:50,extras:[left,dish,right],order:[left.id,a.id,dish.id,b.id,c.id,d.id,right.id,u.id,v.id,w.id,x.id]});return p}
function kitchenLDemo(){
 const p=kitchenDemo(),f=p.furniture[0],l=layoutConfig(f);
 const corner=newCab(900,720,900);corner.cabinetConfig=CabinetUI.defaults('counter','cornerL');corner.material='Biały';corner.frontMaterial='Dąb naturalny';
 const [sink,drawers,oven,tall,u,v,w,x]=f.cabinets;
 sink.arm=1;drawers.arm=1;u.arm=1;v.arm=1;
 const [left,dish,right]=l.extras;left.arm=1;dish.arm=1;
 f.cabinets.unshift(corner);
 setLayout(f,{order:[corner.id,oven.id,tall.id,right.id,w.id,x.id,sink.id,dish.id,drawers.id,left.id,u.id,v.id],targetWidth:3300,targetWidthB:2800,upperOffset:0});
 p.name='Kuchnia L demonstracyjna';return p;
}
function rotatePlan(f,x,y){const w=furnitureWidth(f),d=furnitureDepth(f);switch((f.rotation%360+360)%360){case 90:return [d-y,x];case 180:return [w-x,d-y];case 270:return [y,w-x];default:return [x,y]}}
function newFurniture(){formModal('Dodaj mebel', '<label class="field wide">Nazwa<input name="name" value="Nowa szafa"></label>'+input('w','Szerokość [mm]',1200,200,6000)+input('h','Wysokość [mm]',2100,200,4000)+input('d','Głębokość [mm]',580,150,1500)+input('n','Liczba korpusów',2,1,10),v=>{const n=clamp(Math.round(v.n)||1,1,10);commit(()=>{project.furniture.push({id:uid(),name:String(v.name||'Mebel'),x:250,y:500+project.furniture.length*250,rotation:0,cabinets:Array.from({length:n},()=>{const c=newCab(clamp(v.w/n,200,3000),clamp(v.h,200,4000),clamp(v.d,150,1500));c.cabinetConfig=CabinetUI.defaults('built');c.plinth=c.cabinetConfig.leg;return c})});fi=project.furniture.length-1;ci=0;selected=null;mode=null});notify('Dodano mebel')})}
function kitchenFurnitureMenu(){
 modal('Wybierz ścianę','<div class="choices">'+Object.entries(roomSides).map(([side,label])=>'<button data-choice="'+side+'">'+label+'</button>').join('')+'</div>',side=>{if(!Object.hasOwn(roomSides,side))return;act('room-'+side);kitchenTypeMenu();return false});
}
function kitchenTypeMenu(){
 const choices=[['counter','Szafka dolna'],['wall','Szafka wisząca'],['built','Słupek / zabudowa'],['floor','Korpus wolnostojący'],['extra','AGD / wnęka'],['filler','Blenda']];
 modal('Dodaj mebel kuchenny','<div class="choices">'+choices.map(([k,label])=>'<button data-choice="'+k+'">'+icon(k==='wall'?'upperCabinet':k==='extra'?'addExtra':k==='filler'?'addFiller':'cabinet')+label+'</button>').join('')+'</div>',k=>{if(k==='extra'){extraEditor();return false}if(k==='filler'){commit(()=>insertExtra('filler','lower'));return}if(choices.some(([v])=>v===k)){cabinetEditor(null,false,k);return false}});
}
function tool(k){if(wallEditing()){
 if(k==='kitchenFurniture')return kitchenTypeMenu();
 if(k==='addExtra')return extraEditor();if(k==='addFiller')return commit(()=>insertExtra('filler',wallSelection()?(selectedExtra()?.row||cabRow(C())):'lower'));
 if(k==='cabinet'||k==='upperCabinet')return cabinetEditor(null,false,k==='upperCabinet'?'wall':'counter');
 if(!wallSelection())return;
 if(k==='addExtra')return extraEditor();if(k==='addFiller')return commit(()=>insertExtra('filler',selectedExtra()?.row||cabRow(C())));
 if(k==='copy')return commit(()=>{const e=selectedExtra(),c=clone(e||C());c.id=uid();delete c.arm;delete c.wallX;delete c.planOffset;delete c.planDepth;if(!e)visit(c.tree,n=>n.id=uid());if(!addWallCabinet(c,!!e)){notify('Brak miejsca na kopię.');return false}});
 if(k==='delete')return commit(()=>{const f=F();removeSlot();if(!slotEntries(f).length){project.furniture.splice(fi,1);fi=0}selectWallEntry(wallEntries(roomSide)[0]);});
 return;
}if(level==='room'){roomSide=null;if(['wall','door','window','move'].includes(k)){mode=mode===k?null:k;wallStart=null;view='plan';render();return}if(k==='furniture')return newFurniture();if(k==='kitchenFurniture')return kitchenFurnitureMenu();if(!F())return;if(k==='rotate')commit(()=>F().rotation=(F().rotation+90)%360);if(k==='copy')commit(()=>{let f=clone(F());f.id=uid();f.name+=' kopia';f.x+=250;f.y+=250;project.furniture.push(f);fi=project.furniture.length-1});if(k==='delete')commit(()=>{project.furniture.splice(fi,1);fi=0});return}
if(level==='furniture'){if(k==='cabinet'||k==='upperCabinet')return cabinetEditor(null,false,k==='upperCabinet'?'wall':'counter');if(k==='addExtra')return extraEditor();if(k==='addFiller'||k==='filler')return commit(()=>insertExtra('filler',selectedSlot()?(selectedExtra()?.row||cabRow(C())):'lower'));if(!selectedSlot())return;if(k==='otherWall')return commit(transferWall);if(k==='cabLeft'||k==='cabRight'){const peers=rowItems(F(),selectedExtra()?.row||cabRow(C())),target=peers[peers.findIndex(a=>a.id===selectedSlot())+(k==='cabLeft'?-1:1)];if(target)commit(()=>moveSlot(target.i));return}if(k==='copy')return commit(copySlot);if(k==='delete'){if(!selectedExtra()&&F().cabinets.length===1)return notify('Mebel musi mieć co najmniej jeden korpus.');return commit(removeSlot)}if(!C()||selectedExtra())return;if(k==='plinth'&&CabinetUI.config(C()))return cabinetEditor(C());if(k==='plinth')formModal('Cokół',input('v','Wymiar [mm]',C().plinth||75,0,500),v=>commit(()=>C().plinth=clamp(v.v,0,500)));if(k==='material')material();return}
if(!C())return;
if((CornerUI.has(C())||hasBaskets(C())||C()?.cabinetConfig?.purpose==='hood')&&!['material','frontVisibility'].includes(k))return;
if(k==='cancelCopy'){mode=null;copySource=null;render();return}if(k==='copyEquipment'){const n=getNode(selected);if(!n||!['drawers','rail'].includes(n.kind)||!cabinetTools().some(([key])=>key===k))return;copySource=n.id;mode='copyEquipment';showFronts=false;view='plan';render();return}if(k==='frontVisibility')return act('toggleFront');if(k==='removeFront')return deleteFront();if(k==='removeEquipment'||k==='clear')return deleteEquipment();if(k==='removePartition')return deletePartition();if(k==='partitionSize')return act('editCell');if(k==='shelfSettings')return shelfEditor();if(applianceCabinet(C())&&k==='rail')return;if(k==='shelf')addSplit('y');if(k==='divider')addSplit('x');if(k==='drawers')return drawerEditor();if(k==='rail')addEquipment('rail');if(k==='front')return frontEditor();if(k==='split')formModal('Podziel przestrzeń','<label class="field wide">Kierunek<select name="axis"><option value="y">Poziomo – półki</option><option value="x">Pionowo – przegrody</option></select></label>'+input('count','Liczba pól',3,2,12),v=>addSplit(v.axis,clamp(Math.round(v.count)||2,2,12)));if(k==='material')material()
}
function material(){modal('Materiał korpusu','<div class="choices">'+['Dąb naturalny','Biały','Krem','Grafit'].map(n=>'<button data-choice="'+n+'">'+n+'</button>').join('')+'</div>',v=>commit(()=>{C().frontMaterial=frontFinish(C());C().material=v}))}
function navigate(l){if(l==='furniture'&&isKitchen(F())){if(selectedExtra()||!C()){level='room';view='plan';roomSide=Object.keys(wallRotation).find(k=>wallRotation[k]===F().rotation)||'bottom';render();return}l='cabinet'}roomSide=null;planLayer='all';if(l==='furniture')kitchenArm=(selectedExtra()||C())?.arm||0;if(l==='cabinet'&&extraSelected)return; if(l!=='furniture')extraSelected=null;level=l;view='plan';mode=null;copySource=null;wallStart=null;zoom=1;selectionType='cell';if(getNode(selected)?.axis)selected=first(getNode(selected)).id;render()}
function act(a){
 if(a.startsWith('room-')){
  const side=a.slice(5);roomSide=Object.hasOwn(roomSides,side)?side:null;
  mode=null;wallStart=null;view='plan';zoom=1;
  if(roomSide){const items=wallEntries(roomSide);selectWallEntry(items.find(e=>e.i===fi&&e.a.id===selectedSlot())||items[0]);showFronts=true;}
  render();return;
 }
 if(a.startsWith('place-')&&level==='room'&&F()&&selectedSlot()){
  const side=a.slice(6),before=capture(),f=F();
  if(!relocateWall(f,selectedSlot(),side))return notify('Brak miejsca na wybranej ścianie.');
  undoStack.push(before);if(undoStack.length>80)undoStack.shift();redoStack=[];if(roomSide)roomSide=side;render();saveDraft();return;
 }
 if(a.startsWith('layer-')){mode=null;planLayer=a.slice(6);render();return}

 if(a==='armA'||a==='armB'){level='furniture';const target=a==='armB'?1:0;kitchenArm=target;const first=slotEntries(F()).find(x=>x.arm===target);extraSelected=first?.extra?first.id:null;if(first&&!first.extra)ci=first.i;view='plan';mode=null;render();saveDraft();return}
 if(view==='iso'&&Studio3D.active()&&(['fit','zoomin','zoomout'].includes(a)||a.startsWith('cam-')))return Studio3D.adjust(a);
 if(view==='iso'&&level==='cabinet'&&C()){
   if(a==='bodyGrain')return commit(()=>C().rotateBody=!C().rotateBody);
   if(a==='bandAll'&&!C().reference)return commit(()=>C().allEdges=!C().allEdges);
   if(a.startsWith('faceColor-')){
     const name=Object.keys(palette)[Number(a.slice(10))];
     if(name)return commit(()=>C().frontMaterial=name);
     return;
   }
   if(a==='grain')return commit(()=>{C().grain=C().grain==='horizontal'?'vertical':'horizontal'});
   if(a.startsWith('finish-')){
     const name=Object.keys(palette)[Number(a.slice(7))];
     if(name&&name!==C().material)return commit(()=>{C().frontMaterial=frontFinish(C());C().material=name});
     return;
   }
 }
 if(a==='dish45'||a==='dish60'){if(selectedExtra()?.type==='dishwasher')commit(()=>selectedExtra().w=a==='dish45'?450:600);return}
 if(a==='integrate'&&selectedExtra()?.type==='dishwasher')return commit(()=>{selectedExtra().integrated=!selectedExtra().integrated;showFronts=true});
 if(a==='raw'){showRaw=!showRaw;render();return}
 if(a==='opening')return PreviewMotion.all();
 if(a==='leaveReference'&&C()?.reference==='gtv18-v1')return commit(()=>{delete C().reference});
 if(a==='toggleMounts'&&C()){showMounts=!showMounts;view='iso';showFronts=false;render();return}if(a==='toggleWorktop'||a==='togglePlinth'){if(!F())return;const key=a==='toggleWorktop'?'worktop':'continuousPlinth';return commit(()=>setLayout(F(),{[key]:!layoutConfig(F())[key]}))}if(a==='toggleCover'&&selectedExtra()?.type==='gap')return commit(()=>selectedExtra().cover=!selectedExtra().cover);if(a==='fitFiller'&&selectedExtra()?.type==='filler'){const e=selectedExtra(),v=(kitchenArm?layoutConfig(F()).targetWidthB:layoutConfig(F()).targetWidth)-activeElevation(F()).lowerWidth+e.w;if(v<10||v>300)return notify('Pozostałe miejsce poza zakresem blendy 10–300 mm. Zmień szerokości szafek.');return commit(()=>e.w=v)}if(a==='undo')undo();if(a==='redo')redo();if(a==='zoomout'){zoom=Math.max(.4,zoom-.15);render()}if(a==='zoomin'){zoom=Math.min(2.5,zoom+.15);render()}if(a==='fit'){zoom=1;render()}if(a==='toggleFront'){showFronts=!showFronts;if(!showFronts&&selectionType==='front'){const n=getNode(selected);if(n)selected=first(n).id;selectionType='cell'}render();saveDraft()}if(a==='editFurniture')navigate('furniture');if(a==='editCabinet')navigate('cabinet');if(a==='editConstruction'&&C())cabinetEditor(C());if(a==='new')modal('Nowy projekt','<p class="subtle">Nowy projekt zastąpi lokalny autozapis. Zapisz plik, jeśli chcesz zachować obecną wersję.</p>'+referenceChoices()+'<div class="choices"><button data-choice="room">Puste pomieszczenie</button><button data-choice="cabinet">Pojedyncza szafka</button><button data-choice="kitchen">Zabudowa kuchni</button><button data-choice="kitchenDemo">Kuchnia demonstracyjna</button><button data-choice="kitchenLDemo">Kuchnia L demonstracyjna</button><button data-choice="sample">Projekt demonstracyjny</button></div>',v=>{if(v==='cabinet'||v==='kitchen'){cabinetEditor(null,v==='kitchen'?'kitchen':true);return false}if(v==='cancel')return;commit(()=>{const reference=v==='full'||v==='rails';kitchenArm=0;project=reference?referenceProject(v):v==='kitchenDemo'?kitchenDemo():v==='kitchenLDemo'?kitchenLDemo():sample();
 if(reference){showMounts=false;showFronts=false;mode=null;copySource=null}
 extraSelected=null;fi=0;ci=0;selected=null;selectionType='cell';level=v==='room'?'room':['kitchenDemo','kitchenLDemo'].includes(v)?'furniture':'cabinet';if(['kitchenDemo','kitchenLDemo'].includes(v))showFronts=true;if(v==='room'){project.name='Nowe pomieszczenie';project.furniture=[];project.room.openings=[]}view=reference?'assembly':'plan'})});if(a==='save'){let b=new Blob([JSON.stringify(project,null,2)],{type:'application/json'});let url=URL.createObjectURL(b);let link=document.createElement('a');link.href=url;link.download=project.name.replace(/[^\p{L}\p{N}-]+/gu,'-')+'.json';link.click();URL.revokeObjectURL(url);notify('Zapisano plik projektu')};if(a==='open')$('#file').click();if(a==='lang'){lang=lang==='pl'?'en':'pl';document.querySelector('[data-act=lang]').textContent=lang.toUpperCase();render();notify(lang==='en'?'Partial English preview':'Polski')}if(a==='editCell'){let n=getNode(selected);if(!n)return;const model=n.axis?n:segments.find(x=>x.a===n.id||x.b===n.id)?.model;if(!model)return notify('Najpierw podziel przestrzeń.');const cell=drawerContext(C(),model.id),span=model.axis==='x'?cell?.w:cell?.h;if(!span)return notify('Brak wymiaru pola.');formModal('Położenie '+(model.axis==='y'?'półki':'przegrody'),input('v','Od '+(model.axis==='y'?'góry':'lewej')+' pola [mm]',Math.round(model.ratio*span),10,Math.max(10,span-10)),v=>commit(()=>model.ratio=clamp(v.v/span,.08,.92)))}}
$('#file').onchange=async e=>{try{const raw=await e.target.files[0].text();let p=JSON.parse(raw);if(p&&Object.hasOwn(p,'format')){if(raw.length>1024*1024)throw Error();p=ExtensionUI.validate(p);}if(!validProject(p))throw Error();const previous=capture(),history=undoStack.slice(),future=redoStack,oldView=view;
 try{commit(()=>{project=p;kitchenArm=p.furniture[0]?.cabinets[0]?.arm||0;fi=0;ci=0;extraSelected=null;selected=null;selectionType='cell';level=p.furniture[0]?.cabinets.length?'cabinet':'room';view='plan';repairLegacyWallOffsets()})}
 catch(error){undoStack=history;redoStack=future;view=oldView;restore(previous);throw error}
 notify('Otworzono projekt')}catch{notify('Nieprawidłowy plik projektu V2')}e.target.value=''};
document.addEventListener('click',e=>{let b=e.target.closest('button');if(!b)return;if(b.dataset.act)act(b.dataset.act);else if(b.dataset.level)navigate(b.dataset.level);else if(b.dataset.view){roomSide=null;view=b.dataset.view;mode=null;copySource=null;render()}else if(b.dataset.tool)tool(b.dataset.tool)});
$('#advanced').onclick=()=>{advanced=!advanced;render()};$('#modalClose').onclick=closeModal;$('#modal').onclick=e=>{if(e.target===$('#modal'))closeModal()};$('#projectName').onclick=()=>modal('Nazwa projektu','<label class="field">Nazwa<input name="name" value="'+esc(project.name)+'"></label><div class="actions"><button data-choice="cancel">Anuluj</button><button class="primary" data-choice="ok">Zapisz</button></div>',(v,vals)=>{if(v==='ok')commit(()=>project.name=vals.name||'Bez nazwy')});
document.addEventListener('change',e=>{let f=e.target.dataset.field;if(!f)return;let val=e.target.type==='number'?clamp(Number(e.target.value)||Number(e.target.min),Number(e.target.min),Number(e.target.max)):e.target.value;if(f==='wallX'){const d=startSingle(F(),selectedSlot());if(d){slideSingle(d,val-d.a.x);endSingle(d)}return}commit(()=>{if(f.startsWith('room.'))project.room[f.split('.')[1]]=val;else if(f.startsWith('cab.')&&C()&&!extraSelected)C()[f.split('.')[1]]=val;else if(f.startsWith('extra.')&&selectedExtra())selectedExtra()[f.split('.')[1]]=val;else if(f.startsWith('layout.')){
 const key=f.split('.')[1],l=layoutConfig(F());
 if(key==='upperOffset'||key==='upperOffsetB'){
  for(const a of slotEntries(F()).filter(a=>a.arm===Number(key==='upperOffsetB')&&a.row==='upper'&&a.c.wallX!=null))
   a.c.wallX=Math.max(0,a.c.wallX+val-l[key]);
 }
 F().layout={...l,[key]:val};
}else if(f==='material'){C().frontMaterial=frontFinish(C());C().material=val}else project[f]=val})});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeModal();mode=null;copySource=null;wallStart=null;render()}if(e.target.matches('input,select'))return;if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();e.shiftKey?redo():undo()}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();act('save')}});
const palette={'Dąb naturalny':'#cfb58f','Biały':'#f1f1ef','Krem':'#e6ddc9','Grafit':'#687571'};
function rect(x,y,w,h,fill,stroke='#9b9e91',lw=1){ctx.fillStyle=fill;ctx.fillRect(x,y,w,h);if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw;ctx.strokeRect(x,y,w,h)}}function line(x,y,x2,y2,c='#78908a',w=1){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke()}function text(s,x,y,size=12,color='#61766f',align='center'){ctx.fillStyle=color;ctx.font=size+'px system-ui';ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(s,x,y)}function dim(x,y,x2,y2,s){line(x,y,x2,y2,'#82928b');if(Math.abs(y-y2)<1){line(x,y-5,x,y+5);line(x2,y2-5,x2,y2+5);text(s,(x+x2)/2,y-11,12)}else{line(x-5,y,x+5,y);line(x2-5,y2,x2+5,y2);ctx.save();ctx.translate(x-11,(y+y2)/2);ctx.rotate(-Math.PI/2);text(s,0,0,12);ctx.restore()}}
function resize(){const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;W=r.width;H=r.height;dpr=devicePixelRatio||1;canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);draw()}
new ResizeObserver(()=>resize()).observe($('#stage'));
function fit(w,h,pad=110){let sc=Math.max(.015,Math.min((W-pad)/w,(H-pad)/h))*zoom;return {x:(W-w*sc)/2,y:(H-h*sc)/2,s:sc}}
function draw(){if(!W||!H||!['plan','iso'].includes(view))return;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);ctx.fillStyle='#edf2ef';ctx.fillRect(0,0,W,H);for(let x=W/2%24;x<W;x+=24)for(let y=H/2%24;y<H;y+=24){ctx.fillStyle='#d3dfd8';ctx.fillRect(x,y,1,1)}hits=[];segments=[];if(view==='iso'){
 const live=Studio3D.show();
 $('#stageLabel').textContent=live?'3D':'3D · podgląd uproszczony';
 $('#hint').hidden=live&&PreviewMotion.opening();
 $('#hint').textContent=live?(level==='cabinet'?'Kliknij front lub szufladę • przeciągnij, aby obrócić':isKitchen(F())?'Przeciągnij element • przeciągnij tło, aby zmienić widok':'Kliknij element • przeciągnij, aby obrócić'):'Podgląd bez WebGL';
 if(!live)drawIso();
 return}if(level==='room')drawRoom();else if(level==='furniture')drawFurniture();else drawCabinet()}
function footprint(points,x,y,s,fill,stroke='#927c61'){
 ctx.beginPath();points.forEach(([u,v],i)=>{if(i)ctx.lineTo(x+u*s,y+v*s);else ctx.moveTo(x+u*s,y+v*s)});
 ctx.closePath();ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle=stroke;ctx.stroke();
}
function drawRoom(){if(roomSide)return drawRoomSide();const r=project.room;transform=planFrame(r);let {x,y,s}=transform;rect(x,y,r.w*s,r.h*s,'#fdfcf8','#536d65',6);for(let i=0;i<r.w;i+=250)line(x+i*s,y,x+i*s,y+r.h*s,'#efeee7',.5);for(let i=0;i<r.h;i+=250)line(x,y+i*s,x+r.w*s,y+i*s,'#efeee7',.5);r.walls.forEach(w=>line(x+w.x1*s,y+w.y1*s,x+w.x2*s,y+w.y2*s,'#536d65',7));if(wallStart){ctx.fillStyle='#08796c';ctx.beginPath();ctx.arc(x+wallStart.x*s,y+wallStart.y*s,5,0,Math.PI*2);ctx.fill()}for(let o of r.openings){let a=x+o.x*s,b=y+o.y*s,L=o.w*s;let hor=['top','bottom'].includes(o.side),sgn=o.side==='bottom'||o.side==='right'?-1:1;if(hor){line(a,b,a+L,b,'#fdfcf8',9);if(o.kind==='window'){line(a,b-2,a+L,b-2,'#80a8ac',2);line(a,b+2,a+L,b+2,'#80a8ac',2)}else{line(a,b,a,b+L*sgn,'#8e9a8b',2);ctx.beginPath();ctx.arc(a,b,L,sgn===1?0:-Math.PI/2,sgn===1?Math.PI/2:0);ctx.strokeStyle='#9da99c';ctx.stroke()}}else{line(a,b,a,b+L,'#fdfcf8',9);if(o.kind==='window'){line(a-2,b,a-2,b+L,'#80a8ac',2);line(a+2,b,a+2,b+L,'#80a8ac',2)}else{line(a,b,a+L*sgn,b,'#8e9a8b',2);ctx.beginPath();ctx.arc(a,b,L,sgn===1?0:Math.PI/2,sgn===1?Math.PI/2:Math.PI);ctx.strokeStyle='#9da99c';ctx.stroke()}}}project.furniture.forEach((f,i)=>{let rw=furnitureWidth(f),rd=furnitureDepth(f);if(f.rotation%180){[rw,rd]=[rd,rw]}let bx=x+f.x*s,by=y+f.y*s,ww=rw*s,hh=rd*s;if(!isKitchen(f))rect(bx,by,ww,hh,'#00000000',i===fi?'#08796d':'#aa987a',i===fi?2:1);const layout=furnitureLayout(f);for(const item of [...layout.items].sort((a,b)=>a.row==='upper'?1:b.row==='upper'?-1:0)){const {c,x:cx,y:cy,row}=item;
 if(planLayer!=='all'&&isKitchen(f)&&planLayer!==row)continue;
 if(CornerUI.has(c)){const m=cornerModel(c);if(!m.error)footprint(m.outline.map(([u,v])=>rotatePlan(f,...itemPoint(item,u,v))),bx,by,s,row==='upper'?'#dceae377':'#dac8a6');continue}
 const pts=[rotatePlan(f,...itemPoint(item,0,-(c.type==='filler'?project.board:0))),rotatePlan(f,...itemPoint(item,c.w,c.type==='filler'?0:c.d))],px=Math.min(pts[0][0],pts[1][0]),py=Math.min(pts[0][1],pts[1][1]),pw=Math.abs(pts[0][0]-pts[1][0]),ph=Math.abs(pts[0][1]-pts[1][1]);ctx.save();if(row==='upper')ctx.setLineDash([5,4]);rect(bx+px*s,by+py*s,pw*s,ph*s,item.extra&&c.type==='gap'?'#00000000':row==='upper'?'#dceae355':item.extra?'#aabbb5':'#d7c3a6',row==='upper'?'#08796d':'#aa987a',1.5);ctx.restore()}for(const t of layout.worktops){if(planLayer==='upper'&&isKitchen(f))continue;if(t.contour){footprint(t.contour.points.map(([u,v])=>rotatePlan(f,...itemPoint(t,u,v))),bx,by,s,'#00000000');continue}const pts=[rotatePlan(f,...itemPoint(t,0,0)),rotatePlan(f,...itemPoint(t,t.w,t.d))],px=Math.min(pts[0][0],pts[1][0]),py=Math.min(pts[0][1],pts[1][1]);rect(bx+px*s,by+py*s,Math.abs(pts[1][0]-pts[0][0])*s,Math.abs(pts[1][1]-pts[0][1])*s,'#00000000','#b68856',2)}if(!isKitchen(f))text(f.name,bx+ww/2,by+hh/2,12,'#405c53');if(isKitchen(f)){
 for(const a of [...layout.items].sort((a,b)=>a.row===b.row?0:a.row==='upper'?1:-1)){
  if(planLayer!=='all'&&planLayer!==a.row)continue;
  const [x0,y0,x1,y1]=roomBox(f,a);
  if(i===fi&&a.id===selectedSlot())rect(x+x0*s,y+y0*s,(x1-x0)*s,(y1-y0)*s,'#07827522','#078275',2);
  hits.push({type:'module',fi:i,id:a.id,arm:a.arm,extra:a.extra,i:a.i,x:x+x0*s,y:y+y0*s,w:(x1-x0)*s,h:(y1-y0)*s});
 }
}else hits.push({type:'furniture',i,x:bx,y:by,w:ww,h:hh})});text(r.w+' × '+r.h+' mm',W/2,y+r.h*s-12,11);}
function drawExtra(a,bx,by,s){const c=a.c,w=c.w*s,h=c.h*s;if(c.type==='gap'){ctx.save();ctx.setLineDash([5,4]);rect(bx,by,w,h,'#00000000','#7e9c92',1.5);ctx.restore()}else if(c.type==='filler')rect(bx,by,w,h,'#cfb58f','#8e998a');else{rect(bx,by,w,h,'#b3c2c0','#687e77',1.2);rect(bx+2,by+2,w-4,Math.min(16,h*.15),'#63766f',null);line(bx+w*.35,by+Math.min(25,h*.2),bx+w*.65,by+Math.min(25,h*.2),'#526661',2);if(c.type==='washer'){ctx.beginPath();ctx.arc(bx+w/2,by+h*.55,Math.min(w,h)*.3,0,Math.PI*2);ctx.strokeStyle='#657e76';ctx.stroke()}if(c.type==='fridge')line(bx,by+h*.7,bx+w,by+h*.7,'#657e76')}if(c.integrated&&showFronts){const q=extraPanel(c);if(q)rect(bx+q.x*s,by+(c.h-q.z-q.h)*s,q.w*s,q.h*s,'#dfc5a5','#92856f')}if(w>55&&h>30)text(extraTypes[c.type][0],bx+w/2,by+h*.85,10)}
function drawFurniture(){if(!F())return;const f=F(),l=activeElevation(f);if(!l.items.length){text('Dodaj korpus dolny lub górny',W/2,H/2,15);return}const w=l.width,h=l.height;transform=drag?.type==='single'?{...drag.frame,x:drag.frame.x-(drag.pad||0)*drag.frame.s}:fit(w,h,145);let {x,y,s}=transform;line(x-10,y+h*s,x+w*s+10,y+h*s,'#7c9385',1);for(const item of [...l.items].sort((a,b)=>a.row===b.row?0:a.row==='upper'?1:-1)){const {c,i,z}=item,bx=x+item.x*s,by=y+(h-z-c.h)*s;if(item.row==='lower'&&z>0&&!item.extra){const cfg=CabinetUI.config(c);if(cfg?.support==='legs'||l.plinths.some(t=>(t.arm||0)===(item.arm||0)&&t.x<=item.x&&t.x+t.w>=item.x+c.w)){for(const xx of [bx+8,bx+c.w*s-14])rect(xx,by+c.h*s,6,z*s,'#87958c',null)}else rect(bx,by+c.h*s,c.w*s,z*s,'#b4a78e','#9b9e91')}if(item.extra)drawExtra(item,bx,by,s);else drawCab(c,bx,by,s,false);if(item.id===selectedSlot())rect(bx-2,by-2,c.w*s+4,c.h*s+4,'#00000000','#078275',2);hits.push({type:item.extra?'extra':'cabinet',i,x:bx,y:by,w:c.w*s,h:c.h*s});if(c.w*s>60){const t=l.worktops.find(t=>t.members.includes(item));text(c.w+' mm',bx+c.w*s/2,by-(t?t.h*s+25:10),11)}}for(const t of [...l.worktops,...l.plinths])rect(x+t.x*s,y+(h-t.z-t.h)*s,t.w*s,t.h*s,l.worktops.includes(t)?'#c39d6c':'#b4a78e','#9b8a72');for(const t of l.worktops)for(const a of t.members){const purpose=CabinetUI.config(a.c)?.purpose,bx=x+a.x*s,by=y+(h-t.z-t.h)*s,ww=a.c.w*s;if(purpose==='sink'){rect(bx+ww*.18,by-3,ww*.64,3,'#9bafaa','#6b8d84');line(bx+ww*.55,by,bx+ww*.55,by-16,'#819b94',2);line(bx+ww*.55,by-16,bx+ww*.7,by-16,'#819b94',2)}if(purpose==='hob')rect(bx+ww*.1,by-3,ww*.8,3,'#53625d',null)}dim(x,y+h*s+20,x+w*s,y+h*s+20,w+' mm');if(l.items.some(a=>a.row==='upper'))dim(x-23,y+h*s,x-23,y+(h-l.upperHeight)*s,l.upperHeight+' mm');if(drag?.type==='cabinet'&&drag.moved){const dest=hits.find(a=>a.i===drag.target);if(dest)rect(dest.x-3,dest.y-3,dest.w+6,dest.h+6,'#61b39b35','#08796d',3)}}
function drawCabinet(){if(!C())return;const c=C();
 if(CornerUI.has(c)){
   const m=cornerModel(c);if(m.error)return text(m.error,W/2,H/2);
   transform=fit(c.w,c.d,135);const {x,y,s}=transform;
   footprint(m.outline,x,y,s,palette[c.material]||'#e4c59d');
   if(m.k.carousel)footprint(m.pieces.find(p=>p.points&&p.kind==='metal').points,x,y,s,'#9badaf');
   if(showFronts)for(const f of m.faces){
     const q=CornerUI.pose(m,f,0),dx=Math.cos(q.angle)*f.w/2,dy=Math.sin(q.angle)*f.w/2;
     line(x+(q.x-dx)*s,y+(q.y-dy)*s,x+(q.x+dx)*s,y+(q.y+dy)*s,'#08796c',Math.max(3,s*f.d));
   }
   dim(x,y-20,x+c.w*s,y-20,c.w+' mm');dim(x-20,y,x-20,y+c.d*s,c.d+' mm');
   text('Rzut z góry · bok '+m.k.arm+' mm',W/2,y+c.d*s+22);
   return;
 }transform=fit(c.w,c.h,125);const {x,y,s}=transform;drawCab(c,x,y,s,true);dim(x,y-25,x+c.w*s,y-25,c.w+' mm');dim(x-25,y,x-25,y+c.h*s,c.h+' mm');text(c.material+' · '+cabBoard(c)+' mm',x+c.w*s/2,y+c.h*s+22,12)}
function drawCab(c,x,y,s,interactive){
 if(c.cabinetConfig?.purpose==='hood'){
   const pieces=CabinetUI.geometry(c,project.board);
   for(const p of [...pieces].sort((a,b)=>b.y-a.y)){
     rect(x+p.x*s,y+(c.h-p.z-p.h)*s,p.w*s,p.h*s,p.color,'#827765',.7);
   }
   if(showFronts)for(const p of kitFaces(c))rect(x+p.x*s,y+(c.h-p.z-p.h)*s,p.w*s,p.h*s,palette[frontFinish(c)],'#80705b');
   return;
 }
 if(CornerUI.has(c)){
   const m=cornerModel(c);rect(x,y,c.w*s,c.h*s,palette[c.material]||'#dec6a6');
   if(!m.error&&showFronts)rect(x+m.k.arm*s,y,(c.w-m.k.arm)*s,c.h*s,palette[frontFinish(c)]||'#cfb58f');
   text('Narożna',x+c.w*s/2,y+c.h*s/2,11);return;
 }
 let p=cabBoard(c)*s,w=c.w*s,h=c.h*s,col=palette[c.material]||palette['Dąb naturalny'];rect(x,y,w,h,col,'#8e998a',1.3);let ix=x+p,iy=y+p,iw=w-2*p,ih=h-2*p;const drawerLayers=[];function node(n,a,b,ww,hh){if(ww<=0||hh<=0)return;if(n.axis){let span=n.axis==='x'?ww:hh,division=CabinetUI.partition(span/s,n.ratio,p/s),offset=division.offset*s;if(!division.valid)return;let pp=p,partSel=interactive&&selectionType==='partition'&&selected===n.id;if(n.axis==='x'){node(n.a,a,b,offset-pp/2,hh);node(n.b,a+offset+pp/2,b,ww-offset-pp/2,hh);rect(a+offset-pp/2,b,pp,hh,partSel?'#87c9b4':col,partSel?'#087f71':'#a7ab99',partSel?2:.7)}else{node(n.a,a,b,ww,offset-pp/2);node(n.b,a,b+offset+pp/2,ww,hh-offset-pp/2);rect(a,b+offset-pp/2,ww,pp,partSel?'#87c9b4':col,partSel?'#087f71':'#a7ab99',partSel?2:.7)}if(interactive)segments.push({model:n,a:n.a.id,b:n.b.id,axis:n.axis,x:n.axis==='x'?a+offset:a,y:n.axis==='y'?b+offset:b,w:n.axis==='x'?0:ww,h:n.axis==='y'?0:hh,start:n.axis==='x'?a:b,pixels:span,span:span/s});return}let sel=interactive&&selectionType==='cell'&&n.id===selected;rect(a,b,ww,hh,sel?'#cde9e1':'#fbfaf5',sel?'#087f71':'#dbded3',sel?1.8:.7);if(n.kind==='drawers'){drawerLayers.push(()=>{const l=drawerGeometry(c,n);if(l)for(const d of l.rows){const fx=x+d.x*s,fy=y+d.y*s,fw=d.w*s,fh=d.h*s;rect(fx,fy,fw,fh,sel?'#a7d2c4':palette[frontFinish(c)]||col,sel?'#248977':'#9b9f8c');if(d.row.method==='handle')line(fx+fw*.38,fy+Math.min(fh*.5,12),fx+fw*.62,fy+Math.min(fh*.5,12),'#64776d',2);if(d.row.method==='push'&&fw>16&&fh>12){ctx.beginPath();ctx.arc(fx+fw*.5,fy+fh*.5,3,0,Math.PI*2);ctx.strokeStyle='#64776d';ctx.stroke()}if(d.row.method==='grip'&&d.gap*s>2)rect(fx,fy-d.gap*s,fw,d.gap*s,'#58a89522',null);if(sel&&fw>65&&fh>28)text(Math.round(d.h*10)/10+' mm',fx+fw/2,fy+fh*.65,10,'#3b6b5b')}})}else if(n.kind==='rail'){line(a+7,b+Math.min(18,hh*.2),a+ww-7,b+Math.min(18,hh*.2),'#829189',3);if(ww>40&&hh>35){for(let j of [.33,.66]){let xx=a+ww*j,yy=b+Math.min(18,hh*.2);line(xx,yy,xx,yy+9);line(xx,yy+9,xx-12,yy+20);line(xx-12,yy+20,xx+12,yy+20);line(xx+12,yy+20,xx,yy+9)}}}else if(sel&&hh>24&&ww>24)text('+',a+ww/2,b+hh/2,21,'#2b8c7c');if(interactive)hits.push({type:'cell',id:n.id,x:a,y:b,w:ww,h:hh});if(interactive&&hh>38&&ww>45&&n.kind==='empty'&&!showFronts)text(Math.round(ww/s)+' × '+Math.round(hh/s),a+ww/2,b+hh-12,10,'#7b9288')}
node(c.tree,ix,iy,iw,ih);if(!showFronts||!frontGroups(c).length){const shell=CabinetUI.geometry(c,project.board);if(shell)for(const k of shell.filter(k=>k.kind==='appliance'||k.kind==='reference'||k.name.startsWith('Pasek'))){const ax=x+k.x*s,ay=y+(c.h-k.z-k.h)*s,aw=k.w*s,ah=k.h*s,kind=CabinetUI.config(c)?.purpose;rect(ax,ay,aw,ah,k.kind==='appliance'?'#aabbb5':k.color,'#8ba69a',.6);if(k.name==='Urządzenie'&&['oven','microwave'].includes(kind)){rect(ax+aw*.08,ay+ah*.22,aw*.84,ah*.62,'#526662','#647d75');line(ax+aw*.22,ay+ah*.15,ax+aw*.78,ay+ah*.15,'#526661',2)}if(k.name==='Lodówka'){line(ax,ay+ah*.72,ax+aw,ay+ah*.72,'#80928b');line(ax+aw*.88,ay+ah*.3,ax+aw*.88,ay+ah*.46,'#61766f',2)}if(k.name==='Okap')line(ax+aw*.2,ay+ah*.7,ax+aw*.8,ay+ah*.7,'#61766f',2)}}drawerLayers.forEach(draw=>draw());
 if(showFronts)for(const q of kitFaces(c))rect(x+q.x*s,y+(c.h-q.z-q.h)*s,q.w*s,q.h*s,palette[frontFinish(c)]||col,'#80705b');
 if(showFronts)for(const {l,n,cfg} of frontGroups(c))for(const d of l.panels){const a=x+d.x*s,b=y+d.y*s,ww=d.w*s,hh=d.h*s;const frontSel=interactive&&selectionType==='front'&&n.id===selected;rect(a,b,ww,hh,frontSel?'#a7d2c4':palette[frontFinish(c)]||col,frontSel?'#087f71':'#9e896d',frontSel?2:1.5);if(interactive)hits.push({type:'front',id:n.id,x:a,y:b,w:ww,h:hh});if(d.row.method==='handle'){const hx=a+(d.row.side==='left'?ww-7:7);if(cfg.type==='swing')line(hx,b+hh*.44,hx,b+hh*.56,'#5d6e63',2);else line(a+ww*.44,b+hh-8,a+ww*.56,b+hh-8,'#5d6e63',2)}}}
// Display state only. The project keeps the closed geometry for dimensions.
// Temporary positions for the cabinet preview. Never persisted in project JSON.
const PreviewMotion=(()=>{
  let owner=null,signature='',frame=null,last=null,picked=null;
  const states=new Map();
  const key=(kind,id,index)=>JSON.stringify([kind,id,index]);
  const at=(kind,id,index)=>states.get(key(kind,id,index))?.value||0;
  const opening=()=>[...states.values()].some(s=>s.target===1);
  function sync(){
    const c=level==='cabinet'&&view==='iso'?C():null;
    const next=c?JSON.stringify([c.tree,c.w,c.h,c.d,c.cabinetConfig,project.board,project.gap,showFronts,showMounts]):'';
    if(c===owner&&signature===next)return;
    owner=c;signature=next;states.clear();picked=null;
    if(frame!==null)cancelAnimationFrame(frame);
    frame=last=null;
  }
  function entry(kind,id,index){
    const k=key(kind,id,index);
    if(!states.has(k))states.set(k,{kind,id,index,value:0,target:0,doors:[]});
    return states.get(k);
  }
  function door(s,target){
    s.target=target;
    if(!target)for(const d of states.values())if(d.doors.includes(s))d.target=0;
  }
  function advance(ms){
    const rows=[...states.values()];
    for(const s of rows){
      if(s.target===s.value)continue;
      if(s.target&&s.doors.some(f=>f.value<1))continue;
      if(!s.target&&s.kind==='front'&&rows.some(d=>d.value>0&&d.doors.includes(s)))continue;
      const delta=ms/(s.kind==='drawer'?390:520);
      s.value+=Math.sign(s.target-s.value)*Math.min(delta,Math.abs(s.target-s.value));
    }
    return rows.some(s=>s.target!==s.value);
  }
  function tick(time){
    const more=advance(last===null?0:Math.min(80,time-last));
    last=more?time:null;frame=more?requestAnimationFrame(tick):null;
    if(Studio3D.active())Studio3D.animate();else draw();
  }
  function play(){
    if(typeof requestAnimationFrame!=='function'||globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches){
      advance(600);advance(600);
    }else if(frame===null)frame=requestAnimationFrame(tick);
    render();
  }
  function toggle(kind,id,index){
    sync();
    picked={kind,id,index};
    const s=entry(kind,id,index);
    if(kind==='front'||kind==='kit')door(s,1-s.target);
    else{
      s.target=1-s.target;
      if(s.target&&showFronts){
        s.doors=[];
        for(const n of frontAncestors(C(),id)){
          const cfg=FrontUI.config(n);if(!cfg||cfg.type==='slide')continue;
          cfg.rows.forEach((_,i)=>{const f=entry('front',n.id,i);door(f,1);s.doors.push(f)});
        }
      }
    }
    play();
  }
  function all(){
    sync();
    if(opening())for(const s of states.values())s.target=0;
    else{
      showFronts=true;showMounts=false;sync();
      kitFaces(C()).forEach((f,i)=>{if(f.action!=='fixed')door(entry('kit',C().tree.id,f.index??i),1)});
      for(const {n,cfg} of frontGroups(C()))if(cfg.type!=='slide')
        cfg.rows.forEach((_,i)=>door(entry('front',n.id,i),1));
    }
    play();
  }
  const matches=d=>!picked||!d.motion||d.id!==picked.id||d.motion!==picked.kind||d.index===picked.index;
  return {sync,at,opening,toggle,all,matches};
})();

function movingFace(d,cfg,l,c,t){
 const open=t*t*(3-2*t),p=cabBoard(c),y=cfg.fit==='inset'?0:-p;
 const a=open*Math.PI/2,sw=cfg.type==='swing',flip=d.row.side==='right';
 const pose=(u,v,b)=>{
   let X=d.x+u,Y=y+b,Z=c.h-d.y-v;
   if(sw){
     const wide=['wide','widePush'].includes(d.row.system);
     const angle=a*(wide?(d.row.brand==='GTV'?165:155):90)/90;
     const sign=flip?-1:1,dist=flip?d.w-u:u;
     X=d.x+(flip?d.w:0)+sign*(dist*Math.cos(angle)+b*Math.sin(angle));
     Y=y-dist*Math.sin(angle)+b*Math.cos(angle);
   }else if(cfg.type==='parallel'){
     Z+=open*(d.h+25);Y-=Math.sin(a)*110;
   }else if(cfg.type==='fold'){
     const half=l.panels[0].h,gap=d.y-l.rows[0].y-half;
     const bend=a*.9,lower=d.panel===1;
     const dist=lower?half+gap+v:v;
     Z=c.h-l.rows[0].y-dist*Math.cos(bend)-b*Math.sin(lower?-bend:bend);
     Y=y-(lower?half+gap-v:v)*Math.sin(bend)+b*Math.cos(bend);
   }else if(cfg.type!=='slide'){
     const down=cfg.type==='drop',dist=down?d.h-v:v,sign=down?-1:1;
     Z=c.h-d.y-(down?d.h:0)-sign*(dist*Math.cos(a)+b*Math.sin(a));
     Y=y-dist*Math.sin(a)+b*Math.cos(a);
     if(cfg.type==='over'){Z+=open*125;Y+=open*d.h*.7}
   }
   return [X,Y,Z];
 };
 return [0,p].flatMap(b=>[[0,0],[d.w,0],[d.w,d.h],[0,d.h]].map(([u,v])=>pose(u,v,b)));
}
function drawIso(){let furniture=level==='room'?project.furniture:level==='furniture'?[F()]:[{...F(),cabinets:[C()]}];furniture=furniture.filter(f=>f?.cabinets?.length);if(!furniture.length){text('Dodaj mebel, aby zobaczyć podgląd.',W/2,H/2,15);return}let total=level==='room'?Math.max(project.room.w,...furniture.map(f=>f.x+(f.rotation%180?furnitureDepth(f):furnitureWidth(f)))):level==='cabinet'?C().w:furniture.reduce((a,f)=>a+furnitureWidth(f),0),maxH=Math.max(...furniture.map(f=>level==='cabinet'?C().h:furnitureLayout(f).height)),sc=Math.min((W-90)/(total*.95+1200),(H-100)/(maxH+850))*zoom;sc=Math.max(.02,sc);let ox=W/2-total*sc*.43,oy=H*.75;let zShift=0,roomFurniture=null,pose=null;function pt(x,y,z){if(pose){const [a,b]=itemPoint(pose.item,x-pose.x,y-pose.y);x=a+pose.baseX;y=b+pose.baseY;}if(roomFurniture){const [rx,ry]=rotatePlan(roomFurniture,x-roomFurniture.x,y-roomFurniture.y);x=roomFurniture.x+rx;y=roomFurniture.y+ry}return [ox+(x+y*.52)*sc,oy+(y*.26-x*.14-z)*sc]}function poly(points,fill){ctx.beginPath();points.forEach((p,i)=>{let q=pt(...p);i?ctx.lineTo(...q):ctx.moveTo(...q)});ctx.closePath();ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle='#788a7b';ctx.lineWidth=.8;ctx.stroke()}function box(x,y,z,w,d,h,col,p,c){const raw=showRaw&&p?CabinetUI.visibleRaw(p,c):[];z+=zShift;poly([[x,y,z+h],[x+w,y,z+h],[x+w,y+d,z+h],[x,y+d,z+h]],raw.includes(2)?'#e32a35':p?col:'#e4d7bf');poly([[x+w,y,z],[x+w,y+d,z],[x+w,y+d,z+h],[x+w,y,z+h]],raw.includes(0)?'#e32a35':p?col:'#aa987b');poly([[x,y,z],[x+w,y,z],[x+w,y,z+h],[x,y,z+h]],raw.includes(4)?'#e32a35':col)}
if(level==='room'){poly([[0,0,0],[project.room.w,0,0],[project.room.w,project.room.h,0],[0,project.room.h,0]],'#e8e9df')}
let off=0;for(let f of furniture){roomFurniture=level==='room'?f:null;const items=level==='cabinet'?[{c:C(),x:0,y:0,z:0}]:furnitureLayout(f).items.sort((a,b)=>a.row===b.row?a.x-b.x:a.row==='lower'?-1:1);for(const item of items){const c=item.c,xx=(level==='room'?f.x:off)+item.x,yy=(level==='room'?f.y:0)+item.y;zShift=item.z;pose={item,x:xx,y:yy,baseX:level==='room'?f.x:off,baseY:level==='room'?f.y:0};if(item.extra){if(!['gap','filler'].includes(c.type))box(xx,yy,0,c.w,c.d,c.h,'#aabdb7');const q=extraPanel(c);if(q&&(showFronts||c.type==='filler'))box(xx+q.x,yy-q.d,q.z,q.w,q.d,q.h,'#cfb58f');continue}if(CornerUI.has(c)){
 const m=cornerModel(c);if(m.error)continue;
 for(const p of m.pieces){
   if(p.points)poly(p.points.map(([x,y])=>[xx+x,yy+y,zShift+p.z+p.h]),p.kind==='metal'?'#9caaaa':palette[c.material]);
   else if(!p.angle)box(xx+p.x,yy+p.y,p.z,p.w,p.d,p.h,p.kind==='support'?'#677878':palette[c.material]);
 }
 if(showFronts)for(const q of m.faces){
   const f=CornerUI.pose(m,q,PreviewMotion.at('kit',c.tree.id,q.index));
   const dx=Math.cos(f.angle)*q.w/2,dy=Math.sin(f.angle)*q.w/2;
   poly([[-1,0],[1,0],[1,q.h],[-1,q.h]].map(([sign,z])=>[xx+f.x+sign*dx,yy+f.y+sign*dy,zShift+q.z+z]),palette[frontFinish(c)]);
 }
 continue;
}let p=cabBoard(c),col=palette[c.material]||'#cfb58f',shell=CabinetUI.geometry(c,project.board);if(shell){for(const k of shell.flatMap(CabinetUI.visualPieces).filter(k=>k.name!=='Bok prawy'&&k.name!=='Góra'&&!k.name.startsWith('Pasek')&&k.kind!=='appliance'&&!(k.name==='Cokół'&&level!=='cabinet'&&furnitureLayout(f).plinths.some(t=>(t.arm||0)===(item.arm||0)&&t.x<=item.x&&t.x+t.w>=item.x+c.w))))box(xx+k.x,yy+k.y,k.z,k.w,k.d,k.h,k.color,k,c)}else{box(xx,yy+c.d-p,0,c.w,p,c.h,'#e3daca');box(xx,yy,0,p,c.d,c.h,col);box(xx+p,yy,0,c.w-2*p,c.d,p,col);}const construction=CabinetUI.resolveConstruction(c,project.board);for(const p of construction.interior)box(xx+p.x,yy+p.y,p.z,p.w,p.d,p.h,p.color,p,c);
const frontLayers=[];visit(c.tree,n=>{if(n.axis)return;const op=construction.openings.find(x=>x.id===n.id);if(!op)return;if(n.kind==='drawers'){frontLayers.push(()=>{const l=drawerGeometry(c,n),fit=DrawerUI.config(n).fit;if(l)for(const d of l.rows)if(d.w>0&&d.h>0)box(xx+d.x,yy+(fit==='overlay'?-p:fit==='internal'?drawerContext(c,n.id).behind:0),c.h-d.y-d.h,d.w,p,d.h,col)})}else if(n.kind==='rail')box(xx+op.x,yy+c.d*.45,op.z+op.h*.8,op.w,12,12,'#899891')});if(shell){for(const k of shell.flatMap(CabinetUI.visualPieces).filter(k=>k.kind==='appliance'||k.name==='Bok prawy'||k.name==='Góra'||k.name.startsWith('Pasek')))box(xx+k.x,yy+k.y,k.z,k.w,k.d,k.h,k.color,k,c)}else{box(xx+c.w-p,yy,0,p,c.d,c.h,col);box(xx,yy,c.h-p,c.w,c.d,p,col);}frontLayers.forEach(draw=>draw());if(showFronts)kitFaces(c).forEach((q,i)=>{
 const a=PreviewMotion.at('kit',c.tree.id,i),color=palette[frontFinish(c)]||col;
 if(a&&q.action==='swing'){
   const v=movingFace({x:q.x,y:c.h-q.z-q.h,w:q.w,h:q.h,row:{side:q.hand}},{type:'swing'},null,c,a);
   poly(v.slice(0,4).map(([x,y,z])=>[xx+x,yy+y,z+zShift]),color);
 }else box(xx+q.x,yy+q.y-(q.action==='pull'?a*c.d*.8:0),q.z,q.w,q.d,q.h,color);
});if(showFronts)for(const {n,l,cfg} of frontGroups(c))for(const d of l.panels)if(d.w>0&&d.h>0){
 const frontAngle=PreviewMotion.at('front',n.id,d.index);
 if(level!=='cabinet'||!frontAngle||cfg.type==='slide')box(xx+d.x,yy-(cfg.fit==='inset'?0:p),c.h-d.y-d.h,d.w,p,d.h,'#e3d5bd');
 else{
   const vertices=movingFace(d,cfg,l,c,frontAngle);
   const faces=[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]];
   const depth=ids=>ids.reduce((sum,i)=>sum+vertices[i][1]-.52*vertices[i][0]+.33*vertices[i][2],0);
   faces.sort((a,b)=>depth(b)-depth(a)).forEach(ids=>poly(ids.map(i=>vertices[i]),ids.includes(0)&&ids.includes(2)||ids.includes(4)&&ids.includes(6)?'#e3d5bd':'#ac957a'));
 }
}
if(level==='cabinet'&&showMounts){for(const m of construction.mounts){const a=m.point,b=a.map((v,i)=>v-m.axis[i]*(m.insertion?.host??0)),e=a.map((v,i)=>v+m.axis[i]*(m.insertion?.target??m.length??10));const A=pt(xx+b[0],yy+b[1],b[2]+zShift),B=pt(xx+e[0],yy+e[1],e[2]+zShift),S=pt(xx+a[0],yy+a[1],a[2]+zShift),color=m.type==='pin'?'#308b79':m.type==='dowel'?'#b18c52':'#344851';line(...A,...B,color,2);ctx.beginPath();ctx.arc(S[0],S[1],3,0,Math.PI*2);ctx.fillStyle=color;ctx.fill()}for(const m of construction.supportSites){const a=m.point,A=pt(xx+a[0],yy+a[1],a[2]+zShift);ctx.beginPath();ctx.arc(A[0],A[1],5,0,Math.PI*2);ctx.strokeStyle='#c48b37';ctx.lineWidth=2;ctx.stroke()}}}pose=null;if(level!=='cabinet'){const l=furnitureLayout(f);zShift=0;for(const t of [...l.worktops,...l.plinths]){pose={item:t,x:(level==='room'?f.x:off)+t.x,y:(level==='room'?f.y:0)+t.y,baseX:level==='room'?f.x:off,baseY:level==='room'?f.y:0};if(t.contour)poly(t.contour.points.map(([x,y])=>[(level==='room'?f.x:off)+t.x+x,(level==='room'?f.y:0)+t.y+y,t.z+t.h]),'#c39d6c');else box((level==='room'?f.x:off)+t.x,(level==='room'?f.y:0)+t.y,t.z,t.w,t.d,t.h,l.worktops.includes(t)?'#c39d6c' :'#b4a78e');}pose=null;for(const t of l.worktops)for(const a of t.members){const purpose=CabinetUI.config(a.c)?.purpose,xx=(level==='room'?f.x:off)+a.x,yy=(level==='room'?f.y:0)+t.y,z=t.z+t.h;pose={item:t,x:(level==='room'?f.x:off)+t.x,y:yy,baseX:level==='room'?f.x:off,baseY:level==='room'?f.y:0};if(purpose==='sink'){box(xx+a.c.w*.18,yy+t.d*.22,z,a.c.w*.64,t.d*.55,4,'#a4b9b3');box(xx+a.c.w*.55,yy+t.d*.75,z,14,14,80,'#8ba69d');box(xx+a.c.w*.55,yy+t.d*.60,z+65,14,t.d*.15,14,'#8ba69d')}if(purpose==='hob')box(xx+a.c.w*.1,yy+t.d*.15,z,a.c.w*.8,t.d*.7,4,'#546461')}}pose=null;off+=furnitureWidth(f)}text('Podgląd aksonometryczny · geometria demonstracyjna',W/2,30,13)}
function point(e){let r=canvas.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}}function hit(p){return hits.findLast(h=>p.x>=h.x&&p.x<=h.x+h.w&&p.y>=h.y&&p.y<=h.y+h.h)}function segment(p){return segments.findLast(s=>s.axis==='x'?Math.abs(p.x-s.x)<7&&p.y>=s.y&&p.y<=s.y+s.h:Math.abs(p.y-s.y)<7&&p.x>=s.x&&p.x<=s.x+s.w)}
canvas.addEventListener('pointerdown',e=>{if(view!=='plan')return;let p=point(e),h=hit(p);if(level==='room'&&mode&&['door','window','wall'].includes(mode)){let r=project.room,tr=transform,xx=clamp(Math.round((p.x-tr.x)/tr.s/50)*50,0,r.w),yy=clamp(Math.round((p.y-tr.y)/tr.s/50)*50,0,r.h);if(mode==='wall'){if(!wallStart){wallStart={x:xx,y:yy};draw();return}let a=wallStart;commit(()=>r.walls.push({x1:a.x,y1:a.y,x2:xx,y2:yy}));wallStart=null;draw();return}let side=['left','right','top','bottom'][[xx,r.w-xx,yy,r.h-yy].indexOf(Math.min(xx,r.w-xx,yy,r.h-yy))];let w=mode==='door'?850:1100;commit(()=>r.openings.push({kind:mode,side,w,x:side==='left'?0:side==='right'?r.w:clamp(xx-w/2,0,r.w-w),y:side==='top'?0:side==='bottom'?r.h:clamp(yy-w/2,0,r.h-w)}));return}
if(level==='cabinet'){if(mode==='copyEquipment'){if(h?.type==='cell')copyEquipmentTo(h.id);else notify('Kliknij puste pole docelowe.');return}if(h?.type==='front'){selected=h.id;selectionType='front';render();return}let s=segment(p);if(s){let before=capture();selected=s.model.id;selectionType='partition';drag={type:'segment',s,before,moved:false,startRatio:s.model.ratio};canvas.setPointerCapture(e.pointerId);render();return}if(h?.type==='cell'){selected=h.id;selectionType='cell';render();return}}
if(h?.type==='module'){
 fi=h.fi;ci=h.extra?ci:h.i;extraSelected=h.extra?h.i:null;kitchenArm=h.arm;
 const d=startSingle(F(),h.id),angle=(F().rotation+90*h.arm)*Math.PI/180;
 drag=beginPlanDrag({...d,x:p.x,y:p.y,axis:[Math.cos(angle),Math.sin(angle)],wallAxis:roomSide?{bottom:[-1,0],left:[0,-1],top:[1,0],right:[0,1]}[roomSide]:null});
 canvas.setPointerCapture(e.pointerId);render();return;
}
if(h?.type==='cabinet'||h?.type==='extra'){const before=capture();if(h.type==='extra')extraSelected=h.i;else{ci=h.i;extraSelected=null}selected=null;selectionType='cell';drag=isKitchen(F())?{...startSingle(F(),selectedSlot()),before,x:p.x,y:p.y,axis:[1,0]}:{type:'cabinet',before,x:p.x,start:h.i,target:h.i,moved:false};canvas.setPointerCapture(e.pointerId);render()}if(h?.type==='furniture'){fi=h.i;ci=0;kitchenArm=C()?.arm||0;extraSelected=null;selected=null;selectionType='cell';drag=beginPlanDrag({type:'furniture',f:F(),frame:transform,before:capture(),x:p.x,y:p.y,fx:F().x,fy:F().y,moved:false});canvas.setPointerCapture(e.pointerId);render()}});
canvas.addEventListener('pointermove',e=>{let p=point(e);if(!drag){let s=segment(p);canvas.style.cursor=s?s.axis==='x'?'ew-resize':'ns-resize':mode?'crosshair':hit(p)?'pointer':'default';return}if(drag.boxes){movePlan(drag,p);draw();return}if(drag.type==='single'){slideSingle(drag,((p.x-drag.x)*drag.axis[0]+(p.y-drag.y)*drag.axis[1])/drag.frame.s);draw();return}if(drag.type==='segment'){let s=drag.s;let r=clamp(((s.axis==='x'?p.x:p.y)-s.start)/s.pixels,.08,.92);drag.moved=Math.abs(drag.startRatio-r)>.003;s.model.ratio=drag.moved?r:drag.startRatio;draw()}if(drag.type==='cabinet'){const l=activeElevation(F()),start=l.items.find(a=>a.i===drag.start),center=start.x+start.c.w/2+(p.x-drag.x)/transform.s;let target=start;for(const item of l.items.filter(a=>a.row===start.row)){if(center<start.x+start.c.w/2&&item.x+item.c.w/2>=center&&item.x<target.x)target=item;if(center>start.x+start.c.w/2&&item.x+item.c.w/2<=center&&item.x>target.x)target=item}drag.target=target.i;drag.moved=target.i!==drag.start;draw()}});
function stopDrag(){if(drag?.type==='single'){const d=drag;drag=null;
 if(d.moved&&d.boxes&&d.a&&!d.wallAxis){const a=furnitureLayout(d.f).items.find(x=>x.id===d.a.id),side=nearestRoomWall(d.f,a);if(side&&!relocateWall(d.f,a.id,side)){d.moved=false;d.blocked=true;}}
 endSingle(d);return}if(drag){const moved=drag.moved;if(moved&&drag.type==='cabinet')moveCabinetTo(drag.target);if(moved){undoStack.push(drag.before);if(undoStack.length>80)undoStack.shift();redoStack=[]}drag=null;render();if(moved)saveDraft()}}canvas.addEventListener('pointerup',stopDrag);canvas.addEventListener('pointercancel',()=>{if(drag){const before=drag.before;drag=null;restore(before)}});canvas.addEventListener('dblclick',e=>{let h=hit(point(e));if(h?.type==='module'){fi=h.fi;ci=h.extra?ci:h.i;extraSelected=h.extra?h.i:null;if(!roomSide||!h.extra)navigate(roomSide?'cabinet':'furniture')}else if(h?.type==='furniture'){fi=h.i;ci=0;navigate('furniture')}else if(h?.type==='cabinet'){ci=h.i;extraSelected=null;navigate('cabinet')}else if(h?.type==='front'){selected=h.id;selectionType='front';frontEditor()}else if(h?.type==='cell'){selected=h.id;selectionType='cell';if(getNode(selected)?.kind==='drawers')drawerEditor();else act('editCell')}});
canvas.addEventListener('wheel',e=>{if(e.ctrlKey){e.preventDefault();zoom=clamp(zoom+(e.deltaY>0?-.1:.1),.4,2.5);render()}},{passive:false});
function activeCabs(){return level==='room'?project.furniture.flatMap(f=>f.cabinets):level==='furniture'?F()?.cabinets||[]:C()?[C()]:[]}
function cabNumber(c){
 const f=project.furniture.find(f=>f.cabinets.includes(c));
 return f.cabinets.indexOf(c)+1;
}
function cabCode(c){
 const i=project.furniture.findIndex(f=>f.cabinets.includes(c));
 return (project.furniture.length>1?'M'+(i+1)+' · ':'')+'K'+cabNumber(c);
}
function sharedParts(){
 if(level==='cabinet')return [];
 return (level==='room'?project.furniture:[F()]).flatMap(f=>{
   const layout=furnitureLayout(f), prefix='M'+(project.furniture.indexOf(f)+1)+' · ';
   const entry=(name,w,h,t)=>({name:prefix+name,w,h,n:1,material:'Do ustalenia · '+t+' mm'});
   return [...layout.worktops.map((a,i)=>a.contour?{...entry(a.contour.name+' · '+(i+1),a.w,a.d,a.h),cutLength:a.contour.cutLength}:entry('Blat '+(i+1)+' (obrys)',a.w,a.d,a.h)),
     ...layout.plinths.map((a,i)=>entry('Cokół wspólny '+(i+1),a.w,a.h,a.d)),
     ...layout.items.filter(a=>a.extra).map(a=>extraPanel(a.c)).filter(Boolean).map((q,i)=>({...entry(q.name+' '+(i+1),q.w,q.h,q.d),band:2*(q.w+q.h)}))];
 });
}
function parts(){let rows=[];for(let [i,c] of activeCabs().entries()){if(CornerUI.has(c)){
 const m=cornerModel(c);
 for(const p of m.pieces)if(p.cut)rows.push({name:cabCode(c)+' · '+p.name,w:p.cut[0],h:p.cut[1],n:1,material:c.material,band:p.band,cutLength:p.cutLength,grain:c.material==='Dąb naturalny'?(c.rotateBody?'B':'A'):'—'});
 for(const q of m.faces)rows.push({name:cabCode(c)+' · '+q.name,w:q.w,h:q.h,n:1,material:frontFinish(c),band:2*(q.w+q.h),grain:frontFinish(c)==='Dąb naturalny'?(c.grain==='horizontal'?'A':'B'):'—'});
 continue;
}let p=cabBoard(c);const add=(name,w,h,n=1,material=c.material,panel)=>rows.push({name:cabCode(c)+' · '+name+(panel?.notch?' · wycięcie z tyłu na środku '+panel.notch+' × '+panel.notch:''),
 cutLength:panel?.notch?2*(w+h+panel.notch):undefined,w,h,n,material,band:panel?CabinetUI.edging(panel,c)?.mm??0:undefined,grain:material==='Dąb naturalny'?(c.rotateBody?'B':'A'):'—'});const construction=CabinetUI.resolveConstruction(c,project.board),shell=CabinetUI.config(c)?construction.shell:null,codes=new Map(CabinetUI.mountingPlan(construction).map(s=>[s.part.id,s.code]));if(shell){for(const k of shell)if(k.cut&&!(k.name==='Cokół'&&level!=='cabinet'&&project.furniture.some(f=>f.cabinets.includes(c)&&furnitureLayout(f).plinths.some(t=>{const a=furnitureLayout(f).items.find(a=>a.c===c);return a&&(t.arm||0)===(a.arm||0)&&t.x<=a.x&&t.x+t.w>=a.x+c.w}))))add((codes.get(k.id)?codes.get(k.id)+' · ':'')+k.name,k.cut[0],k.cut[1],1,k.kind==='hdf'?'HDF 3 mm':c.material,k)}else{add('Bok',c.h,c.d,2);add('Góra / dół',c.w-2*p,c.d,2);add('Plecy',c.w,c.h);if(c.plinth)add('Cokół',c.w,c.plinth);}if(c.filler)add('Blenda',c.h,c.filler);for(const p of construction.interior)add((codes.get(p.id)?codes.get(p.id)+' · ':'')+p.name,p.cut[0],p.cut[1],1,c.material,p);
 const facade=(name,d)=>rows.push({name:cabCode(c)+' · '+name,w:d.w,h:d.h,n:1,material:frontFinish(c),band:2*(d.w+d.h),grain:frontFinish(c)==='Dąb naturalny'?(c.grain==='horizontal'?'A':'B'):'—'});
 for(const q of kitFaces(c))facade(q.name,q);
 visit(c.tree,node=>{if(!node.axis&&node.kind==='drawers'){const l=drawerGeometry(c,node);if(l&&l.ok)for(const d of l.rows)facade('Front szuflady '+(d.index+1)+(DrawerUI.config(node).fit==='internal'?' (wewnętrzny, schemat)':''),d)}});for(const {l} of frontGroups(c))if(l.ok)for(const d of l.panels)facade('Front drzwiczek',d)}return rows}
function equipmentProblems(c){
 const errors=frontGroups(c).flatMap(({l})=>l.problems);const err=CabinetUI.kitError(c,cabBoard(c),project.gap);if(err)errors.push(err);
 visit(c.tree,n=>{
   if(n.kind!=='drawers')return;
   const l=drawerGeometry(c,n);
   errors.push(...(l?.problems??['Brak miejsca na szuflady.']));
   if(frontAncestors(c,n.id).some(x=>FrontUI.config(x))&&DrawerUI.config(n).fit!=='internal')
     errors.push('Za drzwiami wybierz szuflady wewnętrzne.');
 });
 return [...new Set(errors)];
}
function documentProblems(){
 const errors=[];
 for(const c of activeCabs()){
   const g=CabinetUI.resolveConstruction(c,project.board);
   const messages=[...g.warnings.filter(w=>!['legacy','wall','back','board','appliance'].includes(w.id)).map(w=>w.message),...equipmentProblems(c)];
   if(g.collisionReport.unresolved.length&&!messages.length)messages.push('Sprawdź połączenia w zakładce Montaż.');
   for(const message of new Set(messages))errors.push(cabCode(c)+' · '+message);
 }
 if(level!=='cabinet')for(const f of level==='room'?project.furniture:[F()]){
   const l=furnitureLayout(f);
   if(l.collision)errors.push(f.name+' · Szafki nachodzą na siebie.');
 }
 return errors;
}
// Nominal dimensions after edging. The cut shop must confirm its own allowances.
function sampleCard(){
 if(level!=='cabinet'||C()?.reference!=='gtv18-v1'||documentProblems().length)return null;
 const c=C(),g=CabinetUI.resolveConstruction(c,project.board);
 if(!g.reference||g.warnings.length||g.collisionReport.supportConflicts.length||
    !['full','rails'].includes(c.cabinetConfig.roof)||!g.mounts.some(m=>m.type==='pin'))return null;
 const sheets=CabinetUI.mountingPlan(g);
 if(sheets.some(s=>!s.part.cut||s.part.cut.some(v=>!Number.isFinite(v)||v<=0)))return null;
 const rows=sheets.map(({part:p,code})=>{
   const [a,b]=p.cut,hdf=p.kind==='hdf',side=p.id.endsWith('/left')||p.id.endsWith('/right');
   // Front is an A-length edge, including the vertical edges of both sides.
   const band=!!CabinetUI.edging(p,c)?.covered.includes(4);
   return {code,name:p.name,a,b,material:hdf?'HDF':c.material,t:hdf?3:18,
     grain:hdf?'—':c.rotateBody?'B · głębokość':side?'A · pion':'A · szerokość',band};
 });
 const total=rows.reduce((n,r)=>n+(r.band?r.a:0),0);
 const points=sheets.flatMap(s=>s.faces.flatMap(f=>f.points.map(p=>[
   s.code,p.code,f.label+' ('+f.face+')',p.role==='planning'?'Strefa płytki':mountLabels[p.type],
   docMM(p.u),docMM(p.v),p.otherCode||'—',p.role==='planning'?'Brak otworów płytki':'Ø i głębokość do sprawdzenia'
 ])));
 return {rows,points,total,kit:g.kit,productionReady:false};
}
function sampleTable(card){
 const head=['ID','Element','A × B [mm]','Materiał [mm]','Słoje','Obrzeże'];
 const rows=card.rows.map(r=>[r.code,r.name,docMM(r.a)+' × '+docMM(r.b),r.material+' '+r.t,r.grain,r.band?'Przód · A':'—']);
 return '<div class="trial-table"><table><thead><tr>'+head.map(h=>'<th>'+h+'</th>').join('')+
 '</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(x=>'<td>'+esc(x)+'</td>').join('')+'</tr>').join('')+
 '</tbody></table></div>';
}
function sampleReview(card){
 const c=C();
 return '<section class="reference-guide trial"><h3>Karta kontroli · '+(c.cabinetConfig.roof==='full'?'Pełna góra':'Pod blat')+'</h3>'+
 '<p>'+[c.w,c.h,c.d].map(docMM).join(' × ')+' mm bez nóżek · głębokość z HDF · po 1 szt. każdej części</p>'+
 sampleTable(card)+'<p><b>'+docMM(card.total/1000)+' m obrzeża netto</b> · wariant minimalny na przednich krawędziach. Sprawdź widoczne boki, kolor i grubość taśmy. Wymiary po oklejeniu. Potwierdź z zakładem, kto odejmuje obrzeże.</p>'+
 '<div class="trial-actions"><button class="primary" data-doc="trial">Karta kontroli CSV</button><button data-doc="points">Punkty kontrolne CSV</button><button data-doc="printTrial">Drukuj kartę</button></div>'+
 '<details><summary>Kontrola na próbce</summary><p>'+card.kit.map(k=>k.count+' × '+esc(k.sku||k.label)).join(' · ')+'</p>'+
 '<p>GTV · konfirmat 7 × 50, łeb Ø10. Podpórka MR-11 ma trzpień Ø5 długości 7,7 mm. To wymiary części. Sprawdź na odpadzie profil otworu i osadzenie podpórki. Przyłóż płytkę 40 × 48 mm i zmierz osie jej czterech otworów. Dobierz wkręty do dna i HDF. Sprawdź ich tor względem innych mocowań.</p>'+
 '<p>Przekątna korpusu w widoku z przodu '+docMM(Math.round(Math.hypot(c.w,c.h)*10)/10)+' mm. Zmierz obie przed przykręceniem pleców.</p>'+
 '<p>Przekątne ______ / ______ mm　 Luz półki L / P ______ / ______ mm</p>'+
 '<p>□ Krawędzie i słoje　 □ Połączenia　 □ Plecy　 □ Nóżki　 □ Stateczność i zabezpieczenie</p>'+
 '<p>Uwagi ______________________________________　 Data __________</p></details>'+
 '<small>Próba · brak zatwierdzonych wierceń, mocowań i nośności. Nie używaj do zamówienia ani CNC.</small></section>';
}
function trialCSV(kind){
 const card=sampleCard();
 if(!card)return null;
 const rows=kind==='points'?
 [['Płyta','Punkt','Widok z zewnątrz','Rodzaj','U [mm] od lewej','V [mm] od dołu','Para','Weryfikacja'],...card.points]:
 [['ID','Element','A gotowe [mm]','B gotowe [mm]','Szt.','Materiał','Grubość [mm]','Słoje','Przód A','Tył A','Początek B','Koniec B'],
 ...card.rows.map(r=>[r.code,r.name,docMM(r.a),docMM(r.b),1,r.material,r.t,r.grain,r.band?'Propozycja':'—','—','—','—'])];
 return rows.map((row,i)=>[...row,i?'PRÓBA · nie do produkcji':'Status'].map(x=>{
   const s=String(x);
   return '"'+(/^[\s]*[=+@-]/.test(s)?"'":'')+s.replaceAll('"','""')+'"';
 }).join(';')).join('\r\n');
}
function partsCSV(){
 if(documentProblems().length)return null;
 const quote=x=>'"'+String(x).replaceAll('"','""')+'"';
 return [['Element','Wymiar A','Wymiar B','Ilość','Materiał','Słoje','Obrzeże mm/szt.','Status'],
   ...[...parts(),...sharedParts()].map(p=>[p.name,docMM(p.w),docMM(p.h),p.n,p.material,p.grain??'—',p.band??'—','DEMO – bez danych do produkcji'])]
   .map(row=>row.map(quote).join(';')).join('\r\n');
}
function hardware(){let arr=[];if(level!=='cabinet')for(const f of level==='room'?project.furniture:[F()])for(const a of furnitureLayout(f).items.filter(a=>a.c.type==='filler'))arr.push(['Blenda','Listwa montażowa lub kątowniki od tyłu','Do dopasowania']);for(let c of activeCabs()){
 if(c.cabinetConfig?.purpose==='hood')arr.push([cabCode(c),'Zawiasy do frontów okapu','Do doboru · frontów '+kitFaces(c).length]);
 if(hasBaskets(c))arr.push([cabCode(c),c.cabinetConfig.baskets==='swing'?'Nerka':'Kosze wysuwane','1 zestaw do doboru']);
 if(CornerUI.has(c)){
   const m=cornerModel(c);if(m.error)continue;
   arr.push([cabCode(c),m.diag?'Zawiasy do frontu skośnego':m.fold?'Zawiasy główne i łączące fronty':'Zawiasy do dwóch frontów narożnych','Do doboru']);
   if(m.k.carousel)arr.push([cabCode(c),'Karuzela ¾','1 zestaw do doboru']);
   arr.push([cabCode(c),c.cabinetConfig.location==='wall'?'Zawieszki':'Nóżki','Do doboru']);continue;
 }
 const g=CabinetUI.resolveConstruction(c,project.board);if(g.kit){
 for(const item of g.kit)arr.push([cabCode(c),[item.label,item.sku].filter(Boolean).join(' · '),item.count+' szt.']);
 arr.push([cabCode(c),'Wkręty do nóżek · rodzaj i długość do ustalenia','Sprawdź płytkę']);
 continue;
 }
 for(const [type,label] of [['confirmat','Konfirmat 7 × 50'],['dowel','Kołek klejony Ø8 × 30 (nominalnie)'],['pin','Podpórka Ø5 (typ do ustalenia)'],['back','Wkręt HDF 3 × 16']]){const n=g.mounts.filter(m=>m.type===type).length;if(n)arr.push(['Konstrukcja',label,n+' szt.'])}for(const [type,label] of [['foot','Nóżki – rozmieszczenie próbne'],['hanger','Zawieszki – strefy do doboru']]){const n=g.supportSites.filter(m=>m.type===type).length;if(n)arr.push(['Podparcie',label,n+' miejsc'])}for(const {cfg,l} of frontGroups(c))arr.push(...FrontUI.hardwareRows(cfg,l).map(r=>l.problems.length?[r[0],r[1],'Do poprawy']:r));visit(c.tree,n=>{if(n.axis)return;if(n.kind==='drawers')arr.push(...DrawerUI.hardwareRows(DrawerUI.config(n)).map(r=>drawerGeometry(c,n)?.problems.length===0?r:[r[0],r[1],'Do poprawy']));if(n.kind==='rail')arr.push(['Drążek','Drążek + wsporniki','1 zest.'])})}return arr}
const docTitles={parts:'Lista formatek',hardware:'Zestawienie okuć',assembly:'Instrukcja montażu',cost:'Szacunkowa wycena'};
const mountLabels={confirmat:'Konfirmat 7 × 50',dowel:'Kołek 8 × 30',pin:'Podpórka Ø5',back:'Wkręt HDF 3 × 16',foot:'Nóżka',hanger:'Zawieszka'};
const mountColors={confirmat:'#344851',dowel:'#9c7139',pin:'#238875',back:'#506f9b',foot:'#bc8534',hanger:'#bc8534'};
const docMM=v=>Number(v.toFixed(6));
function faceDrawing(f){
 const u=f.width,v=f.height,s=Math.min(284/u,132/v),w=u*s,h=v*s,x=48+(284-w)/2,y=35+(132-h)/2,base=y+h;
 // Visible dimensions are true face extents; coordinates below use exactly
 // the same outside-looking orientation as the lower-left diagram origin.
 const marks=f.points.map(m=>{const X=x+m.u*s,Y=base-m.v*s,color=mountColors[m.type];if(m.role==='planning')return '<rect x="'+(X-m.region[0]*s/2)+'" y="'+(Y-m.region[1]*s/2)+'" width="'+m.region[0]*s+'" height="'+m.region[1]*s+'" fill="#e1ae5944" stroke="'+color+'" stroke-dasharray="4 2"><title>'+m.code+' · strefa</title></rect>';return '<g><circle cx="'+X+'" cy="'+Y+'" r="3.2" fill="'+color+'" stroke="#fff" stroke-width=".8"><title>'+m.code+' · '+docMM(m.u)+' / '+docMM(m.v)+' mm</title></circle><text x="'+X+'" y="'+(Y-6)+'" text-anchor="middle" font-size="8" fill="'+color+'">'+m.code+'</text></g>'}).join('');
 return '<svg viewBox="0 0 380 205" role="img" aria-label="'+esc(f.label)+' '+(f.kind==='surface'?'powierzchnia':'krawędź')+'"><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="#f3e7d6" stroke="#9e8a70"/><g stroke="#72857c" stroke-width=".8" fill="none"><path d="M'+x+' '+(y-3)+'V'+(y-14)+' M'+(x+w)+' '+(y-3)+'V'+(y-14)+' M'+x+' '+(y-10)+'H'+(x+w)+' M'+(x-3)+' '+y+'H'+(x-14)+' M'+(x-3)+' '+base+'H'+(x-14)+' M'+(x-10)+' '+y+'V'+base+'"/></g><g font-size="10" fill="#435960" text-anchor="middle"><text x="'+(x+w/2)+'" y="'+(y-15)+'">'+docMM(u)+' mm</text><text x="'+(x-17)+'" y="'+(y+h/2)+'" transform="rotate(-90 '+(x-17)+' '+(y+h/2)+')">'+docMM(v)+' mm</text></g>'+marks+'<path d="M'+x+' '+(base-6)+'V'+base+'h6" fill="none" stroke="#196c58" stroke-width="2"/><text x="'+x+'" y="'+(base+15)+'" font-size="10" fill="#196c58">0,0</text><text x="190" y="199" text-anchor="middle" font-size="10" fill="#536961">U → '+({'X+':'od lewej','X-':'od prawej','Y+':'od przodu','Y-':'od tyłu','Z+':'od dołu','Z-':'od góry'}[f.uAxis])+' · V ↑ '+({'X+':'od lewej','Y+':'od przodu','Z+':'od dołu'}[f.vAxis])+'</text></svg>';
}
function mountingDiagram(g){
 const sheets=CabinetUI.mountingPlan(g);
 return '<div class="plate-list">'+sheets.map((sheet,i)=>{const p=sheet.part,faces=sheet.faces,points=faces.reduce((n,f)=>n+f.points.filter(m=>m.role!=='planning').length,0);
  return '<details class="plate-sheet" '+(i===0?'open':'')+'><summary><span class="plate-code">'+sheet.code+'</span> <strong>'+esc(p.name)+'</strong><span class="plate-meta">'+[p.w,p.d,p.h].map(docMM).join(' × ')+' mm · '+points+' pkt</span></summary>'+(!p.cut?'<p class="notice">Wymiar i obróbka nieustalone.</p>':'')+(faces.length?'<div class="mount-diagrams">'+faces.map(f=>'<figure><figcaption><strong>'+f.label+' '+(f.kind==='surface'?'powierzchnia':'krawędź')+'</strong> · '+f.face+'</figcaption>'+faceDrawing(f)+'<div class="point-table"><table><thead><tr><th>Punkt</th><th>U [mm]</th><th>V [mm]</th><th>Do płyty</th></tr></thead><tbody>'+f.points.map(m=>'<tr><td><span class="point-dot" style="background:'+mountColors[m.type]+'"></span>'+m.code+' · '+esc(mountLabels[m.type])+(m.role==='planning'?' (strefa)':'')+'</td><td>'+docMM(m.u)+'</td><td>'+docMM(m.v)+'</td><td>'+esc(m.otherCode||'—')+'</td></tr>').join('')+'</tbody></table></div></figure>').join('')+'</div>':'<p class="subtle">Brak wyznaczonych punktów. Nie oznacza braku potrzebnych mocowań.</p>')+'</details>';
 }).join('')+'</div>';
}
function assemblySketch(g,step){
 const all=[...g.shell,...g.interior],pieces=all.filter(p=>step.visible.includes(p.id)),focus=new Set(step.focus);
 if(!pieces.length)return '';
 if(step.key==='duct'){
   const p=pieces[0],s=Math.min(300/p.w,140/p.d),w=p.w*s,d=p.d*s,n=p.notch*s,x=180-w/2,l=180-n/2,r=180+n/2;
   return `<svg viewBox="0 0 360 207" role="img" aria-label="Wycięcie na kanał okapu">
     <path d="M${x} 30 H${l} v${n} H${r} V30 H${x+w} v${d} H${x} Z" fill="#ead7bd" stroke="#847763"/>
     <path d="M${l} 30 v${n} H${r} V30" stroke="#08796c" fill="none" stroke-width="3"/>
     <g text-anchor="middle" fill="#254942" font-size="12"><text x="180" y="19">Tył · ${p.notch} × ${p.notch} mm</text>
     <text x="180" y="191">Przód</text></g></svg>`;
 }
 if(step.key==='support'&&g.reference){
  const base=g.shell.find(p=>p.id.endsWith('/bottom')),scale=Math.min(300/base.w,150/base.d);
  const x=(360-base.w*scale)/2,y=15;
  return '<svg viewBox="0 0 360 207" role="img" aria-label="Spód dna, przód na dole"><rect x="'+x+'" y="'+y+'" width="'+base.w*scale+'" height="'+base.d*scale+'" fill="#f3e7d6" stroke="#718278"/>'+
   g.supportSites.map((m,i)=>{
     const u=x+(base.w-m.point[0])*scale,v=y+(base.d-m.point[1])*scale;
     return '<rect x="'+(u-m.region[0]*scale/2)+'" y="'+(v-m.region[1]*scale/2)+'" width="'+m.region[0]*scale+'" height="'+m.region[1]*scale+'" fill="#e1ae59" stroke="#775723"/><text x="'+u+'" y="'+(v+(v<90?24:-14))+'" text-anchor="middle" font-size="11">S'+(i+1)+'</text>';
   }).join('')+g.mounts.filter(m=>m.hostId===base.id).map(m=>'<circle fill="#344851" r="2" cx="'+(x+(base.w-m.point[0])*scale)+'" cy="'+(y+(base.d-m.point[1])*scale)+'"/>').join('')+
   '<text x="180" y="188" text-anchor="middle" font-size="11">SPÓD · PRZÓD ↓</text></svg>';
 }
 if(step.key==='back'&&g.reference){
  const back=pieces.find(p=>p.kind==='hdf'),s=Math.min(300/back.w,172/back.h);
  const x=(360-back.w*s)/2,y=15;
  return '<svg viewBox="0 0 360 207" role="img" aria-label="Tył korpusu"><rect x="'+x+'" y="'+y+'" width="'+back.w*s+'" height="'+back.h*s+'" fill="#b9daca" stroke="#718278"/>'+
   g.mounts.filter(m=>m.type==='back').map(m=>'<circle fill="#22584b" r="2.4" cx="'+(x+(back.w-m.local[0])*s)+'" cy="'+(y+(back.h-m.local[2])*s)+'"/>').join('')+'</svg>';
 }
 if(step.key==='prepare'){
  const sheets=CabinetUI.mountingPlan(g),rows=Math.ceil(sheets.length/3);
  return '<svg viewBox="0 0 360 '+(rows*82+12)+'" role="img" aria-label="Przygotowanie oznaczonych formatek">'+sheets.map((sheet,i)=>{const p=sheet.part,d=p.cut??[p.w,p.h],scale=Math.min(92/d[0],47/d[1]),w=d[0]*scale,h=d[1]*scale,x=120*(i%3)+60-w/2,y=Math.floor(i/3)*82+8;return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="1" fill="#e1ceb2" stroke="#9e8a70"/><text x="'+(x+w/2)+'" y="'+(y+h/2+3)+'" font-size="10" text-anchor="middle" fill="#344851">'+sheet.code+'</text><text x="'+(120*(i%3)+60)+'" y="'+(y+62)+'" text-anchor="middle" font-size="9" fill="#536961">'+(p.cut?p.cut.map(docMM).join(' × '):'do ustalenia')+'</text>'}).join('')+'</svg>';
 }
 // Axonometric drawing of actual part boxes, with a different highlight
 // for the active stage; previous components remain muted and translucent.
 const bounds=all.filter(p=>p.kind==='panel'||p.kind==='hdf'||p.kind==='support');
 const project=(x,y,z)=>[x+y*.52,-z-y*.31];
 const vertices=p=>[[p.x,p.y,p.z],[p.x+p.w,p.y,p.z],[p.x+p.w,p.y+p.d,p.z],[p.x,p.y+p.d,p.z],[p.x,p.y,p.z+p.h],[p.x+p.w,p.y,p.z+p.h],[p.x+p.w,p.y+p.d,p.z+p.h],[p.x,p.y+p.d,p.z+p.h]];
 const xy=bounds.flatMap(p=>vertices(p).map(v=>project(...v))),minX=Math.min(...xy.map(p=>p[0])),maxX=Math.max(...xy.map(p=>p[0])),minY=Math.min(...xy.map(p=>p[1])),maxY=Math.max(...xy.map(p=>p[1])),s=Math.min(300/Math.max(1,maxX-minX),174/Math.max(1,maxY-minY)),pt=(x,y,z)=>{const p=project(x,y,z);return [180+(p[0]-(minX+maxX)/2)*s,103+(p[1]-(minY+maxY)/2)*s]};
 const faces=pieces.flatMap(p=>{const v=vertices(p);return [[0,1,5,4],[1,2,6,5],[4,5,6,7]].map((ix,i)=>({corners:ix.map(j=>v[j]),depth:ix.reduce((n,j)=>n+v[j][0]-v[j][1]+v[j][2]*.15,0)/4,fill:focus.has(p.id)?['#b9daca','#88bca6','#d2e7dc'][i]:['#ece6da','#d9d2c4','#f4f0e7'][i]}))});
 let drawing=faces.sort((a,b)=>a.depth-b.depth).map(f=>'<polygon points="'+f.corners.map(v=>pt(...v).join(',')).join(' ')+'" fill="'+f.fill+'" fill-opacity=".92" stroke="#718278" stroke-width=".8"/>').join('');
 if(step.key==='square'){const left=all.find(p=>p.id.endsWith('/left')),right=all.find(p=>p.id.endsWith('/right')),bottom=all.find(p=>p.id.endsWith('/bottom'));if(left&&right&&bottom){const x=left.x,z=bottom.z,w=right.x+right.w-x,h=Math.max(left.z+left.h,...all.filter(p=>p.id.endsWith('/top')||p.name.startsWith('Pasek')).map(p=>p.z+p.h))-z;const line=(a,b)=>'<path d="M'+a.join(',')+'L'+b.join(',')+'" stroke="#167864" stroke-width="1.7" stroke-dasharray="5 3" fill="none"/>';drawing+=line(pt(x,0,z),pt(x+w,0,z+h))+line(pt(x+w,0,z),pt(x,0,z+h));}}
 return '<svg viewBox="0 0 360 207" role="img" aria-label="'+esc(step.title)+'">'+drawing+'</svg>';
}
function sampleGuide(g){
 if(!g.reference)return '';
 const pin=g.mounts.find(m=>m.type==='pin'),bottom=g.shell.find(p=>p.id.endsWith('/bottom'));
 const feet=g.supportSites, blocked=g.warnings.length||g.collisionReport.unresolved.length||g.collisionReport.supportConflicts.length||!pin;
 if(blocked)return '<p class="notice">Wstrzymaj montaż. Popraw konstrukcję przed sprawdzeniem próbki.</p>';
 return '<section class="reference-guide"><h3>Próba montażu · '+CabinetUI.mountingPlan(g).length+' formatek</h3>'+
 '<p>Najpierw sprawdź połączenie na odpadzie. Liczby przy okuciach opisują elementy, nie wiertła.</p>'+
 '<div class="ref-kit">'+g.kit.map(k=>'<div><b>'+k.count+' szt.</b> '+k.label+'<small>'+k.sku+(k.page?' · GTV 2025, PDF '+k.page:'Reguła warsztatowa')+'</small></div>').join('')+'</div>'+
 '<details><summary>Przymiarka nóżek i podpórek</summary>'+
 '<p>Dno '+bottom.w+' × '+bottom.d+' mm. Środki płytek 40 × 48 mm od prawej krawędzi korpusu i od przodu, patrząc na spód jak na rysunku. To propozycja rozmieszczenia, nie otwory.</p>'+
 '<p>'+feet.map((m,i)=>'S'+(i+1)+' · '+docMM(bottom.w-m.point[0])+' / '+docMM(m.point[1])).join('　')+'</p>'+
 '<p>Podpórki na bokach: oś '+docMM(pin.local[2])+' mm od dołu boku. Przyjęto podparcie na nakładce Ø7,5 mm. Zmierz ją przed wierceniem.</p>'+
 '<p>Do potwierdzenia na próbce: średnice i głębokości wierceń, wkręty HDF i nóżek, nośność, stabilność i zabezpieczenie przed przewróceniem.</p></details></section>';
}
function assemblySteps(c,g){
 if(g.reference&&(g.warnings.length||g.collisionReport.unresolved.length||g.collisionReport.supportConflicts.length||!g.mounts.some(m=>m.type==='pin')))return sampleGuide(g);
 const steps=CabinetUI.assemblyPlan(g),sheets=CabinetUI.mountingPlan(g),codes=new Map(sheets.map(s=>[s.part.id,s.code]));let equipped=false,front=false;
 visit(c.tree,n=>{if(['drawers','rail'].includes(n.kind))equipped=true;if(FrontUI.config(n))front=true});
 if(!steps.length)return '<p class="notice">Otwórz ustawienia korpusu, aby przygotować model montażu.</p>';
 return '<div class="assembly-steps">'+steps.map((step,i)=>'<figure class="assembly-card">'+assemblySketch(g,step)+'<figcaption><b>'+(i+1)+'. '+esc(step.title)+'</b><p>'+esc(step.description)+'</p><small>'+step.focus.map(id=>codes.get(id)).filter(Boolean).join(' · ')+'</small></figcaption></figure>').join('')+(equipped||front?'<p class="notice">Sprawdź mocowania na szablonie wybranego systemu.</p>':'')+'</div>';
}
// One line per joint. Measure on the entry plate in cabinet orientation.
function simpleAssembly(g){
 const r=g.collisionReport;
 if(!g.mounts.length||r.unresolved.length||g.warnings.length)return '';
 const blocked=new Set(r.supportConflicts.map(x=>x.mountId));
 const sheets=CabinetUI.mountingPlan(g);
 const parts=new Map(sheets.map(s=>[s.part.id,s.part]));
 const groups=new Map();
 for(const m of g.mounts){
   if(!groups.has(m.connectionId))groups.set(m.connectionId,[]);
   groups.get(m.connectionId).push(m);
 }
 const mm=v=>String(docMM(v)).replace('.',',');
 const face={'X-':'od lewej','X+':'od prawej','Z-':'od spodu','Z+':'od góry','Y+':'od tyłu','Y-':'od przodu'};
 const rows=new Map();
 for(const group of groups.values()){
   const m=group[0],p=parts.get(m.hostId),q=parts.get(m.targetId);
   if(!p||!q||group.some(x=>blocked.has(x.id)))continue;
   const i=[0,1,2].find(k=>!m.axis[k]&&k!==m.stationsAxis);
   const length=[p.w,p.d,p.h][i],at=m.local[i];
   // Left and right refer to the assembled cabinet viewed from the front.
   const reverse=(i!==2||m.type==='back')&&at>length/2;
   const edge=(reverse?['prawej','tyłu','góry']:['lewej','przodu','dołu'])[i];
   const offset=mm(reverse?length-at:at)+' mm od '+edge;
   const pins=m.type==='pin',paired=m.type==='dowel';
   const what=pins?'podpórki':paired?'kołki':m.type==='back'?'wkręty 16 mm':'konfirmaty';
   const where=pins?'od środka':face[m.face];
   const extra=pins||paired?' · '+group.map(x=>mm(x.local[m.stationsAxis])).join(' i ')+' mm od '+['lewej','przodu','dołu'][m.stationsAxis]:'';
   const key=p.id+'|'+where;
   if(!rows.has(key))rows.set(key,{title:p.name+' · '+where,items:[],pin:pins});
   const items=rows.get(key).items;
   const prev=items.at(-1);
   const count=group.length;
   if(q.name==='Bok prawy'&&prev?.name==='Bok lewy'&&prev.count===count&&
      prev.edge==='lewej'&&edge==='prawej'&&prev.distance===length-at&&prev.what===what&&!paired){
     prev.line='Oba boki · <b>'+mm(prev.distance)+' mm od każdej strony</b> · '+what+' po '+count+' szt.';
   }else{
     items.push({name:q.name,edge,count,what,distance:at,
       line:esc(q.name)+' · <b>'+offset+'</b>'+extra+' · '+what+' × '+count});
   }
 }
 if(!rows.size)return '';
 const notes=[];
 if(g.mounts.some(m=>m.type==='confirmat'))notes.push('Konfirmat 7 × 50 przechodzi przez pierwszą płytę w drugą.');
 if(g.mounts.some(m=>m.type==='pin'))notes.push('Podpórki osadź bez przebijania boku.');
 if(g.mounts.some(m=>m.type==='back'))notes.push('Wkręt 16 mm przez HDF w krawędź płyty (do próby).');
 if(g.mounts.some(m=>m.type==='dowel'))notes.push('Otwory pod kołki przenieś na drugą płytę.');
 const list=[...rows.values()];
 const left=list.find(r=>r.pin&&r.title==='Bok lewy · od środka');
 const right=list.find(r=>r.pin&&r.title==='Bok prawy · od środka');
 if(left&&right&&left.items.map(x=>x.line).join()===right.items.map(x=>x.line).join()){
   left.title='Oba boki · od środka, na każdym';
   list.splice(list.indexOf(right),1);
 }
 return '<div class="simple-assembly"><p>Mierz jak od frontu. Rozłóż wkręty i konfirmaty równomiernie na styku płyt, omijając okucia.</p>'+
 list.map(row=>'<div><strong>'+esc(row.title)+'</strong><ul>'+row.items.map(x=>'<li>'+x.line+'</li>').join('')+'</ul></div>').join('')+
 '<p>'+notes.join(' ')+'</p></div>';
}
function frontInstructions(c){
 const number=n=>String(docMM(n)).replace('.',',');
 const rows=frontGroups(c).flatMap(({cfg,l})=>l.plans.map((p,i)=>{
   const d=l.rows[i],side=d.row.side==='left'?'lewe':'prawe';
   const title=(cfg.type==='swing'?'Drzwi '+side:FrontUI.types[cfg.type])+' · '+number(d.w)+' × '+number(d.h)+' mm';
   if(p.reason)return '<div><strong>'+esc(title)+'</strong><p>'+esc(p.reason)+'</p></div>';
   const weight=(p.estimated?'ok. ':'')+number(Math.round((p.mass+p.handle)*100)/100)+' kg'+(d.row.method==='handle'&&!p.handle?' bez uchwytu':'');
   if(p.code){
     const height=cfg.type==='fold'?' · 2 × '+number(l.panels[0].h)+' mm':'';
     return '<div><strong>'+esc(title+height)+'</strong><p>'+p.qty+' × '+esc(p.code)+' · '+weight+(p.lf?' · LF '+number(Math.round(p.lf)):'')+'</p>'+
       '<small>Sprawdź wagę z uchwytem i miejsce na otwarcie. Mocowanie według szablonu '+d.row.brand+'.</small></div>';
   }
   const x=d.row.side==='left'?16:84;
   const marks=p.axes.map(v=>'<circle cx="'+x+'" cy="'+(8+104*v/d.h)+'" r="4" fill="#146956"/>').join('');
   return '<div class="hinge-map"><svg viewBox="0 0 100 120" role="img" aria-label="Front od zewnątrz"><rect x="7" y="8" width="86" height="104" fill="#eadac2" stroke="#846b50"/>'+marks+'</svg><div>'+
    '<strong>'+esc(title)+'</strong><p>'+p.count+' zaw. · '+weight+' · '+esc(p.kit.code)+'</p>'+
    'Od góry frontu <b>'+p.axes.map(number).join(' / ')+' mm</b><br>Od góry '+(p.shared?'przegrody':'boku')+' <b>'+p.plateAxes.map(number).join(' / ')+' mm</b>'+
    (p.bore?'<p>Puszka Ø35 · środek '+number(p.bore.cup)+' mm od krawędzi zawiasowej. Prowadnik '+number(p.bore.plate)+' mm od przodu, po 16 mm nad i pod osią.</p>':'<p>Odległość od krawędzi sprawdź na szablonie zawiasu.</p>')+'</div></div>';
 }));
 return rows.length?'<div class="simple-assembly"><h3>Fronty · przymiarka</h3>'+rows.join('')+'</div>':'';
}
function mountingDoc(){return activeCabs().map((c,i)=>{
 if(CornerUI.has(c)){
  const m=cornerModel(c);if(m.error)return '<p>'+esc(m.error)+'</p>';
  return '<section><h2>'+esc(cabCode(c))+' · '+CornerUI.names[c.cabinetConfig.purpose]+'</h2><svg width="320" style="max-width:100%" viewBox="0 0 360 320">'+CornerUI.planSVG(c,cabBoard(c),project.gap)+'</svg><p>'+esc(m.pieces[0].name)+' mm. Oklej krawędzie po wycięciu.</p><p>Sprawdź otwarcie drzwi i dobierz okucia oraz podparcie według instrukcji producenta.</p></section>';
 }

 let g=CabinetUI.resolveConstruction(c,project.board);
 if(level!=='cabinet'){
   const f=project.furniture.find(f=>f.cabinets.includes(c)),layout=furnitureLayout(f),a=layout.items.find(a=>a.c===c);
   if(a&&layout.plinths.some(t=>(t.arm||0)===(a.arm||0)&&t.x<=a.x&&t.x+t.w>=a.x+c.w))
     g={...g,shell:g.shell.map(p=>p.name==='Cokół'?{...p,shared:true}:p)};
 }
 const labels=new Map([...g.shell,...g.interior].map(p=>[p.id,p.name])),r=g.collisionReport,sheets=CabinetUI.mountingPlan(g),codes=new Map(sheets.map(s=>[s.part.id,s.code])),label=id=>esc((codes.get(id)||'')+' '+(labels.get(id)||id)),n=docMM;
 const conflicts=r.blocked.map(m=>'<li>'+label(m.hostId)+' ↔ '+label(m.targetId)+' · '+(m.reasons.length?m.reasons.map(x=>x.kind==='fastener'?'inny łącznik':x.kind==='edge'?'za blisko krawędzi':'przeszkoda: '+label(x.id)).join(', '):'brak miejsca')+'</li>').join('');
 const rows=g.mounts.map(m=>'<tr><td>'+label(m.hostId)+' · '+m.face+'</td><td>'+label(m.targetId)+(m.mate?' · '+esc(m.mate.face)+' ('+m.mate.local.map(n).join(' / ')+')':'')+'</td><td>'+esc(mountLabels[m.type])+'</td><td>'+m.point.map(n).join(' / ')+'</td><td>'+m.local.map(n).join(' / ')+'</td><td>'+m.axis.join(' / ')+'</td></tr>').join('');
 return '<section><h2>Korpus '+cabNumber(c)+' · '+cabCode(c)+' · '+c.w+' × '+c.h+' × '+c.d+' mm</h2>'+
 (r.unresolved.length||g.warnings.length?'<p class="notice">Sprawdź połączenia przed montażem.</p>':r.supportConflicts.length?'<p class="notice">Pominięto mocowania, które mogą kolidować z podparciem. Sprawdź szczegóły techniczne.</p>':'')+
 g.warnings.map(w=>'<p class="notice">'+esc(w.message)+'</p>').join('')+
 simpleAssembly(g)+frontInstructions(c)+
 '<details><summary>Składanie korpusu krok po kroku</summary>'+assemblySteps(c,g)+'</details>'+
 '<details><summary>Wkręt 16 czy 30 mm?</summary><p>16 mm · do cienkiego okucia na płycie 18 mm, jeśli pasuje do okucia. Nie przebijaj płyty.<br>30 mm · do dwóch płyt 18 mm złożonych płasko. Przejdź przez pierwszą, zatrzymaj się w drugiej. Przy łączeniu prostopadłym użyj wskazanego łącznika.</p></details>'+
 '<details><summary>Szczegóły techniczne</summary>'+sampleGuide(g)+'<div class="mount-status '+(r.unresolved.length||g.warnings.length||r.supportConflicts.length||equipmentProblems(c).length?'mount-alert':'')+'"><strong>'+(r.unresolved.length?'Sprawdź konstrukcję: '+r.unresolved.length+' nierozwiązanych':g.mounts.length?'Punkty konstrukcji: '+g.mounts.length+' · sprawdź przed montażem':'Brak wyznaczonych połączeń')+'</strong><small>Sprawdzenie nominalnych punktów, nie pełna kontrola montażu.</small></div>'+(conflicts?'<details><summary>Przyczyny pominiętych punktów ('+r.blocked.length+')</summary><ul>'+conflicts+'</ul></details>':'')+(g.supportSites.length?'<p class="subtle">Złote strefy: '+g.supportSites.length+' miejsc podparcia do dopasowania konkretnego okucia; nie są otworami.</p>':'')+(r.supportConflicts.length?'<p class="notice">Możliwe nakładanie punktów i stref podparcia ('+r.supportConflicts.length+' par). Dopasuj konkretne okucia przed wierceniem; nie przesunięto płyt ani nóżek.</p>':'')+'<h3>Rysunki otworowania</h3><p class="subtle">Otwórz płytę. Patrz na wskazaną stronę z zewnątrz; U w prawo, V w górę, od zielonego narożnika. M to ten sam łącznik na obu płytach. Średnica łącznika nie jest średnicą wiertła.</p>'+mountingDiagram(g)+'<details><summary>Punkty mocowań (XYZ, mm)</summary><p>Od lewego dolnego przedniego narożnika: X w prawo, Y do tyłu, Z w górę. Lokalne XYZ od narożnika formatki. Kołek: nominalny podział osadzenia 12/18 mm, nie głębokości wierceń. Brak danych wiercenia CNC.</p><table><thead><tr><th>Płyta wejścia</th><th>Łączona płyta</th><th>Łącznik</th><th>X / Y / Z</th><th>XYZ lokalnie</th><th>Kierunek</th></tr></thead><tbody>'+rows+'</tbody></table></details></details></section>'
 }).join('')}
function renderDoc(){
 const problems=documentProblems(),shared=sharedParts();
 const summary=problems.length?'<div class="mount-status mount-alert" role="alert"><strong>Popraw projekt przed eksportem</strong><ul>'+problems.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul></div>':'';
 let r=[...parts(),...shared],h=hardware(),area=r.reduce((a,b)=>a+b.w*b.h*b.n/1e6,0),edge=r.reduce((a,b)=>a+(b.band??0)*b.n/1000,0),cut=r.reduce((a,b)=>a+(b.cutLength??2*(b.w+b.h))*b.n/1000,0);let body='';if(view==='parts')body='<table><thead><tr><th>Element</th><th>Wymiary [mm]</th><th>Materiał</th><th>Słoje</th><th>Obrzeże mm/szt.</th><th>Ilość</th></tr></thead><tbody>'+r.map(p=>'<tr><td>'+esc(p.name)+'</td><td>'+docMM(p.w)+' × '+docMM(p.h)+'</td><td>'+esc(p.material)+'</td><td>'+(p.grain??'—')+'</td><td>'+(p.band??'—')+'</td><td>'+p.n+'</td></tr>').join('')+'</tbody></table><button class="primary" data-doc="csv" '+(problems.length?'disabled':'')+'>Pobierz demonstracyjne CSV</button>';if(view==='hardware')body='<table><thead><tr><th>Element</th><th>Rodzina / system</th><th>Ilość</th></tr></thead><tbody>'+h.map(a=>'<tr>'+a.map(x=>'<td>'+esc(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table>'+(h.length?'':'<p>Dodaj front, szufladę lub drążek w edytorze.</p>');if(view==='assembly'){
 const card=sampleCard();
 body=mountingDoc()+fillerInstructions()+(card?'<details class="review-wrap"><summary>Formatki, druk i CSV</summary>'+sampleReview(card)+'</details>':'')+(shared.length?'<h3>Elementy wspólne mebla</h3><p>Sprawdź oddzielnie mocowania i podparcie.</p>'+shared.map(p=>'<p>'+esc(p.name)+' · '+docMM(p.w)+' × '+docMM(p.h)+' mm</p>').join(''):'');}if(view==='cost')body='<table><tr><td>Płyty ('+area.toFixed(2)+' m² × 70 zł)</td><td>'+(area*70).toFixed(2)+' zł</td></tr><tr><td>Obrzeża według formatek ('+edge.toFixed(1)+' mb × 8 zł)</td><td>'+(edge*8).toFixed(2)+' zł</td></tr><tr><td>Cięcie (przykładowo 4 zł/mb)</td><td>'+(cut*4).toFixed(2)+' zł</td></tr><tr><td>Okucia</td><td>Nie wyceniono</td></tr></table><div class="cost">'+(area*70+edge*8+cut*4).toFixed(2)+' zł</div><p>Szacunkowo, bez okuć i robocizny. Stawki przykładowe.</p>';$('#doc').innerHTML='<article class="doc-inner"><h1>'+docTitles[view]+'</h1><p>'+esc(project.name)+' · '+t(labels[level])+' · '+activeCabs().length+' korpus(y)</p>'+(view==='assembly'?'<p class="subtle">Dane demonstracyjne · sprawdź na odpadzie.</p>':'<div class="notice">Dane demonstracyjne. Nie używać do zamawiania materiałów, wiercenia ani produkcji. Plecy we frezie/częściowe i obróbka AGD wymagają osobnej weryfikacji; wymiary wspólnych części są poglądowe. Lista nie obejmuje skrzynek szuflad, wycięć ani kompletnego osprzętu.</div>')+summary+body+'</article>'}
$('#doc').onclick=e=>{
 const kind=e.target.dataset.doc;
 if(kind==='printTrial'){
   const details=$('#doc .trial details');
   if(!details||!sampleCard())return;
   const opened=details.open;
   details.open=true;
   document.body.classList.add('print-trial');
   try{window.print()}finally{document.body.classList.remove('print-trial');details.open=opened}
   return;
 }
 if(!['csv','trial','points'].includes(kind))return;
 const csv=kind==='csv'?partsCSV():trialCSV(kind);
 if(!csv)return notify('Najpierw popraw projekt.');
 const a=document.createElement('a'),u=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));
 a.href=u;a.download=kind==='csv'?'formatki-DEMO.csv':(kind==='points'?'punkty':'karta')+'-'+C().cabinetConfig.roof+'-PROBA.csv';
 a.click();URL.revokeObjectURL(u);
};
if(repairLegacyWallOffsets())saveDraft();
render();resize();

