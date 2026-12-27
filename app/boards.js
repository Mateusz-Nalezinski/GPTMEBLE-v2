'use strict';
// Manual furniture is a V2 cabinet with an explicit array of rectangular solids.
// Coordinates in mm are measured from the left, front and bottom of the work area.
const BoardUI=(()=>{
 const axes=['x','z','y'],size={x:'w',y:'d',z:'h'},caption={w:'Szerokość',h:'Wysokość',d:'Głębokość'},
   from={x:'Od lewej',y:'Od przodu',z:'Od dołu'},typeName={x:'Pionowa',z:'Pozioma',y:'Czołowa'},
   types={left:'Bok lewy',right:'Bok prawy',bottom:'Dno',top:'Góra',shelf:'Półka',divider:'Przegroda',back:'Plecy',face:'Front',free:'Inna płyta'},
   views={front:['x','z','Przód'],side:['y','z','Bok'],top:['x','y','Z góry']};
 const has=c=>Array.isArray(c?.panels);
 const active=()=>level==='cabinet'&&has(C());
 const current=()=>active()&&selectionType==='panel'?C().panels.find(p=>p.id===selected):null;
 const epsilon=.000001,round=n=>Math.round(n*1e6)/1e6,end=(p,k)=>p[k]+p[size[k]];
 const inside=(c,p)=>axes.every(k=>p[k]>=0&&p[size[k]]>0&&end(p,k)<=c[size[k]]+epsilon);
 const overlap=(a,b,keys=axes)=>keys.every(k=>end(a,k)>b[k]+epsilon&&end(b,k)>a[k]+epsilon);
 const cutKeys=p=>({x:['z','y'],y:['x','z'],z:['x','y']})[p.axis];
 const cut=p=>cutKeys(p).map(k=>p[size[k]]);
 // The panel is laid flat. Sides follow the side projection, shelves the top
 // projection and faces the front projection. A1,A2 run along A, B1,B2 along B.
 const edgeFaces={x:[4,5,2,3],y:[2,3,1,0],z:[4,5,1,0]};
 const faceNames=['Prawa','Lewa','Góra','Dół','Przód','Tył'];
 function finish(p){
   const lengths=cut(p),side=p.axis==='x';
   const positions=side?['left','right','top','bottom']:['top','bottom','left','right'];
   const edges=edgeFaces[p.axis].map((face,i)=>({
     face,name:faceNames[face],pos:positions[i],on:p.edges[i],length:lengths[i<2?0:1]
   }));
   return {edges,vertical:side===(p.grain==='A'),width:lengths[side?1:0],height:lengths[side?0:1]};
 }
 const partSize=p=>[p.w,p.h,p.d].map(docMM).join(' × ')+' mm';
 const allowed=new Set(['id','name','axis','x','y','z','w','d','h','material','grain','edges']);
 function valid(c,settings=project){
   if(!Object.hasOwn(c,'panels'))return !Object.hasOwn(c,'fittings');
   if(!has(c)||c.panels.length>250||c.cabinetConfig||c.reference||c.tree?.kind!=='empty'||c.tree.axis||c.tree.front||c.tree.frontConfig||c.tree.drawerConfig||c.tree.shelfConfig||c.filler||
      typeof c.material!=='string'||!Object.hasOwn(palette,c.material))return false;
   const ids=new Set([c.tree.id]);
   for(const p of c.panels){
     if(!p||Object.keys(p).some(k=>!allowed.has(k))||typeof p.id!=='string'||!p.id||p.id.startsWith('field:')||p.id.length>80||ids.has(p.id)||
       typeof p.name!=='string'||!p.name.trim()||p.name.length>80||!axes.includes(p.axis)||
       !['A','B'].includes(p.grain)||typeof p.material!=='string'||!Object.hasOwn(palette,p.material)||
       !Array.isArray(p.edges)||p.edges.length!==4||!p.edges.every(v=>typeof v==='boolean')||
       !axes.every(k=>Number.isFinite(p[k])&&Number.isFinite(p[size[k]])&&p[size[k]]>=1)||!inside(c,p))return false;
     ids.add(p.id);
   }
   return !c.panels.some((a,i)=>c.panels.some((b,j)=>j<i&&overlap(a,b)))&&BoardOpenings.compatible(c,settings);
 }
 function geometry(c){
   return {version:1,policy:'manual',shell:c.panels.map(p=>{
       const {edges,vertical}=finish(p);
       return {...p,kind:'manual',cut:cut(p),color:palette[p.material],vertical,raw:edges.filter(e=>!e.on).map(e=>e.face)};
     }),
     openings:BoardOpenings.detect(c),interior:[],connections:[],mounts:[],supportSites:[],warnings:[],productionReady:false,
     collisionReport:{blocked:[],supportConflicts:[],clashes:[],unresolved:[]}};
 }
 function rows(c){
   return c.panels.map((p,i)=>{
     const [w,h]=cut(p);
     return {name:cabCode(c)+' · '+(i+1)+'. '+p.name,w,h,n:1,material:p.material+' · '+p[size[p.axis]]+' mm',
       grain:p.material==='Dąb naturalny'?p.grain:'—',band:round(finish(p).edges.reduce((n,e)=>n+(e.on?e.length:0),0))};
   });
 }
 function assembly(c){
   return '<section><h2>'+esc(cabCode(c))+' · Mebel własny</h2><p>Położenie płyt w mm względem obrysu. Połączenia i okucia wymagają osobnego doboru.</p>'+
     '<table><thead><tr><th>Płyta</th><th>Od lewej</th><th>Od przodu</th><th>Od dołu</th><th>Obrzeża</th></tr></thead><tbody>'+
     c.panels.map((p,i)=>'<tr><td>'+(i+1)+'. '+esc(p.name)+'</td><td>'+p.x+'</td><td>'+p.y+'</td><td>'+p.z+'</td><td>'+
       (finish(p).edges.filter(e=>e.on).map(e=>e.name).join(', ')||'Brak')+'</td></tr>').join('')+'</tbody></table></section>';
 }
 function issue(c,p){
   if(!axes.every(k=>Number.isFinite(p[k])&&Number.isFinite(p[size[k]])&&p[size[k]]>=1))return 'Wpisz poprawne wymiary płyty w mm.';
   if(!inside(c,p))return 'Płyta wychodzi poza obrys. Zmień wymiar lub położenie.';
   const other=c.panels.find(q=>q.id!==p.id&&overlap(p,q));
   if(other)return 'Tu jest już płyta „'+other.name+'”. Zmień wymiar lub położenie.';
   return '';
 }
 function select(id){
   selected=id||C().tree.id;selectionType=id?'panel':'cell';
 }
 function put(p,replace=false,others=C().panels){
   const c=C(),error=issue({...c,panels:others},p);
   if(error){notify(error);return false}
   if(!replace&&others.length>=250){notify('Mebel może zawierać do 250 płyt.');return false}
   const panels=replace?others.map(q=>q.id===p.id?p:q):[...others,p];
   if(!BoardOpenings.compatible({...c,panels})){notify(BoardOpenings.blocked);return false}
   dismiss();
   return commit(()=>{
     c.panels=panels;
     select(p.id);
   });
 }
 // Subtract occupied boxes. Each remaining box is a safe space for a single new panel.
 function spaces(c){
   let free=[{x:0,y:0,z:0,w:c.w,d:c.d,h:c.h}];
   for(const p of c.panels){
     const next=[];
     for(const b of free){
       if(!overlap(b,p)){next.push(b);continue}
       const rest={...b};
       for(const k of [p.axis,...axes.filter(a=>a!==p.axis)]){
         const key=size[k],hi=end(rest,k),start=Math.max(rest[k],p[k]),stop=Math.min(hi,end(p,k));
         if(start-rest[k]>=1)next.push({...rest,[key]:round(start-rest[k])});
         if(hi-stop>=1)next.push({...rest,[k]:round(stop),[key]:round(hi-stop)});
         rest[k]=start;rest[key]=stop-start;
       }
     }
     free=next;
   }
   return free.sort((a,b)=>b.w*b.h*b.d-a.w*a.h*a.d);
 }
 function make(name,axis,b,material){
   return {...b,id:uid(),name,axis,material,grain:'A',edges:[true,true,true,true]};
 }
 function propose(c,kind,board=project.board){
   const axis=['left','right','divider'].includes(kind)?'x':['face','back'].includes(kind)?'y':'z';
   const key=size[axis],thickness=kind==='back'?3:board;
   if(axis==='y'){
     const front=kind==='face',y=front?0:c.d-thickness;
     const p=make(types[kind],axis,{x:0,y,z:0,w:c.w,h:c.h,d:thickness},front?c.material:'Biały');
     const trimmed=[];
     for(const q of c.panels){
       if(!overlap(p,q)){trimmed.push(q);continue}
       if(q.axis==='y'||front&&q.y>epsilon||!front&&end(q,'y')<c.d-epsilon||q.d-thickness<1)return null;
       trimmed.push({...q,d:round(q.d-thickness),y:front?thickness:q.y});
     }
     return {p,others:trimmed,count:trimmed.filter((q,i)=>q!==c.panels[i]).length};
   }
   const b=spaces(c).find(s=>s[key]>=thickness);
   if(!b)return null;
   const spare=b[key]-thickness;
   const offset=['right','top'].includes(kind)?spare:['shelf','divider'].includes(kind)?spare/2:0;
   return {p:make(types[kind],axis,{...b,[axis]:round(b[axis]+offset),[key]:thickness},c.material)};
 }
 function divideField(kind){
   const op=BoardOpenings.current(),c=C(),t=project.board;
   if(!op||BoardOpenings.node(c,op.id))return;
   const vertical=kind==='divider';
   if((vertical?op.w:op.h)<t+2)return notify('Za mało miejsca na podział pola.');
   const b={x:op.x,y:0,z:op.z,w:op.w,d:op.depth,h:op.h};
   if(vertical){b.x=round(b.x+(b.w-t)/2);b.w=t}
   else{b.z=round(b.z+(b.h-t)/2);b.h=t}
   put(make(types[kind],vertical?'x':'z',b,c.material));
 }
 function add(kind){
   const c=C();
   if(kind==='free'){
     const b=spaces(c).find(b=>b.h>=project.board);
     return edit(make('Płyta','z',b?{...b,h:project.board}:{x:0,y:0,z:0,w:c.w,h:project.board,d:c.d},c.material),false);
   }
   const plan=propose(c,kind);
   if(!plan)return notify('Brak miejsca na ten element. Wybierz „Inna płyta” i ustaw jej wymiary.');
   const {p,others,count}=plan;
   if(count)return modal('Dodaj element · '+p.name,'<p>Aby zachować głębokość mebla, trzeba skrócić płyty o '+p.d+
     ' mm od '+(kind==='back'?'tyłu':'przodu')+'.</p><p>'+others.filter((q,i)=>q!==c.panels[i]).map(q=>esc(q.name)).join(', ')+
     '</p><div class="actions"><button data-choice="cancel">Anuluj</button><button class="primary" data-choice="ok">Skróć i dodaj</button></div>',
     v=>{if(v==='ok')return put(p,false,others)});
   return put(p,false,others);
 }
 function copy(p){
   const c=C(),q={...clone(p),id:uid(),name:(p.name.slice(0,74)+' kopia')};
   for(const axis of [p.axis,...axes.filter(a=>a!==p.axis)]){
     const k=size[axis],other=axes.filter(a=>a!==axis),peers=c.panels.filter(a=>overlap(p,a,other));
     // Mirror side panels. Otherwise centre the copy in the largest available gap.
     const candidates=[c[k]-end(p,axis)],gaps=[];
     let start=0;
     for(const a of peers.sort((a,b)=>a[axis]-b[axis])){
       if(a[axis]-start>=p[k])gaps.push([start,a[axis]-start]);
       start=Math.max(start,end(a,axis));
     }
     if(c[k]-start>=p[k])gaps.push([start,c[k]-start]);
     for(const [lo,span] of gaps.sort((a,b)=>b[1]-a[1]))candidates.push(lo+(span-p[k])/2);
     for(const at of candidates){
       const next={...q,[axis]:round(at)};
       if(!issue(c,next))return put(next);
     }
   }
   return notify('Brak wolnego miejsca na kopię. Powiększ obrys lub zmniejsz płytę.');
 }
 function frameUpdate(dimensions,name=F().name){
   const c=C(),next={...c,...dimensions};
   if(!axes.every(k=>Number.isFinite(next[size[k]])&&next[size[k]]>=1&&next[size[k]]<=20000)){
     notify('Podaj wymiary obrysu od 1 do 20 000 mm.');return false;
   }
   next.panels=c.panels.map(p=>({...p}));
   // Follow the moving boundary through touching layers (e.g. back and sides).
   // Thickness stays fixed. Only boards meeting that support change length.
   for(const k of axes){
     const key=size[k],delta=next[key]-c[key];
     if(!delta)continue;
     const rest=axes.filter(a=>a!==k),supports=[];
     const sorted=c.panels.map((p,i)=>({p,i})).sort((a,b)=>end(b.p,k)-end(a.p,k));
     for(const {p,i} of sorted){
       const q=next.panels[i],at=end(p,k);
       if(Math.abs(at-c[key])>epsilon&&!supports.some(a=>Math.abs(at-a[k])<=epsilon&&overlap(p,a,rest)))continue;
       if(p.axis===k){
         if(p[k]>0){q[k]=round(p[k]+delta);supports.push(p)}
       }else q[key]=round(p[key]+delta);
     }
   }
   if(!BoardOpenings.compatible(next)){notify(BoardOpenings.blocked);return false}
   if(!valid(next)){notify('Płyty nie mieszczą się po zmianie obrysu. Sprawdź ich położenie.');return false}
   return commit(()=>{Object.assign(c,next);F().name=c.name=name},{resize:true});
 }
 function dimensions(p){
   return axes.map(k=>number(size[k],caption[size[k]],p[size[k]],1)).join('');
 }
 function number(k,label,v,min=0){
   return '<label class="field">'+label+'<input type="number" step="any" inputmode="decimal" required name="'+k+'" min="'+min+'" max="20000" value="'+v+'"></label>';
 }
 const nameField=value=>'<label class="field wide">Nazwa<input name="name" maxlength="80" required value="'+esc(value)+'"></label>';
 const nameOf=(v,fallback)=>String(v.name||'').trim().slice(0,80)||fallback;
 function furniture(name,w,h,d){
   const c={...newCab(w,h,d),name,panels:[]};
   return {id:uid(),name,x:0,y:0,rotation:0,cabinets:[c]};
 }
 function emptyProject(name,room,w,d){
   return {version:2,name,board:18,gap:3,room:{...room,openings:[],w:Math.max(w,room.w),h:Math.max(d,room.h)},furniture:[]};
 }
 function example(){
   const f=furniture('Regał z płyt',900,1080,350),c=f.cabinets[0];
   const model=emptyProject(f.name,sample().room,c.w,c.d);
   for(const kind of ['back','left','right','bottom','top','shelf','shelf','divider']){
     const {p}=propose(c,kind,model.board);
     c.panels.push(p);
   }
   model.furniture.push(f);
   return model;
 }
 function setup(fresh,existing=false){
   const init=existing?C():{w:600,h:720,d:510};
   formModal(existing?'Obrys mebla':'Mebel własny',nameField(existing?F().name:'Mebel własny')+
     '<div class="wide board-fields"><strong>Obrys w mm</strong>'+dimensions(init)+'</div>'+
     '<small class="wide">'+(existing?'Płyty przy prawej, górnej lub tylnej granicy podążą za nią.':'Zaczniesz od pustego obrysu. Każdą płytę dodasz osobno.')+'</small>',v=>{
       const {w,h,d}=v,name=nameOf(v,'Mebel własny');
       if(existing)return frameUpdate({w,h,d},name);
       const room=fresh?sample().room:project.room;
       if(![w,h,d].every(n=>Number.isFinite(n)&&n>=1&&n<=20000)||w>room.w&&!fresh||d>room.h&&!fresh){
         notify('Sprawdź wymiary i dostępne miejsce w pomieszczeniu.');return false;
       }
       const f=furniture(name,w,h,d);
       if(!fresh){
         const boxes=project.furniture.flatMap(g=>{
           const l=furnitureLayout(g);return l.items.map(a=>roomBox(g,a,l));
         });
         const spots=(i,max)=>[0,max,...boxes.flatMap(b=>[b[i+2],b[i]-(i?d:w)])].filter(v=>v>=0&&v<=max);
         const xs=spots(0,room.w-w),ys=spots(1,room.h-d);
         const pos=ys.flatMap(y=>xs.map(x=>[x,y])).find(([x,y])=>!boxes.some(([a,b,u,v])=>x<u&&y<v&&x+w>a&&y+d>b));
         if(!pos){notify('Brak wolnego miejsca w pomieszczeniu.');return false}
         [f.x,f.y]=pos;
       }
       return commit(()=>{
         resetWorkspace();
         if(fresh)project=emptyProject(name,room,w,d);
         project.furniture.push(f);fi=project.furniture.length-1;ci=kitchenArm=0;
         extraSelected=null;level='cabinet';view='plan';projection='front';select(null);
       });
     });
 }
 function edit(p,replace=true){
   const options=(list,value)=>Object.entries(list).map(([k,label])=>'<option value="'+esc(k)+'" '+(k===value?'selected':'')+'>'+esc(label)+'</option>').join('');
   formModal(replace?'Edytuj płytę':'Dodaj płytę',nameField(p.name)+
     '<label class="field">Ułożenie<select name="axis">'+options(typeName,p.axis)+'</select></label>'+
     '<label class="field">Materiał<select name="material">'+options(Object.fromEntries(Object.keys(palette).map(k=>[k,k])),p.material)+'</select></label>'+
     '<div class="wide board-fields"><strong>Wymiary w mm</strong>'+dimensions(p)+
     '<strong>Położenie w mm</strong>'+axes.map(k=>number(k,from[k],p[k])).join('')+'</div>'+
     '<small id="boardCut" class="wide"></small>',v=>{
       const q={...p,name:nameOf(v,p.name)};
       for(const k of ['x','y','z','w','h','d','axis','material'])if(v[k]!=null)q[k]=v[k];
       return put(q,replace);
     });
   const body=$('#modalBody'),read=k=>body.querySelector('[name="'+k+'"]');
   let last=p.axis;
   function update(){
     const axis=read('axis').value||last;
     if(axis!==last){
       const a=read(size[axis]),b=read(size[last]);
       [a.value,b.value]=[b.value,a.value];last=axis;
     }
     const [a,b]=cutKeys({axis});
     $('#boardCut').textContent='A · '+caption[size[a]].toLowerCase()+'   /   B · '+caption[size[b]].toLowerCase()+'   /   Grubość · '+(read(size[axis]).value||p[size[axis]])+' mm';
   }
   body.oninput=update;update();
 }
 let projection='front';
 function changeProjection(key){
   if(Object.hasOwn(views,key))projection=key;
   return projection;
 }
 function art(key){
   const shape={
     left:'M4 13l10-6v26L4 39Z',right:'M33 13l10-6v26l-10 6Z',bottom:'M4 37l10-6h29l-10 6Z',
     top:'M4 13l10-6h29l-10 6Z',shelf:'M4 26l10-6h29l-10 6Z',divider:'M18 13l10-6v26l-10 6Z',
     back:'M14 7h29v26H14Z',face:'M4 13h29v26H4Z'
   }[key];
   return '<svg viewBox="0 0 48 46" class="cab-art" aria-hidden="true"><path stroke="#87aaa5" stroke-dasharray="2 3" d="M4 13h29v26H4ZM4 13l10-6h29v26l-10 6M33 13l10-6M14 7v26H43M4 39l10-6"/>'+
    (shape?'<path fill="#9adacb" stroke="#126c61" stroke-width="2" d="'+shape+'"/>':
      '<path class="oak" d="M5 31 16 24H43L32 31v4H5Z"/><path d="M5 31h27l11-7v4l-11 7M22 8v12m-6-6h12" stroke-width="2"/>')+'</svg>';
 }
 function finishPanel(p){
   const {edges,vertical,width,height}=finish(p),total=p.edges.filter(Boolean).length;
   const direction=vertical?'pionowo':'poziomo';
   const label='Obróć słoje o 90° · teraz '+direction;
   const buttons=edges.map(({pos,name,on,length},i)=>{
     const caption=name+' · '+docMM(length)+' mm';
     const title=caption+' · '+(on?'Usuń obrzeże':'Oklej');
     return '<button type="button" class="cut-edge '+pos+'" data-tool="board-edge-'+i+'" aria-pressed="'+on+'" aria-label="'+caption+'" title="'+title+'">'+
       '<span><b aria-hidden="true">'+(on?'✓':'+')+'</b>'+name+'</span></button>';
   }).join('');
   return '<div class="cut-finish" role="group" aria-label="Rzut formatki z góry">'+
     '<div class="cut-face" style="--ratio:'+width/height+';--finish:'+palette[p.material]+'">'+buttons+
       '<button type="button" class="cut-grain'+(vertical?' vertical':'')+(p.material==='Dąb naturalny'?' oak':'')+'" data-tool="board-grain" title="'+label+'" aria-label="'+label+'">'+
         '<span><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M3 16h26M10 9l-7 7 7 7M22 9l7 7-7 7"/></svg>Słoje</span>'+
       '</button>'+
     '</div>'+
     '<div class="cut-summary"><span>Oklejone '+total+'/4</span><button type="button" data-tool="board-band-all">'+
       (total===4?'Odznacz wszystkie':'Oklej wszystkie')+'</button></div>'+
     '</div>';
 }
 function setFinish(p,key){
   const focus=document.activeElement?.dataset?.tool===('board-'+key);
   commit(()=>{
     if(key==='grain')p.grain=p.grain==='A'?'B':'A';
     else if(key==='band-all')p.edges=Array(4).fill(!p.edges.every(Boolean));
     else{
       const i=Number(key.slice(5));
       p.edges[i]=!p.edges[i];
     }
   });
   if(focus)$('#tools').querySelector('[data-tool="board-'+key+'"]')?.focus({preventScroll:true});
 }
 function toggleFace(id,face,c=C()){
   if(!has(c)||drag)return false;
   const p=c.panels.find(q=>q.id===id);
   if(!p)return false;
   const i=edgeFaces[p.axis].indexOf(face);
   if(i<0)return false;
   if(active()&&C()===c)select(id);
   setFinish(p,'edge-'+i);
   return true;
 }
 function toggleAt(id,point){
   const p=C().panels.find(q=>q.id===id);
   if(!p)return false;
   const visible={front:4,side:0,top:2}[projection];
   if(toggleFace(id,visible))return true;
   const b=screen(p);
   const closest=[['left',point.x-b.x],['right',b.x+b.w-point.x],['top',point.y-b.y],['bottom',b.y+b.h-point.y]]
     .sort((a,b)=>Math.abs(a[1])-Math.abs(b[1]))[0];
   if(Math.abs(closest[1])>7)return false;
   return toggleFace(id,finish(p).edges.find(e=>e.pos===closest[0]).face);
 }
 let lastEdge=null;
 function edgeClick(key,e){
   // A click rebuilds the preview, so a native double-click can arrive as two first clicks.
   const p=current();if(!p||drag)return;
   if(e.detail&&lastEdge?.p===p&&lastEdge.key===key&&e.timeStamp-lastEdge.time<400&&
     Math.hypot(e.clientX-lastEdge.x,e.clientY-lastEdge.y)<6){lastEdge=null;return}
   lastEdge=e.detail?{p,key,time:e.timeStamp,x:e.clientX,y:e.clientY}:null;
   tool(key);
 }
 function renderPanel(){
   const c=C(),p=current(),list=c.panels;
   $('#panelTitle').textContent='Dodaj płytę';
   $('#panelLabel').textContent=list.length?'Płyty · '+list.length:'Mebel własny';
   const field=BoardOpenings.current(),fields=BoardOpenings.detect(c);
   $('#panelHint').textContent=fields.length&&!p&&!field&&view==='plan'&&projection==='front'?'Kliknij pole, aby dodać front lub szuflady.':'';
   const tiles=Object.entries(types).map(([k,label])=>'<button class="tile" data-tool="board-'+k+'">'+art(k)+'<span>'+(k==='face'?'Płyta czołowa':label)+'</span></button>').join('');
   const picker='<select id="boardPick" aria-label="Wybierz płytę lub pole"><option value="">Obrys mebla</option>'+
     list.map((q,i)=>'<option value="'+esc(q.id)+'" '+(q===p?'selected':'')+'>'+(i+1)+'. '+esc(q.name)+'</option>').join('')+
     fields.map((op,i)=>'<option value="'+esc(op.id)+'" '+(field?.id===op.id?'selected':'')+'>Pole '+(i+1)+' · '+docMM(op.w)+' × '+docMM(op.h)+'</option>').join('')+'</select>';
   const action=(key,title,style='')=>'<button class="'+style+'" data-tool="board-'+key+'">'+title+'</button>';
   const choice='<label class="field">'+picker+'</label>';
   if(p){
     const {width,height}=finish(p);
     $('#panelTitle').textContent='Formatka';
     $('#panelLabel').textContent=[width,height,p[size[p.axis]]].map(docMM).join(' × ')+' mm';
     $('#tools').innerHTML='<div class="cut-controls">'+choice+finishPanel(p)+
       '<div class="board-actions">'+action('edit','Edytuj','primary')+action('copy','Powiel')+action('delete','Usuń','danger')+'</div>'+
       '<div class="board-fields">'+axes.map(k=>'<label class="field">'+from[k]+'<input type="number" step="any" inputmode="decimal" min="0" max="'+round(c[size[k]]-p[size[k]])+'" data-field="board.'+k+'" value="'+p[k]+'"></label>').join('')+'</div>'+
       '<h3>Dodaj płytę</h3></div>'+tiles;
     $('#properties').innerHTML='<div class="board-selected">'+action('outline','Obrys · '+partSize(c),'board-outline')+'</div>';
   }else if(field){
     const n=BoardOpenings.node(c,field.id);
     $('#panelTitle').textContent='Wyposażenie';
     $('#panelLabel').textContent='Pole '+docMM(field.w)+' × '+docMM(field.h)+' mm';
     const item=(key,label,artKey=key)=>'<button class="tile" data-tool="board-field-'+key+'">'+tileArt(artKey)+'<span>'+label+'</span></button>';
     $('#tools').innerHTML=item('front',n?.frontConfig?'Edytuj front':'Front')+item('drawers',n?.drawerConfig?'Edytuj szuflady':'Szuflady')+
       (n?'':item('shelf','Półka')+item('divider','Przegroda'))+item('panels','Płyty','custom');
     $('#properties').innerHTML='<div class="board-selected"><label class="field">'+picker+'</label>'+
       (n?.drawerConfig?action('field-remove-drawers','Usuń szuflady','danger'):'')+'</div>';
   }else{
     $('#tools').innerHTML=tiles;
     $('#properties').innerHTML='<div class="board-selected">'+choice+'<strong>'+partSize(c)+'</strong>'+
       '<div class="board-actions">'+action('outline','Zmień obrys','primary')+'</div></div>';
   }
   if(view==='iso'&&list.some(panel=>panel.edges.includes(false))){
     $('#properties').innerHTML+='<button class="raw-button" data-act="raw" aria-pressed="'+showRaw+'">Krawędzie bez okleiny</button>';
   }
   $('#boardPick').onchange=e=>{
     const id=e.target.value;
     if(id.startsWith('field:'))BoardOpenings.select(id);else select(id);
     render();saveDraft();
   };
   $('#boardNav').hidden=view!=='plan';
   $('#boardNav').innerHTML=Object.entries(views).map(([key,v])=>'<button data-tool="board-view-'+key+'" aria-pressed="'+(projection===key)+'">'+v[2]+'</button>').join('');
   const faces=!!c.fittings?.some(n=>n.frontConfig);
   $('#frontVisibility').hidden=!faces;
   $('#frontVisibility').textContent=showFronts?'Pokaż wnętrze':'Pokaż fronty';
   $('#openingButton').hidden=!faces||view!=='iso'||!c.fittings.some(n=>n.frontConfig&&n.frontConfig.type!=='slide');
   $('#openingButton').textContent=PreviewMotion.opening()?'Zamknij':'Otwórz fronty';
 }
 function tool(key){
   if(drag)return;
   const p=current();
   if(key==='field-shelf'||key==='field-divider')return divideField(key.slice(6));
   if(key.startsWith('field-'))return BoardOpenings.tool(key.slice(6));
   if(key==='outline')return setup(false,true);
   if(key.startsWith('view-')){changeProjection(key.slice(5));resetFrame();render();return}
   if(Object.hasOwn(types,key))return add(key);
   if(!p)return;
   if(key==='grain'||key==='band-all'||/^edge-[0-3]$/.test(key))return setFinish(p,key);
   if(key==='edit')return edit(p);
   if(key==='copy')return copy(p);
   if(key==='delete'){
     const panels=C().panels.filter(q=>q!==p);
     if(!BoardOpenings.compatible({...C(),panels}))return notify(BoardOpenings.blocked);
     return commit(()=>{C().panels=panels;select(null)});
   }
 }
 function change(key,value){
   const p=current();
   if(!p||!axes.includes(key)||p[key]===value)return;
   if(!put({...p,[key]:value},true))render();
 }
 function frame(){
   const c=C(),[u,v]=views[projection],w=c[size[u]],h=c[size[v]],top=projection==='top';
   const f=fit(w,h,H<350?126:154);
   return {...f,y:f.y-9,axis:top?'plan':projection==='side'?'left':'bottom',top:top?0:h,w,h,foot:0};
 }
 function screen(p){
   const {x,y,s,h}=transform,[u,v]=views[projection];
   return {x:x+p[u]*s,y:y+(v==='y'?p[v]:h-end(p,v))*s,w:p[size[u]]*s,h:p[size[v]]*s};
 }
 function dimensionsOnScreen(){
   const p=current(),c=C(),[u,v]=views[projection],tr=transform;
   const box=p?screen(p):{x:tr.x,y:tr.y,w:c[size[u]]*tr.s,h:c[size[v]]*tr.s};
   return {...box,u,v,keys:{w:size[u],h:size[v]},obj:p||c,caption};
 }
 function applySize(key,value){
   const target=dimensionsOnScreen(),k=target.keys[key],obj=target.obj;
   if(obj[k]===value)return;
   if(!Number.isFinite(value)||value<1||value>20000)return notify('Wpisz wymiar od 1 do 20 000 mm.');
   if(obj===C())return frameUpdate({[k]:value});
   const axis=key==='w'?target.u:target.v,at=Math.min(obj[axis],C()[k]-value);
   return put({...obj,[k]:value,[axis]:round(at)},true);
 }
 function drawBoards(item,live){
   const tr=transform,x=tr.x,y=tr.y,w=tr.w*tr.s,h=tr.h*tr.s;
   ctx.save();ctx.setLineDash([5,4]);rect(x,y,w,h,live?'transparent':'#ffffff77','#81a29f',1.25);ctx.restore();
   if(!item.boards.length){
     text('Wybierz pierwszą płytę',x+w/2,y+h/2,13,'#386762');return;
   }
   const order={front:p=>-p.y,side:p=>end(p,'x'),top:p=>end(p,'z')}[projection];
   for(const p of [...item.boards].sort((a,b)=>order(a)-order(b))){
     const box=screen(p);
     if(!live&&projection!=='front')rect(box.x,box.y,box.w,box.h,p.color,'#8e8777');
     hits.push({type:'panel',id:p.id,...box});
   }
   if(projection==='front'){
     if(!live)drawFlatParts(item,x,y,tr.s);
     BoardOpenings.paint(item);
   }
   const sel=current();
   if(!sel)return;
   const b=screen(sel);
   rect(b.x,b.y,b.w,b.h,'#0eac9a31','#00776c',2);
   for(const [x,y,key,sign] of [
     [b.x,b.y+b.h/2,'w',-1],[b.x+b.w,b.y+b.h/2,'w',1],
     [b.x+b.w/2,b.y,'h',-1],[b.x+b.w/2,b.y+b.h,'h',1]]){
     if(b[key]<38)continue;
     rect(x-4,y-4,8,8,'#fff','#00776c',2);
     hits.push({type:'boardHandle',key,sign,id:sel.id,x:x-8,y:y-8,w:16,h:16});
   }
 }
 function hitAt(p,touch){
   const pad=touch?10:4;
   const found=hit(p);
   if(found?.type==='boardHandle')return found;
   // The highlighted projection remains draggable behind a larger board.
   // Smaller visible parts (e.g. a shelf against the back) stay selectable.
   const sel=hits.find(b=>b.type==='panel'&&b.id===selected);
   if(sel&&found&&sel.w*sel.h<=found.w*found.h&&p.x>=sel.x&&p.x<=sel.x+sel.w&&p.y>=sel.y&&p.y<=sel.y+sel.h)return sel;
   let best=found,min=Infinity;
   for(const b of hits){
     if(b.type!=='panel'||Math.min(b.w,b.h)>pad*2)continue;
     const dist=Math.hypot(p.x-clamp(p.x,b.x,b.x+b.w),p.y-clamp(p.y,b.y,b.y+b.h));
     if(dist<=pad&&dist<min&&(dist===0||!found||Math.min(found.w,found.h)>pad*2)){best=b;min=dist}
   }
   return best;
 }
 function start(id,handle=null){
   select(id);
   const p=current();
   if(!p){render();return}
   if(handle?.axis===p.axis)return;
   dismiss();
   drag={type:'panel',before:capture(),source:{...p},p,handle,moved:false};
 }
 function start2D(hit,p,e){
   if(e.button>0)return;
   if(!hit){select(null);render();return}
   if(hit.type==='opening'){BoardOpenings.select(hit.id);render();saveDraft();return}
   start(hit.id,hit.type==='boardHandle'?hit:null);
   drag.point=p;drag.scale=transform.s;
   canvas.setPointerCapture(e.pointerId);
   render();
 }
 function movement(d,delta,snap=0){
   const c=C(),q={...d.source};
   if(d.p!==current())return;
   const others=c.panels.filter(a=>a!==d.p);
   for(const [axis,shift] of Object.entries(delta)){
     const k=size[axis],handle=d.handle;
     if(!shift||handle&&axis!==(handle.axis||views[projection][handle.key==='w'?0:1]))continue;
     const offset=!handle?0:handle.axis?handle.sign:handle.sign*(axis==='z'?-1:1);
     const first=offset<=0,lo=offset===1?q[axis]+1:0,hi=offset===-1?end(q,axis)-1:c[k]-(offset?0:q[k]);
     let value=clamp(Math.round((first?q[axis]:end(q,axis))+shift),lo,hi);
     if(snap){
       let error=snap;
       const targets=[0,c[k],...others.flatMap(a=>[a[axis],end(a,axis)])];
       const choices=offset?targets:targets.flatMap(t=>[t,t-q[k]]).concat((c[k]-q[k])/2);
       const proposed=value;
       for(const t of choices)if(t>=lo&&t<=hi&&Math.abs(t-proposed)<error){value=t;error=Math.abs(t-proposed)}
     }
     if(offset)q[k]=round(offset===1?value-q[axis]:end(q,axis)-value);
     if(first)q[axis]=round(value);
   }
   // Stop at the nearest contact, including when a pointer crosses a thin panel in one event.
   const next={...d.p};
   for(const axis of Object.keys(delta)){
     const k=size[axis],rest=axes.filter(a=>a!==axis);
     let a=q[axis],b=end(q,axis);
     for(const other of others){
       if(!overlap(next,other,rest))continue;
       if(end(next,axis)<=other[axis]+epsilon&&b>other[axis]){
         b=other[axis];if(!d.handle)a=b-q[k];
       }
       if(next[axis]>=end(other,axis)-epsilon&&a<end(other,axis)){
         a=end(other,axis);if(!d.handle)b=a+q[k];
       }
     }
     next[axis]=round(a);next[k]=round(b-a);
   }
   if(issue(c,next)||axes.some(k=>next[size[k]]<1))return;
   d.blocked=c.fittings&&!BoardOpenings.compatible({...c,panels:c.panels.map(p=>p===d.p?next:p)});
   if(d.blocked)return;
   Object.assign(d.p,next);
   d.moved=axes.some(k=>next[k]!==d.source[k]||next[size[k]]!==d.source[size[k]]);
 }
 function move2D(d,p,e){
   const [u,v]=views[projection],dx=(p.x-d.point.x)/d.scale,dy=(p.y-d.point.y)/d.scale;
   if(!d.moved&&Math.hypot(dx,dy)*d.scale<3)return;
   movement(d,{[u]:dx,[v]:v==='y'?dy:-dy},e.altKey?0:Math.min(30,6/d.scale));
   draw();
 }
 function exact(axis,sign){
   const p=current(),k=size[axis];
   if(!p||!k||axis===p.axis)return;
   formModal(caption[k]+' płyty',number(k,caption[k]+' [mm]',p[k],1),v=>{
     const at=sign>0?p[axis]:round(end(p,axis)-v[k]);
     if(v[k]===p[k])return;
     return put({...p,[k]:v[k],[axis]:at},true);
   });
   const input=$('#modalBody').querySelector('[name="'+k+'"]');
   input.focus();input.select();
 }
 function keydown(e){
   if(!active()||!current()||drag||!['plan','iso'].includes(view)||e.target.matches('input,select,textarea,button'))return;
   if(e.key==='Delete'){e.preventDefault();tool('delete');return}
   if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='d'){e.preventDefault();tool('copy');return}
   if(view!=='plan')return;
   const [u,v]=views[projection],delta={ArrowLeft:[u,-1],ArrowRight:[u,1],ArrowUp:[v,v==='y'?-1:1],ArrowDown:[v,v==='y'?1:-1]}[e.key];
   if(!delta)return;
   e.preventDefault();const p=current(),[axis,dir]=delta;
   change(axis,round(p[axis]+dir*(e.shiftKey?10:1)));
 }
 return {active,has,current,valid,geometry,finish,toggleFace,toggleAt,edgeClick,rows,assembly,select,setup,example,view:changeProjection,art,renderPanel,tool,change,
   frame,dimensionsOnScreen,applySize,drawBoards,hitAt,start,start2D,movement,move2D,keydown,exact};
})();

