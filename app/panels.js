'use strict';
// A panel is a resolved physical part, in millimetres. The project keeps the
// parametric recipe and sparse edits, never a second copy of the scene.
const PanelModel=(()=>{
 const size={x:'w',y:'d',z:'h'};
 const cutKeys=p=>({x:['z','y'],y:['x','z'],z:['x','y']})[p.axis];
 const cut=p=>cutKeys(p).map(k=>p[size[k]]);
 // BoxGeometry face order. A1/A2 run along A, B1/B2 along B.
 const edgeFaces={x:[4,5,2,3],y:[2,3,1,0],z:[4,5,1,0]};
 const manualRoles={'Bok lewy':'side','Bok prawy':'side','Góra':'top','Dno':'bottom','Półka':'shelf',
   'Przegroda':'divider','Plecy':'back','Front':'front','Blenda':'filler','Blat':'worktop','Cokół':'plinth'};
 const manualRole=name=>Object.hasOwn(manualRoles,name)?manualRoles[name]:'panel';
 const validRole=role=>role===undefined||role==='panel'||Object.values(manualRoles).includes(role);
 const faceNames=['Prawa','Lewa','Góra','Dół','Przód','Tył'];
 const faces=['X+','X-','Z+','Z-','Y-','Y+'];
 const round=n=>Math.round(n*1e6)/1e6;
 const owners=new WeakMap();
 const same=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
 function finish(p){
   const lengths=cut(p),side=p.axis==='x';
   const positions=side?['left','right','top','bottom']:['top','bottom','left','right'];
   const edges=edgeFaces[p.axis].map((face,i)=>({
     face,name:faceNames[face],pos:positions[i],on:p.edges[i],length:lengths[i<2?0:1]
   }));
   return {edges,vertical:side===(p.grain==='A'),width:lengths[side?1:0],height:lengths[side?0:1]};
 }
 // A hole uses the outside view of its named face, just like mountingPlan.
 // Diameter and depth are explicit. A mounting axis alone is never a hole.
 // A stepped bore has one centre and a wider, shallower recess.
 function boreConflict(a,b){
   if(a.face!==b.face)return false;
   const distance=Math.hypot(a.u-b.u,a.v-b.v);
   if(distance>=(a.diameter+b.diameter)/2)return false;
   return distance!==0||(a.diameter-b.diameter)*(a.depth-b.depth)>=0;
 }
 function boreProblem(holes,automatic=[]){
   for(let i=0;i<holes.length;i++){
     const a=holes[i];
     if(automatic.some(b=>boreConflict(a,b)))return 'Otwór nachodzi na wiercenie okucia. Sprawdź stronę i współrzędne.';
     for(let j=0;j<i;j++)if(boreConflict(a,holes[j]))
       return 'Otwory na tej samej stronie nachodzą na siebie. Przy pogłębieniu zachowaj wspólną oś i mniejszą głębokość większego otworu.';
   }
   return '';
 }
 function validOperations(p){
   const valid=(list,keys)=>list===undefined||Array.isArray(list)&&list.length<=1000&&list.every(o=>
     o&&faces.includes(o.face)&&Object.keys(o).every(k=>k==='face'||keys.includes(k))&&
     keys.every(k=>Number.isFinite(o[k])&&o[k]<=100000&&(k==='u'||k==='v'?o[k]>=0:o[k]>0)));
   return valid(p.holes,['u','v','diameter','depth'])&&valid(p.milling,['u','v','width','height','depth']);
 }
 function validOptions(c){
   if(c.panelOptions===undefined)return true;
   const opts=c.panelOptions;
   return !c.reference&&Array.isArray(opts)&&opts.length<=4000&&opts.every(o=>
     o&&typeof o.key==='string'&&o.key.length<1024&&/^(shell|interior|front|drawer|kit|corner|extra|shared|legacy)\/.+/.test(o.key)&&
     Object.keys(o).every(k=>['key','grain','material','edges','holes','milling'].includes(k))&&
     (o.grain===undefined||['A','B'].includes(o.grain))&&
     (o.material===undefined||typeof o.material==='string'&&Object.hasOwn(palette,o.material))&&
     (o.edges===undefined||Array.isArray(o.edges)&&o.edges.length>=4&&o.edges.length<=64&&o.edges.every(v=>typeof v==='boolean'))&&
     validOperations(o))&&new Set(opts.map(o=>o.key)).size===opts.length;
 }
 function fits(p,o){
   const axis='XYZ'.indexOf(o.face[0]),dims=[p.w,p.d,p.h],span=dims.filter((_,i)=>i!==axis);
   const r=(o.diameter||0)/2;
   if(o.depth>dims[axis]||o.u<r||o.v<r||o.u+(r||o.width)>span[0]||o.v+(r||o.height)>span[1])return false;
   if(!p.points)return true;
   // For shaped blanks accept face drilling only inside the actual contour.
   if(axis!==2||!r)return false;
   const x=p.x+(o.face==='Z+'?o.u:p.w-o.u),y=p.y+o.v;
   let inside=false;
   for(let i=0;i<p.points.length;i++){
     const [a,b]=p.points[i],[c,d]=p.points[(i+1)%p.points.length],dx=c-a,dy=d-b;
     if((b>y)!==(d>y)&&x<a+dx*(y-b)/dy)inside=!inside;
     const t=clamp(((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy||1),0,1);
     if(Math.hypot(x-a-dx*t,y-b-dy*t)<r)return false;
   }
   return inside;
 }
 function notchPoints(p){
   const {x,y,w,d,notch:n}=p,l=x+(w-n)/2,r=l+n,b=y+d;
   return [[x,y],[x+w,y],[x+w,b],[r,b],[r,b-n],[l,b-n],[l,b],[x,b]];
 }
 function perimeter(p){
   if(!p.points)return finish(p).edges;
   return p.points.map(([x,y],i)=>{
     const [a,b]=p.points[(i+1)%p.points.length];
     return {face:i,name:'Krawędź '+(i+1),on:p.edges[i],length:Math.hypot(a-x,b-y)};
   });
 }
 function create(f,owner,key,role,source,axis,base){
   const manual=source.kind==='manual',custom=manual?source:owner.panelOptions?.find(o=>o.key===key);
   const p={...source,axis,role,key,id:source.id??owner.id+'/'+key};
   p.uid=JSON.stringify([f.id??project.furniture.indexOf(f),owner.id,key]);
   p.thickness=p[size[axis]];
   p.cut=source.cut||cut(p);
   p.baseMaterial=base.material;
   p.material=custom?.material??base.material;
   p.color=Object.hasOwn(palette,p.material)?palette[p.material]:base.color||source.color||'#cfb58f';
   p.grain=custom?.grain??base.grain??'A';
   p.vertical=(axis==='x'||base.aVertical===true)===(p.grain==='A');
   p.angle=source.angle||0;
   if(p.notch)p.points=notchPoints(p);
   const defaults=p.points?p.points.map((_,i)=>!base.raw.includes(i)):edgeFaces[axis].map(i=>!base.raw.includes(i));
   p.edges=custom?.edges?.length===defaults.length?[...custom.edges]:defaults;
   p.edgeDetails=perimeter(p);
   p.raw=p.edgeDetails.filter(e=>!e.on).map(e=>e.face);
   p.band=round(p.edgeDetails.reduce((n,e)=>n+(e.on?e.length:0),0));
   p.cutLength=p.edgeDetails.reduce((n,e)=>n+e.length,0);
   p.markRaw=!base.unspecified||!!custom?.edges;
   p.shape=p.points?'contour':'rectangle';
   p.holes=custom?.holes||[];
   p.autoHoles=[];p.autoMilling=[];p.axes=[];
   p.milling=custom?.milling||[];
   p.mounts=base.mounts||[];
   p.connections=base.connections||[];
   p.hardware=base.hardware||[];
   p.issues=[];
   p.edgesChanged=!!custom?.edges&&custom.edges.length!==defaults.length;
   if(p.edgesChanged)p.issues.push('Zmieniono obrys. Sprawdź obrzeża.');
   if([...p.holes,...p.milling].some(o=>!fits(p,o)))p.issues.push('Sprawdź położenie lub głębokość obróbki.');
   p.cutReady=base.cutReady!==false;
   p.editable=!owner.reference&&p.cutReady;
   const conflict=boreProblem(p.holes);
   if(conflict){p.issues.push(conflict);p.boreError=true;p.cutReady=false}
   p.code=base.code||'';
   if(source.displayName)p.name=source.displayName;
   p.label=base.label||p.name;
   p.shared=!!base.shared;
   owners.set(p,{owner,manual,base,defaults});
   return p;
 }
 // Generated panels can be resized at their source. Only changed properties
 // are saved relative to the owning cabinet/extra, independent of world pose.
 function set(p,change){
   const source=owners.get(p);
   if(!source||!p.editable)return false;
   const {owner,manual,base,defaults}=source;
   const manualList=owner.panels||owner.freePanels;
   const old=manual?manualList.find(q=>q.id===p.id):owner.panelOptions?.find(o=>o.key===p.key);
   const next={...old,...change,key:p.key};
   if(!validOperations(next)||boreProblem(next.holes||[],p.autoHoles)||change.edges&&(!Array.isArray(change.edges)||change.edges.length!==p.edges.length||
      !change.edges.every(v=>typeof v==='boolean')))return false;
   for(const k of ['holes','milling'])if(next[k]?.length===0)delete next[k];
   if(manual){
     if(!old)return false;
     delete next.key;
     if(!['A','B'].includes(next.grain)||!Object.hasOwn(palette,next.material))return false;
     manualList[manualList.indexOf(old)]=next;
     return true;
   }
   if(next.grain===base.grain)delete next.grain;
   if(next.material===base.material)delete next.material;
   // Simple shell and partition overrides use the existing V2 flips in both
   // the editor and the viewport. Never save a second set of edges for them.
   let flips;
   if(base.flips&&next.edges&&next.edges.length===defaults.length){
     const prev=owner.edgeFlips||[];
     flips=prev.filter(([id])=>id!==p.key);
     for(const [i,face] of edgeFaces[p.axis].entries()){
       const reversed=prev.some(([id,j])=>id===p.key&&j===face);
       if(reversed!==(next.edges[i]!==defaults[i]))flips.push([p.key,face]);
     }
     if(flips.length>4000)return false;
     delete next.edges;
   }else if(next.edges&&same(next.edges,defaults))delete next.edges;
   if(!validOptions({panelOptions:[next]}))return false;
   const rows=(owner.panelOptions||[]).filter(o=>o.key!==p.key);
   if(Object.keys(next).length>1)rows.push(next);
   if(rows.length>4000)return false;
   if(flips){
     if(flips.length)owner.edgeFlips=flips;else delete owner.edgeFlips;
   }
   if(rows.length)owner.panelOptions=rows;else delete owner.panelOptions;
   return true;
 }
 function toggle(p,face){
   if(!p?.editable||drag)return false;
   const i=p.edgeDetails.findIndex(e=>e.face===face);
   if(i<0)return false;
   if(p.kind==='manual'&&BoardUI.active()&&C()===owners.get(p).owner)BoardUI.select(p.id);
   return commit(()=>set(p,{edges:p.edges.map((v,j)=>j===i?!v:v)}));
 }
 const bodyOption=o=>/^(shell|interior|corner)\//.test(o.key);
 const allEdges=c=>!!c.allEdges&&!c.edgeFlips?.length&&!c.panelOptions?.some(o=>bodyOption(o)&&o.edges);
 function resetEdges(c){
   c.allEdges=!allEdges(c);
   delete c.edgeFlips;
   if(!c.panelOptions)return;
   for(const o of c.panelOptions)if(bodyOption(o))delete o.edges;
   c.panelOptions=c.panelOptions.filter(o=>Object.keys(o).length>1);
   if(!c.panelOptions.length)delete c.panelOptions;
 }

 // Joiners, hinge axes, etc. are references to the original calculation.
 // Reuse the index during a drag, when only the placement changes.
 const assemblyIndex=new WeakMap();
 function assembly(g){
   if(assemblyIndex.has(g))return assemblyIndex.get(g);
   const index=new Map(CabinetUI.mountingPlan(g).map(s=>[s.part.id,{
     code:s.code,connections:[],mounts:s.faces.flatMap(f=>f.points.map(q=>({...q,face:f.face})))
   }]));
   for(const joint of g.connections)for(const id of [joint.hostId,joint.targetId])
     index.get(id)?.connections.push(joint);
   assemblyIndex.set(g,index);return index;
 }
 function body(c,p,i){
   const key=p.id.slice(c.id.length+1),hdf=p.kind==='hdf';
   const thickness=p.axis==='y'?'z':p.axis||p.thicknessAxis||(hdf?'y':
     p.name.startsWith('Bok')?'x':p.name.startsWith('Plecy')||p.name==='Cokół'||p.name==='Maskownica okapu'?'y':
     p.name.startsWith('Pasek')&&c.cabinetConfig?.roof==='vertical'?'y':'z');
   const role=p.nodeId?(thickness==='z'?'shelf':'divider'):hdf?'back':
     ({left:'side',right:'side',bottom:'bottom',top:'top',back:'back','front-rail':'rail','rear-rail':'rail'})[key.split('/')[1]]||
     (p.name==='Cokół'?'plinth':p.name.startsWith('Półka')?'shelf':'panel');
   // Older files use shell/item-N for unnamed parts. Use a semantic key for
   // new overrides so a change in the leg count cannot reassign a plinth.
   const stable=key.startsWith('shell/item-')?'shell/'+role+'/'+(p.name==='Cokół'?'toe':p.name+'-'+i):key;
   return {key:p.boardKey||stable,role,thickness:p.thicknessAxis||thickness,hdf};
 }
 function legacy(c){
   const {w,h,d}=c,t=cabBoard(c);
   const add=(name,key,x,y,z,w,d,h,thicknessAxis)=>({id:c.id+'/legacy/'+key,name,x,y,z,w,d,h,thicknessAxis,kind:'panel',cut:cut({w,d,h,axis:thicknessAxis})});
   const list=[add('Bok lewy','left',0,0,0,t,d,h,'x'),add('Bok prawy','right',w-t,0,0,t,d,h,'x'),
     add('Dno','bottom',t,0,0,w-2*t,d,t,'z'),add('Góra','top',t,0,h-t,w-2*t,d,t,'z'),
     add('Plecy','back',t,d-t,t,w-2*t,t,h-2*t,'y')];
   if(c.plinth)list.push(add('Cokół','toe',0,0,-c.plinth,w,t,c.plinth,'y'));
   return list;
 }
 // The centre always refers to the closed blank in room coordinates. The
 // elevation and camera may use different local origins, never different data.
 function locate(p,f,full,frame,center){
   const x=center?.x??p.x+p.w/2,y=center?.y??p.y+p.d/2;
   const [u,v]=rotatePlan(f,...itemPoint(frame,x,y),full);
   p.placement={x:f.x+u,y:f.y+v,z:(frame.z||0)+p.z+p.h/2,
     rotation:((f.rotation+(frame.angle||0)+p.angle*180/Math.PI)%360+360)%360};
   return p;
 }
 function skipToe(a,layout){
   return layout.plinths.some(p=>(p.arm||0)===(a.arm||0)&&p.x<=a.x&&p.x+p.w>=a.x+a.c.w&&
     (p.shift||0)===(a.shift||0));
 }
 function shell(c,g){
   return g.shell.some(p=>!p.device)||BoardUI.has(c)||CabinetUI.config(c)?
     g.shell:BoardMode.resolve(c,legacy(c)).concat(g.shell);
 }
 function item(f,full,a,g,skipPlinth=false){
   const c=a.c,panels=[];
   const frame=full.items.find(q=>q.id===a.id)||a;
   const add=(...args)=>{
     const p=create(f,c,...args);
     const center=corner&&p.role==='front'?CornerUI.pose(corner,args[2],0):p.angle?p:null;
     panels.push(locate(p,f,full,frame,center));
     return p;
   };
   const source={geometry:g,f,full},corner=CornerUI.has(c)?cornerModel(c):null;
   const sheets=assembly(g),ordinals=new Map();
   const material=c.material,grain=c.rotateBody?'B':'A';
   const fronts={material:frontFinish(c),grain:c.grain==='horizontal'?'A':'B',raw:[]};
   const make=p=>{
     if(p.kind==='manual')return add('manual/'+p.id,p.role||manualRole(p.name),p,p.axis,{material:p.material,grain:p.grain,raw:p.raw});
     if(!['panel','hdf'].includes(p.kind))return p;
     const ordinal=ordinals.get(p.name)||0;ordinals.set(p.name,ordinal+1);
     const {key,role,thickness,hdf}=body(c,p,ordinal),sheet=sheets.get(p.id);
     const raw=p.notch?(c.allEdges?[]:[2,6,...(CabinetUI.edging(p,c).raw.includes(0)?[1,7]:[])]):
       hdf?edgeFaces.y:CabinetUI.edging(p,c)?.raw||[];
     return add(key,role,p,thickness,{...sheet,raw,unspecified:hdf,material:hdf?'HDF 3 mm':material,grain,
       aVertical:hdf&&p.cut?.[0]===p.h&&p.h!==p.w,cutReady:!!p.cut,
       flips:!hdf&&!p.notch&&p.id===c.id+'/'+key&&/^(shell|interior)\//.test(key)});
   };
   const nodes=new Map(),drawers=new Map();
   const free=(c.freePanels||[]).map(p=>make({...p,kind:'manual',raw:edgeFaces[p.axis].filter((face,i)=>!p.edges[i])}));
   if(corner){
     corner.pieces=corner.pieces.map((p,i)=>{
       if(!p.cut)return p;
       const axis=p.points?'z':p.w===cabBoard(c)?'x':'y',toe=p.kind==='toe';
       const key=toe?'toe/'+(p.angle?'diag':axis):p.name.split(' · ')[0];
       const changed=BoardMode.apply(c,p,'corner/'+key,axis);
       if(!changed)return null;
       return add('corner/'+key,toe?'plinth':p.points?(i===0?'bottom':i===1?'top':'shelf'):
         p.name.startsWith('Plecy')?'back':'side',changed,axis,{material,grain,raw:p.raw||[],aVertical:p.kind==='wall'});
     }).filter(Boolean).concat(free);
     corner.faces=corner.faces.map((p,i)=>add('kit/'+c.cabinetConfig.purpose+'/'+i,'front',p,'y',fronts));
     return {panels,geometry:g,corner,boards:corner.pieces.filter(p=>p.uid),faces:[],kit:corner.faces,nodes,drawers};
   }
   const boards=[...shell(c,g),...g.interior].filter(p=>!skipPlinth||p.name!=='Cokół').map(make).concat(free);
   if(c.filler>0&&!BoardUI.has(c)){
     const q={name:'Blenda',x:c.w,y:0,z:0,w:c.filler,d:cabBoard(c),h:c.h,kind:'panel'};
     boards.push(add('legacy/filler','filler',q,'y',fronts));
   }
   const kit=kitFaces(c).map((p,i)=>add('kit/'+c.cabinetConfig.purpose+'/'+i,'front',p,'y',fronts));
   visitEquipment(c,n=>{
     nodes.set(n.id,n);
     if(n.axis||n.kind!=='drawers')return;
     const cell=drawerContext(c,n.id,source),cfg=DrawerUI.config(n);
     if(!cell)return;
     const l=DrawerUI.layout(cfg,cell);
     for(const d of l.rows){
       const plan=d.build,prefix='drawer/'+n.id+'/'+d.index;
       const name='Front szuflady '+(d.index+1)+(cfg.fit==='internal'?' (wewnętrzny)':'');
       // Moving another cabinet must not erase a panel or its edits. Export checks clearance separately.
       const cutReady=l.ok&&plan.boards.length>0;
       if(plan.profile)d.profile=plan.profile;
       else d.sheet=add(prefix,'drawerFront',{name,...plan.front},'y',{...fronts,cutReady,
         hardware:[{type:'drawer',brand:d.row.brand,system:d.row.system,variant:d.row.variant,nl:plan.nl}]});
       d.sheets=plan.boards.map(q=>add(prefix+'/'+q.role,q.role,q,q.axis,
         {material,grain:q.axis==='x'?'B':'A',raw:[],cutReady}));
       if(cutReady&&plan.mountable)FittingPlan.drawer(d,cell,boards);
     }
     drawers.set(n.id,{cell,cfg,rows:l.rows});
   });
   const faces=frontGroups(c,source);
   for(const {n,cfg,l} of faces)for(const d of l.panels){
     const t=cabBoard(c),plan=l.plans[d.index];
     const part={name:'Front drzwiczek',x:d.x,y:d.depth??(cfg.fit==='inset'?0:-t),z:c.h-d.y-d.h,w:d.w,d:t,h:d.h};
     const key='front/'+n.id+'/'+d.index+'/'+(d.panel??0);
     const mounts=(plan?.axes||[]).map(offset=>({role:'hinge',fromTop:offset,side:d.row.side,
       fromEdge:plan.bore?.cup??null,drilling:null}));
     d.sheet=add(key,'front',part,'y',{...fronts,cutReady:l.ok,mounts,
       hardware:[{type:cfg.type,brand:d.row.brand,system:d.row.system,code:plan?.kit?.code??plan?.code??plan?.preview}]});
   }
   for(const {cfg,l,cell} of faces)if(cfg.type==='swing'&&l.ok)
     for(const d of l.panels)FittingPlan.hinge(d,l.plans[d.index],cell,boards);
   for(const {cfg,l,cell} of faces)if(['lift','drop','fold','slide'].includes(cfg.type)&&l.ok)
     for(const d of l.panels)if(d.row.brand==='GTV')FittingPlan.flap(d,l.plans[d.index],cell,boards);
   return {panels,geometry:g,boards,corner,kit,faces,nodes,drawers};
 }
 function extra(f,a,full=furnitureLayout(f)){
   const q=extraPanel(a.c);
   if(!q)return {panels:[]};
   const owner=layoutConfig(f).extras.find(c=>c.id===a.id),filler=a.c.type==='filler';
   const panel=create(f,owner,'extra/'+a.c.type,filler?'filler':'front',{...q,y:-q.d},'y',
     {shared:true,material:'Do ustalenia',grain:'B',raw:[]});
   locate(panel,f,full,full.items.find(q=>q.id===a.id)||a);
   return {panel,panels:[panel]};
 }
 function shared(f,p,top,full=furnitureLayout(f)){
   // Anchor a run to its first contributing module, not its position in a list.
   const a=p.members.find(a=>!a.extra)||p.members[0];
   const owner=a.extra?layoutConfig(f).extras.find(e=>e.id===a.id):a.c;
   const name=p.contour?.name||(top?'Blat':'Cokół wspólny');
   const piece=p.contour||{name,x:0,y:0,z:0,w:p.w,d:p.d,h:p.h};
   const role=top?'worktop':'plinth',axis=top?'z':'y';
   const panel=create(f,owner,'shared/'+role,role,piece,axis,{shared:true,material:'Do ustalenia',grain:'A',
     color:'#b4a78e',unspecified:true,raw:p.contour?p.contour.points.map((_,i)=>i):edgeFaces[axis]});
   const frame=(top?full.worktops:full.plinths).find(t=>t.members[0].id===p.members[0].id)||p;
   return locate(panel,f,full,frame);
 }
 function row(p,prefix,number){
   const own=p.kind==='manual',extra=p.shared;
   const suffix=p.notch?' · wycięcie z tyłu na środku '+p.notch+' × '+p.notch:'';
   const code=p.code?p.code+' · ':own?number+'. ':'';
   const label=extra?p.name+' '+number+(p.role==='worktop'&&!p.points?' (obrys)':''):code+p.label+suffix;
   return {sheet:p,name:prefix+label,w:p.cut[0],h:p.cut[1],t:p.thickness,n:1,
     material:p.material+(own||extra||p.drawerBox?' · '+docMM(p.thickness)+' mm':''),
     grain:p.material==='Dąb naturalny'?p.grain:'—',band:p.band,cutLength:p.cutLength};
 }
 function list(scope=level){
   const local=[],sharedRows=[];
   for(const f of scope==='room'?project.furniture:[F()]){
     if(!f)continue;
     const layout=furnitureLayout(f),prefix='M'+(project.furniture.indexOf(f)+1)+' · ';
     for(const c of scope==='cabinet'?[C()]:f.cabinets){
       if(!c)continue;
       const a=layout.items.find(a=>a.c===c),g=CabinetUI.resolveConstruction(c,project.board);
       const result=item(f,layout,a||{c},g,scope!=='cabinet'&&a&&skipToe(a,layout));
       const name=cabCode(c)+' · ';
       for(const [i,p] of result.panels.entries())if(p.cutReady||p.boreError)local.push(row(p,name,i+1));
     }
     if(scope==='cabinet')continue;
     for(const run of [layout.worktops,layout.plinths])for(const [i,p] of run.entries())
       sharedRows.push(row(shared(f,p,run===layout.worktops,layout),prefix,i+1));
     let i=0;
     for(const a of layout.items)if(a.extra){
       const {panel}=extra(f,a,layout);
       if(panel)sharedRows.push(row(panel,prefix,++i));
     }
   }
   return {local,shared:sharedRows,all:[...local,...sharedRows]};
 }
 return {body,shell,cutKeys,cut,edgeFaces,faceNames,faces,finish,manualRole,validRole,boreProblem,boreConflict,validOperations,validOptions,fits,item,skipToe,
   extra,shared,list,set,toggle,resetEdges,allEdges};
})();
