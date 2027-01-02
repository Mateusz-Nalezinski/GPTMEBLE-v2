'use strict';
const $=s=>document.querySelector(s), clone=o=>JSON.parse(JSON.stringify(o)), uid=()=>Math.random().toString(36).slice(2,10), clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const palette={'Dąb naturalny':'#cfb58f','Biały':'#f1f1ef','Krem':'#e6ddc9','Grafit':'#687571'};
const extraTypes={dishwasher:['Zmywarka do zabudowy',600,820,510],washer:['Pralka',600,820,510],fridge:['Lodówka wolnostojąca',600,1900,600],gap:['Wolne miejsce',300,820,510],filler:['Blenda',50,720,510]};
const labels={room:'Pomieszczenie',furniture:'Mebel',cabinet:'Korpus',plan:'2D',iso:'3D',parts:'Formatki',hardware:'Okucia',assembly:'Montaż',cost:'Wycena'};
const en={Pomieszczenie:'Room',Mebel:'Furniture',Korpus:'Cabinet',Wyposażenie:'Interior',Półka:'Shelf',Przegroda:'Divider',Szuflady:'Drawers',Drążek:'Rail',Front:'Front',Opróżnij:'Clear',Podział:'Split',Ściana:'Wall',Drzwi:'Door',Okno:'Window',Przesuń:'Move',Obróć:'Rotate',Powiel:'Duplicate',Usuń:'Delete',Wymiary:'Dimensions',Formatki:'Parts',Okucia:'Hardware',Montaż:'Assembly',Wycena:'Estimate',Zaawansowane:'Advanced',Szerokość:'Width',Wysokość:'Height',Głębokość:'Depth',Nowy:'New',Otwórz:'Open',Zapisz:'Save',Blenda:'Filler',Cokół:'Plinth',Materiał:'Material'};
const roomSides={top:'Północ',right:'Wschód',bottom:'Południe',left:'Zachód'};
const wallRotation={bottom:0,left:90,top:180,right:270};
const facingWall=(f,a)=>Object.keys(wallRotation).find(k=>wallRotation[k]===((f.rotation+90*(a.arm||0))%360+360)%360);
const wallEditing=()=>level==='room'&&view==='plan'&&!!roomSide;
function wallEntries(side){return project.furniture.flatMap((f,i)=>{
 const l=furnitureLayout(f);
 return l.items.filter(a=>Surfaces.visible(f,a,side,l)).map(a=>({f,i,a}));
})}
function wallSelection(){return wallEditing()&&wallEntries(roomSide).find(e=>e.i===fi&&e.a.id===selectedSlot());}
function selectWallEntry(e){if(!e)return;fi=e.i;ci=e.a.extra?0:e.a.i;extraSelected=e.a.extra?e.a.id:null;kitchenArm=e.a.arm||0;selected=null;selectionType='cell';}
let roomSide=null,planLayer='all';
function roomControls(){
 const visible=level==='room'&&view==='plan';
 $('#roomNav').hidden=!visible;
 if(!visible)return;
 $('#roomNav').innerHTML=roomSide?'<button class="backPlan" data-act="room-topview">↑ Rzut z góry</button>':
 Object.entries(roomSides).map(([side,label])=>'<button class="'+side+'" data-act="room-'+side+'" aria-label="Pokaż ścianę · '+label+'"><span>Pokaż ścianę · </span>'+label+'</button>').join('');
 if(roomSide){
  Object.assign($('#roomNav').style,{left:'0',right:'0',top:'50px',bottom:'0'});
 }
}
function planFrame(r){
 const s=Math.min(Math.max(1,W-108)/r.w,Math.max(1,H-(H<380?108:142))/r.h)*zoom;
 const x=(W-r.w*s)/2+pan.x,y=(H-r.h*s)/2+pan.y;
 const nav=$('#roomNav');
 nav.style.left=Math.max(50,x)+'px';nav.style.right=Math.max(50,W-x-r.w*s)+'px';
 nav.style.top=Math.max(48,y)+'px';nav.style.bottom=Math.max(48,H-y-r.h*s)+'px';
 return {x,y,s};
}
// Sweep one axis at a time so a cabinet can slide along an obstacle even on fast pointer moves.
function beginPlanDrag(d){
 const layout=furnitureLayout(d.f),moving=d.a?[d.a]:layout.items;
 d.boxes=moving.map(a=>RoomFit.entry(d.f,a,layout));d.obstacles=[];
 for(const f of project.furniture){
   const full=f===d.f?layout:furnitureLayout(f);
   for(const a of full.items){
     if(f===d.f&&(!d.a||a.id===d.a.id))continue;
     d.obstacles.push(RoomFit.entry(f,a,full));
   }
 }
 d.dx=d.dy=0;d.startDepth=d.src?.planDepth||0;
 d.originPoint=rotatePlan(d.f,0,0,layout);
 return Guides.initDrag(RoomFit.prepare(d));
}
function movePlan(d,p){
 const dx=(p.x-d.x)/d.frame.s,dy=(p.y-d.y)/d.frame.s;
 const rise=Math.round((d.y-p.y)/d.frame.s);
 if(d.lifting){Guides.elevate(d,rise);return}
 moveInRoom(d,d.wallAxis?d.wallAxis.map(v=>Math.round(v*dx)):[Math.round(dx),Math.round(dy)]);
 if(d.wallAxis)Guides.elevate(d,rise);
}
// All room views use millimetres on the same floor, including hits on shared worktops.
function roomItemAt(f,slot,x,y,z){
 const layout=furnitureLayout(f),direct=layout.items.find(a=>a.id===slot);
 if(direct)return direct;
 if(![x,y].every(Number.isFinite))return null;
 let best=null,dist=Infinity;
 for(const a of layout.items){
   if(a.c.type==='gap')continue;
   const [l,t,r,b]=roomBox(f,a,layout);
   const d=Math.hypot(x-clamp(x,l,r),y-clamp(y,t,b),z==null?0:z-clamp(z,a.z,a.top));
   if(d<dist){best=a;dist=d}
 }
 return best;
}
function startRoomDrag(index,item){
 const f=project.furniture[index];
 if(!f||!item)return null;
 selectWallEntry({i:index,a:item});
 const single=isKitchen(f)||wallEditing()&&!BoardUI.has(item.c);
 if(!single)return beginPlanDrag({type:'furniture',f,frame:transform,before:capture(),fx:f.x,fy:f.y,moved:false,
   wallAxis:wallEditing()?(['left','right'].includes(roomSide)?[0,1]:[1,0]):null});
 const d=startSingle(f,item.id);
 if(!d)return null;
 const angle=(f.rotation+90*(item.arm||0))*Math.PI/180;
 d.axis=[Math.round(Math.cos(angle)),Math.round(Math.sin(angle))];
 if(wallEditing())d.wallAxis=['left','right'].includes(roomSide)?[0,1]:[1,0];
 return beginPlanDrag(d);
}
function endRoomDrag(d,cancel=false){
 if(!cancel&&(d.dx||d.dy)&&d.a&&!d.wallAxis){
   const a=furnitureLayout(d.f).items.find(x=>x.id===d.a.id),side=nearestRoomWall(d.f,a);
   if(side&&!relocateWall(d.f,a.id,side)){d.moved=false;d.blocked=true}
 }
 endSingle(d,cancel);
}
function moveInRoom(d,goal,free=false){
 d.legStop=false;
 if(view==='iso'&&!free)goal=RoomFit.snap(d,goal);
 const pos=[d.dx,d.dy],r=project.room;
 for(const axis of [0,1]){
  const other=1-axis;
  let lo=-Infinity,hi=Infinity,lowLeg=false,highLeg=false;
  for(const {box:b} of d.boxes){
   lo=Math.max(lo,Math.min(0,-b[axis]));
   hi=Math.min(hi,Math.max(0,(axis?r.h:r.w)-b[axis+2]));
  }
  for(const [{a,box:b,leg:left},{a:n,box:c,leg:right}] of d.contacts){
    if(n.top<=a.z+d.rise||n.z>=a.top+d.rise||b[other]+pos[other]>=c[other+2]||b[other+2]+pos[other]<=c[other])continue;
    const max=c[axis]-b[axis+2],min=c[axis+2]-b[axis];
    if(pos[axis]<=max&&max<hi){hi=max;highLeg=left||right}
    if(pos[axis]>=min&&min>lo){lo=min;lowLeg=left||right}
  }
  if(goal[axis]<lo&&lowLeg||goal[axis]>hi&&highLeg)d.legStop=true;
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
function sample(){const a=newCab(600),b=newCab(600),c=newCab(600);for(const q of [a,b,c])q.cabinetConfig={...CabinetUI.defaults('floor'),support:'floor'};a.tree=split('y',leaf(),split('y',leaf(),split('y',leaf(),leaf()),.5),.25);b.tree=split('y',leaf(),split('y',leaf('rail'),leaf('drawers'),.74),.23);c.tree=split('y',leaf(),split('y',leaf(),leaf('drawers'),.50),.30);return {version:2,name:'Szafa w sypialni',board:18,gap:3,room:{w:4400,h:3400,walls:[],openings:[{x:0,y:2100,side:'left',kind:'door',w:850},{x:1850,y:0,side:'top',kind:'window',w:1100}]},furniture:[{id:uid(),name:'Szafa',x:900,y:850,rotation:0,cabinets:[a,b,c]}]}}
let project=sample(),level='cabinet',view='plan',fi=0,ci=1,extraSelected=null,selected=null,selectionType='cell',mode=null,copySource=null,zoom=1,pan={x:0,y:0},advanced=false,showFronts=false,wallStart=null,drag=null,undoStack=[],redoStack=[],hits=[],segments=[],transform=null;let canvas=$('#canvas'),ctx=canvas.getContext('2d'),W=0,H=0,dpr=1;
function F(){return project.furniture[fi]}
function C(){return F()?.cabinets[ci]}
function visit(n,fn){
 if(!n)return;
 fn(n);
 if(n.axis){visit(n.a,fn);visit(n.b,fn)}
}
function visitEquipment(c,fn){
 if(BoardUI.has(c)){for(const n of c.fittings||[])fn(n)}
 else visit(c.tree,fn);
}
function getNode(id){
 if(BoardUI.has(C()))return BoardOpenings.node(C(),id);
 let result;
 visit(C()?.tree,n=>{if(n.id===id)result=n});
 return result;
}
function first(n){return n.axis?first(n.a):n}
function capture(){
 return {project:clone(project),level,fi,ci,extraSelected,selected,selectionType,showFronts,kitchenArm,roomSide,
   view,returnWall,lastSide,planLayer,zoom,pan:{...pan},showMounts,boardView:BoardUI.view(),boardMode:BoardMode.context()};
}
function restore(s){
 Surfaces.clear();ApplianceUI.clear();BoardMode.restore(s.boardMode);
 BoardUI.view(s.boardView||'front');project=s.project;level=s.level;fi=s.fi;ci=s.ci;extraSelected=s.extraSelected||null;
 selected=s.selected;selectionType=s.selectionType||'cell';showFronts=!!s.showFronts;
 kitchenArm=s.kitchenArm||0;roomSide=s.roomSide||null;
 view=s.view||'plan';returnWall=s.returnWall||null;lastSide=s.lastSide||null;
 planLayer=s.planLayer||'all';resetFrame();zoom=s.zoom||1;pan={...pan,...s.pan};showMounts=!!s.showMounts;
 mode=copySource=wallStart=drag=null;render();saveDraft();
}
function record(before){
 undoStack.push(before);
 if(undoStack.length>80)undoStack.shift();
 redoStack=[];
}
function commit(fn,{resize=false,anchorOrigin=true}={}){
 const prev=F(),wall=wallSelection(),kitchen=isKitchen(prev);
 const layout=(resize||wall||kitchen)&&furnitureLayout(prev);
 const check=kitchen&&!layout.collision;
 // A wider cabinet can also move an automatically positioned neighbour.
 const guarded=resize?layout.items:wall?[wall.a]:[];
 const anchor=anchorOrigin&&guarded.length&&rotatePlan(prev,0,0,layout).map((v,i)=>v+(i?prev.y:prev.x));
 const limits=guarded.map(a=>({id:a.id,box:roomBox(prev,a,layout),clear:!roomConflict(prev,layout,a.id)}));
 const before=capture();
 if(fn()===false){restore(before);return false}
 if((before.project.board!==project.board||before.project.gap!==project.gap)&&
    project.furniture.some(f=>f.cabinets.some(c=>c.fittings&&!BoardOpenings.physical(c)))){
   restore(before);notify(BoardOpenings.blocked);return false;
 }
 if(resize){
  const error=CabinetSize.contentsError(C());
  if(error){restore(before);notify(error);return false}
 }
 if(prev&&F()===prev&&(check||limits.length)){
  const next=furnitureLayout(prev),r=project.room;
  if(anchor&&(!wall||next.items.some(a=>a.id===wall.a.id))){
   const origin=rotatePlan(prev,0,0,next);
   prev.x=anchor[0]-origin[0];prev.y=anchor[1]-origin[1];
  }
  const blocked=limits.some(({id,box,clear})=>{
   const a=next.items.find(item=>item.id===id);
   if(!a)return false;
   const [x,y,u,v]=roomBox(prev,a,next);
   return x<Math.min(0,box[0])||y<Math.min(0,box[1])||u>Math.max(r.w,box[2])||v>Math.max(r.h,box[3])||
     clear&&roomConflict(prev,next,id);
  });
  if(check&&next.collision||blocked){
   restore(before);notify('Brak miejsca. Sprawdź granice pomieszczenia i sąsiednie szafki.');return false;
  }
 }
 record(before);render();saveDraft();return true
}
function undo(){if(undoStack.length){redoStack.push(capture());restore(undoStack.pop())}}function redo(){if(redoStack.length){undoStack.push(capture());restore(redoStack.pop())}}
function normalize(){for(const f of project.furniture){const seen=new Set();for(const c of f.cabinets){if(typeof c.id!=='string'||seen.has(c.id))c.id=uid();seen.add(c.id)}}fi=clamp(fi,0,Math.max(0,project.furniture.length-1));ci=clamp(ci,0,Math.max(0,(F()?.cabinets.length||1)-1));if(!F())level='room';if(!['furniture','room'].includes(level)||!selectedExtra())extraSelected=null;if(level==='cabinet'&&!C())level='furniture';if(level==='furniture'&&BoardUI.has(C()))level='cabinet';
 BoardMode.sync();
 if(BoardUI.active()){
   if(!BoardUI.current()){
     if(BoardMode.active()?selectionType==='opening'&&BoardMode.fields().some(o=>o.id===selected):BoardOpenings.find(C(),selected))BoardOpenings.select(selected);
     else BoardUI.select(null);
   }
   return;
 }
 if(C()&&!getNode(selected)){selected=first(C().tree).id;selectionType='cell'}if(selectionType==='front'&&(!showFronts||!getNode(selected)||!FrontUI.config(getNode(selected)))){if(getNode(selected)?.axis)selected=first(getNode(selected)).id;selectionType='cell'}if(selectionType==='partition'&&!getNode(selected)?.axis)selectionType='cell'}
const gtvDemo=typeof location!=='undefined'&&location.search==='?demo=gtv';
const gasDemo=typeof location!=='undefined'&&location.search==='?demo=gas';
const DRAFT_KEY='gptmeble-v2-draft-1'+(gtvDemo?'-gtv':gasDemo?'-gas':'')+(typeof location!=='undefined'&&/\/dev(?:\/|$)/.test(location.pathname)?'-preview':'');let draftStatus='Brak lokalnego zapisu';
function validRoomDrawing(r){
 return Array.isArray(r.walls)&&r.walls.every(w=>w&&[w.x1,w.y1,w.x2,w.y2].every(Number.isFinite))
   &&Array.isArray(r.openings)&&r.openings.every(o=>o&&Object.hasOwn(roomSides,o.side)
     &&['door','window'].includes(o.kind)&&[o.x,o.y,o.w].every(Number.isFinite)&&o.w>0);
}
function resizeRoom(key,value){
 const room=project.room,horizontal=key==='w';
 const parallel=o=>['top','bottom'].includes(o.side)===horizontal;
 if(room.openings.some(o=>parallel(o)&&o.w>value)){
   notify('Otwór jest szerszy niż ściana. Zwiększ wymiar pomieszczenia.');return false;
 }
 room[key]=value;
 for(const o of room.openings){
   if(parallel(o)){
     const axis=horizontal?'x':'y';
     o[axis]=clamp(o[axis],0,value-o.w);
   }else if(horizontal)o.x=o.side==='right'?value:0;
   else o.y=o.side==='bottom'?value:0;
 }
}
function validEdgeFlips(c){
 if(c.edgeFlips===undefined)return true;
 return !c.panels&&Array.isArray(c.edgeFlips)&&c.edgeFlips.length<=4000&&
   c.edgeFlips.every(v=>Array.isArray(v)&&v.length===2&&typeof v[0]==='string'&&
     /^(shell|interior)\/.+/.test(v[0])&&Number.isInteger(v[1])&&v[1]>=0&&v[1]<6)&&
   new Set(c.edgeFlips.map(v=>JSON.stringify(v))).size===c.edgeFlips.length;
}
// Touch devices may emit either two clicks or two clicks followed by dblclick.
function doublePick(el,pick){
 let previous=null,handled=-Infinity;
 el.addEventListener('click',e=>{
   if(e.pointerType!=='touch'&&!e.sourceCapabilities?.firesTouchEvents)return;
   if(previous&&e.timeStamp-previous.time<380&&Math.hypot(e.clientX-previous.x,e.clientY-previous.y)<14){
     previous=null;handled=e.timeStamp;pick(e);return;
   }
   previous={time:e.timeStamp,x:e.clientX,y:e.clientY};
 });
 el.addEventListener('dblclick',e=>{
   if(e.timeStamp-handled<500)return;
   previous=null;pick(e);
 });
}
function toggleModelEdge(part,face){
 if(!part?.panelId||drag)return false;
 const f=project.furniture[part.fi];
 if(!f)return false;
 // Resolve against the live owner even after an undo, a cancelled drag or a copy.
 const layout=furnitureLayout(f);
 if(part.run){
   const runs=part.run==='worktop'?layout.worktops:layout.plinths;
   const panel=runs.map(p=>PanelModel.shared(f,p,part.run==='worktop',layout)).find(p=>p.uid===part.panelId);
   return PanelModel.toggle(panel,face);
 }
 const a=layout.items.find(a=>a.extra===!!part.extra&&(part.slot?a.id===part.slot:a.i===part.i));
 if(!a)return false;
 const list=a.extra?PanelModel.extra(f,a,layout):PanelModel.item(f,layout,a,CabinetUI.resolveConstruction(a.c,project.board));
 const p=list.panels.find(p=>p.uid===part.panelId)||list.panels.find(p=>p.id===part.panelId||p.key===part.panelId);
 return PanelModel.toggle(p,face);
}
function validProject(p){
 const finite=(v,min,max)=>Number.isFinite(v)&&v>=min&&v<=max;
 function equipment(n){
   for(const [key,max] of [['frontConfig',4],['drawerConfig',12]]){
     const x=n[key];if(x==null)continue;
     if(!Array.isArray(x.rows)||!x.rows.length||x.rows.length>max||
       !x.rows.every(r=>r&&typeof r==='object'&&!Array.isArray(r)))return false;
     if(x.version!=null&&x.version!==1)return false;
     if(key==='drawerConfig'&&x.rows.some(r=>r.nl!==undefined&&(!Number.isInteger(r.nl)||r.nl<=0||r.nl>20000)))return false;
     if(key==='drawerConfig'&&x.fit==='internal'&&x.rows.some(r=>r.method==='push'))return false;
     if(key==='frontConfig'&&x.type&&x.type!=='swing'&&x.fit&&x.fit!=='overlay')return false;
   }
   return true;
 }
 function tree(n,ids=new Set(),depth=0){if(!n||typeof n.id!=='string'||ids.has(n.id)||depth>80||!equipment(n))return false;ids.add(n.id);return n.axis?['x','y'].includes(n.axis)&&finite(n.ratio,.001,.999)&&(!n.shelfConfig||(n.axis==='y'&&n.shelfConfig.version===1&&['fixed','adjustable'].includes(n.shelfConfig.kind)&&finite(n.shelfConfig.front,0,200)))&&tree(n.a,ids,depth+1)&&tree(n.b,ids,depth+1):['empty','drawers','rail'].includes(n.kind)}
 return p?.version===2&&typeof p.name==='string'&&finite(p.board,1,100)&&finite(p.gap,0,100)&&finite(p.room?.w,1,100000)&&finite(p.room?.h,1,100000)&&validRoomDrawing(p.room)
   &&Array.isArray(p.furniture)&&p.furniture.every(f=>f&&typeof f.name==='string'&&Number.isFinite(f.x)&&Number.isFinite(f.y)&&Number.isFinite(f.rotation)&&f.rotation%90===0&&validLayout(f,finite)&&Array.isArray(f.cabinets)&&f.cabinets.every(c=>c&&validEdgeFlips(c)&&ApplianceUI.valid(c)&&PanelModel.validOptions(c)&&finite(c.w,1,20000)&&finite(c.h,1,20000)&&finite(c.d,1,20000)&&(!c.cabinetConfig?.joinery||['screw','hidden'].includes(c.cabinetConfig.joinery))&&tree(c.tree)&&(!Object.hasOwn(c,'fittings')||Array.isArray(c.fittings)&&c.fittings.every(n=>tree(n)))&&BoardUI.valid(c,p)&&BoardMode.valid(c,p)&&(!BoardUI.has(c)||f.cabinets.length===1&&!f.layout&&!c.arm&&!c.plinth)));
}
function loadDraft(){try{const raw=localStorage.getItem(DRAFT_KEY);if(!raw)return;const d=JSON.parse(raw);if(!validProject(d.project))throw Error();project=d.project;level=['room','furniture','cabinet'].includes(d.level)?d.level:'cabinet';fi=Number.isInteger(d.fi)?d.fi:0;ci=Number.isInteger(d.ci)?d.ci:0;extraSelected=d.extraSelected||null;selected=d.selected;BoardMode.restore(d.boardMode);BoardUI.view(d.boardView||'front');selectionType=['cell','front','partition','panel','opening'].includes(d.selectionType)?d.selectionType:'cell';showFronts=!!d.showFronts;kitchenArm=d.kitchenArm||0;roomSide=Object.hasOwn(roomSides,d.roomSide)?d.roomSide:null;draftStatus='Przywrócono zapis lokalny'}catch{draftStatus='Zapis lokalny niedostępny lub uszkodzony'}}
function saveDraft(){try{localStorage.setItem(DRAFT_KEY,JSON.stringify(capture()));draftStatus='Zapisano lokalnie'}catch{draftStatus='Brak zapisu lokalnego · zapisz plik'}updateDraftStatus()}
if(gtvDemo){
 const c=newCab(600,720,563);
 c.cabinetConfig=CabinetUI.defaults('counter');
 c.tree=leaf('drawers');
 c.tree.drawerConfig={version:1,fit:'overlay',rows:['H86','H120','H168'].map(variant=>
   ({brand:'GTV',system:'axis',variant,method:'handle',nl:500}))};
 project.name='GTV · AXIS PRO';
 Object.assign(F(),{name:'Szafka z szufladami',cabinets:[c]});
 ci=0;view='iso';
}
if(gasDemo){
 const c=newCab(450,406,320);
 c.cabinetConfig=CabinetUI.defaults('wall');
 c.tree.frontConfig=FrontUI.normalize({type:'lift',rows:[{brand:'GTV',system:'gas'}]});
 project.name='GTV · klapa gazowa';
 Object.assign(F(),{name:'Szafka wisząca',cabinets:[c]});
 ci=0;view='iso';showFronts=true;
}
let freshGtvDemo=false;
{const initial=project;loadDraft();freshGtvDemo=(gtvDemo||gasDemo)&&project===initial}
normalize();
const iconPaths={addExtra:'M4 5h24v22H4zM4 11h24M9 8h1M13 8h1M10 15h12v8H10z',addFiller:'M5 4h22v24H5zM5 4h5v24H5zM22 4h5v24h-5z',dishwasher:'M5 4h22v24H5zM5 10h22M10 8h1M14 8h1',washer:'M5 4h22v24H5zM5 10h22M16 19a6 6 0 1 0 .1 0',fridge:'M6 3h20v26H6zM6 20h20M10 9v8',gap:'M4 4h24v24H4zM4 16h24',upperCabinet:'M5 4h22v15H5zM16 4v15M5 25h22M13 25h6',cabLeft:'M26 16H6M13 9l-7 7 7 7',cabRight:'M6 16h20M19 9l7 7-7 7',wall:'M4 5h24v22H4z M4 12h24M4 20h24M12 5v7M20 12v8M12 20v7',door:'M7 28V4h18v24M7 4l13 4v20L7 28M16 17h1',window:'M5 5h22v22H5zM16 5v22M5 16h22',furniture:'M3 5h26v23H3zM16 5v23M6 17h7M19 11h7M19 19h7',cabinet:'M7 3h18v26H7zM10 6h12v20H10zM10 16h12',shelf:'M4 6v21M28 6v21M4 16h24v4H4z',divider:'M4 5h24v22H4zM14 5h4v22h-4z',drawers:'M5 5h22v23H5zM5 12h22M5 20h22M12 9h8M12 16h8M12 24h8',rail:'M3 7h26M16 7v4q4 0 3 3l-3 2-11 7h22l-11-7',front:'M5 4h22v24H5zM16 4v24M12 15v4M20 15v4',clear:'M7 20L20 7l7 7-13 13H7zM14 27h14',split:'M5 5h22v22H5zM5 16h22M16 5v22',move:'M16 3v26M3 16h26M12 7l4-4 4 4M12 25l4 4 4-4M7 12l-4 4 4 4M25 12l4 4-4 4',rotate:'M26 9a12 12 0 1 0 1 14M26 3v7h-7',copy:'M5 5h16v16H5zM12 12h16v16H12z',delete:'M6 8h20M12 8V4h8v4M9 8l2 20h10l2-20M14 12v12M18 12v12',filler:'M5 4h22v24H5zM5 4h5v24H5zM22 4h5v24h-5z',plinth:'M5 4h22v24H5zM5 23h22v5H5z',material:'M5 5h22v22H5zM10 5q-5 10 2 22M17 5q8 11 0 22M24 5q-6 10 0 22',size:'M4 10h24v12H4zM9 10v5M14 10v7M19 10v5M24 10v7'};
function icon(k){k=({kitchenFurniture:'cabinet',rotateUnit:'rotate',tall:'cabinet',floorCab:'cabinet',cancelMode:'clear',cancelCopy:'clear',otherWall:'move',removeEquipment:'delete',removeFront:'delete',removePartition:'delete',copyEquipment:'copy',partitionSize:'size',shelfSettings:'shelf',frontVisibility:'front'})[k]||k;return '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="'+(iconPaths[k]||iconPaths.size)+'"/></svg>'}
function removablePartition(n){return !!(n?.axis&&[n.a,n.b].every(x=>!x.axis&&x.kind==='empty'&&!FrontUI.config(x)))}
function cabinetTools(){
 if(CornerUI.has(C())||hasBaskets(C())||C()?.cabinetConfig?.purpose==='hood')return view==='iso'?[]:[['material','Materiał']];
 const n=getNode(selected),front=frontAncestors(C(),selected).find(x=>FrontUI.config(x)),f=['front',front?'Edytuj front':'Front'];let free=false;visit(C().tree,x=>{if(!x.axis&&x.kind==='empty'&&x.id!==selected)free=true});
 if(selectionType==='front')return [['front','Edytuj front'],['removeFront','Usuń front']];
 if(n?.axis)return [['partitionSize','Położenie'],...(n.axis==='y'?[['shelfSettings','Rodzaj półki']]:[]),...(removablePartition(n)?[['removePartition',n.axis==='y'?'Usuń półkę':'Usuń przegrodę']]:[]),f];
 if(n?.kind==='drawers')return [['drawers','Edytuj szuflady'],...(free?[['copyEquipment','Powiel szuflady']]:[]),f,['removeEquipment','Usuń szuflady']];
 if(n?.kind==='rail')return [...(free&&!applianceCabinet(C())?[['copyEquipment','Powiel drążek']]:[]),f,['removeEquipment','Usuń drążek']];
 return [['shelf','Półka'],['divider','Przegroda'],['drawers','Szuflady'],...(!applianceCabinet(C())?[['rail','Drążek']]:[]),f,['split','Podział']];
}
function field(label,key,val,min=1,max=10000){return '<label class="field">'+t(label)+' [mm]<input type="number" min="'+min+'" max="'+max+'" step="1" data-field="'+key+'" value="'+val+'"></label>'}
const uiPaths={
 wall:'M3 4h18v16H3zM3 10h18M10 4v6M15 10v10',
 room:'M3 20V4h18v16H9M9 4v7h5m7 0h-3M7 20H3',
 furniture:'M3 4h18v16H3zM9 4v16m6-16v16M3 12h6m6 0h6',
 cabinet:'M5 3h14v18H5zM5 10h14m-14 6h14',
 next:'m9 6 6 6-6 6',down:'m6 9 6 6 6-6',
 doc:'M5 3h9l5 5v13H5zM14 3v6h5M9 13h6m-6 4h4',
 parts:'M3 4h18v16H3zM9 4v16m0-10h12',
 hardware:'m3 8 9-5 9 5-9 5zM3 8v9l9 5 9-5V8m-9 5v9',
 assembly:'M5 3h11l3 3v15H5zM8 9l2 2 4-4M8 16h8',
 cost:'M5 3h14v18H5zM9 7h6m-6 5h.2m5.8 0h.2M9 16h.2m5.8 0h.2',
 settings:'M3 7h4m4 0h10M3 17h10m4 0h4M7 5h4v4H7zm6 10h4v4h-4z',
 plus:'M4 12h16M12 4v16',close:'M5 5l14 14m0-14L5 19',
};
function symbol(key){
 return '<svg class="symbol" viewBox="0 0 24 24" aria-hidden="true"><path d="'+uiPaths[key]+'"/></svg>';
}
function tileArt(key){
 const drawings={
   cabinet:'<path class="side" d="M33 15l8-5v25l-8 5z"/><path class="cap" d="M5 15l8-5h28l-8 5z"/><path class="oak" d="M5 15h28v23H5z"/><path d="M5 24h28M19 24v14M15 19h8M8 38v4m22-4v4"/>',
   upperCabinet:'<path d="M3 41h40M4 35h34" stroke-dasharray="3 4"/><path class="side" d="M33 10l8-5v18l-8 5z"/><path class="cap" d="M5 10l8-5h28l-8 5z"/><path class="accent" d="M5 10h28v18H5z"/><path d="M19 10v18m-3-7v4m6-4v4"/>',
   tall:'<path class="side" d="M30 7l7-4v34l-7 4z"/><path class="cap" d="M10 7l7-4h20l-7 4z"/><path class="oak" d="M10 7h20v34H10z"/><path d="M10 17h20M10 33h20M14 20v6m0 11h12"/>',
   cornerCab:'<path class="cap" d="M3 15 18 5l25 9-10 6-14-5-7 5z"/><path class="side" d="M3 15l9 5v21l-9-5zm30 5 10-6v21l-10 6z"/><path class="oak" d="M12 20l7-5 14 5v21l-14-5-7 5z"/><path d="M19 15v21m-3-15v5m7-5v5"/>',
   floorCab:'<path class="cap" d="M6 11l9-5h25l-9 5z"/><path class="side" d="M31 11l9-5v28l-9 5z"/><path class="inside" d="M6 11h25v28H6z"/><path d="M6 20h25M6 29h25M3 41h37"/>',
   worktop:'<path class="oak" d="M3 23 16 13h29L32 23v6H3z"/><path class="side" d="M32 23l13-10v6L32 29z"/><path d="M3 23h29m-19-4h13m-8-3h10"/>',
   toe:'<path d="M6 9h30v18H6zm4 18v11m22-11v11M3 40h37" stroke-dasharray="3 2"/><path class="oak" d="M3 30h32v8H3z"/><path class="side" d="M35 30l7-5v8l-7 5z"/>'
 };
 if(Object.hasOwn(drawings,key))return '<svg class="cab-art" viewBox="0 0 48 46" aria-hidden="true">'+drawings[key]+'</svg>';
 if(key==='custom')return BoardUI.art('free');
 const inside={
  shelf:'<path class="oak" d="M5 23 14 18H42L33 23v3H5z"/><path d="M5 23h28"/>',
  divider:'<path class="oak" d="M17 11 26 6h3v28l-9 5h-3z"/><path d="M20 39V11l9-5"/>',
  drawers:'<path class="oak" d="M5 11h28v28H5z"/><path d="M5 20h28M5 30h28M16 15h6m-6 9h6m-6 10h6"/>',
  rail:'<path d="M6 17h26M17 20c0-3 6-3 4 1l-2 2-9 6h18l-9-6"/>',
  front:'<path class="oak" d="M5 11h28v28H5z"/><path d="M19 11v28m-3-16v5m6-5v5"/>',
  split:'<path d="M5 25h28M19 11v28"/><path class="accent" d="M5 11h14v14H5z"/>',
  cabinet:'<path d="M5 24h28"/><path class="oak" d="M5 11h28v7H5z"/>',
  upperCabinet:'<path class="accent" d="M5 11h28v16H5z"/><path d="M19 11v16M5 34h28"/>',
  furniture:'<path d="M14 11v28M24 11v28M5 21h9m10 8h9"/>',
  kitchenFurniture:'<path class="oak" d="M5 24h28v15H5z"/><path d="M5 19h28M19 11v8m0 5v15"/>'
 }[key];
 if(!inside)return icon(key);
 return '<svg class="cab-art" viewBox="0 0 48 46" aria-hidden="true">'+
   '<path class="side" d="M33 11 42 6v28l-9 5z"/><path class="cap" d="M5 11 14 6h28l-9 5z"/>'+
   '<path class="inside" d="M5 11h28v28H5z"/>'+inside+'</svg>';
}
function toolbar(isDoc){
 const kitchen=isKitchen(F()),name=project.name||'Bez nazwy';
 $('#projectName').textContent=name;
 $('#language').textContent=lang==='pl'?'English · wersja próbna':'Polski';
 const trail=[['room',t('Pomieszczenie')]];
 if(wallEditing()||level==='cabinet'&&returnWall)trail.push(['wall',roomSides[roomSide||returnWall]]);
 if(level==='furniture'||level==='cabinet'&&!kitchen&&!BoardUI.active())trail.push(['furniture',kitchen?'Zabudowa':F()?.name||t('Mebel')]);
 if(level==='cabinet')trail.push(['cabinet',BoardMode.active()?'Edycja płyt':BoardUI.active()?F().name:kitchen?'Szafka '+(ci+1):t('Korpus')+' '+(ci+1)]);
 $('#levels').innerHTML=trail.map(([key,title],i)=>{
   const current=i===trail.length-1,attr=key==='wall'?'data-act="room-'+(roomSide||returnWall)+'"':'data-level="'+key+'"';
   const label=symbol(key)+'<span>'+esc(title)+'</span>';
   return current?'<span class="crumb current" aria-current="location">'+label+'</span>':
     '<button class="crumb" '+attr+' title="'+esc(title)+'" aria-label="'+esc(title)+'">'+label+'</button>';
 }).join(symbol('next'));
 const viewButton=k=>'<button data-view="'+k+'" aria-pressed="'+(view===k)+'">'+t(labels[k])+'</button>';
 $('#views').innerHTML='<div class="switch">'+viewButton('plan')+viewButton('iso')+'</div>'+
  '<details class="dropdown" id="documents"><summary title="Zestawienia" aria-label="Zestawienia" class="'+(isDoc?'active':'')+'">'+
  symbol('doc')+'<span>'+(isDoc?t(labels[view]):'Zestawienia')+'</span>'+symbol('down')+'</summary><div class="menu">'+
  ['parts','hardware','assembly','cost'].map(k=>'<button data-view="'+k+'" aria-pressed="'+(view===k)+'">'+symbol(k)+t(labels[k])+'</button>').join('')+
  '</div></details>';
 $('#sidebar').hidden=isDoc;
 $('.viewbar').hidden=isDoc;
 $('#zoomLevel').textContent=Math.round(zoom*100)+'%';
 $('[data-act=undo]').disabled=!undoStack.length;
 $('[data-act=redo]').disabled=!redoStack.length;
 updateDraftStatus();
}
function updateDraftStatus(){
 const el=$('#draftStatus'),problem=/uszkodzony|zapisz plik/.test(draftStatus);
 if(el.textContent!==draftStatus)el.textContent=draftStatus;
 el.hidden=draftStatus==='Brak lokalnego zapisu';
 el.classList[problem?'add':'remove']('error');
}
function toolList(){
 if(Surfaces.active())return [];
 if(level!=='cabinet'&&!mode){
   const choices=[['cabinet','Dolna'],['upperCabinet','Wisząca'],['tall','Wysoka'],['cornerCab','Narożna'],['floorCab','Stojąca']];
   if(level==='room')choices.push(['custom','Mebel własny']);
   if(wallEditing())return [...choices,['addExtra','AGD / wnęka'],['addFiller','Blenda'],
     ...(wallSelection()?[['copy','Powiel'],['delete','Usuń']]:[])];
   if(level==='room'){
     const group=isKitchen(F())&&slotEntries(F()).length>1;
     return [...choices,['worktop','Blat'],['toe','Cokół'],['addExtra','AGD i dodatki'],['furniture','Zestaw'],
       ...(view==='plan'?[['wall','Ściana'],['door','Drzwi'],['window','Okno']]:[]),
       ...(hasRoomSelection()?[...(group?[['rotateUnit','Obróć szafkę'],['rotate','Obróć zestaw']]:[['rotate','Obróć']]),['copy','Powiel'],['delete','Usuń']]:[])];
   }
   return [...choices,...furnitureTools().filter(([key])=>!['cabinet','upperCabinet'].includes(key)&&!(key==='plinth'&&CabinetUI.config(C()))&&!(key==='delete'&&F().cabinets.length===1&&!selectedExtra()))];
 }
 if(level!=='cabinet')return [['cancelMode','Anuluj']];
 return mode==='copyEquipment'?[['cancelCopy','Anuluj']]:cabinetTools();
}
function renderTools(){
 const kitchen=isKitchen(F()),cab=level==='cabinet',n=cab?getNode(selected):null;
 let title=level==='room'?(roomSide?'Ściana · '+roomSides[roomSide]:'Pomieszczenie'):kitchen?'Zabudowa':'Mebel';
 if(cab)title=CornerUI.has(C())?CornerUI.names[C().cabinetConfig.purpose]:selectionType==='front'?'Front':
   n?.axis?(n.axis==='y'?'Półka':'Przegroda'):n?.kind==='drawers'?'Szuflady':n?.kind==='rail'?'Drążek':'Wyposażenie';
 const prompts={copyEquipment:'Wskaż puste pole docelowe.',wall:wallStart?'Wskaż koniec ściany.':'Wskaż początek ściany.',
   door:'Wskaż miejsce drzwi na obrysie.',window:'Wskaż miejsce okna na obrysie.'};
 let hint=prompts[mode]||'',label='';
 const warnings=[];
 if(cab){
   if(!hint&&n?.axis&&selectionType==='partition')hint=removablePartition(n)?'Przeciągnij krawędź lub wpisz położenie.':'Przed usunięciem opróżnij oba pola i usuń ich osobne fronty.';
   if(applianceCabinet(C()))warnings.push('Sprawdź, czy wyposażenie nie koliduje z urządzeniem lub instalacją.');
   const g=CabinetUI.resolveConstruction(C(),project.board);
   const cell=g.openings.find(o=>o.id===selected);
   if(cell&&selectionType==='cell'&&!mode&&!hasBaskets(C())&&!kitFaces(C()).length)
     label='Pole '+Math.round(cell.w)+' × '+Math.round(cell.h)+' mm';
   const problem=g.warnings.find(w=>!['legacy','wall','back','board','appliance'].includes(w.id))?.message||equipmentProblems(C())[0];
   if(problem)warnings.push(problem+' Sprawdź montaż.');
 }else if((level==='furniture'||wallSelection())&&F()){
   warnings.push(...new Set(furnitureLayout(F()).notes));
 }
 $('#panelTitle').textContent=t(title);
 $('#panelLabel').textContent=label;
 $('#panelHint').classList[warnings.length?'add':'remove']('appliance-warning');
 $('#panelHint').textContent=[hint,...warnings].filter(Boolean).join(' ');
 const list=toolList();
 const renderButton=([k,label])=>'<button class="tile '+(mode===k?'active ':'')+(/^(remove|delete)/.test(k)?'danger':'')+'" data-tool="'+k+'"'+(k==='cabinet'?' title="Korpus dolny"':'')+'>'+tileArt(k)+'<span>'+esc(t(label))+'</span></button>';
 const compact=([k])=>level!=='cabinet'&&['rotate','rotateUnit','copy','delete','cabLeft','cabRight','otherWall','material','plinth'].includes(k);
 $('#tools').innerHTML=list.filter(a=>!compact(a)).map(renderButton).join('');
 return list.filter(compact).map(renderButton).join('');
}
let returnWall=null,lastSide=null,panelContext='';
function resetWorkspace(){
 ViewTools.reset();ApplianceUI.clear();
 Surfaces.clear();BoardMode.restore();
 roomSide=returnWall=lastSide=mode=copySource=wallStart=drag=null;
 showFronts=showMounts=advanced=false;
 planLayer='all';resetFrame();
}
function enterCabinet(){
 if(!C()||extraSelected)return;
 if(!CornerUI.has(C())&&!kitFaces(C()).length)showFronts=false;
 navigate('cabinet');
}
function hasRoomSelection(){
 if(!F())return false;
 if(view!=='plan'||planLayer==='all')return true;
 if(Surfaces.piece(C()))return planLayer==='surfaces';
 if(planLayer==='surfaces')return false;
 if(!isKitchen(F()))return planLayer==='lower';
 return slotEntries(F()).some(a=>a.id===selectedSlot()&&a.row===planLayer);
}
function render(){
 normalize();
 if(view==='iso'||view==='hardware')GtvCad.sync();
 if(level!=='room'||view!=='plan')roomSide=null;
 PreviewMotion.sync();
 const isDoc=!['plan','iso'].includes(view);
 toolbar(isDoc);
 Guides.controls(isDoc);
 $('#doc').hidden=!isDoc;canvas.hidden=isDoc;
 roomControls();
 $('#boardNav').hidden=true;
 $('#finishBoards').hidden=!BoardMode.active()||isDoc;
 $('#boardArrows').hidden=true;
 $('.aside-bottom').hidden=BoardUI.active();
 $('#sidebar').classList[BoardUI.active()?'add':'remove']('manual');
 if(isDoc){$('#deviceTools').hidden=true;ViewTools.cancel();$('#rulerHint').hidden=true;$('#pickedPanel').hidden=true;CabinetSize.clear();Studio3D.hide();renderDoc();return}
 const context=[level,roomSide,view,mode,fi,ci,extraSelected,selectionType,BoardUI.current()?.id].join('/');
 if(panelContext!==context){$('#sidebar').scrollTop=0;panelContext=context}
 if(BoardUI.active()){BoardUI.renderPanel();draw();return}
 const secondary=renderTools();
 const editBoards=C()&&!C().reference&&!BoardUI.has(C())&&!extraSelected?
   '<button class="edit-boards" data-act="editBoards">Edytuj płyty</button>':'';
 const openingButton=$('#openingButton');
 openingButton.hidden=!(view==='iso'&&level==='cabinet'&&C()&&(frontGroups(C()).some(g=>g.cfg.type!=='slide'||g.l.slide)||kitFaces(C()).some(f=>f.action!=='fixed')));
 openingButton.textContent=PreviewMotion.opening()?'Zamknij':'Otwórz fronty';
 const frontToggle=$('#frontVisibility');
 const visibleCabs=wallEditing()?wallEntries(roomSide).filter(e=>!e.a.extra).map(e=>e.a.c):activeCabs();
 const hasPanel=wallEditing()?wallEntries(roomSide).some(e=>e.a.extra&&e.a.c.integrated):
   level==='furniture'&&F()&&layoutConfig(F()).extras.some(e=>e.integrated);
 frontToggle.hidden=level==='room'&&view==='plan'&&!roomSide||!hasPanel&&!visibleCabs.some(c=>frontGroups(c).length||kitFaces(c).length);
 frontToggle.textContent=showFronts?'Pokaż wnętrze':'Pokaż fronty';

 let p='';
 if(level==='room'&&!wallEditing()){
   if(!mode){
     if(hasRoomSelection()){
       const kitchen=isKitchen(F()),extra=selectedExtra();
       const label=extra?extraTypes[extra.type][0]:kitchen?'Szafka '+(ci+1):F().name;
       p+='<section class="section"><h3>'+esc(label)+'</h3><button class="primary" data-act="editFurniture">'+
        (extra?'Edytuj element':kitchen?'Edytuj szafkę':'Edytuj mebel')+'</button>'+
        (kitchen||F().cabinets.length===1?editBoards:'')+
        (kitchen?'<button data-act="arrange">Ustawienia zabudowy</button>':'')+
        (secondary?'<div class="quick-actions">'+secondary+'</div>':'')+'</section>';
     }
     p+='<section class="section"><h3>Wymiary pomieszczenia</h3><div class="fields">'+field('Szerokość','room.w',project.room.w,800,20000)+field('Długość','room.h',project.room.h,800,20000)+'</div></section>';
   }
 }else if(wallSelection()&&!extraSelected&&BoardUI.has(C())){
   p='<section class="section"><h3>'+esc(F().name)+'</h3><button class="primary" data-act="editCabinet">Edytuj płyty</button></section>';
 }else if((level==='furniture'||wallSelection())&&F()){const c=selectedSlot()?C():null,e=selectedSlot()?selectedExtra():null,l=layoutConfig(F());if(e){p='<section class="section"><h3>'+extraTypes[e.type][0]+'</h3><div class="fields">'+field('Szerokość','extra.w',e.w,e.type==='filler'?10:100,e.type==='filler'?300:3000)+(e.type!=='filler'?field('Wysokość','extra.h',e.h,100,4000)+field('Głębokość','extra.d',e.d,100,1500):'')+'</div>'+(e.type==='dishwasher'?'<div class="drawer-brand"><button data-act="dish45">45 cm</button><button data-act="dish60">60 cm</button></div><button data-act="integrate">'+(e.integrated?'✓ ':'')+'Front meblowy</button>'+(e.integrated?'<div class="fields">'+field('Szer. frontu','extra.panelWidth',extraPanel(e)?.w||e.w,1,Math.max(1,e.w-2*project.gap))+field('Wys. frontu','extra.panelHeight',extraPanel(e)?.h||714,50,Math.max(50,e.h-2*project.gap))+field('Grubość frontu','extra.panelDepth',extraPanel(e)?.d||project.board,1,100)+'</div>':'')+'<small>Sprawdź szablon i ruch frontu przy cokole.</small>':'')+(e.type==='gap'&&e.row==='lower'?'<button data-act="toggleCover">'+(e.cover?'✓ ':'')+'Blat nad wnęką</button>':'')+(e.type==='filler'&&e.row==='lower'?'<button data-act="fitFiller">Dopasuj do ściany</button>':'')+'<p class="subtle">'+(e.type==='filler'?'Wysokość dopasowana do sąsiedniego elementu. Mocuj od wnętrza do dodatkowej listwy lub kątowników; sprawdź dostęp i długość wkrętów.':(e.type==='gap'?'Wnęka bez formatek korpusu.':'Wymiary, wentylację i front sprawdź wg urządzenia.'))+'</p></section>'}else if(c)p='<section class="section"><h3>'+ (!isKitchen(F())?'Korpus '+(ci+1):CornerUI.has(c)?'Szafka narożna':cabRow(c)==='upper'?'Szafka górna':c.cabinetConfig?.location==='built'?'Słupek':'Szafka dolna')+'</h3><div class="fields">'+field('Szerokość','cab.w',c.w,...CabinetUI.sizeRange(c.cabinetConfig,'w'))+field('Wysokość','cab.h',c.h,...CabinetUI.sizeRange(c.cabinetConfig,'h'))+field('Głębokość','cab.d',c.d,...CabinetUI.sizeRange(c.cabinetConfig,'d'))+'</div><button class="primary" data-act="editCabinet">Edytuj wnętrze</button>'+editBoards+'<button data-act="editConstruction">Ustawienia korpusu</button></section>';if(!wallEditing()&&furnitureLayout(F()).items.some(a=>a.row==='upper'))p+='<section class="section"><h3>Górny rząd</h3><div class="fields">'+field('Od podłogi',kitchenArm?'layout.upperHeightB':'layout.upperHeight',kitchenArm?l.upperHeightB:l.upperHeight,0,5000)+field('Od lewej',kitchenArm?'layout.upperOffsetB':'layout.upperOffset',kitchenArm?l.upperOffsetB:l.upperOffset,0,10000)+'</div></section>';if(!wallEditing())p+='<details id="layoutOptions"><summary>Ustawienia zabudowy</summary>'+kitchenPrefs(F())+'</details>'}
 if(level==='cabinet'&&C()){
   const c=C();
   p+=editBoards+'<button class="cab-settings" data-act="editConstruction">'+symbol('settings')+'<span>Ustawienia korpusu<small>'+
    [c.w,c.h,c.d].map(docMM).join(' × ')+' mm</small></span>'+symbol('next')+'</button>';
   if(c.reference==='gtv18-v1')p+='<button data-act="leaveReference">Przejdź do zwykłego projektu</button>';
   if(view==='iso'){
     const finish=(title,key,value)=>'<h3>'+title+'</h3><div class="finishes">'+Object.entries(palette).map(([name,color],i)=>
       '<button data-act="'+key+'-'+i+'" aria-pressed="'+(value===name)+'" style="--decor:'+color+'">'+name+'</button>').join('')+'</div>';
     p+='<section class="section">'+finish('Korpus','finish',c.material)+
       (c.material==='Dąb naturalny'?'<button data-act="bodyGrain">Obróć słoje korpusu ↻</button>':'')+
       finish('Fronty','faceColor',frontFinish(c))+
       (frontFinish(c)==='Dąb naturalny'?'<button data-act="grain">Słoje frontów '+(c.grain==='horizontal'?'↔':'↕')+'</button>':'')+
       (!c.reference?'<button data-act="bandAll" aria-pressed="'+(PanelModel.allEdges(c))+'">Oklej wszystkie krawędzie</button>':'')+'</section>';
   }
 }
 if(secondary&&(level!=='room'||wallEditing()))p+='<div class="quick-actions">'+secondary+'</div>';
 if(view==='iso')p+='<button class="raw-button" data-act="raw" aria-pressed="'+showRaw+'">Krawędzie bez okleiny</button>';
 if(level==='furniture'&&F()&&(isKitchen(F())||kitchenArm)){
   const a=activeElevation(F()).items.find(x=>x.id===selectedSlot());
   if(view==='plan'&&!Surfaces.active())p=armControls(F())+p;
   if(a)p+='<section class="section">'+field('Pozycja na ścianie '+(a.arm?'B':'A'),'wallX',a.x,0,100000)+'</section>';
 }
 if(level==='room'&&view==='plan'&&F()&&(isKitchen(F())||BoardUI.has(C()))&&(roomSide?wallSelection():hasRoomSelection())&&!mode){
   p+='<section class="section"><h3>Przenieś na ścianę</h3><div class="choices">'+Object.entries(roomSides).map(([side,name])=>
    '<button data-act="place-'+side+'">'+name+'</button>').join('')+'</div></section>';
 }
 const dedicated=level==='room'&&Surfaces.piece(C())&&Surfaces.focus();
 if(Surfaces.active())p=Surfaces.menu();
 else if(dedicated)p=Surfaces.menu()+Guides.heightField()+
   (secondary?'<div class="quick-actions">'+secondary+'</div>':'');
 else p=Surfaces.menu()+Guides.heightField()+p;
 if(!Surfaces.active()&&level==='room'&&view==='plan'&&!roomSide&&!mode&&project.furniture.some(f=>isKitchen(f)||Surfaces.piece(f.cabinets[0]))){
   p='<div class="layer-picker" role="group" aria-label="Wybieraj na rzucie">'+[['all','Wszystkie'],['lower','Dolne i słupki'],['upper','Wiszące'],...(project.furniture.some(f=>Surfaces.piece(f.cabinets[0]))?[['surfaces','Blaty i cokoły']]:[])].map(([key,title])=>
    '<button data-act="layer-'+key+'" aria-pressed="'+(planLayer===key)+'">'+title+'</button>').join('')+'</div>'+p;
 }
 const props=$('#properties');
 const openGroups=Array.from(props.querySelectorAll('details[open]'),el=>el.id);
 props.innerHTML=p;
 for(const id of openGroups){const group=id&&props.querySelector('#'+id);if(group)group.open=true}
 $('#advancedContent').hidden=!advanced;
 $('#advancedContent').innerHTML='<div class="section fields">'+field('Płyta','board',project.board,12,40)+field('Szczelina','gap',project.gap,1,10)+
   (level==='furniture'&&F()?field('Grubość blatu','layout.topThickness',layoutConfig(F()).topThickness,12,80)+field('Wysuw blatu','layout.overhang',layoutConfig(F()).overhang,0,100):'')+
   (C()&&!extraSelected&&view!=='iso'&&(!wallEditing()||wallSelection())?'<label class="field wide">Materiał<select data-field="material">'+Object.keys(palette).map(m=>'<option '+(C().material===m?'selected':'')+'>'+m+'</option>').join('')+'</select></label>':'')+
   (level==='cabinet'&&C()?'<button class="wide" data-act="toggleMounts">'+(showMounts?'Ukryj mocowania 3D':'Pokaż mocowania 3D')+'</button>':'')+'</div>';
 $('#advanced').innerHTML=t('Zaawansowane')+symbol('down');
 $('#advanced').setAttribute?.('aria-expanded',String(advanced));
 draw();
}
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function dismiss(){
 clearTimeout(notify.timer);$('#toast').hidden=true;$('#status').textContent='';
}
function notify(s){
 const toast=$('#toast');
 clearTimeout(notify.timer);
 toast.hidden=false;$('#status').textContent=s;
 notify.timer=setTimeout(dismiss,5600);
}
let focusBeforeModal=null;
function modal(title,body,fn=()=>{}){
 if($('#modal').hidden)focusBeforeModal=document.activeElement;
 dismiss();
 $('#modalBody').scrollTop=0;$('#modal').classList.remove('drawer-mode');$('#modalBody').oninput=null;$('#modalBody').onchange=null;$('#modalBody').onkeydown=null;$('#modalTitle').textContent=title;$('#modalBody').innerHTML=body;$('#modal').hidden=false;
 $('#modalClose').focus();
 $('#modalBody').onclick=e=>{const b=e.target.closest('button[data-choice]');if(b){const value=b.dataset.choice;let vals={};$('#modalBody').querySelectorAll('input,select').forEach(x=>vals[x.name]=x.type==='number'?Number(x.value):x.value);if(value!=='cancel'&&b.classList?.contains('primary')){
 const invalid=$('#modalBody').querySelector('input:invalid');if(invalid?.reportValidity){invalid.reportValidity();return}
 }if(fn(value,vals)!==false)closeModal()}}}
function closeModal(){
 $('#modal').hidden=true;
 if(focusBeforeModal?.isConnected)focusBeforeModal.focus();else $('#canvas').focus();
 focusBeforeModal=null;$('#modalBody').oninput=null;$('#modal').classList.remove('drawer-mode');$('#modalBody').onchange=null;$('#modalBody').onkeydown=null;}
function input(name,label,value,min=1,max=10000){return '<label class="field">'+label+'<input name="'+name+'" type="number" min="'+min+'" max="'+max+'" value="'+value+'"></label>'}
function formModal(title,fields,fn){modal(title,'<div class="fields">'+fields+'</div><div class="actions"><button data-choice="cancel">Anuluj</button><button class="primary" data-choice="ok">Zatwierdź</button></div>',(v,vals)=>{if(v==='ok')return fn(vals)})}
function replaceNode(id,replacement){function rr(n){if(n.id===id)return replacement;if(n.axis){n.a=rr(n.a);n.b=rr(n.b)}return n}C().tree=rr(C().tree)}
function addSplit(axis,count=2,id=selected){const n=getNode(id);if(!n||n.axis||n.kind!=='empty')return notify('Najpierw wybierz puste pole. Wyposażenie nie zostało zmienione.');
 const cell=drawerContext(C(),n.id),span=axis==='x'?cell?.w:cell?.h;if(!span||span<(count-1)*cabBoard(C())+count*2)return notify('Za mało miejsca na płyty o tej grubości.');
 const path=frontAncestors(C(),n.id),supports={};if(axis==='x')for(let i=0;i<path.length-1;i++){const a=path[i];if(a.axis==='y')supports[path[i+1]===a.a?'bottom':'top']=a}
 const promote=Object.values(supports).filter(a=>CabinetUI.shelfSettings(a).kind==='adjustable');
 commit(()=>{for(const a of promote)a.shelfConfig={version:1,kind:'fixed',front:CabinetUI.shelfSettings(a).front};const thickness=cabBoard(C()),clear=(span-(count-1)*thickness)/count;
 function build(k){if(k===1)return leaf();const p=split(axis,leaf(),build(k-1),(clear+thickness/2)/(clear*k+thickness*(k-1)));if(axis==='y')p.shelfConfig={version:1,kind:'adjustable',front:20};return p}const tree=build(count);if(n.frontConfig)tree.frontConfig=clone(n.frontConfig);else if(n.front)tree.front=n.front;replaceNode(n.id,tree);
 if(BoardMode.active()){
   const error=CabinetSize.contentsError(C());
   if(error){notify(error);return false}
   BoardUI.select('interior/'+tree.id);
 }else{selected=first(tree).id;selectionType='cell'}});if(promote.length)notify('Półka pod przegrodą została zamocowana na stałe.')}
function shelfEditor(){const n=getNode(selected);if(n?.axis!=='y')return;const cfg=CabinetUI.shelfSettings(n);
 const art=(fixed)=>'<svg viewBox="0 0 120 64" width="100%" aria-hidden="true"><path d="M12 5H25V59H12ZM95 5H108V59H95Z" fill="#d2b798"/><rect x="'+(fixed?25:27)+'" y="29" width="'+(fixed?70:66)+'" height="9" fill="#e1ceb2" stroke="#a99373"/>'+(fixed?'<path d="M12 33H40M80 33H108" stroke="#536970" stroke-width="4"/>':'<path d="M23 39H34M86 39H97" stroke="#536970" stroke-width="4"/>')+'</svg>';
 const g=CabinetUI.resolveConstruction(C(),project.board),p=g.interior.find(p=>p.nodeId===n.id),supportsDivider=g.interior.some(q=>q.axis==='x'&&q.supports.includes(p?.id));
 modal('Rodzaj półki','<div class="drawer-cards cabinet-cards"><button class="drawer-card" data-choice="adjustable" '+(supportsDivider?'disabled':'')+' aria-pressed="'+(cfg.kind==='adjustable')+'">'+art(false)+'<span>Wyjmowana</span></button><button class="drawer-card" data-choice="fixed" aria-pressed="'+(cfg.kind==='fixed')+'">'+art(true)+'<span>Na stałe</span></button></div><details><summary>Zaawansowane</summary>'+input('front','Cofnięcie od przodu',cfg.front,0,200)+'</details>'+(supportsDivider?'<p class="subtle">Ta półka podpiera przegrodę, dlatego musi być stała.</p>':''),(kind,v)=>{if(!['adjustable','fixed'].includes(kind)||kind==='adjustable'&&supportsDivider)return;commit(()=>n.shelfConfig={version:1,kind,front:clamp(Number.isFinite(v.front)?v.front:cfg.front,0,200)})})
}
function addEquipment(kind,count=3){const n=getNode(selected);if(!n||n.axis||n.kind!=='empty')return notify('Najpierw wybierz puste pole.');commit(()=>{n.kind=kind;n.count=count;if(kind!=='drawers'){delete n.drawerConfig;delete n.system}})}
function deleteEquipment(){const n=getNode(selected);if(!n||n.axis||n.kind==='empty')return;const label=n.kind==='drawers'?'szuflady':'drążek';modal('Usunąć '+label+'?','<div class="notice">Fronty i podziały pozostaną bez zmian.</div><div class="actions"><button data-choice="cancel">Anuluj</button><button class="primary" data-choice="ok">Usuń</button></div>',v=>{if(v==='ok')commit(()=>{n.kind='empty';delete n.drawerConfig;delete n.system;n.count=3;selectionType='cell'})})}
function deleteFront(){const n=frontAncestors(C(),selected).find(x=>FrontUI.config(x));if(!n)return;modal('Usunąć front?','<div class="notice">Wyposażenie wewnątrz pozostanie bez zmian.</div><div class="actions"><button data-choice="cancel">Anuluj</button><button class="primary" data-choice="ok">Usuń</button></div>',v=>{if(v==='ok')commit(()=>{delete n.frontConfig;n.front=null;selected=first(n).id;selectionType='cell'})})}
function deletePartition(){const n=getNode(selected);if(!removablePartition(n))return notify('Najpierw opróżnij oba sąsiednie pola i usuń ich oddzielne fronty.');commit(()=>{const merged=leaf();if(n.frontConfig)merged.frontConfig=clone(n.frontConfig);else if(n.front)merged.front=n.front;replaceNode(n.id,merged);selected=merged.id;selectionType='cell'})}
function copyEquipmentTo(id){const n=getNode(id),source=getNode(copySource);if(!source||!n||n.axis||n.kind!=='empty'||id===copySource)return notify('Wybierz inne, puste pole.');if(source.kind==='rail'&&applianceCabinet(C()))return notify('Drążek nie jest dostępny dla tego korpusu.');let cfg;if(source.kind==='drawers'){cfg=clone(DrawerUI.config(source));if(frontAncestors(C(),id).some(x=>FrontUI.config(x)))cfg=DrawerUI.config({...source,drawerConfig:{...cfg,fit:'internal'}});const cell=drawerContext(C(),id);if(!cell||DrawerUI.layout(cfg,cell).problems.length)return notify('Szuflady nie mieszczą się w tym polu.');}commit(()=>{n.kind=source.kind;n.count=source.count;if(cfg){n.drawerConfig=cfg;n.count=cfg.rows.length}selected=id;selectionType='cell';mode=null;copySource=null});}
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
   const w=Math.min(c.w-2*g,c.panelWidth??c.w-2*g);
   return {name:'Front zmywarki',x:(c.w-w)/2,z:c.h-h-g,w,h,d:c.panelDepth??t};
 }
}
function cabBoard(c){return CabinetUI.board(c,project.board)}
// Candidate origins lie at the preferred position, a room limit or a neighbour.
function freeRoomPosition(f,preferred,ignore=null){
 const layout=furnitureLayout(f),r=project.room;
 const own=layout.items.map(a=>RoomFit.entry(f,a,layout,true));
 if(!own.length)return null;
 const others=project.furniture.flatMap(g=>{
   if(g===ignore)return [];
   const l=furnitureLayout(g);
   return l.items.filter(a=>a.c.type!=='gap').map(a=>RoomFit.entry(g,a,l));
 });
 const range=[0,1].map(i=>[-Math.min(...own.map(({box:b})=>b[i])),(i?r.h:r.w)-Math.max(...own.map(({box:b})=>b[i+2]))]);
 if(range.some(([l,h])=>l>h))return null;
 const near=range.map(([l,h],i)=>clamp(preferred?.[i]??Math.round((l+h)/2),l,h));
 const forbidden=[];
 for(const x of own)for(const y of others)for(const [{a,box:b},{a:o,box:q}] of RoomFit.pairs(x,y)){
   if(o.z>=a.top||o.top<=a.z)continue;
   forbidden.push([q[0]-b[2],q[1]-b[3],q[2]-b[0],q[3]-b[1]]);
 }
 const options=range.map(([l,h],i)=>[...new Set([near[i],l,h,...forbidden.flatMap(b=>[b[i],b[i+2]])])].filter(x=>x>=l&&x<=h).sort((a,b)=>Math.abs(a-near[i])-Math.abs(b-near[i])));
 let result=null,dist=Infinity;
 for(const x of options[0]){
   if(Math.abs(x-near[0])>=dist)break;
   const intervals=forbidden.filter(b=>x>b[0]&&x<b[2]);
   for(const y of options[1]){
     const d=Math.hypot(x-near[0],y-near[1]);
     if(d>=dist)break;
     if(!intervals.some(b=>y>b[1]&&y<b[3])){result=[x,y];dist=d;break}
   }
 }
 return result;
}
function putRoomFurniture(f,preferred){
 const pos=freeRoomPosition(f,preferred);
 if(!pos){notify('Brak wolnego miejsca w pomieszczeniu.');return false}
 [f.x,f.y]=pos;
 project.furniture.push(f);
 selectWallEntry({i:project.furniture.length-1,a:furnitureLayout(f).items[0]});
 planLayer='all';mode=null;return true;
}
function addRoomCabinet(c,extra=false){
 const f={id:uid(),name:extra?extraTypes[c.type][0]:'Szafka',rotation:0,x:0,y:0,cabinets:extra?[]:[c]};
 setLayout(f,{extras:extra?[c]:[]});
 return putRoomFurniture(f);
}
function rotateFurniture(){
 const f=F(),l=furnitureLayout(f),rotated={...f,rotation:(f.rotation+90)%360};
 const center=obj=>{
   const boxes=l.items.map(item=>roomBox(obj,item,l));
   return [0,1].map(i=>(Math.min(...boxes.map(b=>b[i]))+Math.max(...boxes.map(b=>b[i+2])))/2);
 };
 const was=center(f),now=center(rotated);
 const pos=freeRoomPosition(rotated,[f.x+was[0]-now[0],f.y+was[1]-now[1]],f);
 if(!pos){notify('Brak miejsca na obrót mebla.');return false}
 f.rotation=rotated.rotation;[f.x,f.y]=pos;
}
function addWallCabinet(c,extra=false){
 const side=roomSide,span=['top','bottom'].includes(side)?project.room.w:project.room.h,vertical=['left','right'].includes(side);
 const z=wallSelection()?layoutConfig(F())[kitchenArm?'upperHeightB':'upperHeight']:1400;
 const manual=BoardUI.has(c);
 const f={id:uid(),name:manual?c.name:'Kuchnia',x:0,y:0,rotation:wallRotation[side],cabinets:extra?[]:[c]};
 if(!manual)setLayout(f,{upperHeight:z,extras:extra?[c]:[]});
 const a=furnitureLayout(f).items[0],box=roomBox(f,a);
 const reverse=side==='top'||side==='right';
 const candidates=[reverse?span-c.w:0,...project.furniture.flatMap(g=>furnitureLayout(g).items.filter(b=>b.z<a.top&&b.top>a.z).map(b=>{const q=roomBox(g,b);return reverse?q[vertical?1:0]-c.w:q[vertical?3:2]}))].sort((a,b)=>reverse?b-a:a-b);
 for(const start of candidates){
  if(start<0||start+c.w>span)continue;
  const target=wallTarget(side,c.w,c.d,start+c.w/2);if(!target)continue;
  f.x=target[0]-box[0];f.y=target[1]-box[1];
  if(!roomConflict(f,furnitureLayout(f),c.id)){
   // Extend a compatible straight run without changing its existing world coordinates.
   for(const g of project.furniture){
    if(manual||g.rotation!==f.rotation||!isKitchen(g)||g.layout?.worktop||g.layout?.continuousPlinth)continue;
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
function cabinetEditor(existing=null,newProject=false,initialLocation='counter',initialPurpose='general'){
 const intoRoom=!newProject&&!existing&&level==='room'&&!wallEditing();
 modal(existing?'Edytuj korpus':'Dodaj korpus','',()=>false);$('#modal').classList.add('drawer-mode');CabinetUI.mount($('#modalBody'),existing,project.board,{gap:project.gap,apply:cfg=>{const ok=commit(()=>{const apply=c=>{if(existing&&cfg.material!==c.material)c.frontMaterial=frontFinish(c);c.w=cfg.w;c.h=cfg.h;c.d=cfg.d;if(hasBaskets(cfg)&&c.tree.axis)c.tree=leaf();if((!existing||hasBaskets(c))&&cfg.cabinetConfig.purpose==='corner'&&!hasBaskets(cfg)){c.tree=split('y',leaf(),leaf());c.tree.shelfConfig={version:1,kind:'adjustable',front:10}}if(cfg.material==='Biały'&&c.material!=='Biały'&&!c.frontMaterial)c.frontMaterial=c.material;
if(c.appliances&&cfg.cabinetConfig.purpose!==c.cabinetConfig?.purpose){
 c.appliances=c.appliances.filter(d=>!d.id.startsWith('builtin-'));
 if(!c.appliances.length)delete c.appliances;
}
c.material=cfg.material;c.cabinetConfig=cfg.cabinetConfig;c.plinth=cfg.cabinetConfig.support==='plinth'?cfg.cabinetConfig.leg:0;return c};if(newProject){resetWorkspace();kitchenArm=0;project=sample();project.name=newProject==='kitchen'?'Nowa kuchnia':'Nowy mebel';project.furniture[0].name=newProject==='kitchen'?'Kuchnia':'Mebel';project.furniture[0].cabinets=[apply(newCab())];if(newProject==='kitchen')setLayout(project.furniture[0],{});fi=0;ci=0;}else if(existing){apply(C())}else if(intoRoom){if(!addRoomCabinet(apply(newCab())))return false}else if(wallEditing()){if(!addWallCabinet(apply(newCab()))){notify('Brak miejsca na wybranej ścianie.');return false}}else{const f=F(),items=slotEntries(f),old=items.find(a=>a.id===selectedSlot()),c=apply(newCab());if(kitchenArm)c.arm=1;f.cabinets.push(c);ci=f.cabinets.length-1;if(f.layout?.order?.length){const order=items.map(a=>a.id);let at=old?.row===cabRow(c)&&old.arm===kitchenArm?order.indexOf(old.id)+1:order.length;if(old?.c.type==='filler'&&old===items.filter(a=>a.row===cabRow(c)&&a.arm===kitchenArm).at(-1))at=items.indexOf(old);order.splice(at,0,c.id);setLayout(f,{order})}}extraSelected=null;if(cfg.cabinetConfig.kit)showFronts=true;if(!existing&&!intoRoom&&(newProject||!wallEditing())){level=newProject==='kitchen'?'furniture':'cabinet';view='plan';resetFrame();selected=null;selectionType='cell';wallStart=null}mode=null;copySource=null},{resize:!!existing&&['w','h','d'].some(k=>cfg[k]!==C()[k])});if(!ok)return;dismiss();closeModal();},cancel:closeModal,initialLocation,initialPurpose,direct:!existing&&!newProject,addDishwasher:!existing?width=>{const ok=commit(()=>{
 if(newProject){resetWorkspace();kitchenArm=0;project=sample();project.name='Nowa kuchnia';fi=ci=0;F().name='Kuchnia';F().cabinets=[];setLayout(F(),{});level='furniture';view='plan';extraSelected=null}
 if((wallEditing()||intoRoom)&&!newProject){if(!(intoRoom?addRoomCabinet:addWallCabinet)({id:uid(),type:'dishwasher',row:'lower',w:width,h:820,d:510,integrated:true},true)){if(!intoRoom)notify('Brak miejsca na wybranej ścianie.');return false}}else{insertExtra('dishwasher','lower');selectedExtra().w=width}showFronts=true;
 });if(ok)closeModal()}:null})}
function drawerContext(c,id,source,withClearance=true){
 const geometry=source?.geometry||CabinetUI.resolveConstruction(c,project.board);
 const env=withClearance?DrawerBuild.environment(c,id,{...source,geometry}):null;
 if(BoardUI.has(c)){
   const op=BoardOpenings.find(c,id,geometry);
   return op?{...BoardOpenings.cell(c,op),env}:null;
 }
 const f=source?.f||project.furniture.find(f=>f.cabinets.includes(c)),peers=f?(source?.full||furnitureLayout(f)).items.filter(a=>a.row===cabRow(c)&&a.arm===(c.arm||0)):[],i=peers.findIndex(a=>a.c.id===c.id),a=peers[i],overlaps=n=>!!(a&&n&&!n.extra&&a.z<n.top&&n.z<a.top&&(Math.abs(a.x+a.c.w-n.x)<.01||Math.abs(n.x+n.c.w-a.x)<.01));const cell=DrawerUI.cell(c,id,cabBoard(c),project.gap,{left:overlaps(peers[i-1]),right:overlaps(peers[i+1])});
 if(!cell)return null;
 const rear=geometry.shell.find(p=>p.name?.startsWith('Plecy'));
 const path=frontAncestors(c,id),cover=path.find(n=>FrontUI.config(n)?.type==='slide');
 const opening=cover&&DrawerUI.cell(c,cover.id,cell.board,project.gap);
 const tracks=opening&&FrontUI.proRows(FrontUI.config(cover),opening);
 const behind=tracks?FrontUI.pro.start+FrontUI.pro.depth:path.some(n=>FrontUI.config(n)?.fit==='inset')?cell.board:0;
 return {...cell,depth:rear?.y??c.d,behind,tracks,env};
}
function drawerGeometry(c,n){const cell=drawerContext(c,n.id);return cell?DrawerUI.layout(DrawerUI.config(n),cell):null}
function frontAncestors(c,id){
 if(BoardUI.has(c))return (c.fittings||[]).filter(n=>n.id===id);
 let result=[];function walk(n,path){if(n.id===id){result=[...path,n];return true}return n.axis&&(walk(n.a,[...path,n])||walk(n.b,[...path,n]))}walk(c.tree,[]);return result}
function frontContext(c,id,source){
 const geometry=source?.geometry||CabinetUI.resolveConstruction(c,project.board),panels=geometry.interior;
 const cell=drawerContext(c,id,{...source,geometry},false);if(!cell||BoardUI.has(c))return cell;
 const top=(x,side)=>{
   const divider=panels.find(p=>p.axis==='x'&&Math.abs((side==='l'?p.x+p.w:p.x)-x)<.01&&c.h-p.z-p.h<=cell.y+.01&&c.h-p.z>=cell.y+cell.h-.01);
   const p=divider||geometry.shell.find(p=>p.id.endsWith(side==='l'?'/left':'/right'));
   return p?c.h-p.z-p.h:cell.board;
 };
 return {...cell,panels,wall:CabinetUI.config(c)?.location==='wall',partial:c.tree.id!==id,cabHeight:c.h,sideTop:{l:top(cell.x,'l'),r:top(cell.x+cell.w,'r')}};
}
function frontGroups(c,source){const out=[];function walk(n){const cfg=FrontUI.config(n);if(cfg){const cell=frontContext(c,n.id,source);if(cell)out.push({n,cfg,cell,l:FrontUI.layout(cfg,cell)});return}if(n.axis){walk(n.a);walk(n.b)}}if(BoardUI.has(c))c.fittings?.forEach(walk);else walk(c.tree);return out}
function frontEditor(){const c=C(),path=frontAncestors(c,selected);if(!path.length)return;const existing=path.find(n=>FrontUI.config(n)),start=existing||path.at(-1),ordered=[start];if(!existing)for(const n of path.slice(0,-1).reverse())if(!ordered.includes(n))ordered.push(n);
const scopes=ordered.map(n=>{let descendants=0,drawers=0;const drawerCells=[];visit(n,x=>{if(x!==n&&FrontUI.config(x))descendants++;if(x.kind==='drawers'){
  drawerCells.push(DrawerUI.cell(c,x.id,cabBoard(c),project.gap));
  if(DrawerUI.config(x).fit!=='internal')drawers++;
 }});return {id:n.id,cell:{...frontContext(c,n.id),drawerCells:drawerCells.filter(Boolean)},config:FrontUI.config(n),label:n===c.tree?'Cały korpus':n.axis?'Zespół pól':'Zaznaczone pole',warning:[descendants?'Zatwierdzenie zastąpi '+descendants+' istniejących grup frontów w tym zakresie.':'',drawers?'Szuflady zostaną umieszczone za drzwiami.':''].filter(Boolean).join(' ')}});
modal(existing?'Edytuj front':'Dodaj front','',()=>false);$('#modal').classList.add('drawer-mode');FrontUI.mount($('#modalBody'),FrontUI.config(start)||FrontUI.initialFor(scopes[0].cell),scopes,{apply:(cfg,id)=>{commit(()=>{const n=getNode(id);visit(n,x=>{delete x.frontConfig;x.front=null;if(x.kind==='drawers'){const d=DrawerUI.config(x);x.drawerConfig=DrawerUI.config({...x,drawerConfig:{...d,fit:'internal'}});x.count=x.drawerConfig.rows.length}});n.frontConfig=cfg;
const error=DrawerBuild.mountingError(c,n);
if(error){notify(error);return false}
if(c.reference==='gtv18-v1')delete c.reference;showFronts=true;if(selectionType==='front')selected=n.id});closeModal();},remove:id=>{if(FrontUI.config(getNode(id)))commit(()=>{const n=getNode(id);delete n.frontConfig;n.front=null;selected=first(n).id;selectionType='cell'});closeModal()},cancel:closeModal})}
function drawerEditor(){const n=getNode(selected);if(!n||n.axis||!['empty','drawers'].includes(n.kind))return notify('Wybierz puste pole lub istniejące szuflady.');const cell=drawerContext(C(),n.id);if(!cell)return notify('Nie udało się wyznaczyć pola szuflad.');const covered=frontAncestors(C(),n.id).some(x=>FrontUI.config(x));let cfg=DrawerUI.config(n);
if(covered)cfg=DrawerUI.config({drawerConfig:{...cfg,fit:'internal'}});
if(n.kind!=='drawers')while(cfg.rows.length>1&&!DrawerUI.layout(cfg,cell).fits)cfg.rows.pop();
modal(n.kind==='drawers'?'Edytuj szuflady':'Dodaj szuflady','',()=>false);$('#modal').classList.add('drawer-mode');DrawerUI.mount($('#modalBody'),cfg,cell,{lockedFit:covered,apply:cfg=>{commit(()=>{n.kind='drawers';selectionType='cell';n.drawerConfig=cfg;n.count=cfg.rows.length;delete n.system;if(cfg.fit!=='internal'){n.front=null;delete n.frontConfig}});closeModal();},cancel:closeModal})}

function cabRow(c){return CabinetUI.config(c)?.location==='wall'?'upper':'lower'}

function layoutConfig(f){return {version:1,upperHeight:1400,upperOffset:0,upperHeightB:1400,upperOffsetB:0,worktop:false,continuousPlinth:false,topThickness:38,overhang:25,targetWidth:3000,targetWidthB:3000,extras:[],order:[],...f?.layout}}
function validLayout(f,finite){if(!Array.isArray(f.cabinets)||!f.cabinets.every(c=>c&&validPosition(c)&&(c.arm===undefined||[0,1].includes(c.arm))))return false;if(!f.layout)return true;const l=f.layout;if(!['fixedDepthA','fixedDepthB'].every(k=>l[k]===undefined||finite(l[k],0,100000)))return false;if((l.spanB!==undefined&&!finite(l.spanB,0,100000))||l.version!==1||!finite(l.upperHeight,0,5000)||!finite(l.upperOffset,0,10000)||(l.upperHeightB!==undefined&&!finite(l.upperHeightB,0,5000))||(l.upperOffsetB!==undefined&&!finite(l.upperOffsetB,0,10000)))return false;
 if(['worktop','continuousPlinth'].some(k=>l[k]!==undefined&&typeof l[k]!=='boolean')||[['topThickness',12,80],['overhang',0,100],['targetWidth',100,20000],['targetWidthB',100,20000]].some(([k,a,b])=>l[k]!==undefined&&!finite(l[k],a,b)))return false;
 const e=l.extras===undefined?[]:l.extras,o=l.order===undefined?[]:l.order;if(!Array.isArray(e)||!Array.isArray(o)||!Array.isArray(f.cabinets))return false;
 if(!e.every(x=>x&&PanelModel.validOptions(x)&&validPosition(x)&&typeof x.id==='string'&&Object.hasOwn(extraTypes,x.type)&&(x.arm===undefined||[0,1].includes(x.arm))&&['lower','upper'].includes(x.row)&&(x.row==='lower'||['gap','filler'].includes(x.type))&&finite(x.w,10,3000)&&finite(x.h,100,4000)&&finite(x.d,100,1500)&&(x.integrated===undefined||typeof x.integrated==='boolean')&&(x.panelWidth===undefined||finite(x.panelWidth,1,3000))&&(x.panelDepth===undefined||finite(x.panelDepth,1,100))&&(x.panelHeight===undefined||finite(x.panelHeight,50,4000))&&(x.cover===undefined||typeof x.cover==='boolean')))return false;
 if(!e.length&&!o.length)return true;const ids=[...f.cabinets.map(c=>c?.id),...e.map(x=>x.id)];return ids.every(id=>typeof id==='string')&&new Set(ids).size===ids.length&&new Set(o).size===o.length&&o.every(id=>typeof id==='string'&&ids.includes(id))}
function supportHeight(c){const cfg=CabinetUI.config(c);return cfg?(['legs','plinth'].includes(cfg.support)?cfg.leg:0):(c.plinth||0)}
function slotEntries(f){const l=layoutConfig(f),all=[...f.cabinets.map((c,i)=>({c,i,id:c.id,row:cabRow(c),arm:c.arm||0,extra:false})),...l.extras.map(e=>({c:e,i:e.id,id:e.id,row:e.row,arm:e.arm||0,extra:true}))],byId=new Map(all.map(a=>[a.id,a])),ids=[...new Set([...l.order,...all.map(a=>a.id)])];return ids.map(id=>byId.get(id)).filter(Boolean)}
function selectedExtra(){return F()&&layoutConfig(F()).extras.find(e=>e.id===extraSelected)}
function selectedSlot(){const c=selectedExtra()||C();return c&&(level!=='furniture'||(c.arm||0)===kitchenArm)?c.id:null}
function rowItems(f,row){return slotEntries(f).filter(a=>a.row===row&&a.arm===kitchenArm)}
function setLayout(f,patch){f.layout={...layoutConfig(f),...patch}}
function insertExtra(type,row){if(level==='room'){const def=extraTypes[type],a=wallSelection()?.a,e={id:uid(),type,row,w:def[1],h:type==='filler'&&a?a.c.h:row==='upper'?720:def[2],d:row==='upper'?320:def[3],integrated:type==='dishwasher',cover:false};if(!wallEditing()){if(e.integrated)showFronts=true;return addRoomCabinet(e,true)}if(!addWallCabinet(e,true)){notify('Brak miejsca na wybranej ścianie.');return false}return true}const f=F(),l=layoutConfig(f),def=extraTypes[type],id=uid(),items=slotEntries(f),current=items.find(a=>a.id===selectedSlot()),e={id,type,row,arm:kitchenArm,w:def[1],h:row==='upper'?720:def[2],d:row==='upper'?320:def[3],cover:false};if(type==='dishwasher'){e.integrated=true;showFronts=true}let at=current?.row===row&&current.arm===kitchenArm?items.indexOf(current)+1:items.length;const order=items.map(a=>a.id);if(current?.c.type==='filler'&&current===items.filter(a=>a.row===row&&a.arm===kitchenArm).at(-1)&&type!=='filler')at=items.indexOf(current);order.splice(at,0,id);setLayout(f,{extras:[...l.extras,e],order});extraSelected=id;selected=null;selectionType='cell'}
function renewTreeIds(c){
 visit(c.tree,n=>{
   const old=n.id;n.id=uid();
   for(const e of c.boardEdits||[])if(e.key==='interior/'+old)e.key='interior/'+n.id;
   for(const o of c.panelOptions||[])for(const kind of ['interior','front','drawer']){
     const prefix=kind+'/'+old;
     if(o.key===prefix||o.key.startsWith(prefix+'/'))o.key=kind+'/'+n.id+o.key.slice(prefix.length);
   }
   if(c.edgeFlips)c.edgeFlips=c.edgeFlips.map(([id,i])=>[id==='interior/'+old?'interior/'+n.id:id,i]);
 });
}
function copySlot(){const f=F(),e=selectedExtra(),items=slotEntries(f),order=items.map(a=>a.id),at=order.indexOf(selectedSlot());if(e){const n={...clone(e),id:uid()};delete n.wallX;delete n.planOffset;order.splice(at+1,0,n.id);setLayout(f,{extras:[...layoutConfig(f).extras,n],order});extraSelected=n.id}else{const n=clone(C());delete n.wallX;delete n.planOffset;n.id=uid();renewTreeIds(n);f.cabinets.splice(ci+1,0,n);ci++;if(f.layout?.order?.length){order.splice(at+1,0,n.id);setLayout(f,{order})}selected=null}}
function removeSlot(){const f=F(),e=selectedExtra(),id=selectedSlot();if(e){setLayout(f,{extras:layoutConfig(f).extras.filter(x=>x.id!==id),order:slotEntries(f).map(a=>a.id).filter(x=>x!==id)});extraSelected=null}else{f.cabinets.splice(ci,1);if(f.layout?.order?.length)setLayout(f,{order:f.layout.order.filter(x=>x!==id)});ci=0;selected=null}}
function moveSlot(target){const f=F(),all=slotEntries(f),id=selectedSlot(),from=all.find(a=>a.id===id),to=all.find(a=>a.i===target);if(!from||!to||from.row!==to.row||from.arm!==to.arm||from.id===to.id)return;
 if(from.c.wallX!=null||to.c.wallX!=null){
  const l=furnitureLayout(f),a=l.items.find(x=>x.id===id),b=l.items.find(x=>x.id===to.id);
  const x=Math.min(a.x,b.x),end=Math.max(a.x+a.c.w,b.x+b.c.w);
  from.c.wallX=a.x<b.x?end-a.c.w:x;to.c.wallX=a.x<b.x?x:end-b.c.w;
 }
 const peers=all.filter(a=>a.row===from.row&&a.arm===from.arm),row=peers.map(a=>a.id),i=row.indexOf(id),j=row.indexOf(to.id);row.splice(j,0,row.splice(i,1)[0]);let n=0;const order=all.map(a=>a.row===from.row&&a.arm===from.arm?row[n++]:a.id);
 const map=new Map(f.cabinets.map(c=>[c.id,c]));f.cabinets=order.filter(x=>map.has(x)).map(x=>map.get(x));if(f.layout?.order?.length||layoutConfig(f).extras.length)setLayout(f,{order});if(!extraSelected)ci=f.cabinets.findIndex(c=>c.id===id);selected=null;selectionType='cell'}
function furnitureTools(){const list=[['cabinet',isKitchen(F())?'Korpus dolny':'Dodaj korpus'],['upperCabinet','Korpus górny'],['addExtra','AGD / wnęka'],['addFiller','Blenda']];if(!selectedSlot())return list;if(isKitchen(F()))list.push(['otherWall',kitchenArm?'Przenieś na A':'Przenieś na B']);const e=selectedExtra(),peers=rowItems(F(),e?.row||cabRow(C())),i=peers.findIndex(a=>a.id===selectedSlot());if(i>0)list.push(['cabLeft','W lewo']);if(i<peers.length-1)list.push(['cabRight','W prawo']);list.push(['copy','Powiel']);if(!e){if(cabRow(C())==='lower')list.push(['plinth','Nóżki / cokół']);list.push(['material','Materiał'])}return [...list,['delete','Usuń']]}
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
function validPosition(c){if(c.lift!==undefined&&(!Number.isFinite(c.lift)||c.lift<0||c.lift>20000))return false;if(![c.planDepth,c.planOffset].every(v=>v===undefined||Number.isFinite(v)&&Math.abs(v)<=100000))return false;return c.wallX===undefined||Number.isFinite(c.wallX)&&c.wallX>=0&&c.wallX<=100000}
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
function roomBox(f,a,layout=furnitureLayout(f),part){
 const {x:l=0,y:t=0,w,d}=part||{w:a.c.w,d:a.c.d};
 const p=itemPoint(a,l,t),q=itemPoint(a,l+w,t+d);
 const [x,y]=rotatePlan(f,...p,layout),[u,v]=rotatePlan(f,...q,layout);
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
function isolatedUnit(f,a,rotation,copy=false){
 const entry=slotEntries(f).find(e=>e.id===a.id);
 const c=clone(entry.c);delete c.arm;delete c.wallX;delete c.planOffset;delete c.planDepth;
 if(copy){
   c.id=uid();
   if(!entry.extra)renewTreeIds(c);
 }
 const prefs=layoutConfig(f),next={id:uid(),name:f.name,x:0,y:0,rotation,cabinets:entry.extra?[]:[c]};
 if(!BoardUI.has(c))setLayout(next,{worktop:prefs.worktop,continuousPlinth:prefs.continuousPlinth,topThickness:prefs.topThickness,overhang:prefs.overhang,upperHeight:a.row==='upper'?a.z:prefs.upperHeight,extras:entry.extra?[c]:[]});
 return next;
}
function releaseUnit(f,id,l){
 const prefs=layoutConfig(f);
 const left=slotEntries(f).filter(e=>e.id!==id),first=left[0],oldItem=first&&l.items.find(e=>e.id===first.id),oldBox=oldItem&&roomBox(f,oldItem);
 if(first){
  for(const e of left)e.c.wallX=l.items.find(b=>b.id===e.id).x-(e.c.planOffset||0);
  setLayout(f,{fixedDepthA:l.arms[0].depth,fixedDepthB:l.arms[1].depth,spanB:l.arms[1].items.length?Math.max(f.layout?.spanB||0,l.arms[1].width):0,extras:prefs.extras.filter(e=>e.id!==id),order:left.map(e=>e.id)});
  f.cabinets=f.cabinets.filter(e=>e.id!==id);
  const now=furnitureLayout(f).items.find(e=>e.id===first.id),b=roomBox(f,now);f.x+=oldBox[0]-b[0];f.y+=oldBox[1]-b[1];
 }else project.furniture.splice(project.furniture.indexOf(f),1);
}
function editRoomUnit(key){
 const f=F(),id=selectedSlot(),l=furnitureLayout(f),a=l.items.find(item=>item.id===id);
 if(!a)return false;
 const box=roomBox(f,a,l),copy=key==='copy';
 if(key==='delete'){
   releaseUnit(f,id,l);
   selectWallEntry({i:fi,a:furnitureLayout(f).items[0]});
   return;
 }
 const next=isolatedUnit(f,a,(f.rotation+90*(a.arm||0)+(copy?0:90))%360,copy);
 const nextItem=furnitureLayout(next).items[0],b=roomBox(next,nextItem);
 const preferred=[0,1].map(i=>(box[i]+box[i+2]-b[i]-b[i+2])/2);
 if(!copy)releaseUnit(f,id,l);
 return putRoomFurniture(next,preferred);
}
function relocateWall(f,id,side,onConflict){
 const l=furnitureLayout(f),a=l.items.find(x=>x.id===id),entry=slotEntries(f).find(x=>x.id===id);
 if(!a||!entry||!Object.hasOwn(wallRotation,side))return false;
 const box=roomBox(f,a),vertical=side==='left'||side==='right',center=vertical?(box[1]+box[3])/2:(box[0]+box[2])/2;
 const next=isolatedUnit(f,a,wallRotation[side]);
 const na=furnitureLayout(next).items[0],target=wallTarget(side,na.c.w,na.c.d,center);
 if(!target)return false;
 const nb=roomBox(next,na);next.x=target[0]-nb[0];next.y=target[1]-nb[1];
 if(project.furniture.some(g=>furnitureLayout(g).items.some(b=>{
  if(g===f&&b.id===id||b.top<=a.z||b.z>=a.top||b.c.type==='gap')return false;
  const [x,y,u,v]=roomBox(g,b),q=roomBox(next,na);
  if(!(x<q[2]&&q[0]<u&&y<q[3]&&q[1]<v))return false;
  onConflict?.(b.extra?g.name:cabCode(b.c)+' · '+b.c.name);
  return true;
 })))return false;
 releaseUnit(f,id,l);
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
function roomConflict(f,l,id,ignore=f){
 if(!project.furniture.length)return false;
 const entry=RoomFit.entry(f,l.items.find(x=>x.id===id),l);
 return project.furniture.some(g=>{
  if(g===ignore)return false;
  const full=furnitureLayout(g);
  return full.items.some(b=>b.c.type!=='gap'&&RoomFit.conflict(entry,RoomFit.entry(g,b,full)));
 });
}
function endSingle(d,cancel=false){
 if(!d)return;
 if(cancel||!d.moved){project=d.before.project}else{
  record(d.before);saveDraft();
 }
 render();if(!cancel&&d.blocked)notify(d.legStop?'Cokół dotyka nóżki szafki.':'Ruch zatrzymany przy przeszkodzie lub końcu ściany.');
}
function straightLayout(f,raw=slotEntries(f)){
 const prefs=layoutConfig(f),l=raw[0]?.arm?{...prefs,upperHeight:prefs.upperHeightB,upperOffset:prefs.upperOffsetB}:prefs,target=raw[0]?.arm?l.targetWidthB:l.targetWidth,offset={lower:0,upper:l.upperOffset},items=raw.map((a,i)=>{let c=a.c,z=a.row==='upper'?l.upperHeight:a.extra?0:supportHeight(c);if(a.extra&&c.type==='filler'){const peers=raw.filter(b=>b.row===a.row),j=peers.indexOf(a),near=[...peers.slice(0,j).reverse(),...peers.slice(j+1)].find(b=>!b.extra||!['gap','filler'].includes(b.c.type));if(near){
 const panel=near.extra?extraPanel(near.c):null;
 z=a.row==='upper'?l.upperHeight:near.extra?(panel?Math.max(0,panel.z-project.gap):0):supportHeight(near.c);
 // A filler on the outgoing arm follows its front, not the corner's bounding box.
 const outgoing=CornerUI.has(near.c)&&peers.indexOf(near)<j;
 const d=outgoing?CornerUI.settings(near.c.cabinetConfig).arm:near.c.d;
 c={...c,h:panel?near.c.h-z:near.c.h,d}
}}
 if(c.lift!==undefined)z=c.lift+(a.extra?0:supportHeight(c));
 const x=c.wallX??offset[a.row];offset[a.row]=Math.max(offset[a.row],x+c.w);return {...a,c,x,z,top:z+c.h}});
 const lower=items.filter(a=>a.row==='lower'),upper=items.filter(a=>a.row==='upper'),notes=[],tops=[],kicks=[];let run=null;
 // Reserve full column widths for tall units, including their adjacent fillers.
 const tall=a=>a.top>l.upperHeight&&(CabinetUI.config(a.c)?.location==='built'||a.extra&&a.c.type==='fridge');
 const blocked=lower.filter(a=>tall(a)||a.c.type==='filler'&&a.top>l.upperHeight&&lower.some(b=>tall(b)&&(b.x+b.c.w===a.x||a.x+a.c.w===b.x)));
 let upperX=l.upperOffset;
 for(const a of upper){if(a.c.wallX!=null){upperX=Math.max(upperX,a.x+a.c.w);continue}let next;do{next=blocked.find(b=>upperX<b.x+b.c.w&&b.x<upperX+a.c.w&&a.top>b.z&&b.top>a.z);if(next)upperX=next.x+next.c.w;}while(next);a.x=upperX;upperX+=a.c.w}
 offset.upper=upperX;
 for(const a of items){a.x+=a.c.planOffset||0;a.shift=a.c.planDepth||0}
 lower.sort((a,b)=>a.x-b.x);upper.sort((a,b)=>a.x-b.x);
 const overlap=[lower,upper].some(row=>row.some((a,i)=>row.slice(0,i).some(b=>b.x+b.c.w>a.x+.001&&b.z<a.top&&a.z<b.top&&a.shift-a.c.d<b.shift&&b.shift-b.c.d<a.shift)));

 const counter=a=>!a.extra&&CabinetUI.config(a.c)?.location==='counter';
 const base=a=>counter(a)&&!CornerUI.has(a.c);
 const cornerFiller=(a,kick=false)=>a.c.type==='filler'&&lower.some(b=>counter(b)&&CornerUI.has(b.c)&&b.top===a.top&&b.x+b.c.w===a.x&&(!kick||CabinetUI.config(b.c).support==='plinth'));
 for(const a of lower){const adjacent=a.c.type==='filler'&&lower.some(b=>base(b)&&b.top===a.top&&(b.x+b.c.w===a.x||a.x+a.c.w===b.x)),eligible=base(a)||cornerFiller(a)||a.extra&&(['dishwasher','washer'].includes(a.c.type)||a.c.type==='gap'&&a.c.cover||adjacent);
 if(!eligible){run=null;continue}if(!run||run.shift!==a.shift||run.z!==a.top||run.x+run.w!==a.x){if(run&&run.z!==a.top&&l.worktop)notes.push('Różne wysokości – blat rozdzielony.');run={shift:a.shift,x:a.x,w:a.c.w,z:a.top,d:a.c.d,hasCab:base(a)||cornerFiller(a),members:[a]};tops.push(run)}else{run.w+=a.c.w;run.d=Math.max(run.d,a.c.d);run.hasCab||=base(a);run.members.push(a)}}
 const worktops=l.worktop?tops.filter(t=>t.hasCab).map(t=>({...t,d:t.d+l.overhang,h:l.topThickness})):[];if(l.worktop&&tops.some(t=>!t.hasCab))notes.push('Wnęka bez podparcia blatu.');if(l.worktop&&worktops.some(t=>!base(t.members[0])&&t.members[0].c.type!=='filler'||!base(t.members.at(-1))&&t.members.at(-1).c.type!=='filler'))notes.push('Sprawdź podparcie końca blatu.');
 run=null;for(const a of lower){const cfg=!a.extra&&CabinetUI.config(a.c),ok=base(a)&&cfg?.support==='plinth'||cornerFiller(a,true)&&a.z>0||a.extra&&a.c.type==='filler'&&a.z>0&&lower.some(b=>base(b)&&b.z===a.z&&(b.x+b.c.w===a.x||a.x+a.c.w===b.x));if(!ok){run=null;continue}if(!run||run.shift!==a.shift||run.x+run.w!==a.x||run.h!==a.z||run.d!==a.c.d){run={shift:a.shift,x:a.x,w:a.c.w,h:a.z,d:a.c.d,members:[a]};kicks.push(run)}else{run.w+=a.c.w;run.members.push(a)}}
 if(l.worktop)for(const a of lower){
   if(!CornerUI.has(a.c)||a.c.cabinetConfig.location!=='counter')continue;
   const m=cornerModel(a.c);if(m.error)continue;
   const contour=CornerUI.slab('Blat narożny',m.top(l.overhang),0,l.topThickness,[],true);
   const pts=contour.points;
   contour.name+=' · '+(m.diag?'skos ':'wycięcie L ')+(a.c.w-pts[2][0])+' × '+pts.at(-2)[1];
   worktops.push({shift:a.shift,x:a.x,z:a.top,w:a.c.w,d:a.c.d,h:l.topThickness,members:[a],contour});
 }
 const plinths=l.continuousPlinth?kicks:[],depth=Math.max(raw[0]?.arm?(l.fixedDepthB||100):(l.fixedDepthA||(BoardUI.has(raw[0]?.c)?1:100)),...items.map(a=>a.c.d),...worktops.map(t=>t.d));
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
function extraEditor(){const row=selectedSlot()?(selectedExtra()?.row||cabRow(C())):'lower',choices=Object.entries(extraTypes).filter(([k])=>k!=='filler'||level==='room'&&!wallEditing());modal('Dodaj AGD lub wolne miejsce','<div class="choices extra-choices">'+choices.map(([k,v])=>'<button data-choice="'+k+'">'+icon(k)+' '+v[0]+'</button>').join('')+'</div><p class="subtle">Miejsce bez korpusu. Zmywarka może mieć front meblowy.</p>',v=>{if(extraTypes[v])commit(()=>insertExtra(v,v==='gap'?row:'lower'))})}
function kitchenPrefs(f){const l=layoutConfig(f);
 if(!l.worktop&&!l.continuousPlinth)return field('Miejsce na zabudowę',kitchenArm?'layout.targetWidthB':'layout.targetWidth',kitchenArm?l.targetWidthB:l.targetWidth,100,20000);
 return '<section class="section"><h3>Zabudowa</h3><div class="choices"><button data-act="toggleWorktop" aria-pressed="'+l.worktop+'">'+(l.worktop?'✓ ':'')+'Blat automatyczny</button><button data-act="togglePlinth" aria-pressed="'+l.continuousPlinth+'">'+(l.continuousPlinth?'✓ ':'')+'Wspólny cokół</button></div><div class="fields">'+field('Miejsce na zabudowę',kitchenArm?'layout.targetWidthB':'layout.targetWidth',kitchenArm?l.targetWidthB:l.targetWidth,100,20000)+'</div><p class="subtle">Szerokość '+Math.round(activeElevation(f).width)+' mm · blat '+Math.round(activeElevation(f).worktops.reduce((s,t)=>s+t.w,0))+' mm</p></section>'}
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
 const layout=furnitureLayout(f);
 const boxes=[...layout.items,...layout.worktops,...layout.plinths].map(a=>roomBox(f,a.c?a:{...a,c:a},layout));
 for(const [i,key,limit] of [[0,'x',p.room.w],[1,'y',p.room.h]]){
   const low=Math.min(...boxes.map(b=>b[i])),high=Math.max(...boxes.map(b=>b[i+2]));
   f[key]+=clamp(0,-low,limit-high);
 }
 p.name='Kuchnia L demonstracyjna';return p;
}
function rotatePlan(f,x,y,layout=furnitureLayout(f)){const {width:w,depth:d}=layout;switch((f.rotation%360+360)%360){case 90:return [d-y,x];case 180:return [w-x,d-y];case 270:return [y,w-x];default:return [x,y]}}
function newFurniture(){formModal('Dodaj mebel', '<label class="field wide">Nazwa<input name="name" value="Nowa szafa"></label>'+input('w','Szerokość [mm]',1200,200,6000)+input('h','Wysokość [mm]',2100,200,4000)+input('d','Głębokość [mm]',580,150,1500)+input('n','Liczba korpusów',2,1,10),v=>{const n=clamp(Math.round(v.n)||1,1,10);commit(()=>{project.furniture.push({id:uid(),name:String(v.name||'Mebel'),x:250,y:500+project.furniture.length*250,rotation:0,cabinets:Array.from({length:n},()=>{const c=newCab(clamp(v.w/n,200,3000),clamp(v.h,200,4000),clamp(v.d,150,1500));c.cabinetConfig={...CabinetUI.defaults('built'),support:'legs'};c.plinth=0;return c})});fi=project.furniture.length-1;ci=0;selected=null;mode=null});})}
function tool(k){
 ViewTools.cancel();ApplianceUI.clear();
 if(BoardUI.active())return BoardUI.tool(k.slice(6));
 if(level!=='cabinet'&&['cabinet','upperCabinet','tall','floorCab','cornerCab','kitchenFurniture'].includes(k))
   return cabinetEditor(null,false,({upperCabinet:'wall',tall:'built',floorCab:'floor'})[k]||'counter',k==='cornerCab'?'cornerL':'general');
 if(level==='room'&&(k==='worktop'||k==='toe'))return Surfaces.editor(k==='worktop'?'worktop':'plinth',false,true);
 if(k==='custom'&&level==='room')return BoardUI.setup(false);
 if(wallEditing()){
 if(k==='addExtra')return extraEditor();if(k==='addFiller')return commit(()=>insertExtra('filler',wallSelection()?(selectedExtra()?.row||cabRow(C())):'lower'));

 if(!wallSelection())return;

 if(k==='copy')return commit(()=>{const e=selectedExtra(),c=clone(e||C());c.id=uid();delete c.arm;delete c.wallX;delete c.planOffset;delete c.planDepth;if(!e)renewTreeIds(c);if(!addWallCabinet(c,!!e)){notify('Brak miejsca na kopię.');return false}});
 if(k==='delete')return commit(()=>{const f=F();removeSlot();if(!slotEntries(f).length){project.furniture.splice(fi,1);fi=0}selectWallEntry(wallEntries(roomSide)[0]);});
 return;
}if(level==='room'){roomSide=null;if(k==='cancelMode'){mode=null;wallStart=null;return render()}if(['wall','door','window'].includes(k)){mode=mode===k?null:k;wallStart=null;view='plan';render();return}if(k==='furniture')return newFurniture();
 if(k==='addExtra')return extraEditor();
 if(!hasRoomSelection())return;
 if(isKitchen(F())&&slotEntries(F()).length>1&&['rotateUnit','copy','delete'].includes(k))
   return commit(()=>editRoomUnit(k));
 if(k==='rotate')return commit(rotateFurniture);
 if(k==='copy')return commit(()=>{
   const f=clone(F());f.id=uid();f.name+=' kopia';
   const ids=new Map();
   for(const a of slotEntries(f)){
     const id=a.c.id;
     a.c.id=uid();ids.set(id,a.c.id);
     if(!a.extra&&!BoardUI.has(a.c))renewTreeIds(a.c);
   }
   if(f.layout?.order)f.layout.order=f.layout.order.map(id=>ids.get(id));
   return putRoomFurniture(f,[f.x+250,f.y+250]);
 });
 if(k==='delete')return commit(()=>{project.furniture.splice(fi,1);fi=ci=kitchenArm=0;selected=extraSelected=null;selectionType='cell'});
 return
}
if(level==='furniture'){if(k==='addExtra')return extraEditor();if(k==='addFiller'||k==='filler')return commit(()=>insertExtra('filler',selectedSlot()?(selectedExtra()?.row||cabRow(C())):'lower'));if(!selectedSlot())return;if(k==='otherWall')return commit(transferWall);if(k==='cabLeft'||k==='cabRight'){const peers=rowItems(F(),selectedExtra()?.row||cabRow(C())),target=peers[peers.findIndex(a=>a.id===selectedSlot())+(k==='cabLeft'?-1:1)];if(target)commit(()=>moveSlot(target.i));return}if(k==='copy')return commit(copySlot);if(k==='delete'){if(!selectedExtra()&&F().cabinets.length===1)return notify('Mebel musi mieć co najmniej jeden korpus.');return commit(removeSlot)}if(!C()||selectedExtra())return;if(k==='plinth'&&CabinetUI.config(C()))return cabinetEditor(C());if(k==='plinth')formModal('Cokół',input('v','Wymiar [mm]',C().plinth||75,0,500),v=>commit(()=>C().plinth=clamp(v.v,0,500)));if(k==='material')material();return}
if(!C())return;
if((CornerUI.has(C())||hasBaskets(C())||C()?.cabinetConfig?.purpose==='hood')&&!['material','frontVisibility'].includes(k))return;
if(k==='cancelCopy'){mode=null;copySource=null;render();return}if(k==='copyEquipment'){const n=getNode(selected);if(!n||!['drawers','rail'].includes(n.kind)||!cabinetTools().some(([key])=>key===k))return;copySource=n.id;mode='copyEquipment';showFronts=false;view='plan';render();return}if(k==='frontVisibility')return act('toggleFront');if(k==='removeFront')return deleteFront();if(k==='removeEquipment'||k==='clear')return deleteEquipment();if(k==='removePartition')return deletePartition();if(k==='partitionSize')return act('editCell');if(k==='shelfSettings')return shelfEditor();if(applianceCabinet(C())&&k==='rail')return;if(k==='shelf')addSplit('y');if(k==='divider')addSplit('x');if(k==='drawers')return drawerEditor();if(k==='rail')addEquipment('rail');if(k==='front')return frontEditor();if(k==='split')formModal('Podziel przestrzeń','<label class="field wide">Kierunek<select name="axis"><option value="y">Poziomo – półki</option><option value="x">Pionowo – przegrody</option></select></label>'+input('count','Liczba pól',3,2,12),v=>addSplit(v.axis,clamp(Math.round(v.count)||2,2,12)));if(k==='material')material()
}
function material(){modal('Materiał korpusu','<div class="choices">'+['Dąb naturalny','Biały','Krem','Grafit'].map(n=>'<button data-choice="'+n+'">'+n+'</button>').join('')+'</div>',v=>commit(()=>{C().frontMaterial=frontFinish(C());C().material=v}))}
function navigate(l){
 ApplianceUI.clear();
 Surfaces.clear();BoardMode.restore();
 if(l==='furniture'&&BoardUI.has(C()))l='cabinet';
 if(l==='cabinet'&&(extraSelected||!C()))return;
 returnWall=l==='cabinet'&&wallEditing()?roomSide:null;
 lastSide=null;
 roomSide=null;planLayer='all';if(l==='furniture')kitchenArm=(selectedExtra()||C())?.arm||0;if(l==='cabinet'&&extraSelected)return; if(l!=='furniture')extraSelected=null;level=l;view='plan';mode=null;copySource=null;wallStart=null;resetFrame();selectionType='cell';if(getNode(selected)?.axis)selected=first(getNode(selected)).id;render()}
function act(a){
 if(a.startsWith('device-'))return ApplianceUI.edit(a.slice(7));
 if(a.startsWith('view-'))return ViewTools.action(a.slice(5));
 if(a==='lift')ViewTools.cancel();
 if(a==='measure'||a==='lift')return Guides.toggle(a);
 if(a.startsWith('surface-'))return Surfaces.action(a.slice(8));
 if(a.startsWith('room-')||a.startsWith('layer-')||a.startsWith('arm'))Surfaces.clear();
 if(a==='editBoards')return BoardMode.open();
 if(a==='finishBoards')return BoardMode.close();
 if(a==='resetBoards')return BoardMode.clear();
 if(a==='editPanel')return panelEditor(selectedPanel(lastScene));
 if(a==='dismiss')return dismiss();
 if(a==='rename')return renameProject();
 if(a==='help')return modal('Jak projektować',
 '<p>Wskaż pole w szafce i wybierz element z kafelków. Przeciągnij bok, górę lub dół korpusu w 2D. Kliknij jego wymiar, aby wpisać wartość w mm. Półkę lub przegrodę przesuń na rysunku albo wybierz Położenie.</p>'+
 '<p><b>Mebel własny</b> zaczynasz od pustego obrysu. Kliknij plus we wnęce, aby dodać front, szuflady, półkę lub przegrodę. W 2D przeciągnij uchwyt albo kliknij wymiar. W 3D strzałki zmieniają długość i szerokość formatki. Kliknij strzałkę, aby wpisać wymiar. Na rysunku w panelu kliknij środek, aby obrócić słoje, albo krawędź, żeby zmienić oklejenie. Na modelu kliknij krawędź dwukrotnie. Zasłoniętą płytę wybierz z listy. Przykład znajdziesz w Nowy projekt → Przykłady i wzorce → Regał z płyt.</p>'+
 '<p><b>Edytuj płyty</b> otwiera gotową szafkę. Wróć przyciskiem <b>Gotowe</b>. W 2D włącz <b>Wymiaruj</b>, żeby zobaczyć odstępy w mm.</p>'+
 '<p>Wybierz <b>Podnoś</b> i przeciągnij mebel w pionie. Na ścianie możesz to zrobić bez przełączania. Użyj <b>Zaznacz kilka</b> przy pierwszej szafce, wskaż sąsiadów i dodaj wspólny blat lub cokół.</p>'+
 '<p>W pomieszczeniu przeciągnij mebel w 2D lub 3D. Wybierz ścianę, żeby zobaczyć ją na wprost. Dwuklik otwiera wnętrze szafki. Powiększ rysunek kółkiem lub dwoma palcami. Przeciągnij tło, żeby przesunąć rysunek, a w 3D obrócić model.</p>'+
 '<p>Wybierz płytę w 3D albo nazwę w zestawieniu Formatki, aby ustawić materiał, słoje, obrzeża i otwory. Dwuklik na krawędzi zmienia jej oklejenie.</p>'+
 '<p>Cofnij zmianę przez Ctrl+Z, ponów przez Ctrl+Y. Klawisz Esc anuluje aktywne narzędzie.</p>'+
 '<p>Autozapis przechowuje tylko ostatni projekt w tej przeglądarce. Opcja Zapisz plik pobiera kopię JSON.</p>'+
 '<div class="notice">Prototyp. Przed zakupem lub montażem sprawdź wymiary, okucia i mocowania.</div>');

 if(a.startsWith('room-')){
  level='room';returnWall=lastSide=null;
  const side=a.slice(5);roomSide=Object.hasOwn(roomSides,side)?side:null;
  mode=null;wallStart=null;view='plan';resetFrame();
  if(roomSide){const items=wallEntries(roomSide);selectWallEntry(items.find(e=>e.i===fi&&e.a.id===selectedSlot())||items[0]);showFronts=true;}
  render();return;
 }
 if(a.startsWith('place-')&&level==='room'&&F()&&selectedSlot()){
  const side=a.slice(6),before=capture(),f=F();
  let message='Wymiary mebla przekraczają dostępną przestrzeń przy tej ścianie.';
  if(!relocateWall(f,selectedSlot(),side,name=>{
    message='To miejsce zajmuje '+name+'. Przesuń mebel w bok w rzucie z góry i spróbuj ponownie.';
  }))return notify(message);
  record(before);if(roomSide)roomSide=side;render();saveDraft();return;
 }
 if(a.startsWith('layer-')){
   mode=wallStart=null;planLayer=a.slice(6);
   // Editing a hidden module is confusing. Prefer a visible one on the same run.
   if(planLayer!=='all'){
     const entries=project.furniture.flatMap((f,i)=>furnitureLayout(f).items.filter(a=>Surfaces.inLayer(a,planLayer)).map(a=>({f,i,a})));
     selectWallEntry(entries.find(e=>e.i===fi&&e.a.id===selectedSlot())||entries.find(e=>e.i===fi)||entries[0]);
   }
   render();return;
 }

 if(a==='armA'||a==='armB'){level='furniture';const target=a==='armB'?1:0;kitchenArm=target;const first=slotEntries(F()).find(x=>x.arm===target);extraSelected=first?.extra?first.id:null;if(first&&!first.extra)ci=first.i;view='plan';mode=null;render();saveDraft();return}
 if(a==='cam-top'&&level==='room'&&!Studio3D.active())return act('room-topview');
 if(view==='iso'&&Studio3D.active()&&(['fit','zoomin','zoomout'].includes(a)||a.startsWith('cam-')))return Studio3D.adjust(a);
 if(view==='iso'&&level==='cabinet'&&C()){
   if(a==='bodyGrain')return commit(()=>{C().rotateBody=!C().rotateBody});
   if(a==='bandAll'&&!C().reference)return commit(()=>PanelModel.resetEdges(C()));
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
 if(a==='toggleMounts'&&C()){showMounts=!showMounts;view='iso';showFronts=false;render();return}if(a==='toggleWorktop'||a==='togglePlinth'){if(!F())return;const key=a==='toggleWorktop'?'worktop':'continuousPlinth';return commit(()=>setLayout(F(),{[key]:!layoutConfig(F())[key]}))}if(a==='toggleCover'&&selectedExtra()?.type==='gap')return commit(()=>{selectedExtra().cover=!selectedExtra().cover});if(a==='fitFiller'&&selectedExtra()?.type==='filler'){const e=selectedExtra(),v=(kitchenArm?layoutConfig(F()).targetWidthB:layoutConfig(F()).targetWidth)-activeElevation(F()).lowerWidth+e.w;if(v<10||v>300)return notify('Pozostałe miejsce poza zakresem blendy 10–300 mm. Zmień szerokości szafek.');return commit(()=>e.w=v)}if(a==='undo')undo();if(a==='redo')redo();
 if(a==='zoomout'||a==='zoomin')return moveFrame(zoom+(a==='zoomin'?.15:-.15));
 if(a==='fit'){resetFrame();return moveFrame(1)}
 if(a==='toggleFront'){showFronts=!showFronts;
 if(showFronts&&level==='cabinet'){
   const cover=frontAncestors(C(),selected).find(n=>FrontUI.config(n));
   if(cover){selected=cover.id;selectionType=BoardUI.active()?'opening':'front'}
 }
 if(!showFronts&&selectionType==='front'){const n=getNode(selected);if(n)selected=first(n).id;selectionType='cell'}render();saveDraft()}if(a==='editFurniture'){
  if(isKitchen(F())&&selectedExtra())return act('room-'+facingWall(F(),selectedExtra()));
  return isKitchen(F())?enterCabinet():navigate('furniture');
 }
 if(a==='arrange')return navigate('furniture');
 if(a==='editCabinet')return enterCabinet();if(a==='editConstruction'&&C())cabinetEditor(C());if(a==='new')modal('Nowy projekt',
 '<div class="choices start-choices">'+[['room','Puste pomieszczenie','room'],['cabinet','Pojedyncza szafka','cabinet'],['custom','Mebel własny','custom'],['kitchen','Zabudowa kuchni','furniture']].map(([value,label,key])=>'<button data-choice="'+value+'">'+(key==='custom'?BoardUI.art('free'):symbol(key))+label+'</button>').join('')+
 '</div><details><summary>Przykłady i wzorce</summary><div class="choices"><button data-choice="boardDemo">Regał z płyt</button><button data-choice="kitchenDemo">Kuchnia prosta</button><button data-choice="kitchenLDemo">Kuchnia L</button><button data-choice="sample">Szafa w sypialni</button></div>'+referenceChoices()+'</details>'+
 '<p class="subtle">Nowy projekt zastąpi autozapis. Zapisz plik, jeśli chcesz zachować obecną wersję.</p>',v=>{if(v==='custom'){BoardUI.setup(true);return false}if(v==='cabinet'||v==='kitchen'){cabinetEditor(null,v==='kitchen'?'kitchen':true);return false}if(v==='cancel')return;commit(()=>{const reference=v==='full'||v==='rails';resetWorkspace();BoardUI.view('front');kitchenArm=0;project=reference?referenceProject(v):v==='boardDemo'?BoardUI.example():v==='kitchenDemo'?kitchenDemo():v==='kitchenLDemo'?kitchenLDemo():sample();
 extraSelected=null;fi=0;ci=0;selected=null;selectionType='cell';level=v==='room'?'room':['kitchenDemo','kitchenLDemo'].includes(v)?'furniture':'cabinet';if(['kitchenDemo','kitchenLDemo'].includes(v))showFronts=true;if(v==='room'){project.name='Nowe pomieszczenie';project.furniture=[];project.room.openings=[]}view=reference?'assembly':'plan'})});if(a==='save'){let b=new Blob([JSON.stringify(project,null,2)],{type:'application/json'});let url=URL.createObjectURL(b);let link=document.createElement('a');link.href=url;link.download=project.name.replace(/[^\p{L}\p{N}-]+/gu,'-')+'.json';link.click();URL.revokeObjectURL(url);};if(a==='open')$('#file').click();if(a==='lang'){lang=lang==='pl'?'en':'pl';render()}if(a==='editCell'){let n=getNode(selected);if(!n)return;const model=n.axis?n:segments.find(x=>x.a===n.id||x.b===n.id)?.model;if(!model)return notify('Najpierw podziel przestrzeń.');const cell=drawerContext(C(),model.id),span=model.axis==='x'?cell?.w:cell?.h;if(!span)return notify('Brak wymiaru pola.');formModal('Położenie '+(model.axis==='y'?'półki':'przegrody'),input('v','Od '+(model.axis==='y'?'góry':'lewej')+' pola [mm]',Math.round(model.ratio*span),10,Math.max(10,span-10)),v=>commit(()=>model.ratio=clamp(v.v/span,.08,.92)))}}
$('#file').onchange=async e=>{if(!e.target.files?.length)return;try{const raw=await e.target.files[0].text();let p=JSON.parse(raw);if(p&&Object.hasOwn(p,'format')){if(raw.length>1024*1024)throw Error();p=ExtensionUI.validate(p);}if(!validProject(p))throw Error();const previous=capture(),history=undoStack.slice(),future=redoStack,oldView=view;
 try{commit(()=>{resetWorkspace();BoardUI.view('front');project=p;kitchenArm=p.furniture[0]?.cabinets[0]?.arm||0;fi=0;ci=0;extraSelected=null;selected=null;selectionType='cell';level=p.furniture[0]?.cabinets.length?'cabinet':'room';view='plan';if(BoardUI.has(C()))showFronts=!!C().fittings?.some(n=>n.frontConfig);repairLegacyWallOffsets()});dismiss()}
 catch(error){undoStack=history;redoStack=future;view=oldView;restore(previous);throw error}
 }catch{notify('Nieprawidłowy plik projektu V2')}e.target.value=''};
function closeMenus(except){
 for(const el of document.querySelectorAll?.('details.dropdown[open]')||[]){
   if(el!==except)el.open=false;
 }
}
function changeView(next){
 pickedPanelId=null;
 panning=pinch=null;touches.clear();
 if(level==='room'){
   if(roomSide&&next!=='plan')lastSide=roomSide;
   roomSide=next==='plan'&&view!=='plan'?lastSide:null;
   if(next==='plan'){if(view==='plan')resetFrame();lastSide=null}
 }
 view=next;mode=null;copySource=null;wallStart=null;
 $('#doc').scrollTop=0;
 render();
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');
 closeMenus(b?null:e.target.closest('details.dropdown'));if(!b)return;if(b.dataset.act)act(b.dataset.act);else if(b.dataset.level)navigate(b.dataset.level);else if(b.dataset.view)changeView(b.dataset.view);else if(b.dataset.tool?.startsWith('board-edge-'))BoardUI.edgeClick(b.dataset.tool.slice(6),e);else if(b.dataset.tool)tool(b.dataset.tool)});
$('#advanced').onclick=()=>{
 advanced=!advanced;render();
 if(advanced)$('#advancedContent').scrollIntoView?.({block:'nearest'});
};$('#modalClose').onclick=closeModal;$('#modal').onclick=e=>{if(e.target===$('#modal'))closeModal()};function renameProject(){modal('Nazwa projektu','<label class="field">Nazwa<input name="name" value="'+esc(project.name)+'"></label><div class="actions"><button data-choice="cancel">Anuluj</button><button class="primary" data-choice="ok">Zapisz</button></div>',(v,vals)=>{if(v==='ok')commit(()=>project.name=vals.name.trim()||'Bez nazwy')})}
document.addEventListener('change',e=>{let f=e.target.dataset.field;if(!f)return;
 if(e.target.type==='number'&&(!e.target.value.trim()||!Number.isFinite(Number(e.target.value)))){
   e.target.value=e.target.defaultValue;return;
 }
 if(f==='lift')return Guides.setHeight(Number(e.target.value));
 if(f.startsWith('board.'))return e.target.value===''?render():BoardUI.change(f.slice(6),Number(e.target.value));
 if(['cab.w','cab.h','cab.d'].includes(f))return CabinetSize.apply(f.slice(-1),Number(e.target.value));
 let val=e.target.type==='number'?clamp(Number(e.target.value),Number(e.target.min),Number(e.target.max)):e.target.value;if(f==='wallX'){const d=startSingle(F(),selectedSlot());if(d){slideSingle(d,val-d.a.x);endSingle(d)}return}commit(()=>{if(f.startsWith('room.'))return resizeRoom(f.split('.')[1],val);else if(f.startsWith('extra.')&&selectedExtra())selectedExtra()[f.split('.')[1]]=val;else if(f.startsWith('layout.')){
 const key=f.split('.')[1],l=layoutConfig(F());
 if(key==='upperOffset'||key==='upperOffsetB'){
  for(const a of slotEntries(F()).filter(a=>a.arm===Number(key==='upperOffsetB')&&a.row==='upper'&&a.c.wallX!=null))
   a.c.wallX=Math.max(0,a.c.wallX+val-l[key]);
 }
 F().layout={...l,[key]:val};
}else if(f==='material'){C().frontMaterial=frontFinish(C());C().material=val}else project[f]=val})});
document.addEventListener('keydown',e=>{
 if(!$('#modal').hidden){
   if(e.key==='Escape'){e.preventDefault();closeModal()}
   if(e.key==='Enter'&&e.target.matches('input[name]'))$('#modalBody [data-choice=ok]')?.click();
   if(e.key==='Tab'){
     const fields=Array.from($('#modal').querySelectorAll('button:not(:disabled),input,select,summary')).filter(el=>el.getClientRects().length);
     if(e.shiftKey&&e.target===fields[0]){e.preventDefault();fields.at(-1)?.focus()}
     else if(!e.shiftKey&&e.target===fields.at(-1)){e.preventDefault();fields[0]?.focus()}
   }
   return;
 }
 if(e.key==='Escape'){
   if(ViewTools.measuring()){ViewTools.cancel();draw(true);return}
   const menu=$('details.dropdown[open]');
   if(menu){menu.open=false;menu.querySelector('summary').focus();return}
   if(!$('#toast').hidden){dismiss();return}
   if(drag){const before=drag.before;drag=null;restore(before);return}
   Surfaces.clear();
   mode=null;copySource=null;wallStart=null;render();return;
 }
 if(BoardUI.active())BoardUI.keydown(e);
 if(e.target.matches('input,select,textarea')||!(e.ctrlKey||e.metaKey))return;
 const key=e.key.toLowerCase();
 if(['z','y','s'].includes(key)){
   e.preventDefault();
   if(drag?.type==='size'||drag?.type==='panel')return;
   if(key==='s')act('save');else if(key==='y'||e.shiftKey)redo();else undo();
 }
});
function rect(x,y,w,h,fill,stroke='#9b9e91',lw=1){ctx.fillStyle=fill;ctx.fillRect(x,y,w,h);if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw;ctx.strokeRect(x,y,w,h)}}function line(x,y,x2,y2,c='#78908a',w=1){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke()}function text(s,x,y,size=12,color='#61766f',align='center'){ctx.fillStyle=color;ctx.font=size+'px system-ui';ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(s,x,y)}function dim(x,y,x2,y2,s){line(x,y,x2,y2,'#82928b');if(Math.abs(y-y2)<1){line(x,y-5,x,y+5);line(x2,y2-5,x2,y2+5);text(s,(x+x2)/2,y-11,12)}else{line(x-5,y,x+5,y);line(x2-5,y2,x2+5,y2);ctx.save();ctx.translate(x-11,(y+y2)/2);ctx.rotate(-Math.PI/2);text(s,0,0,12);ctx.restore()}}
function resize(){const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;W=r.width;H=r.height;dpr=devicePixelRatio||1;canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);draw()}
new ResizeObserver(()=>resize()).observe($('#stage'));
function fit(w,h,pad=110){
 const s=Math.max(.001,Math.min(Math.max(50,W-Math.min(pad,W<650?86:pad))/w,Math.max(46,H-pad)/h))*zoom;
 return {x:(W-w*s)/2+pan.x,y:(H-h*s)/2+pan.y,s};
}
function drawingFrame(scene){
 const {room,single,plan,side,groups}=scene,r=project.room;
 if(BoardUI.active())return BoardUI.frame();
 if(drag?.type==='size')return CabinetSize.frame(drag,single,plan);
 if(room&&plan)return {...planFrame(r),axis:'plan',top:0};
 if(single){
   const c=C(),foot=plan?0:Math.max(0,...groups[0].items[0].geometry.shell.map(p=>-p.z));
   const span=plan?c.d:c.h;
   return {...fit(c.w,span+foot,H<360?98:120),axis:plan?'plan':'bottom',top:span,w:c.w,h:span,foot};
 }
 if(side){
   const vertical=['left','right'].includes(side);
   const h=Math.max(2400,...groups.flatMap(g=>g.items.map(({a})=>a.top).concat(g.shared.map(({p})=>p.z+p.h))));
   const w=vertical?r.h:r.w;
   return {...fit(w,h,H<360?134:144),axis:side,top:h,w,h,vertical};
 }
 if(drag?.type==='single'&&drag.frame)return {...drag.frame,x:drag.frame.x-(drag.pad||0)*drag.frame.s};
 const {layout}=groups[0],left=Math.min(0,...layout.items.map(a=>a.x));
 const w=Math.max(layout.width,...layout.items.map(a=>a.x+a.c.w))-left,h=layout.height;
 const frame=fit(w,h,H<360?124:138);
 return {...frame,axis:'bottom',top:h,x:frame.x-left*frame.s,left,w,h};
}
// A pick is temporary UI state. Never write renderer objects to the project.
let pickedPanelId=null;
function selectedPanel(scene){
 const group=scene?.groups.find(g=>g.index===fi);
 if(!group||mode||level==='cabinet'&&ApplianceUI.active())return;
 const item=group.items.find(a=>a.c.id===selectedSlot());
 if(level==='room'&&Surfaces.piece(C())&&item)return item.boards[0];
 if(BoardUI.current()&&BoardMode.active())return BoardMode.linked(selected);
 if(BoardUI.current())return item?.panels.find(p=>p.kind==='manual'&&p.id===selected);
 if(view==='iso'&&pickedPanelId){
   const part=item?.panels.find(p=>p.uid===pickedPanelId)||group.shared.find(a=>a.sheet.uid===pickedPanelId)?.sheet;
   if(part)return part;
 }
 if(item?.panel)return item.panel;
 if(level==='cabinet'&&selectionType==='partition')return item?.panels.find(p=>p.nodeId===selected);
 if(level==='cabinet'&&selectionType==='front'&&item?.faces){
   const group=item.faces.find(g=>g.n.id===selected);
   if(group?.l.panels.length===1)return group.l.panels[0].sheet;
 }
}
function draw(reuse=false){
 if(!W||!H||!['plan','iso'].includes(view))return;
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);
 hits=[];segments=[];
 const scene=reuse&&lastScene?lastScene:resolveViewport(drag);lastScene=scene;
 if(scene.locked)transform=drawingFrame(scene);
 const edit=$('#pickedPanel'),picked=selectedPanel(scene);
 edit.hidden=!picked?.editable;
 if(!edit.hidden)edit.textContent=BoardUI.current()||level==='room'&&Surfaces.piece(C())?(picked.points?'Krawędzie i otwory':'Otwory i frezowanie'):'Formatka · '+picked.name;
 const live=Studio3D.show(scene,transform);
 if(!live)Studio3D.hide();
 canvas.style.position='relative';
 canvas.style.zIndex=live&&scene.locked?'1':'0';
 canvas.style.pointerEvents=live&&!scene.locked?'none':'auto';
 $('#stageLabel').hidden=scene.locked;
 if(!scene.locked){
   const blank=live&&BoardUI.active()&&!BoardMode.work().panels.length;
   $('#stageLabel').hidden=live&&!blank;
   $('#stageLabel').textContent=blank?'Wybierz pierwszą płytę':live?'3D':'3D · podgląd uproszczony';
   if(!live)drawIso(scene);
 }else if(scene.room&&scene.plan)drawRoom(scene,live);
 else if(BoardUI.active())BoardUI.drawBoards(scene.groups[0].items[0],live);
 else if(scene.single)drawCabinet(scene.groups[0].items[0],live);
 else drawElevation(scene,live);
 if(Surfaces.active()||ViewTools.measuring())CabinetSize.clear();else CabinetSize.paint(scene);
 ApplianceUI.paint(scene,live);
 Guides.paint(scene);
 ViewTools.paint(scene);
}
function footprint(points,x,y,s,fill,stroke='#927c61'){
 ctx.beginPath();points.forEach(([u,v],i)=>{if(i)ctx.lineTo(x+u*s,y+v*s);else ctx.moveTo(x+u*s,y+v*s)});
 ctx.closePath();ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle=stroke;ctx.stroke();
}
function drawRoom(scene,live){
 const r=project.room,{x,y,s}=transform;
 if(!live)rect(x,y,r.w*s,r.h*s,'#fdfcf8',null);
 for(const {a,b,color,kind} of scene.lines){
   const start=[x+a[0]*s,y+a[1]*s],end=[x+b[0]*s,y+b[1]*s];
   if(kind==='window'){
     line(...start,...end,'#fbfbf9',8);
     const dx=a[0]===b[0]?2:0,dy=dx?0:2;
     for(const sign of [-1,1])line(start[0]+dx*sign,start[1]+dy*sign,end[0]+dx*sign,end[1]+dy*sign,color,1.5);
   }else line(...start,...end,kind==='gap'?'#fbfbf9':color,kind==='wall'?5:kind==='gap'?8:1.5);
 }
 if(wallStart){ctx.fillStyle='#08796c';ctx.beginPath();ctx.arc(x+wallStart.x*s,y+wallStart.y*s,5,0,Math.PI*2);ctx.fill()}
 const modules=[];
 for(const {f,index,items,shared,layout} of scene.groups){
   const rotate=f.rotation%180!==0;
   const box={x:x+f.x*s,y:y+f.y*s,w:(rotate?layout.depth:layout.width)*s,h:(rotate?layout.width:layout.depth)*s};
   const kitchen=isKitchen(f);
   if(items.length&&!ViewTools.faded({fi:index})&&!kitchen&&!Surfaces.piece(f.cabinets[0])&&!Surfaces.active())hits.push({type:'furniture',i:index,...box});
   for(const item of items)modules.push({...item,kitchen,f,index,layout});
   if(!live)for(const {p,top} of shared){
     if(!top)continue;
     const pts=p.contour?.points||[[0,0],[p.w,0],[p.w,p.d],[0,p.d]];
     footprint(pts.map(([u,v])=>rotatePlan(f,...itemPoint(p,u,v),layout)),box.x,box.y,s,'transparent','#ad8860');
   }
 }
 for(const {a,c,part,bounds:[u,v,q,j],kitchen,f,index,layout,corner} of modules.sort((a,b)=>a.a.top-b.a.top)){
   const bx=x+u*s,by=y+v*s,w=(q-u)*s,h=(j-v)*s,upper=a.row==='upper';
   const active=Surfaces.active()?Surfaces.selected(index,a.id):index===fi&&(!kitchen||a.id===selectedSlot());
   const poly=corner?.outline?.map(([i,k])=>rotatePlan(f,...itemPoint(a,i,k),layout));
   const fill=active?'#087d7430':live||c.type==='gap'?'transparent':upper?'#c5e1dfac':a.extra?'#c2cecc':'#e0c8aa';
   const stroke=active?'#00786e':upper?'#468783':'#998671';
   const faded=ViewTools.faded(part);
   ctx.save();if(faded)ctx.globalAlpha=.16;ctx.lineWidth=active?2:1;
   if(upper)ctx.setLineDash([5,3]);
   if(poly)footprint(poly,x+f.x*s,y+f.y*s,s,fill,stroke);
   else rect(bx,by,w,h,fill,stroke,active?2:1);
   ctx.restore();
   if(!faded&&(kitchen||Surfaces.piece(c)||Surfaces.active()))hits.push({type:'module',...part,id:a.id,x:bx,y:by,w,h,
     polygon:poly?poly.map(([i,k])=>[x+(f.x+i)*s,y+(f.y+k)*s]):null});
 }
 for(const h of hits.filter(h=>h.type==='furniture'&&h.w>65&&h.h>18)){
   const name=project.furniture[h.i].name,limit=Math.floor(h.w/7);
   text(name.length>limit?name.slice(0,limit-1)+'…':name,h.x+h.w/2,h.y+h.h/2,12,'#233e3b');
 }
 if(!modules.length&&r.h*s>45&&r.w*s>126)text(planLayer==='all'?'Dodaj pierwszy mebel':'Brak szafek w tej warstwie',x+r.w*s/2,y+r.h*s/2,12,'#4e6460');
}
function drawElevation(scene,live){
 const {x,y,s,h,w,vertical,left=0}=transform,base=y+h*s;
 const {side,groups}=scene;
 if(side){
   rect(x,y,w*s,h*s,live?'transparent':'#fcfbf9','#7e928f',1.5);
   for(const o of project.room.openings.filter(o=>o.side===side)){
     const start=vertical?o.y:o.x;
     text((o.kind==='door'?'Drzwi ':'Okno ')+o.w,x+(start+o.w/2)*s,y-15,11);
   }
 }else line(x+left*s-10,base,x+(left+w)*s+10,base,'#84948e');
 const coord=b=>vertical?[b[1],b[3]]:[b[0],b[2]];
 const depth=({bounds:b})=>({top:-b[1],bottom:b[3],left:-b[0],right:b[2]})[side]??b[1];
 const items=groups.flatMap(g=>g.items).sort((a,b)=>depth(b)-depth(a));
 if(!items.length)text('Dodaj szafkę',W/2,H/2,15);
 for(const item of items){
   const {a,c,part,bounds}=item,[u,v]=coord(bounds);
   const bx=x+u*s,by=base-a.top*s,bw=(v-u)*s,bh=c.h*s;
   if(ViewTools.faded(part)){
     ctx.save();ctx.globalAlpha=.16;
     if(!live&&!a.extra)drawFlatParts(item,bx,by,s);
     rect(bx,by,bw,bh,'#a7b6b933');ctx.restore();continue;
   }
   const selectedItem=Surfaces.active()?Surfaces.selected(part.fi,a.id):part.fi===fi&&a.id===selectedSlot();
   if(!live){
     ctx.save();
     if(side==='top'||side==='right'){ctx.translate(2*bx+bw,0);ctx.scale(-1,1)}
     if(a.extra){
       rect(bx,by,bw,bh,c.type==='gap'?'transparent':'#a7b6b9');
       const q=item.panel;
       if(q&&(showFronts||c.type==='filler'))rect(bx+q.x*s,by+(c.h-q.z-q.h)*s,q.w*s,q.h*s,q.color);
     }
     else drawFlatParts(item,bx,by,s);
     ctx.restore();
   }
   if(c.type==='gap'){ctx.save();ctx.setLineDash([5,4]);rect(bx,by,bw,bh,'#ffffff33','#708078');ctx.restore()}
   if(a.extra&&bw>58&&bh>20)text(({dishwasher:'Zmywarka',washer:'Pralka',fridge:'Lodówka',gap:'Wnęka'})[c.type]||'',bx+bw/2,by+bh*.6,10,'#183c3c');
   if(selectedItem)rect(bx-1,by-1,bw+2,bh+2,'#09857212','#00796d',2);
   hits.push({type:side?'module':a.extra?'extra':'cabinet',...part,id:a.id,x:bx,y:by,w:bw,h:bh});
   if(!side&&bw>58&&(!selectedItem||a.extra))text(Math.round(c.w)+' mm',bx+bw/2,by-16,11);
 }
 if(!live)for(const {p,bounds,sheet} of groups.flatMap(g=>g.shared)){
   const [u,v]=coord(bounds);
   rect(x+u*s,base-(p.z+p.h)*s,(v-u)*s,p.h*s,sheet.color,'#92795b');
 }
 if(items.length||side)dim(x+left*s,base+22,x+(left+w)*s,base+22,Math.round(w)+' mm');
 if(!side&&items.some(i=>i.a.row==='upper')){
   const height=groups[0].layout.upperHeight;
   dim(x+left*s-20,base,x+left*s-20,base-height*s,height+' mm');
 }
 if(drag?.type==='cabinet'&&drag.moved){
   const dest=hits.find(a=>a.i===drag.target);
   if(dest)rect(dest.x-3,dest.y-3,dest.w+6,dest.h+6,'#61b39b35','#08796d',3);
 }
}
// Canvas-only fallback uses the same resolved boards and panels as the GPU.
function drawFlatParts(item,x,y,s){
 const {c,geometry:g,faces,kit,drawers}=item;
 const col=palette[c.material]||'#cfb58f';
 if(CornerUI.has(c)){rect(x,y,c.w*s,c.h*s,col);return}
 for(const p of [...item.boards].sort((a,b)=>b.y-a.y)){
   ctx.save();if(ViewTools.panel(p)||p.device&&ViewTools.faded({...item.part,deviceId:p.device.id}))ctx.globalAlpha=.14;
   rect(x+p.x*s,y+(c.h-p.z-p.h)*s,p.w*s,p.h*s,p.color,'#97998e',.7);
   if(p.device){
     const f=p.fascia;
     rect(x+f.x*s,y+(c.h-f.z-f.h)*s,f.w*s,f.h*s,'#26383e');
     rect(x+(f.x+.06*f.w)*s,y+(c.h-f.z-.76*f.h)*s,f.w*.88*s,f.h*.64*s,'#57707a');
   }
   ctx.restore();
 }
 for(const op of g.openings){
   const n=item.nodes.get(op.id);
   if(n?.kind==='rail')line(x+op.x*s,y+(c.h-op.z-op.h*.8-12)*s,x+(op.x+op.w)*s,y+(c.h-op.z-op.h*.8-12)*s,'#7c9090',Math.max(2,24*s));
 }
 function face(q,y,stroke){
   ctx.save();if(ViewTools.panel(q))ctx.globalAlpha=.14;
   rect(x+q.x*s,y,q.w*s,q.h*s,q.color,stroke);ctx.restore();
 }
 for(const stack of drawers.values())for(const d of stack.rows){
   const q=d.sheet||d.profile;
   face(q,y+(c.h-q.z-q.h)*s,'#967f62');
 }
 if(showFronts)for(const q of kit)face(q,y+(c.h-q.z-q.h)*s,'#80705b');
 for(const {l} of faces)for(const d of l.panels)face(d.sheet,y+d.y*s,'#806d58');
}
function drawCabinet(item,live){
 const {c,geometry:g,faces,drawers}=item,{x,y,s,h,foot}=transform;
 if(CornerUI.has(c)){
   const m=item.corner;if(m.error)return text(m.error,W/2,H/2);
   footprint(m.outline,x,y,s,live?'transparent':palette[c.material]||'#e4c59d');
   if(!live&&m.k.carousel)footprint(m.pieces.find(p=>p.points&&p.kind==='metal').points,x,y,s,'#9badaf');
   if(showFronts)for(const f of m.faces){
     const q=CornerUI.pose(m,f,0),dx=Math.cos(q.angle)*f.w/2,dy=Math.sin(q.angle)*f.w/2;
     line(x+(q.x-dx)*s,y+(q.y-dy)*s,x+(q.x+dx)*s,y+(q.y+dy)*s,'#08796c',Math.max(3,s*f.d));
   }
 }else{
   if(!live)drawFlatParts(item,x,y,s);
   const openings=new Map(g.openings.map(o=>[o.id,o]));
   const boards=new Map(g.interior.map(p=>[p.nodeId,p]));
   const covered=new Set();
   for(const {n} of faces)visit(n,child=>covered.add(child.id));
   visit(c.tree,n=>{
     const op=openings.get(n.id);if(!op||covered.has(n.id))return;
     const a=x+op.x*s,b=y+(c.h-op.z-op.h)*s,ww=op.w*s,hh=op.h*s;
     if(n.axis){
       const p=boards.get(n.id);if(!p)return;
       const isX=n.axis==='x',span=isX?op.w:op.h;
       const px=x+p.x*s,py=y+(c.h-p.z-p.h)*s;
       if(selectionType==='partition'&&selected===n.id)rect(px,py,p.w*s,p.h*s,'#55b6a777','#007c72',2);
       segments.unshift({model:n,a:n.a.id,b:n.b.id,axis:n.axis,x:isX?px+p.w*s/2:px,y:isX?py:py+p.h*s/2,
         w:isX?0:p.w*s,h:isX?p.h*s:0,start:isX?a:b,pixels:span*s,span});
       return;
     }
     hits.push({type:'cell',id:n.id,x:a,y:b,w:ww,h:hh});
     const sel=selectionType==='cell'&&n.id===selected;
     if(sel&&!ApplianceUI.active())rect(a,b,ww,hh,'#48baaa4a','#007f71',2);
     if(n.kind==='empty'&&ww>24&&hh>24&&!item.boards.some(p=>p.device&&BoardUI.overlap(p,{...op,y:0,d:c.d}))){
       if(sel)text('+',a+ww/2,b+hh/2-(hh>46?5:0),20,'#066458');
       if(hh>46&&ww>64)text(Math.round(op.w)+' × '+Math.round(op.h),a+ww/2,b+hh-13,11,'#385950');
     }
     if(n.kind==='drawers')for(const d of drawers.get(n.id)?.rows||[]){
       const fx=x+d.x*s,fy=y+d.y*s,fw=d.w*s,fh=d.h*s;
       if(d.row.method==='handle')line(fx+fw*.38,fy+Math.min(fh*.5,12),fx+fw*.62,fy+Math.min(fh*.5,12),'#516463',2);
       if(d.row.method==='push'&&fw>16&&fh>12){ctx.beginPath();ctx.arc(fx+fw*.5,fy+fh*.5,3,0,Math.PI*2);ctx.strokeStyle='#64776d';ctx.stroke()}
       if(sel&&fw>65&&fh>32)text(Math.round(d.h*10)/10+' mm',fx+fw/2,fy+fh*.68,11,'#214b45');
     }
   });
   for(const {l,n,cfg} of faces)for(const d of l.panels){
     const a=x+d.x*s,b=y+d.y*s,w=d.w*s,h=d.h*s;
     if(selectionType==='front'&&selected===n.id)rect(a,b,w,h,'#4aa9934a','#00796d',2);
     hits.push({type:'front',id:n.id,x:a,y:b,w,h});
     if(d.row.method==='handle'){
       const hx=a+(d.row.side==='left'?w-7:7);
       if(cfg.type==='swing')line(hx,b+h*.44,hx,b+h*.56,'#465858',2);
       else line(a+w*.44,b+h-8,a+w*.56,b+h-8,'#465858',2);
     }
   }
 }
 if(mode){dim(x,y-20,x+c.w*s,y-20,c.w+' mm');dim(x-20,y,x-20,y+h*s,h+' mm')}
 if(foot&&foot*s>26)dim(x-20,y+h*s,x-20,y+(h+foot)*s,foot+' mm');
}
// Display state only. The project keeps the closed geometry for dimensions.
// Temporary positions for the cabinet preview. Never persisted in project JSON.
const PreviewMotion=(()=>{
  let owner=null,signature='',frame=null,last=null,picked=null;
  const states=new Map();
  const key=(kind,id,index)=>JSON.stringify([kind,id,index]);
  const at=(kind,id,index)=>states.get(key(kind,id,index))?.value||0;
  const opening=()=>[...states.values()].some(s=>s.target===1);
  function sync(){
    const c=view==='iso'&&!extraSelected?C():null;
    const next=c?JSON.stringify([level,F().id,c.id,c.tree,c.panels,c.fittings,c.appliances,c.w,c.h,c.d,c.cabinetConfig,project.board,project.gap,showFronts,showMounts]):'';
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
  function advance(ms,rows=[...states.values()]){
    for(const s of rows){
      if(s.target===s.value)continue;
      if(s.target&&s.doors.some(f=>f.value<1))continue;
      if(!s.target&&rows.some(d=>d.value>0&&d.doors.includes(s)))continue;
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
  // Check before animation, including intermediate poses in reduced-motion mode.
  function conflict(){
    if(![...states.values()].some(s=>s.target>s.value))return '';
    const c=C(),room=RoomFit.motion(F(),c);
    if(!room)return '';
    const paths=[],copies=new Map([...states.values()].map(s=>[s,{...s}]));
    const rows=[...copies.values()];
    for(const s of rows)s.doors=s.doors.map(d=>copies.get(d));
    function add(kind,id,index,pose,label){
      const s=copies.get(states.get(key(kind,id,index)));
      paths.push({pose,s,label,moves:s?.target>s?.value});
    }
    if(showFronts){
      for(const {n,cfg,l} of frontGroups(c))for(const d of l.panels)
        add('front',n.id,d.index,u=>movingFace(d,cfg,l,c,u),cfg.type==='slide'?'drzwi przesuwne':'front');
      const corner=CornerUI.has(c)&&cornerModel(c);
      (corner?corner.faces:kitFaces(c)).forEach((q,i)=>{
        const d={x:q.x,y:c.h-q.z-q.h,h:q.h,w:q.w,row:{side:q.hand}};
        add('kit',c.tree.id,q.index??i,u=>{
          if(corner){
            const p=CornerUI.pose(corner,q,u),cs=Math.cos(p.angle),sn=Math.sin(p.angle);
            return [-q.d/2,q.d/2].flatMap(y=>[[-1,1],[1,1],[1,0],[-1,0]].map(([k,h])=>
              [p.x+k*q.w/2*cs-y*sn,p.y+k*q.w/2*sn+y*cs,q.z+h*q.h]));
          }
          if(q.action==='pull')return movingFace({...d,depth:q.y-.83*(c.d-60)*u*u*(3-2*u)},{type:'fixed'},null,c,0);
          return movingFace(d,{type:'swing'},null,c,q.action==='fixed'?0:u);
        },'front narożny lub zabudowy');
      });
    }
    const stacks=new Map();
    for(const s of states.values())if(s.kind==='drawer'&&(s.target||s.value)){
      if(!stacks.has(s.id))stacks.set(s.id,drawerGeometry(c,getNode(s.id)));
      const d=stacks.get(s.id)?.rows[s.index],p=d?.build?.profile||d?.build?.front;
      if(p)add('drawer',s.id,s.index,u=>{
        const y=p.y-d.build.travel*u*u*(3-2*u);
        return [y,y+p.d].flatMap(v=>[[0,1],[1,1],[1,0],[0,0]].map(([i,j])=>[p.x+i*p.w,v,p.z+j*p.h]));
      },'szuflada');
    }
    // Replay the actual dependency order on a copy. A drawer waits for
    // both doors, even if reduced motion skips all intermediate frames.
    const dt=520/48;
    for(let k=0;k<100;k++){
      const more=advance(dt,rows);
      const poses=paths.map(p=>room.body(p.pose(p.s?.value||0)));
      for(let i=0;i<paths.length;i++)if(paths[i].moves){
        const obstacle=room.hit(poses[i]);
        if(obstacle)return paths[i].label+' – '+obstacle;
        for(let j=0;j<paths.length;j++)if(j!==i&&room.intersects(poses[i],poses[j]))
          return paths[i].label+' – '+paths[j].label;
      }
      if(!more)break;
    }
    return '';
  }
  function play(){
    const warning=conflict();
    if(typeof requestAnimationFrame!=='function'||globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches){
      advance(600);advance(600);
    }else if(frame===null)frame=requestAnimationFrame(tick);
    render();
    if(warning)notify('Możliwa kolizja przy otwieraniu. '+warning+'. Sprawdź wolne miejsce.');
  }
  function toggle(kind,id,index){
    sync();
    picked={kind,id,index};
    const s=entry(kind,id,index);
    if(kind==='kit'&&C().cabinetConfig?.purpose==='cornerL'&&!s.target){
      const other=entry(kind,id,1-index);
      if(s.value&&other.value&&!other.target){
        // Reverse the same dependency chain, never let two partial arcs cross.
        if(s.doors.includes(other))door(other,1);
      }else if(other.target||other.value){
        if(!other.target)return notify('Poczekaj na zamknięcie drugiego skrzydła.');
        other.doors=[];s.doors=[other];
      }else s.doors=[];
    }
    if(kind==='front'&&FrontUI.config(getNode(id))?.type==='slide'){
      if([...states.values()].some(d=>d.kind==='drawer'&&(d.value||d.target)&&frontAncestors(C(),d.id).some(n=>n.id===id)))
        return notify('Przed przesunięciem drzwi wsuń szuflady.');
      const l=frontGroups(C()).find(g=>g.n.id===id)?.l,d=l?.rows[index];
      if(!s.target&&l?.slide&&d&&l.rows.some(other=>{
        if(other===d||other.track!==d.track)return false;
        const neighbor=states.get(key(kind,id,other.index));
        const t=neighbor?.value||0;
        const x=other.x+other.step*t*t*(3-2*t),end=other.x+other.step*(neighbor?.target||0);
        const width=d.w+2*FrontUI.pro.edge;
        return d.x<other.x?d.x+d.step+width>Math.min(x,end)+.0001:
          d.x+d.step<Math.max(x,end)+width-.0001;
      }))return notify('Tor zajęty. Najpierw przesuń drugie skrzydło na miejsce.');
    }
    if(kind==='front'||kind==='kit')door(s,1-s.target);
    else slide(s,1-s.target);
    play();
  }
  function slide(s,target){
    s.target=target;
    if(!target)return;
    const cover=frontAncestors(C(),s.id).find(n=>FrontUI.config(n)?.type==='slide');
    if(cover){
      const cell=drawerContext(C(),s.id),atLeaf=i=>at('front',cover.id,i);
      if(cell?.tracks&&(!FrontUI.proClear(cell.tracks,cell,atLeaf)||
        cell.tracks.some((_,i)=>atLeaf(i)!==(states.get(key('front',cover.id,i))?.target||0)))){
        s.target=0;
        return notify('Kolizja szuflada – drzwi przesuwne. '+(FrontUI.canExpose(cell.tracks,cell)?
          'Najpierw odsłoń całe pole szuflady.':FrontUI.pro.warning));
      }
    }
    s.doors=[];
    if(!showFronts)return;
    for(const n of frontAncestors(C(),s.id)){
      const cfg=FrontUI.config(n);if(!cfg||cfg.type==='slide')continue;
      cfg.rows.forEach((_,i)=>{const f=entry('front',n.id,i);door(f,1);s.doors.push(f)});
    }
  }
  const extended=()=>[...states.values()].some(s=>s.kind==='drawer'&&s.target);
  function drawers(rows){
    sync();picked=null;
    const goal=extended()?0:1;
    for(const {id,index} of rows)slide(entry('drawer',id,index),goal);
    play();
  }
  function all(){
    sync();
    if(opening()){
      // With sliding doors, retract drawers before moving a leaf across their path.
      const drawers=[...states.values()].filter(s=>s.kind==='drawer'&&s.value);
      for(const s of states.values()){
        if(s.kind==='front'&&FrontUI.config(getNode(s.id))?.type==='slide'){
          for(const d of drawers){
            if(frontAncestors(C(),d.id).some(n=>n.id===s.id)&&!d.doors.includes(s))d.doors.push(s);
          }
        }
        s.target=0;
      }
    }else{
      // A returning PRO leaf can still occupy the path of a different preset leaf.
      if([...states.values()].some(s=>s.kind==='front'&&s.value&&FrontUI.config(getNode(s.id))?.type==='slide'))
        return notify('Poczekaj, aż drzwi przesuwne wrócą na miejsce.');
      showFronts=true;showMounts=false;sync();
      // Preserve the original leading leaf if closing is interrupted.
      const independent=C().cabinetConfig?.purpose==='cornerL';
      const first=independent&&at('kit',C().tree.id,1)>at('kit',C().tree.id,0)?1:0;
      kitFaces(C()).forEach((f,i)=>{
        if(f.action==='fixed')return;
        const s=entry('kit',C().tree.id,f.index??i);
        if(independent)s.doors=i===first?[]:[entry('kit',C().tree.id,first)];
        door(s,1);
      });
      for(const {n,cfg,l} of frontGroups(C()))if(cfg.type!=='slide'||l.slide)
        cfg.rows.forEach((_,i)=>{if(!l.slide||i%2===0&&i+1<l.rows.length)door(entry('front',n.id,i),1)});
    }
    play();
  }
  const matches=d=>!picked||!d.motion||d.id!==picked.id||d.motion!==picked.kind||d.index===picked.index;
  return {sync,at,opening,toggle,all,matches,drawers,extended,conflict};
})();

function movingFace(d,cfg,l,c,t){
 const open=t*t*(3-2*t),p=cabBoard(c),y=d.depth??(cfg.fit==='inset'?0:-p);
 const a=open*(l?.plans?.[d.index]?.gas?.angle??Math.PI/2),sw=cfg.type==='swing',flip=d.row.side==='right';
 const pose=(u,v,b)=>{
   let X=d.x+u,Y=y+b,Z=c.h-d.y-v;
   if(sw){
     const wide=['wide','widePush'].includes(d.row.system);
     const angle=a*(wide?(d.row.brand==='GTV'?165:155):90)/90;
     const sign=flip?-1:1,dist=flip?d.w-u:u;
     X=d.x+(flip?d.w:0)+sign*(dist*Math.cos(angle)+b*Math.sin(angle));
     Y=y-dist*Math.sin(angle)+b*Math.cos(angle);
   }else if(cfg.type==='slide'&&d.step){
     X+=open*d.step;
   }else if(cfg.type==='parallel'){
     Z+=open*(d.h+25);Y-=Math.sin(a)*110;
   }else if(cfg.type==='fold'){
     const half=l.panels[0].h,gap=d.y-l.rows[0].y-half;
     const bend=a*.9,lower=d.panel===1;
     if(d.row.system==='skr'&&lower){
       const pin=half+gap/2,back=p+8.5;
       // Both leaves rotate about the same physical pin, not the edge of a blank.
       Y=y-(pin-v-gap/2)*Math.sin(bend)+b*Math.cos(bend);
       Z=c.h-l.rows[0].y-(pin+v+gap/2)*Math.cos(bend)+(b-2*back)*Math.sin(bend);
       return [X,Y,Z];
     }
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
// The offline projection consumes the same millimetre positions as WebGL.
// It can also run before Three.js loads. Only display detail is reduced.
function drawIso(scene){
 const faces=[],marks=[];
 let projectPoint=p=>p,owner=null;
 const basis=viewBasis(scene.axis),straight=scene.room||basis.lateral||basis.reverse;
 const flatten=p=>{const [x,y,z]=basis.project(p);return straight?[x,-.55*y-z]:[x+.52*y,.18*x-.346*y-z]};
 const depth=p=>{const [x,y,z]=basis.project(p);return (straight?0:.52*x)-y+.44*z};
 function polygon(pts,fill,layer=0,face=null){
   const points=pts.map(projectPoint);
   faces.push({owner,face,points:points.map(flatten),fill,layer,depth:points.reduce((d,p)=>d+depth(p),0)/points.length});
 }
 function box(x,y,z,w,d,h,color,raw=[]){
   if(!(w>0&&d>0&&h>0))return;
   const near=(a,b)=>depth(projectPoint(a))>depth(projectPoint(b));
   const right=near([x+w,y,z],[x,y,z]),front=near([x,y,z],[x,y+d,z]);
   const a=right?x+w:x,b=front?y:y+d;
   const fill=i=>showRaw&&raw.includes(i)?'#e32a35':color;
   polygon([[x,y,z+h],[x+w,y,z+h],[x+w,y+d,z+h],[x,y+d,z+h]],fill(2),0,2);
   polygon([[a,y,z],[a,y+d,z],[a,y+d,z+h],[a,y,z+h]],fill(right?0:1),0,right?0:1);
   polygon([[x,b,z],[x+w,b,z],[x+w,b,z+h],[x,b,z+h]],fill(front?4:5),0,front?4:5);
 }
 function sheetBox(p,part,c=null,dy=0){
   const prev=owner;
   owner={...part,uid:p.uid,panelId:BoardMode.active()&&BoardMode.linked(BoardMode.panelId(p))?BoardMode.panelId(p):p.kind==='manual'?p.id:p.uid};
   if(p.points){
     const top=p.points.map(([x,y])=>[x,y,p.z+p.h]);
     polygon(top,p.color);
     for(const [i,a] of top.entries()){
       const b=top[(i+1)%top.length];
       polygon([a,b,[b[0],b[1],p.z],[a[0],a[1],p.z]],showRaw&&p.markRaw&&p.raw.includes(i)?'#e32a35':p.color,0,i);
     }
   }else if(p.angle){
     const u=Math.cos(p.angle)*p.w/2,v=Math.sin(p.angle)*p.w/2;
     polygon([[-1,0],[1,0],[1,p.h],[-1,p.h]].map(([sign,z])=>[p.x+sign*u,p.y+sign*v,p.z+z]),p.color);
   }else box(p.x,p.y+dy,p.z,p.w,p.d,p.h,p.color,c?CabinetUI.visibleRaw(p,c):p.markRaw?p.raw:[]);
   owner=prev;
 }
 function panel(c,d,cfg,l,u,sheet){
   const pts=movingFace(d,cfg,l,c,u);
   const prev=owner;
   owner={...owner,panelId:sheet.uid};
   for(const [face,...indexes] of [[4,0,1,2,3],[5,4,5,6,7],[2,0,1,5,4],[0,1,2,6,5],[3,2,3,7,6],[1,3,0,4,7]])
     polygon(indexes.map(i=>pts[i]),showRaw&&sheet.raw.includes(face)?'#e32a35':sheet.color,0,face);
   owner=prev;
 }
 if(scene.room){
   const {w,h}=project.room;
   polygon([[0,0,0],[w,0,0],[w,h,0],[0,h,0]],'#e8ece8',-2);
   for(const {a,b,color} of scene.lines)polygon([[...a,0],[...b,0]],color,-1);
 }
 for(const group of scene.groups){
   const place=pose=>{
     const angle=group.angle*Math.PI/180,turn=(group.angle+pose.angle)*Math.PI/180;
     const x=group.x+Math.cos(angle)*pose.x-Math.sin(angle)*pose.y;
     const y=group.y+Math.sin(angle)*pose.x+Math.cos(angle)*pose.y;
     projectPoint=([a,b,z])=>[x+a*Math.cos(turn)-b*Math.sin(turn),y+a*Math.sin(turn)+b*Math.cos(turn),z+pose.z];
   };
   for(const item of group.items){
     place(item.pose);owner=item.part;
     const {c,part,panel:q,corner,geometry:g,nodes,kit,drawers,faces:doors}=item;
     if(part.extra){
       if(!['gap','filler'].includes(c.type))box(0,0,0,c.w,c.d,c.h,'#aabdb7');
       if(q&&(showFronts||c.type==='filler'))sheetBox(q,part);
       continue;
     }
     if(corner){
       for(const p of corner.pieces){
         if(p.uid){sheetBox(p,part);continue}
         const fill='#9caaaa';
         if(p.points)polygon(p.points.map(([x,y])=>[x,y,p.z+p.h]),fill);
         else if(!p.angle)box(p.x,p.y,p.z,p.w,p.d,p.h,fill,p.raw);
       }
       if(showFronts)for(const d of corner.faces){
         const f=CornerUI.pose(corner,d,PreviewMotion.at('kit',c.tree.id,d.index));
         const dx=Math.cos(f.angle)*d.w/2,dy=Math.sin(f.angle)*d.w/2;
         polygon([[-1,0],[1,0],[1,d.h],[-1,d.h]].map(([sign,z])=>[f.x+sign*dx,f.y+sign*dy,d.z+z]),d.color);
       }
       continue;
     }
     for(const p of item.boards){
       if(p.device){
         owner={...part,deviceId:p.device.id};
         const f=p.fascia;
         box(p.x,p.y,p.z,p.w,p.d,p.h,p.color);
         box(f.x,f.y,f.z,f.w,f.d,f.h,'#26383e');
         owner=part;
       }else if(p.uid)sheetBox(p,part,c);
       else box(p.x,p.y,p.z,p.w,p.d,p.h,p.color);
     }
     owner=part;
     for(const {pos,size,color} of item.fixtures||[])box(...pos,...size,color);
     for(const op of g.openings){
       const n=nodes.get(op.id);
       if(n?.kind==='rail')box(op.x,c.d*.45,op.z+op.h*.8,op.w,24,24,'#95a6aa');
       const stack=drawers.get(op.id);
       if(stack)for(const d of stack.rows){
         const {travel,hardware}=d.build;
         const u=c===C()?PreviewMotion.at('drawer',op.id,d.index):0,dy=-travel*u*u*(3-2*u);
         owner={...part,motion:'drawer',id:op.id,index:d.index};
         for(const p of d.sheets)sheetBox(p,{...part,id:op.id,component:'drawerBoard'},null,dy);
         for(const q of hardware)box(q.x,q.y+(q.fixed?0:dy),q.z,q.w,q.d,q.h,q.color);
         if(d.profile){
           const q=d.profile;box(q.x,q.y+dy,q.z,q.w,q.d,q.h,q.color);
         }else sheetBox(d.sheet,owner,null,dy);
         owner=part;
       }
     }
     if(showFronts)kit.forEach((f,i)=>{
       const u=PreviewMotion.at('kit',c.tree.id,i);
       if(u&&f.action==='swing')panel(c,{...f,y:c.h-f.z-f.h,row:{side:f.hand}},{type:'swing'},null,u,f);
       else sheetBox(f,part,null,f.action==='pull'?-u*c.d*.8:0);
     });
     for(const {n,l,cfg} of doors)for(const d of l.panels)
       if(d.w>0&&d.h>0)panel(c,d,cfg,l,PreviewMotion.at('front',n.id,d.index),d.sheet);
     if(scene.single&&showMounts)for(const m of [...g.mounts,...g.supportSites]){
       const center=flatten(projectPoint(m.point)),offset=t=>flatten(projectPoint(m.point.map((v,i)=>v+(m.axis?.[i]||0)*t)));
       marks.push({center,a:offset(-(m.insertion?.host||0)),b:offset(m.insertion?.target??m.length??10),type:m.type});
     }
   }
   for(const {p,pose,top,sheet} of group.shared){
     place(pose);owner={fi:group.index};
     sheetBox(sheet,{...owner,run:sheet.role});
     if(p.contour)continue;
     if(top)for(const {pos,size,color} of worktopFixtures(p))box(...pos,...size,color);
   }
 }
 if(!faces.length)return text(BoardUI.active()?'Wybierz pierwszą płytę':'Dodaj mebel, aby zobaczyć podgląd.',W/2,H/2,15);
 let x1=Infinity,y1=Infinity,x2=-Infinity,y2=-Infinity;
 for(const f of faces)for(const [x,y] of f.points){
   x1=Math.min(x,x1);y1=Math.min(y,y1);x2=Math.max(x,x2);y2=Math.max(y,y2);
 }
 // Keep the frame stable while a manual board is resized in the Canvas fallback.
 if(BoardUI.active()){
   const c=C();
   for(const a of [0,c.w])for(const b of [0,c.d])for(const z of [0,c.h]){
     const [x,y]=flatten([a,b,z]);
     x1=Math.min(x,x1);y1=Math.min(y,y1);x2=Math.max(x,x2);y2=Math.max(y,y2);
   }
 }
 const s=Math.max(.001,Math.min((W-60)/(x2-x1),(H-122)/(y2-y1)))*zoom;
 const screen=([x,y])=>[W/2+(x-(x1+x2)/2)*s,H/2+(y-(y1+y2)/2)*s];
 BoardArrows.paint(point=>[...screen(flatten(point)),1]);
 for(const f of faces.sort((a,b)=>a.layer-b.layer||a.depth-b.depth)){
   const faded=ViewTools.faded(f.owner)||ViewTools.panel(f.owner);
   ctx.save();if(faded)ctx.globalAlpha=.13;
   if(!faded&&f.owner&&f.points.length>2){
     const polygon=f.points.map(screen),xs=polygon.map(p=>p[0]),ys=polygon.map(p=>p[1]);
     const x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y;
     if(w&&h)hits.push({type:'iso',...f.owner,face:f.face,x,y,w,h,polygon,s,basis});
   }
   ctx.beginPath();
   f.points.forEach((p,i)=>i?ctx.lineTo(...screen(p)):ctx.moveTo(...screen(p)));
   if(f.points.length>2){ctx.closePath();ctx.fillStyle=f.fill;ctx.fill()}
   ctx.strokeStyle=f.layer===-1?f.fill:'#768782';ctx.lineWidth=f.layer===-1?1.8:.8;ctx.stroke();ctx.restore();
 }
 for(const m of marks){
   const color=m.type==='pin'?'#308b79':m.type==='dowel'?'#b18c52':'#344851';
   line(...screen(m.a),...screen(m.b),color,2);
   ctx.beginPath();ctx.arc(...screen(m.center),3,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
 }
}
// Orthographic navigation affects only the drawing frame. It never edits the
// project, even when a second finger interrupts a pending cabinet drag.
const touches=new Map();
let pinch=null,panning=null,lastScene=null;
function resetFrame(){
 pickedPanelId=null;
 zoom=1;pan={x:0,y:0};panning=pinch=null;touches.clear();
}
function moveFrame(scale,from={x:W/2,y:H/2},to=from){
 const next=clamp(scale,.4,3);
 for(const [key,span] of [['x',W],['y',H]]){
   const limit=Math.max(0,next-1)*span/2;
   const offset=to[key]-span/2-(from[key]-span/2-pan[key])*next/zoom;
   pan[key]=clamp(offset,-limit,limit);
 }
 zoom=next;
 $('#zoomLevel').textContent=Math.round(100*zoom)+'%';
 draw(true);
}
function touchSpan(){
 const [a,b]=touches.values();
 return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,length:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};
}
function beginGesture(e,p,hit){
 if(mode&&mode!=='copyEquipment')return false;
 if(e.pointerType==='touch'){
   touches.set(e.pointerId,p);canvas.setPointerCapture(e.pointerId);
   if(touches.size>1){
     if(drag){project=drag.before.project;drag=null;render()}
     panning=null;pinch=touchSpan();return true;
   }
 }
 if(e.button===1||zoom>1&&!hit&&!segment(p)){
   panning=p;canvas.setPointerCapture(e.pointerId);canvas.style.cursor='grabbing';return true;
 }
 return false;
}
function moveGesture(e,p){
 if(touches.has(e.pointerId))touches.set(e.pointerId,p);
 if(pinch){
   if(touches.size>=2){
     const current=touchSpan();
     moveFrame(zoom*current.length/pinch.length,pinch,current);
     pinch=current;
   }
   return true;
 }
 if(panning){moveFrame(zoom,panning,p);panning=p;return true}
 return false;
}
function endGesture(e){
 touches.delete(e.pointerId);
 if(!touches.size)pinch=null;
 if(panning){panning=null;canvas.style.cursor='default'}
}
function point(e){let r=canvas.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}}function hit(p){
 return hits.findLast(h=>{
   if(p.x<h.x||p.x>h.x+h.w||p.y<h.y||p.y>h.y+h.h)return false;
   if(!h.polygon)return true;
   let inside=false;
   for(let i=0,j=h.polygon.length-1;i<h.polygon.length;j=i++){
     const [a,b]=h.polygon[i],[c,d]=h.polygon[j];
     if((b>p.y)!==(d>p.y)&&p.x<(c-a)*(p.y-b)/(d-b)+a)inside=!inside;
   }
   return inside;
 });
}function segment(p){return segments.findLast(s=>s.axis==='x'?Math.abs(p.x-s.x)<7&&p.y>=s.y&&p.y<=s.y+s.h:Math.abs(p.y-s.y)<7&&p.x>=s.x&&p.x<=s.x+s.w)}
function isoFloorDelta(h,dx,dy){
 const u=dx/h.s,v=dy/(h.s*.55);
 return (h.basis.lateral?[h.basis.reverse?-v:v,u]:[u,h.basis.reverse?v:-v]).map(Math.round);
}
canvas.addEventListener('pointerdown',e=>{
 if(view==='iso'&&!Studio3D.active()){
   const p=point(e),h=hit(p);
   if(!h||drag||e.button>0||e.isPrimary===false)return;
   if(Surfaces.active())return Surfaces.toggle(h.fi,h.slot);
   ApplianceUI.clear();
   if(h.deviceId&&level==='cabinet'){ApplianceUI.select(h.deviceId);return render()}
   pickedPanelId=h.uid||h.panelId||null;
   if(level==='cabinet'&&h.motion==='drawer'&&
     (!h.panelId||h.face===4||h.face===5)){
     selected=h.id;selectionType='cell';
     return PreviewMotion.toggle('drawer',h.id,h.index);
   }
   if(BoardUI.active()&&BoardMode.work().panels.some(q=>q.id===h.panelId)){BoardUI.select(h.panelId);render();saveDraft();return}
   if(level!=='room'){
     if(level==='furniture'&&h.i!=null){extraSelected=h.extra?h.i:null;if(!h.extra)ci=h.i;kitchenArm=h.arm||0}
     if(BoardUI.active())BoardUI.select(null);
     render();return;
   }
   const f=project.furniture[h.fi],a=roomItemAt(f,h.slot)||furnitureLayout(f).items[0];
   drag=startRoomDrag(h.fi,a);if(!drag)return;
   Object.assign(drag,{x:p.x,y:p.y,iso:h,pointer:e.pointerId,lifting:drag.lifting||e.shiftKey});
   canvas.setPointerCapture(e.pointerId);render();return;
 }
 if(view!=='plan')return;
 if(ViewTools.pointer('down',e))return;
 if(!$('#sizeEntry').hidden){$('#sizeValue').blur?.();return}
 const p=point(e),direct=hit(p);
 if(level==='cabinet'&&ApplianceUI.start(direct,p,e))return;
 ApplianceUI.clear();
 const h=BoardUI.active()?BoardUI.hitAt(p,e.pointerType==='touch'):direct;
 if(Surfaces.active()&&level!=='cabinet'){
   if(h)Surfaces.toggle(h.fi??fi,h.id||h.slot);
   return;
 }
 const edge=CabinetSize.edgeAt(p,e);
 if(beginGesture(e,p,edge||h))return;
 if(BoardUI.active())return BoardUI.start2D(h,p,e);
 if(edge)return CabinetSize.start(edge,p,e);
 if(level==='room'&&mode&&['door','window','wall'].includes(mode)){let r=project.room,tr=transform,xx=clamp(Math.round((p.x-tr.x)/tr.s/50)*50,0,r.w),yy=clamp(Math.round((p.y-tr.y)/tr.s/50)*50,0,r.h);if(mode==='wall'){if(!wallStart){wallStart={x:xx,y:yy};render();return}
 let a=wallStart;if(a.x===xx&&a.y===yy)return notify('Wskaż inny koniec ściany.');
 wallStart=null;mode=null;commit(()=>r.walls.push({x1:a.x,y1:a.y,x2:xx,y2:yy}));return}let side=['left','right','top','bottom'][[xx,r.w-xx,yy,r.h-yy].indexOf(Math.min(xx,r.w-xx,yy,r.h-yy))];let kind=mode,w=kind==='door'?850:1100;if(w>(['top','bottom'].includes(side)?r.w:r.h))return notify('Otwór jest szerszy niż ściana.');mode=null;commit(()=>r.openings.push({kind,side,w,x:side==='left'?0:side==='right'?r.w:clamp(xx-w/2,0,r.w-w),y:side==='top'?0:side==='bottom'?r.h:clamp(yy-w/2,0,r.h-w)}));return}
if(level==='cabinet'){if(mode==='copyEquipment'){if(h?.type==='cell')copyEquipmentTo(h.id);else notify('Kliknij puste pole docelowe.');return}if(h?.type==='front'){selected=h.id;selectionType='front';render();return}let s=segment(p);if(s){let before=capture();selected=s.model.id;selectionType='partition';drag={type:'segment',s,before,moved:false,startRatio:s.model.ratio};canvas.setPointerCapture(e.pointerId);render();return}if(h?.type==='cell'){selected=h.id;selectionType='cell';render();return}}
if(h?.type==='module'||h?.type==='furniture'){
 const index=h.type==='module'?h.fi:h.i,f=project.furniture[index];
 drag=startRoomDrag(index,h.type==='module'?roomItemAt(f,h.id):furnitureLayout(f).items[0]);
 if(!drag)return;
 drag.x=p.x;drag.y=p.y;drag.lifting||=!!e.shiftKey;
 canvas.setPointerCapture(e.pointerId);render();return;
}
if(h?.type==='cabinet'||h?.type==='extra'){const before=capture();if(h.type==='extra')extraSelected=h.i;else{ci=h.i;extraSelected=null}selected=null;selectionType='cell';drag=isKitchen(F())?{...startSingle(F(),selectedSlot()),before,x:p.x,y:p.y,axis:[1,0]}:{type:'cabinet',before,x:p.x,start:h.i,target:h.i,moved:false};canvas.setPointerCapture(e.pointerId);render()}});
canvas.addEventListener('pointermove',e=>{let p=point(e);
 if(view==='iso'){
   if(!drag?.iso||e.pointerId!==drag.pointer)return;
   const dx=p.x-drag.x,dy=p.y-drag.y;
   if(!drag.moved&&Math.hypot(dx,dy)<4)return;
   if(drag.lifting)Guides.elevate(drag,Math.round(-dy/drag.iso.s));
   else moveInRoom(drag,isoFloorDelta(drag.iso,dx,dy),e.altKey);
   draw();return;
 }
 if(ViewTools.pointer('move',e)||moveGesture(e,p))return;
 if(drag?.type==='device')return ApplianceUI.move(drag,p,e);
 if(!drag&&level==='cabinet'&&hit(p)?.type==='device'){canvas.style.cursor='move';return}
 if(BoardUI.active()&&view==='plan'){
   if(drag?.type==='panel')return BoardUI.move2D(drag,p,e);
   const b=BoardUI.hitAt(p,false);
   canvas.style.cursor=b?.type==='opening'?'pointer':b?.type==='boardHandle'?(b.key==='w'?'ew-resize':'ns-resize'):b?'move':zoom>1?'grab':'default';
   return;
 }
 if(drag?.type==='size')return CabinetSize.move(drag,p);
 const edge=!drag&&CabinetSize.edgeAt(p,e);
 if(edge){canvas.style.cursor=edge.key==='w'?'ew-resize':'ns-resize';return}
 if(!drag){let s=segment(p);canvas.style.cursor=s?s.axis==='x'?'ew-resize':'ns-resize':mode?'crosshair':hit(p)?'pointer':zoom>1?'grab':'default';return}if(drag.boxes){movePlan(drag,p);draw();return}if(drag.type==='single'){slideSingle(drag,((p.x-drag.x)*drag.axis[0]+(p.y-drag.y)*drag.axis[1])/drag.frame.s);draw();return}if(drag.type==='segment'){let s=drag.s;let r=clamp(((s.axis==='x'?p.x:p.y)-s.start)/s.pixels,.08,.92);drag.moved=Math.abs(drag.startRatio-r)>.003;s.model.ratio=drag.moved?r:drag.startRatio;draw()}if(drag.type==='cabinet'){const l=activeElevation(F()),start=l.items.find(a=>a.i===drag.start),center=start.x+start.c.w/2+(p.x-drag.x)/transform.s;let target=start;for(const item of l.items.filter(a=>a.row===start.row)){if(center<start.x+start.c.w/2&&item.x+item.c.w/2>=center&&item.x<target.x)target=item;if(center>start.x+start.c.w/2&&item.x+item.c.w/2<=center&&item.x>target.x)target=item}drag.target=target.i;drag.moved=target.i!==drag.start;draw()}});
function stopDrag(){if(drag?.type==='size')return CabinetSize.stop(drag);
 if(drag?.type==='panel'&&BoardMode.active()&&drag.moved){
   const error=BoardMode.save()?CabinetSize.contentsError(C()):'Nie można przesunąć tej płyty.';
   if(error){restore(drag.before);notify(error);return}
 }
 if(drag?.boxes||drag?.type==='single'){const d=drag;drag=null;
 if(d.boxes)endRoomDrag(d);else endSingle(d);return}if(drag){if(drag.type==='panel'&&drag.blocked)notify(BoardOpenings.blocked);const moved=drag.moved;if(moved&&drag.type==='cabinet')moveCabinetTo(drag.target);if(moved){record(drag.before)}drag=null;render();if(moved)saveDraft()}}
canvas.addEventListener('pointerup',e=>{if(ViewTools.pointer('up',e))return;if(drag?.iso&&e.pointerId!==drag.pointer)return;endGesture(e);stopDrag()});
canvas.addEventListener('pointercancel',e=>{if(ViewTools.pointer('cancel',e))return;endGesture(e);if(drag){const before=drag.before;drag=null;restore(before)}});doublePick(canvas,e=>{
 if(ViewTools.measuring())return;
 const direct=hit(point(e));
 if(direct?.type==='device'&&level==='cabinet')return ApplianceUI.edit(direct.id);
 if(direct?.deviceId&&level==='cabinet')return ApplianceUI.edit(direct.deviceId);
 if(view==='iso'){
   const h=hit(point(e));
   if(h?.panelId)toggleModelEdge(h,h.face);
   return;
 }
 if(BoardUI.active()){
   const h=BoardUI.hitAt(point(e),false);
   if(h?.type==='opening'){
     if(BoardMode.active()){
       BoardOpenings.select(h.id);
       return BoardMode.fieldTool(getNode(h.id)?.kind==='drawers'?'drawers':'front');
     }
     const n=BoardOpenings.node(C(),h.id);
     if(n)BoardOpenings.tool(n.frontConfig?'front':'drawers');
   }else if(h&&!BoardUI.toggleAt(h.id,point(e)))BoardUI.tool('edit');
   return;
 }
 const pt=point(e),h=hit(pt);
 if(level==='cabinet'&&!CornerUI.has(C())&&h?.type!=='front'){
   const item=lastScene?.groups[0]?.items[0],{x,y,s}=transform;
   const u=(pt.x-x)/s,z=C().h-(pt.y-y)/s;
   const panel=item?.boards.filter(p=>u>=p.x&&u<=p.x+p.w&&z>=p.z&&z<=p.z+p.h).sort((a,b)=>a.y-b.y)[0];
   if(panel&&toggleModelEdge({...item.part,panelId:panel.id},4))return;
 }
 if(h?.type==='module'){fi=h.fi;ci=h.extra?ci:h.i;extraSelected=h.extra?h.i:null;if(!h.extra)enterCabinet();else if(!roomSide)act('editFurniture')}else if(h?.type==='furniture'){fi=h.i;ci=0;navigate('furniture')}else if(h?.type==='cabinet'){ci=h.i;extraSelected=null;enterCabinet()}else if(h?.type==='front'){selected=h.id;selectionType='front';frontEditor()}else if(h?.type==='cell'){selected=h.id;selectionType='cell';if(getNode(selected)?.kind==='drawers')drawerEditor();else act('editCell')}});
canvas.addEventListener('wheel',e=>{if(!drag&&view==='plan'){e.preventDefault();moveFrame(zoom+(e.deltaY>0?-.1:.1),point(e))}},{passive:false});
function activeCabs(){return level==='room'?project.furniture.flatMap(f=>f.cabinets):level==='furniture'?F()?.cabinets||[]:C()?[C()]:[]}
function cabNumber(c){
 const f=project.furniture.find(f=>f.cabinets.includes(c));
 return f.cabinets.indexOf(c)+1;
}
function cabCode(c){
 const i=project.furniture.findIndex(f=>f.cabinets.includes(c));
 return (project.furniture.length>1?'M'+(i+1)+' · ':'')+'K'+cabNumber(c);
}
function sharedParts(){return PanelModel.list().shared}
function parts(){return PanelModel.list().local}
function equipmentProblems(c){
 const errors=frontGroups(c).flatMap(({l})=>l.problems);const err=CabinetUI.kitError(c,cabBoard(c),project.gap);if(err)errors.push(err);
 visitEquipment(c,n=>{
   if(n.kind!=='drawers')return;
   const l=drawerGeometry(c,n);
   errors.push(...(l?.problems??['Brak miejsca na szuflady.']));
   if(frontAncestors(c,n.id).some(x=>FrontUI.config(x))&&DrawerUI.config(n).fit!=='internal')
     errors.push('Za drzwiami wybierz szuflady wewnętrzne.');
 });
 return [...new Set(errors)];
}
function documentProblems(rows=PanelModel.list().all){
 const errors=rows.flatMap(r=>r.sheet.issues.map(issue=>r.name+' · '+issue));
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
 const rows=PanelModel.list().all;
 if(documentProblems(rows).length)return null;
 const quote=x=>'"'+String(x).replaceAll('"','""')+'"';
 return [['Element','Wymiar A','Wymiar B','Ilość','Materiał','Słoje','Obrzeże mm/szt.','Status','Grubość [mm]','Oklejone krawędzie','Otwory [mm]','Frezowania [mm]','ID formatki','Obrys XY [mm]','Długość cięcia [mm]'],
   ...rows.map(p=>[p.name,docMM(p.w),docMM(p.h),p.n,p.material,p.grain??'—',p.band??'—','DEMO – bez danych do produkcji',
     docMM(p.t),p.sheet.edgeDetails.filter(e=>e.on).map(e=>e.name).join(', '),
     JSON.stringify([...p.sheet.holes,...p.sheet.autoHoles]),JSON.stringify([...p.sheet.milling,...p.sheet.autoMilling]),p.sheet.uid,
     p.sheet.points?JSON.stringify(p.sheet.points.map(([x,y])=>[x-p.sheet.x,y-p.sheet.y])):'',docMM(p.cutLength)])]
   .map(row=>row.map(quote).join(';')).join('\r\n');
}
function hardware(){let arr=[];if(level!=='cabinet')for(const f of level==='room'?project.furniture:[F()])for(const a of furnitureLayout(f).items.filter(a=>a.c.type==='filler'))arr.push(['Blenda','Listwa montażowa lub kątowniki od tyłu','Do dopasowania']);for(let c of activeCabs()){
 if(BoardUI.has(c))arr.push([cabCode(c),(Surfaces.piece(c)?.name||'Mebel własny')+' · mocowania płyt','Dobierz samodzielnie']);
 if(c.cabinetConfig?.purpose==='hood')arr.push([cabCode(c),'Zawiasy do frontów okapu','Do doboru · frontów '+kitFaces(c).length]);
 if(hasBaskets(c))arr.push([cabCode(c),c.cabinetConfig.baskets==='swing'?'Nerka':'Kosze wysuwane','1 zestaw do doboru']);
 if(CornerUI.has(c)){
   const m=cornerModel(c);if(m.error)continue;
   arr.push([cabCode(c),m.diag?'Zawiasy do frontu skośnego':'Zawiasy główne · szkic GTV HCKT 165°','Do doboru']);
   if(m.fold)arr.push([cabCode(c),'Połączenie narożne · GTV ZP-KT135H2BE','Szkic · sprawdź układ i mocowania']);
   if(m.k.carousel)arr.push([cabCode(c),'Karuzela ¾','1 zestaw do doboru']);
   arr.push([cabCode(c),c.cabinetConfig.location==='wall'?'Zawieszki':'Nóżki','Do doboru']);continue;
 }
 const g=CabinetUI.resolveConstruction(c,project.board);if(g.kit){
 for(const item of g.kit)arr.push([cabCode(c),[item.label,item.sku].filter(Boolean).join(' · '),item.count+' szt.']);
 arr.push([cabCode(c),'Wkręty do nóżek · rodzaj i długość do ustalenia','Sprawdź płytkę']);
 continue;
 }
 for(const [type,label] of [['confirmat','Konfirmat 7 × 50'],['dowel','Kołek klejony Ø8 × 30 (nominalnie)'],['pin','Podpórka Ø5 (typ do ustalenia)'],['back','Wkręt HDF 3 × 16']]){const n=g.mounts.filter(m=>m.type===type).length;if(n)arr.push(['Konstrukcja',label,n+' szt.'])}for(const [type,label] of [['foot','Nóżki – rozmieszczenie próbne'],['hanger','Zawieszki – strefy do doboru']]){const n=g.supportSites.filter(m=>m.type===type).length;if(n)arr.push(['Podparcie',label,n+' miejsc'])}for(const {cfg,l} of frontGroups(c))arr.push(...FrontUI.hardwareRows(cfg,l).map(r=>l.problems.length?[r[0],r[1],'Do poprawy']:r));visitEquipment(c,n=>{if(n.axis)return;if(n.kind==='drawers'){const l=drawerGeometry(c,n);arr.push(...DrawerUI.hardwareRows(DrawerUI.config(n),l).map((r,i)=>l?.rows[i].build.ok&&l.ok?r:[r[0],r[1],'Do poprawy']))}if(n.kind==='rail')arr.push(['Drążek','Drążek + wsporniki','1 zest.'])})}return arr}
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
 if(BoardUI.has(c))return BoardUI.assembly(c);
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
 const {all:r,shared}=PanelModel.list(),problems=documentProblems(r);
 const summary=problems.length?'<div class="mount-status mount-alert" role="alert"><strong>Popraw projekt przed eksportem</strong><ul>'+problems.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul></div>':'';
 const h=hardware(),area=r.reduce((a,b)=>a+b.w*b.h*b.n/1e6,0),edge=r.reduce((a,b)=>a+(b.band??0)*b.n/1000,0),cut=r.reduce((a,b)=>a+(b.cutLength??2*(b.w+b.h))*b.n/1000,0);let body='';if(view==='parts')body='<table><thead><tr><th>Element</th><th>A × B × grubość [mm]</th><th>Materiał</th><th>Słoje</th><th>Obrzeże mm/szt.</th><th>Ilość</th></tr></thead><tbody>'+r.map((p,i)=>'<tr><td>'+(p.sheet.editable?'<button class="sheet-link" data-sheet="'+i+'">'+esc(p.name)+'</button>':esc(p.name))+'</td><td>'+[p.w,p.h,p.t].map(docMM).join(' × ')+'</td><td>'+esc(p.material)+'</td><td>'+(p.grain??'—')+'</td><td>'+(p.band??'—')+'</td><td>'+p.n+'</td></tr>').join('')+'</tbody></table><button class="primary" data-doc="csv" '+(problems.length?'disabled':'')+'>Pobierz demonstracyjne CSV</button>';if(view==='hardware')body=GtvCad.panel()+'<table><thead><tr><th>Element</th><th>Rodzina / system</th><th>Ilość</th></tr></thead><tbody>'+h.map(a=>'<tr>'+a.map(x=>'<td>'+esc(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table>'+(h.length?'':'<p>Dodaj front, szufladę lub drążek w edytorze.</p>');if(view==='assembly'){
 const card=sampleCard();
 body=mountingDoc()+fillerInstructions()+panelOperationsDoc(r)+(card?'<details class="review-wrap"><summary>Formatki, druk i CSV</summary>'+sampleReview(card)+'</details>':'')+(shared.length?'<h3>Elementy wspólne mebla</h3><p>Sprawdź oddzielnie mocowania i podparcie.</p>'+shared.map(p=>'<p>'+esc(p.name)+' · '+docMM(p.w)+' × '+docMM(p.h)+' mm</p>').join(''):'');}if(view==='cost')body='<table><tr><td>Płyty ('+area.toFixed(2)+' m² × 70 zł)</td><td>'+(area*70).toFixed(2)+' zł</td></tr><tr><td>Obrzeża według formatek ('+edge.toFixed(1)+' mb × 8 zł)</td><td>'+(edge*8).toFixed(2)+' zł</td></tr><tr><td>Cięcie (przykładowo 4 zł/mb)</td><td>'+(cut*4).toFixed(2)+' zł</td></tr><tr><td>Okucia</td><td>Nie wyceniono</td></tr></table><div class="cost">'+(area*70+edge*8+cut*4).toFixed(2)+' zł</div><p>Szacunkowo, bez okuć i robocizny. Stawki przykładowe.</p>';$('#doc').innerHTML='<article class="doc-inner"><h1>'+docTitles[view]+'</h1><p>'+esc(project.name)+' · '+t(labels[level])+' · '+activeCabs().length+' korpus(y)</p>'+(view==='assembly'?'<p class="subtle">Dane demonstracyjne · sprawdź na odpadzie.</p>':'<div class="notice">Dane demonstracyjne. Nie używać do zamawiania materiałów, wiercenia ani produkcji. Plecy we frezie/częściowe i obróbka AGD wymagają osobnej weryfikacji; wymiary wspólnych części są poglądowe. Lista nie obejmuje skrzynek szuflad, wycięć ani kompletnego osprzętu.</div>')+summary+body+'</article>'}
GtvCad.bind();
$('#doc').onclick=e=>{
 if(e.target.dataset.sheet!==undefined){
   const row=PanelModel.list().all[Number(e.target.dataset.sheet)];
   if(row)panelEditor(row.sheet);
   return;
 }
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
CabinetSize.init();
if(repairLegacyWallOffsets())saveDraft();
render();resize();
if(freshGtvDemo)PreviewMotion.toggle(gasDemo?'front':'drawer',C().tree.id,0);