// The overlay follows the same projection as the board. Pointer displacement is
// inverted on the selected world axis, keeping the opposite face fixed.
const BoardArrows=(()=>{
 const axes=['x','y','z'],keys=['w','d','h'],labels=['Szerokość','Głębokość','Wysokość'];
 const ends=[['od lewej','od prawej'],['od przodu','od tyłu'],['od dołu','od góry']];
 let buttons,thickness;
 function bind(el,i,sign){
   const axis=axes[i];
   el.onpointerdown=e=>{
     const p=BoardUI.current();
     if(drag||e.button!==0||e.isPrimary===false||!p||p.axis===axis)return;
     e.preventDefault();e.stopPropagation();
     BoardUI.start(selected,{axis,sign});
     Object.assign(drag,{pointer:e.pointerId,x:e.clientX,y:e.clientY,vector:el.vector,grip:el});
     el.setPointerCapture(e.pointerId);
     el.classList.add('resizing');
   };
   el.onpointermove=e=>{
     const d=drag;
     if(!d||d.grip!==el||d.pointer!==e.pointerId)return;
     const dx=e.clientX-d.x,dy=e.clientY-d.y;
     if(!d.travelled&&Math.hypot(dx,dy)<3)return;
     d.travelled=true;
     const {vx,vy,scale,w,dw}=d.vector;
     const ratio=(dx*vx+dy*vy)/(scale*scale);
     const shift=ratio*w/Math.max(.001,w+dw*(1-ratio));
     BoardUI.movement(d,{[axis]:shift},e.altKey?0:Math.min(25,4/scale));
     draw();
   };
   el.onpointerup=el.onpointercancel=el.onlostpointercapture=e=>{
     const d=drag;
     el.classList.remove('resizing');
     if(!d||d.grip!==el||d.pointer!==e.pointerId)return;
     if(e.type!=='pointerup'){restore(d.before);return}
     stopDrag();
     if(!d.travelled)BoardUI.exact(axis,sign);
   };
   el.onclick=e=>{if(e.detail===0&&!drag)BoardUI.exact(axis,sign)};
 }
 function paint(projectPoint){
   const root=$('#boardArrows'),p=BoardUI.current();
   root.hidden=true;
   if(view!=='iso'||!p||!root.append)return;
   if(!buttons||thickness!==p.axis){
     thickness=p.axis;
     root.replaceChildren();
     buttons=axes.flatMap((axis,i)=>axis===thickness?[]:[-1,1].map(sign=>{
       const el=document.createElement('button');
       el.type='button';el.dataset.axis=axis;el.dataset.sign=String(sign);
       el.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>';
       bind(el,i,sign);root.append(el);
       return {el,i,sign};
     }));
   }
   root.hidden=false;
   const center=axes.map((a,i)=>p[a]+p[keys[i]]/2);
   const handles=buttons.map(({el,i,sign})=>{
     const face=[...center];face[i]+=sign*p[keys[i]]/2;
     const [x,y,w]=projectPoint(face);face[i]+=1;
     const [u,v,w1]=projectPoint(face),vx=u-x,vy=v-y,scale=Math.hypot(vx,vy);
     return {el,i,sign,x,y,vx,vy,scale,w,dw:w1-w};
   });
   const spacing=W<520?36:34,placed=[];
   const maxScale=Math.max(...handles.map(h=>h.scale));
   for(const {el,i,sign,x,y,vx,vy,scale,w,dw} of handles){
     el.hidden=!(w>0&&scale>maxScale*.12);
     if(el.hidden)continue;
     const dx=sign*vx/scale,dy=sign*vy/scale;
     let px,py;
     for(let step=0;step<6;step++){
       const shift=26+step*spacing*.6;
       px=clamp(x+dx*shift,20,W-20);py=clamp(y+dy*shift,22,H-22);
       if(!placed.some(q=>Math.hypot(px-q[0],py-q[1])<spacing))break;
     }
     placed.push([px,py]);
     el.vector={vx,vy,scale,w,dw};
     const value=String(docMM(p[keys[i]])).replace('.',',')+' mm';
     const label=labels[i]+' '+ends[i][sign===1?1:0]+', '+value;
     el.setAttribute('aria-label',label);
     el.title=label+' · Przeciągnij lub kliknij, aby wpisać wymiar';
     el.dataset.value=value;
     el.style.left=px+'px';el.style.top=py+'px';
     el.style.setProperty('--angle',Math.atan2(dy,dx)+'rad');
     el.classList.toggle('resizing',drag?.grip===el);
   }
 }
 return {paint};
})();
