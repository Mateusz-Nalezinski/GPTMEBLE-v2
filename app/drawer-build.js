'use strict';
// A single transient plan in cabinet millimetres. Nothing derived is saved in the project.
// The reference is the clear opening, never the outer width or the decorative front.
const DrawerBuild=(()=>{
 const eps=1e-5,mm=n=>String(Math.round(n*10)/10).replace('.',',');
 const range=(a,b,step=50)=>Array.from({length:1+Math.floor((b-a)/step)},(_,i)=>a+i*step);
 function lengths(r,v){
   const push=r.method==='push',k=v.id;
   switch(r.system){
     case 'axis':return k==='H69'?[450,500]:range(push?300:250,push?550:600);
     case 'modern':return range(350,500);
     case 'modernPro':return range(300,550);
     case 'square':return range(250,550);
     case 'metal':return [54,118].includes(v.h)?range(350,500):[...(r.metalSoft?[]:[270,300]),...range(350,550)];
     case 'meta':return [...(['N','M'].includes(k)?[270]:[]),...range(k==='D-boxside'?400:350,550)];
     case 'tandem':case 'legra':
       if(k==='N')return range(400,550);
       if(k==='F')return range(400,650);
       if(k==='K'&&r.system==='legra')return range(300,600);
       return [270,...range(300,650)];
     case 'merivo':return k==='N'?range(400,550):[270,...range(300,600)];
     case 'movento':return v.load===70?[450,500,520,550,580,600,650]:v.load===60?[700,750]:[...(push&&r.motion==='combined'?[]:[250]),270,...range(300,600)];
     case 'wood':
       if(r.brand==='GTV')return range(300,550);
       if(r.tandemMount==='pin')return range(v.board===16&&v.partial&&push?285:260,560,v.board===16?25:50);
       return v.partial?[270,...range(300,650)]:[250,270,...range(300,600)];
     case 'ball':return k==='pushSoft45'?[...range(300,600),700]:k==='heavy53'?range(300,1200):
       range(parseInt(v.lengths),Number(v.lengths.split('–')[1]));
   }
 }
 // height, back height, bottom width deduction, back width deduction,
 // bottom length deduction, minimum spare depth, underside, back on top of bottom
 function dimensions(r,v,inner){
   const k=v.id.split('-')[0],h=v.h;
   switch(r.system){
     case 'axis':{
       const spec={69:[100,69],86:[115,84],120:[147,116],168:[198,167],200:[230,199]}[h];
       if(!spec)return null;
       return [...spec,75,87,24,10,22,false];
     }
     case 'square':case 'modern':return [...({83:[96.5,84],146:[160,135],210:[224,199]}[h]),86,97,24,5,8.8,false];
     case 'modernPro':return [{84:105,135:160,199:224}[h],h,75,87,24,inner?10:3,13.1,false];
     case 'metal':return [h+24,h-15,31,31,2,5,8,true];
     case 'tandem':return [v.min,{N:69,M:84,K:116,C:167,D:199}[k],75,87,24,3,9,false];
     case 'legra':return [v.min,{N:39,M:63,K:101,C:148,F:212}[k],35,38,10,3,['C','F'].includes(k)?24.4:23.4,true];
     case 'merivo':return [v.min,{N:60.5,M:83,K:121,E:184}[k],51,51,26,3,20,false];
     case 'meta':return [v.min,{N:39,M:71,K:103,H:135,B:127,D:191}[k],31,31,2,3,7,true];
   }
   return null;
 }
 function profile(r,fit){
   const s=DrawerUI.catalogue[r.brand][r.system],v=s.variants.find(t=>t.id===r.variant),inner=fit==='internal';
   const p={v,kind:s.kind,system:r.system,brand:r.brand,source:r.brand+' '+s.name+' '+v.label,lengths:lengths(r,v)};
   if(s.kind==='wood'){
     // Our construction: four walls. The inset base sits between both sides and both transverse walls.
     const ball=r.system==='ball',gtv=r.brand==='GTV',mov=r.system==='movento';
     const side=v.board||18,loss=ball?2*(side+(v.id==='heavy53'?19.5:12.7)):side===18?49:42;
     const recess=ball?0:12; // GTV P2O specifies a maximum of 13 mm.
     const under=ball?0:gtv&&r.method==='push'?40-recess:(mov?28.5:27.5)-recess;
     const upper=ball?0:gtv?(r.method==='push'?6:10):7;
     return {...p,wood:true,ball,side,loss,recess,under,required:under+r.boxHeight+upper,
       spare:ball?(v.id==='soft45'?3:0):gtv?(r.method==='push'?5:10):3};
   }
   const dims=dimensions(r,v,inner);
   if(!dims)return {...p,unknown:true,required:v.h,spare:10};
   const [height,back,bottomLoss,backLoss,shorten,spare,under,onTop]=dims;
   const profiled=inner&&r.system!=='meta';
   if(!inner){
     if((r.system==='tandem'&&v.id!=='N')||r.system==='merivo')p.fixing='INSERTA';
     if(r.system==='legra')p.fixing='EXPANDO';
   }
   const profileLoss=({axis:80,modern:74,square:64,modernPro:85,tandem:132,legra:126})[r.system];
   return {...p,profiled,profileLoss,required:Math.max(height,inner?v.inside||0:0)+(r.metalSoft&&r.system==='meta'?2:0),
     back,bottomLoss,backLoss,shorten:inner&&r.system==='meta'?18:shorten,spare,under,onTop};
 }
 const metal='#98a6ae',silver='#d4dbdf',dark='#61717b';
 function assembly(plan,d,cell){
   const {p,nl,y,z}=plan,{x,w}=cell,r=d.row,v=p.v,wood=p.wood;
   if(p.profiled){
     if(p.profileLoss&&w<=p.profileLoss)return false;
     plan.profile={name:'Profil wewnętrzny',...plan.front,color:silver,
       length:p.profileLoss?w-p.profileLoss:null};
   }
   const panel=(role,label,axis,x,y,z,w,d,h)=>{
     plan.boards.push({role,name:label+' szuflady '+(plan.index+1),drawerBox:true,axis,x,y,z,w,d,h});
   };
   const fitting=(name,x,y,z,w,d,h,color,fixed=false)=>plan.hardware.push({name,x,y,z,w,d,h,color,fixed});
   const bottomWidth=w-(wood?p.loss:p.bottomLoss),side=p.side||0;
   const boxDepth=nl-(p.ball?0:10),wall=p.side||16;
   const bottomDepth=wood?boxDepth-2*wall:nl-p.shorten;
   const bottomZ=z+p.under+(p.recess||0),baseX=x+(w-bottomWidth)/2;
   const backWidth=wood?bottomWidth:w-p.backLoss;
   const backHeight=wood?r.boxHeight-p.recess:p.back;
   // Vertical seating in the GTV assembly is independent of panel cutting dimensions.
   const rise=p.system==='axis'?1:p.system==='modernPro'?({84:1.3,135:.7,199:.52}[v.h]):0;
   const backZ=bottomZ+(p.onTop?16:rise);
   const backY=wood?y+boxDepth-wall:y+bottomDepth-(p.onTop?wall:0);
   if(Math.min(bottomWidth,backWidth,bottomDepth,backHeight)<=0||
      (!wood&&p.kind!=='single'&&backWidth<=2*(p.system==='axis'?9.5:9))||
      (p.system==='legra'&&bottomWidth<=76))return false;
   panel('drawerBottom','Dno','z',baseX,y+(wood?wall:0),bottomZ,bottomWidth,bottomDepth,wood?wall:16);
   panel('drawerBack','Tył','y',x+(w-backWidth)/2,backY,backZ,backWidth,wall,backHeight);
   if(wood)panel('drawerInnerFront','Przód skrzynki','y',baseX,y,bottomZ,bottomWidth,wall,backHeight);
   const railWidth=wood?(p.loss/2-side):Math.min(12,p.bottomLoss/2);
   for(const right of [false,true]){
     const at=(offset,t)=>right?x+w-offset-t:x+offset;
     const railH=p.ball?v.h:Math.min(bottomZ-z,17);
     const railZ=p.ball?z+(r.boxHeight-railH)/2:z;
     // The preview meets each cut edge, including the narrower back.
     const gtv=p.brand==='GTV'&&!wood;
     const metalSide=p.kind==='single'?3:p.kind==='slim'?14:Math.min(28,p.bottomLoss/2-4);
     const offset=gtv?p.bottomLoss/2-metalSide:p.kind==='slim'?Math.max(0,p.bottomLoss/2-metalSide):p.kind==='single'?12:4;
     fitting('Prowadnica korpusu',at(0,railWidth*.6),y,railZ,railWidth*.6,nl,railH,dark,true);
     fitting('Szyna wysuwna',at(railWidth*.6,railWidth*.4),y,railZ+1,railWidth*.4,nl,railH-2,silver);
     if(wood){
       panel(right?'drawerRight':'drawerLeft',right?'Bok prawy':'Bok lewy','x',at(railWidth,side),y,z+p.under,side,boxDepth,r.boxHeight);
       if(!p.ball)fitting('Mocowanie prowadnicy',at(p.loss/2,Math.min(22,bottomWidth/2)),y+6,bottomZ-8,Math.min(22,bottomWidth/2),42,8,metal);
       continue;
     }
     const depth=nl-(p.system==='axis'?7:p.system==='modern'?3:p.system==='modernPro'?8:2);
     const raised=v.shape==='rail'||v.shape==='glass'||v.shape==='boxside';
     const top=backZ+backHeight,low=bottomZ-(p.system==='axis'?1:0);
     const high=raised?Math.min(top,low+Math.min(v.h,91)):top;
     fitting('Bok metalowy',at(offset,metalSide),y,low,metalSide,depth,high-low,metal);
     fitting('Profil górny',at(offset,metalSide),y,high-2,metalSide,depth,2,silver);
     const holder=gtv?p.backLoss/2-offset:metalSide;
     fitting('Uchwyt tyłu',at(offset,holder),backY,low,holder,wall,top-low,dark);
     fitting('Zaczep frontu',at(offset,metalSide),y,low,metalSide,10,high-low,dark);
     if(raised&&top>high){
       const h=v.shape==='rail'?Math.min(top-high,10):top-high;
       fitting(v.shape==='rail'?'Reling':'Wypełnienie boku',at(offset,Math.min(10,metalSide)),y,top-h,Math.min(10,metalSide),backY-y,h,v.shape==='glass'?'#bdd3db':silver);
     }
   }
   return true;
 }
 // Clip an interior wall segment to the open rectangle. Tangency is not a collision.
 function crosses([x,y,u,v],s){
   let a=0,b=1;
   for(const [p,q,l,h] of [[s.x1,s.x2,x,u],[s.y1,s.y2,y,v]]){
     if(p===q){if(p<=l+eps||p>=h-eps)return false;continue}
     const t=(l+eps-p)/(q-p),r=(h-eps-p)/(q-p);
     a=Math.max(a,Math.min(t,r));b=Math.min(b,Math.max(t,r));
   }
   return b>a;
 }
 function environment(c,id,source){
   const f=source?.f||project.furniture.find(f=>f.cabinets.includes(c));
   const full=source?.full||(f&&furnitureLayout(f)),a=full?.items.find(i=>i.c===c);
   const g=source?.geometry||CabinetUI.resolveConstruction(c,project.board);
   const shell=PanelModel.shell(c,g);
   const parts=[...shell,...g.interior,...c.freePanels||[]].filter(p=>!p.reference&&p.kind!=='support');
   for(const q of shell)if(q.device&&q.fascia)parts.push({...q.fascia,name:q.name});
   const room=project.room;
   let others;
   function blocked(front,travel){
     if(!a||!room)return '';
     const box=roomBox(f,a,full,{x:front.x,y:front.y-travel,w:front.w,d:front.d+travel});
     const z=front.z+a.z,top=z+front.h;
     if(box[0]<-eps||box[1]<-eps||box[2]>room.w+eps||box[3]>room.h+eps||room.walls.some(s=>crosses(box,s)))return 'ściana';
     others??=project.furniture.flatMap(b=>{
       const l=b===f?full:furnitureLayout(b);
       return l.items.filter(q=>q.c!==c&&q.c.type!=='gap').map(q=>RoomFit.entry(b,q,l));
     });
     const sweep={box,a:{z,top,c},legs:()=>[]};
     const hit=others.find(q=>RoomFit.conflict(sweep,q));
     return hit?(hit.a.c.name||'sąsiedni mebel'):'';
   }
   return {id,height:c.h,parts,blocked};
 }
 const overlaps=(x,w,u,d)=>x+w>u+eps&&u+d>x+eps;
 function available(cell,plan,front){
   let depth=cell.depth??Infinity,blocker='',missing=false;
   const env=cell.env;
   if(!env)return {depth};
   const {y,z,p}=plan;
   for(const b of env.parts){
     if(!overlaps(cell.x,cell.w,b.x,b.w)||!overlaps(z,p.required,b.z,b.h))continue;
     if(b.y+b.d>y+eps&&b.y<depth){depth=b.y;blocker=b.name}
   }
   // The runners need two real side supports. Works for moved dividers and hand-built furniture.
   for(const side of [cell.x,cell.x+cell.w]){
     const supports=env.parts.filter(b=>!b.device&&['manual','panel'].includes(b.kind)&&Math.abs((side===cell.x?b.x+b.w:b.x)-side)<eps&&
       b.z<=z+eps&&b.z+b.h>=z+p.required-eps&&b.y<=y+eps&&b.y+b.d>y+eps);
     if(!supports.length){missing=true;break}
     depth=Math.min(depth,Math.max(...supports.map(b=>b.y+b.d+p.spare)));
   }
   const obstruction=env.parts.find(b=>overlaps(front.x,front.w,b.x,b.w)&&
     overlaps(front.z,front.h,b.z,b.h)&&overlaps(front.y,front.d,b.y,b.d));
   return {depth,blocker,missing,obstruction};
 }
 function travel(r,p,nl){
   if(p.system==='metal')return nl-(nl===550?118:nl<=350?88:98);
   if(p.v.partial||p.system==='meta')return nl*.66;
   if(p.wood&&r.brand==='GTV'&&!p.ball&&r.method!=='push')return nl-30;
   if(p.ball){
     if(r.variant==='soft45')return nl-(nl===250?52:nl===300?4:0);
     if(r.variant==='pushSoft45')return nl-({300:52,350:35,400:20}[nl]||4);
     if(r.variant==='pro45'&&nl<=250)return nl-5;
   }
   return nl;
 }
 function activation(r){
   if(r.system==='axis')return r.variant==='H69'?2.5:3.5;
   if(r.brand==='GTV')return r.system==='wood'?3:0;
   return ['merivo','tandem'].includes(r.system)||r.system==='legra'&&r.motion!=='plain'?2.5:0;
 }
 function solve(cfg,cell,l){
   const inner=cfg.fit==='internal';
   const height=cell.env?.height??cell.cabHeight??(cell.y+cell.h+cell.board);
   const floor=height-cell.y-cell.h;
   const notes=new Set();
   for(const d of l.rows){
     const r=d.row,p=profile(r,cfg.fit);
     const meta=inner&&p.system==='meta';
     const gap=r.method==='push'?activation(r):0;
     const thickness=meta?16:cell.board;
     const y=cfg.fit==='overlay'?0:thickness+gap+(inner?cell.behind||0:0);
     const z=Math.max(floor,height-d.end),space=height-Math.max(cell.y,d.y-d.gap)-z;
     const front={x:d.x,y:y-thickness-gap,z:height-d.end,w:d.w,d:thickness,h:d.h};
     if(p.profiled)Object.assign(front,{z:z+p.under,h:p.back});
     if(meta)Object.assign(front,{x:cell.x+32,w:cell.w-64,z:z+p.under,h:({N:61,M:61,K:93,H:125})[p.v.id]});
     const plan=d.build={index:d.index,p,y,z,front,boards:[],hardware:[],travel:0,ok:true};
     const fail=reason=>{
       if(plan.ok){plan.problem='Szuflada '+(d.index+1)+': '+reason;l.problems.push(plan.problem)}
       plan.ok=false;
     };
     const {depth,blocker,missing,obstruction}=available(cell,plan,front);
     const room=Math.max(0,depth-y);
     const options=p.lengths.filter(n=>n+p.spare<=room+eps);
     const nl=plan.nl=r.nl||options.at(-1)||p.lengths[0];
     if(cell.tracks&&!FrontUI.canExpose(cell.tracks,cell))fail(FrontUI.pro.warning);
     if(front.w<=0)fail('brak miejsca na front.');
     if((p.fixing||p.brand==='GTV'&&['axis','modern','modernPro','square'].includes(p.system))&&!inner&&cell.board<=12)
       fail('otwór 12 mm wymaga grubszego frontu.');
     if(!p.lengths.includes(nl))fail('wybierz długość prowadnicy dostępną dla tego systemu.');
     if(space+eps<p.required)fail('potrzeba '+mm(p.required)+' mm wysokości, dostępne '+mm(space)+' mm.');
     if(p.ball&&p.v.h>r.boxHeight)fail('bok skrzynki musi mieć co najmniej '+p.v.h+' mm dla tej prowadnicy.');
     if(p.wood&&!p.ball&&cell.w-p.loss<20)fail('brak miejsca na mocowania tyłu.');
     if(p.wood&&r.boxHeight<=p.recess+p.side)fail('zwiększ wysokość boku. Dno zajmuje całą wysokość.');
     if(room+eps<nl+p.spare)fail((blocker?blocker+' ogranicza głębokość. ':'')+'Prowadnica '+nl+' mm potrzebuje '+(nl+p.spare)+' mm, dostępne '+mm(room)+' mm.');
     if(missing)fail('brak ciągłego boku do zamocowania prowadnicy.');
     if(obstruction)fail('front koliduje z elementem „'+obstruction.name+'”.');
     if(p.system==='axis'&&r.method==='push'&&cell.w<=127)fail('brak miejsca na synchronizację.');
     if(p.unknown)fail('brak potwierdzonego wymiaru skrzynki. Wybierz inny wariant.');
     else if(!assembly(plan,d,cell))fail('wnęka jest zbyt wąska na dno i tył skrzynki.');
     if(plan.ok&&!FittingPlan.pattern(d,cell,cfg.fit))fail('mocowanie wypada poza płytą. Zmień podział albo chwyt.');
     plan.mountable=plan.ok;
     plan.travel=travel(r,p,nl);
     if(plan.ok){
       // Reserve the entire nominal stroke when a partial-extension card does not give the loss.
       const stroke=p.v.partial||p.system==='meta'?nl:plan.travel;
       // The moving box can be wider than a recessed profile.
       const obstacle=cell.env?.blocked(plan.profile||front,stroke)||
         cell.env?.blocked({x:cell.x,y,w:cell.w,d:nl,z,h:p.required},stroke);
       if(obstacle)fail((stroke===plan.travel?'wysuw ':'zapas na wysuw ')+mm(stroke)+' mm blokuje '+obstacle+'. Zmień długość lub położenie mebla.');
     }
     if(plan.ok&&r.brand==='GTV'&&cell.w>nl&&!p.ball)notes.add(r.system==='axis'?'Szeroka szuflada. Sprawdź dobór synchronizacji.':'Sprawdź dopuszczalną szerokość dla tej prowadnicy.');
     if(plan.ok&&p.system==='legra')notes.add('Dno wymaga frezowania.');
     if(inner)notes.add('Przed montażem sprawdź prześwit otwartych drzwi i zawiasów.');
   }
   l.notes=[...notes];l.fits=l.ok&&!l.problems.length;
   return l;
 }
 function mountingError(c,root){
   let message='';
   visit(root,n=>{
     if(message||n.kind!=='drawers')return;
     const l=drawerGeometry(c,n);
     if(!l)message='Brak miejsca na szuflady.';
     else if(l.rows.some(d=>!d.build.mountable))message=l.problems[0];
   });
   return message;
 }
 return {solve,environment,mountingError,activation};
})();
