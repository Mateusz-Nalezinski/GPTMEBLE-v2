'use strict';
// Cabinet UI intent and shared, deliberately non-production envelope illustration.
const CabinetUI=(()=>{
  const locations={counter:['Pod blatem',600,720,510],wall:['Na ścianie',600,720,320],floor:['Na podłodze',800,800,450],built:['Słupek / zabudowa',600,2100,580]};
  const purposes={counter:[['general','Zwykła'],['sink','Pod zlew'],['hob','Pod płytę'],['oven','Pod piekarnik'],['cargo','Korpus pod cargo'],['dishwasher','Zmywarka do zabudowy'],['corner','Narożna ślepa']],wall:[['general','Zwykła'],['hood','Pod okap'],['microwave','Pod mikrofalę']],floor:[['general','Zwykła'],['open','Otwarty regał']],built:[['general','Zwykła'],['fridge','Lodówka do zabudowy'],['stack','Piekarnik + mikrofala'],['oven','Pod piekarnik'],['microwave','Pod mikrofalę'],['cargo','Cargo']]};
  for(const loc of ['counter','wall','built']){
    if(loc!=='counter')purposes[loc].push(['corner','Narożna ślepa']);
    purposes[loc].push(...Object.entries(CornerUI.names));
  }
  const materials=['Dąb naturalny','Biały','Krem','Grafit'], colors=['#cfb58f','#e9e9e3','#e6ddc9','#687571'];
  const label={overlay:'HDF nakładany',groove:'HDF cofnięty',board:'Płyta',none:'Bez pleców',partial:'Plecy częściowe',rails:'Otwarta góra',full:'Pełna góra',vertical:'Pionowe wzmocnienia',lowered:'Obniżone wzmocnienia',open:'Otwarta góra',plinth:'Nóżki + cokół',legs:'Nóżki',floor:'Bez nóżek',wall:'Do ściany'};
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function defaults(location,purpose='general'){
    if(CornerUI.is(purpose))return {version:1,location,purpose,back:'board',roof:'full',support:location==='wall'?'wall':'plinth',leg:100,board:null,joinery:'screw',kit:true,...CornerUI.settings({location})};
    if(purpose==='hood')return {version:1,location,purpose,back:'groove',roof:'full',support:'wall',leg:100,board:null,joinery:'screw',kit:true,panelH:40,motorH:130,duct:160,shelves:1,doors:1};
    const special=['sink','fridge','dishwasher','stack'].includes(purpose);
    return {version:1,location,purpose,back:special||purpose==='open'?'none':purpose==='oven'||purpose==='hob'?'partial':location==='wall'?'groove':'overlay',roof:purpose==='sink'?'vertical':purpose==='hob'?'lowered':purpose==='dishwasher'||purpose==='oven'&&location==='counter'?'open':location==='counter'?'rails':'full',support:location==='wall'?'wall':['counter','built'].includes(location)?'plinth':'legs',leg:100,board:null,joinery:'screw'};
  }
  function options(c){const general=['general','cargo','open'].includes(c.purpose);return {roof:c.location==='counter'&&general?['rails','full']:[defaults(c.location,c.purpose).roof],back:general?(c.location==='wall'?['groove','board']:['overlay','groove','board','none']):[defaults(c.location,c.purpose).back],support:c.location==='wall'?['wall']:['counter','built'].includes(c.location)?['plinth','legs']:['legs','floor','plinth']}}
  function normalize(raw={}){const loc=Object.hasOwn(locations,raw.location)?raw.location:'built',purpose=purposes[loc].some(([p])=>p===raw.purpose)?raw.purpose:'general',cfg=defaults(loc,purpose),allowed=options(cfg);for(const k of ['roof','back','support'])if(allowed[k].includes(raw[k]))cfg[k]=raw[k];if([16,18,19,22,25].includes(raw.board))cfg.board=raw.board;if(Number.isFinite(raw.leg))cfg.leg=clamp(raw.leg,50,300);if(CornerUI.is(purpose))Object.assign(cfg,CornerUI.settings(raw));if(purpose==='hood')for(const key of ['panelH','motorH','duct','shelves','doors'])cfg[key]=raw[key]??cfg[key];
    if(raw.kit===true&&(loc==='built'&&['fridge','cargo','stack'].includes(purpose)||purpose==='corner')){
      cfg.kit=true;cfg.baskets=['swing','slide'].includes(raw.baskets)?raw.baskets:'shelf';cfg.hand=raw.hand==='right'?'right':'left';
      for(const [key,value] of Object.entries({sill:720,ovenH:600,microH:380,niche:1780,splitHeight:720,blind:580}))
        cfg[key]=Number.isFinite(raw[key])?raw[key]:value;
    }
    if(raw.joinery==='hidden')cfg.joinery='hidden';return cfg}
  function config(c){return c?.cabinetConfig?.version===1?normalize(c.cabinetConfig):null}
  function board(c,fallback){return config(c)?.board??fallback}
  // Dimensions are carcass outer dimensions, including back, excluding feet and fronts.
  // The GTV sample is opt-in. Never infer it from dimensions or apply it to old files.
  function sampleFit(c,cfg,t){
    const n=c.tree;
    return c.reference==='gtv18-v1'&&t===18&&cfg?.location==='counter'&&cfg.purpose==='general'&&
      cfg.leg===100&&cfg.support==='legs'&&cfg.joinery==='screw'&&cfg.back==='overlay'&&
      c.w>=200&&c.d>=200&&c.h>=200&&!c.filler&&n?.axis==='y'&&shelfSettings(n).kind==='adjustable'&&
      [n,n.a,n.b].every(x=>x&&!x.front&&!x.frontConfig)&&[n.a,n.b].every(x=>!x.axis&&x.kind==='empty');
  }
  // Optional kitchen presets. Old projects retain their original free-form interiors.
  function sizeRange(cfg,key){
    if(key==='h')return [200,4000];
    if(key==='d')return [150,1500];
    return [cfg?.kit&&cfg.purpose==='cargo'?150:200,cfg?.purpose==='corner45'?1500:3000];
  }
  function kitError(c,t,gap=3){
    if(CornerUI.has(c))return CornerUI.problem(c,t,gap);
    if(c.cabinetConfig?.purpose==='hood'){
      const k=config(c);
      if(![k.panelH,k.motorH,k.duct].every(Number.isFinite)||k.panelH<10||k.panelH>150||k.motorH<50||k.motorH>600)return 'Sprawdź wysokość panelu i obudowy okapu.';
      if(k.duct<80||k.duct>350||c.d-23-k.duct<60||c.w-2*t-k.duct<100)return 'Brakuje miejsca na kanał okapu.';
      if(![1,2].includes(k.doors)||c.w<300||c.w<k.doors*(100+2*gap))return 'Sprawdź szerokość frontów.';
      if(![0,1,2,3].includes(k.shelves)||c.h-k.panelH-k.motorH-2-(2+k.shelves)*t<60*(1+k.shelves))return 'Zwiększ wysokość lub zmniejsz liczbę półek.';
      return '';
    }
    const k=c.cabinetConfig;if(!k?.kit)return '';
    if(k.purpose==='stack'&&(!(k.sill>=2*t&&k.ovenH>=200&&k.microH>=200)||c.h<k.sill+k.ovenH+k.microH+3*t+60))
      return 'Sprawdź wysokość słupka i obu wnęk.';
    if(k.purpose==='corner'&&(!(k.blind>=100)||c.w-k.blind-1.5*gap<200))
      return 'Zostaw co najmniej 200 mm na drzwi narożne.';
    if(k.purpose==='fridge'&&(!(k.niche>=400&&k.splitHeight>=100)||k.niche+2*t>c.h||k.splitHeight>=k.niche-80))
      return 'Sprawdź wysokość wnęki i podział drzwi lodówki.';
    if(c.d<160||c.w<150||c.h<200||c.w<=2*t+40||c.w<=2*gap||c.h<=2*gap)return 'Brak miejsca na wyposażenie.';
    return '';
  }
  function kitchen(c,fallback,gap=3){
    const k=config(c),t=board(c,fallback),{w,h,d}=c;
    const faces=[],inside=[],name=k?.purpose,side=k?.hand||'left';
    if(CornerUI.has(c))return {faces:CornerUI.model(c,t,gap).faces,inside};
    const result={faces,inside};
    if(!k?.kit||kitError(c,t,gap))return result;
    function occupied(n){return n&&(n.front||n.frontConfig||n.kind==='drawers'||occupied(n.a)||occupied(n.b))}
    const manual=occupied(c.tree);
    const face=(label,z,end,x=gap,width=w-2*gap,action='swing',hand=side)=>{
      if(!manual&&end-z>gap&&width>0)faces.push({name:label,x,y:-t,z,w:width,d:t,h:end-z,action,hand});
    };
    const part=(name,z,height,kind='panel',depth=d-50)=>{
      inside.push({name,x:t,y:0,z,w:w-2*t,d:depth,h:height,kind});
    };
    if(name==='stack'){
      const a=k.sill,b=a+k.ovenH+t,top=b+k.microH;
      for(const z of [a-t,b-t,top])part('Podpora wnęki',z,t);
      part('Piekarnik',a,k.ovenH,'appliance',d-35);inside.at(-1).deviceType='oven';
      part('Mikrofala',b,k.microH,'appliance',d-35);inside.at(-1).deviceType='microwave';
      face('Front pod piekarnikiem',gap,a-gap);
      face('Front nad mikrofalą',top+gap,h-gap);
    }
    if(name==='fridge'){
      const end=t+k.niche,split=k.splitHeight;
      part('Lodówka',t,k.niche,'appliance',d-45);inside.at(-1).deviceType='fridge';
      if(h-end>=2*t+60)part('Półka nad lodówką',end,t);
      face('Front zamrażarki',gap,split-gap/2);
      const above=h-end>=2*t+60;
      face('Front lodówki',split+gap/2,above?end+t/2-gap/2:h-gap);
      if(above)face('Front nad lodówką',end+t/2+gap/2,h-gap);
    }
    if(name==='hood'){
      const width=(w-(k.doors+1)*gap)/k.doors;
      for(let i=0;i<k.doors;i++)face('Front okapu '+(i+1),k.panelH+gap,h-gap,gap+i*(width+gap),width,'swing',i?'right':'left');
    }
    if(name==='cargo')face('Front cargo',gap,h-gap,gap,w-2*gap,'pull');
    if(name==='corner'){
      const left=side==='left',blind=k.blind;
      face('Front ślepy',gap,h-gap,left?gap:w-blind+gap/2,blind-1.5*gap,'fixed');
      face('Drzwi narożne',gap,h-gap,left?blind+gap/2:gap,w-blind-1.5*gap,'swing',left?'right':'left');
    }
    return result;
  }
  // Faces in BoxGeometry order: right, left, top, bottom, front, rear.
  function edging(p,c){
    if(p.edgeDetails)return {edges:p.edgeDetails.map(e=>e.face),raw:p.raw,
      covered:p.edgeDetails.filter(e=>e.on).map(e=>e.face),mm:p.band};
    if(p.kind!=='panel')return null;
    const flat=p.axis==='y'||(!p.axis&&p.h<=Math.min(p.w,p.d));
    const edges=flat?[0,1,4,5]:p.d<p.h&&p.d<p.w?[0,1,2,3]:[2,3,4,5];
    const sink=c.cabinetConfig?.purpose==='sink',wall=c.cabinetConfig?.location==='wall';
    const end=wall&&['Góra','Dno'].includes(p.name)&&!p.notch&&p.x===0;
    const hoodSide=wall&&c.cabinetConfig.purpose==='hood'&&p.name.startsWith('Bok '),topSide=wall&&p.name.startsWith('Bok ')&&p.z+p.h===c.h;
    const defaults=c.allEdges||!edges.includes(4)?edges:
      hoodSide?[2,3,4]:topSide?[2,4]:(end||sink&&p.name==='Dno')?[0,1,4]:
      sink&&p.name.startsWith('Bok ')?[2,4]:
      p.name.startsWith('Pasek tylny')?[]:[4];
    const key=p.id?.slice(c.id?.length+1);
    const covered=key&&!p.notch&&c.edgeFlips?.length?edges.filter(i=>
      defaults.includes(i)!==c.edgeFlips.some(([id,face])=>id===key&&face===i)):defaults;
    const length=i=>i<2?(flat?p.d:p.h):i<4?(edges.includes(4)?p.d:p.w):(flat?p.w:p.h);
    return {edges,raw:edges.filter(i=>!covered.includes(i)),covered,mm:covered.reduce((n,i)=>n+length(i),0)+(p.notch||0)*(c.allEdges?2:3)};
  }
  // The cap covers both ends of a standard wall side. Do not let a
  // coplanar contact show through as a red seam in the assembled view.
  function visibleRaw(p,c){
    if(p.markRaw===false)return [];
    if(p.kind==='manual')return p.raw||[];
    const raw=p.edgeDetails?p.raw:edging(p,c)?.raw||[];
    if(p.name==='Góra'&&p.x>0&&!p.notch)return raw.filter(i=>i!==0&&i!==1);
    if(c.cabinetConfig?.location!=='wall')return raw;
    if(p.name.startsWith('Bok ')&&p.z>0&&c.cabinetConfig.purpose!=='hood')return raw.filter(i=>i!==3&&(i!==2||p.z+p.h===c.h));
    if(p.notch)return [];
    return raw;
  }
  // The cut list keeps a single blank. Only the renderer splits its rear U cut.
  function visualPieces(p){
    if(!p.notch)return [p];
    const n=p.notch,a=(p.w-n)/2;
    return [{...p,d:p.d-n},...[0,a+n].map(dx=>({...p,x:p.x+dx,y:p.y+p.d-n,w:a,d:n}))];
  }
  function geometry(c,fallback){
    if(CornerUI.has(c))return CornerUI.model(c,board(c,fallback)).pieces;
    const cfg=config(c);if(!cfg)return null;const t=board(c,fallback),{w,h,d}=c,depth=d-(cfg.back==='overlay'?3:0),p=[],mat=colors[materials.indexOf(c.material)]||colors[0];
    const add=(name,x,y,z,w,d,h,kind='panel',color=mat,cut=null)=>{if(w>0&&d>0&&h>0)p.push({name,x,y,z,w,d,h,kind,color,cut})};
    if(cfg.purpose==='hood'){
      if(kitError(c,t))return [];
      const {panelH,motorH,duct,shelves}=cfg,mask=motorH+2,z0=panelH+mask;
      const span=w-2*t,back=d-23;
      for(const [x,name] of [[0,'Bok lewy'],[w-t,'Bok prawy']])
        add(name,x,0,panelH,t,d,h-panelH,'panel',mat,[h-panelH,d]);
      add('Maskownica okapu',t,0,panelH,span,t,mask,'panel',mat,[span,mask]);
      const plate=(name,z)=>{
        add(name,t,0,z,span,back,t,'panel',mat,[span,back]);
        p.at(-1).notch=duct;
      };
      plate('Dno',z0);plate('Góra',h-t);
      for(let i=1;i<=shelves;i++)plate('Półka '+i,z0+Math.round(i*(h-t-z0)/(shelves+1)));
      add('Plecy HDF 3 mm cofnięte',t,back,z0,span,3,h-z0,'hdf','#c7d1cb',[h-z0,span]);
      add('Okap teleskopowy',t+2,t,panelH,span-4,back-t,motorH,'appliance','#879492');
      add('Panel wysuwany',1,-t,0,w-2,d+t,panelH,'appliance','#9aacaa');
      add('Uchwyt okapu',w*.15,-t-2,panelH*.35,w*.7,2,panelH*.25,'appliance','#384846');
      add('Kanał okapu',(w-duct)/2+5,back-duct+5,z0-2,duct-10,duct-10,h-z0+2,'appliance','#aebbb9');
      return p;
    }
    const insetTop=cfg.location!=='floor'&&!sampleFit(c,cfg,t),top=(!insetTop&&(cfg.roof==='full'||cfg.roof==='rails'))?t:0,capX=insetTop?t:0,capW=w-2*capX;
    add('Dno',0,0,0,w,depth,t,'panel',mat,[w,depth]);add('Bok lewy',0,0,t,t,depth,h-t-top,'panel',mat,[h-t-top,depth]);add('Bok prawy',w-t,0,t,t,depth,h-t-top,'panel',mat,[h-t-top,depth]);
    if(cfg.roof==='full')add('Góra',capX,0,h-t,capW,depth,t,'panel',mat,[capW,depth]);
    if(cfg.roof==='rails'){const r=Math.min(100,depth/3);add('Pasek przedni',capX,0,h-t,capW,r,t,'panel',mat,[capW,r]);add('Pasek tylny',capX,depth-r,h-t,capW,r,t,'panel',mat,[capW,r])}
    if(cfg.roof==='vertical'){const z=h-103;add('Pasek przedni',t,3,z,w-2*t,t,100,'panel',mat,[w-2*t,100]);add('Pasek tylny',t,depth-t,z,w-2*t,t,100,'panel',mat,[w-2*t,100])}
    if(cfg.roof==='lowered'){const r=Math.min(100,depth/3);add('Pasek przedni (schemat)',t,0,h-140,w-2*t,r,t,'panel',mat,[w-2*t,r]);add('Pasek tylny (schemat)',t,depth-r,h-140,w-2*t,r,t,'panel',mat,[w-2*t,r])}
    if(cfg.back==='overlay')add('Plecy HDF 3 mm',2,depth,2,w-4,3,h-4,'hdf','#afc6b8',[w-4,h-4]);
    if(cfg.back==='groove')add('Plecy HDF (frez do ustalenia)',t-3,d-23,t-3,w-2*t+6,3,h-2*t+6,'hdf','#afc6b8',null);
    if(cfg.back==='board')add('Plecy – płyta',t,d-t,t,w-2*t,t,h-t-(cfg.roof==='full'||cfg.roof==='rails'?t:0),'panel',mat,[w-2*t,h-t-(cfg.roof==='full'||cfg.roof==='rails'?t:0)]);
    if(cfg.back==='partial'){const ph=cfg.purpose==='hob'?h-160:Math.min(116,h-4);add('Plecy częściowe (schemat)',2,d-3,2,w-4,3,ph,'hdf','#afc6b8',null)}
    if(['legs','plinth'].includes(cfg.support)){
      // GTV PDF 556: DAP77 plate 40 × 48. 44 mm is a layout choice, not a drilling datum.
      const ref=sampleFit(c,cfg,t),halfX=ref?20:16,halfY=ref?24:16,side=ref?44:Math.max(halfX,t),front=Math.min(60,depth/3),count=Math.max(2,Math.ceil((w-2*side)/900)+1);
      const xs=Array.from({length:count},(_,i)=>side+i*(w-2*side)/(count-1));
      for(const [i,x] of xs.entries())for(const [j,y] of [front,depth-front].entries()){add('Nóżka',x-halfX,y-halfY,-cfg.leg,2*halfX,2*halfY,cfg.leg,'support','#566761');p.at(-1).role='leg-'+(i===0?'left':i===xs.length-1?'right':'middle-'+i)+'-'+(j===0?'front':'rear')}
      if(cfg.support==='plinth')add('Cokół',0,Math.max(0,front-20),-cfg.leg,w,t,cfg.leg-3,'panel',mat,[w,cfg.leg-3])
    }
    // Equipment envelopes use the existing illustrative presets. No board cuts.
    const ax=t+Math.max(0,(w-2*t)*.08),aw=(w-2*t)*.84,ad=Math.min(depth*.6,depth-2*t);
    if(cfg.purpose==='sink'){const bowlH=Math.min(180,h*.32),z=h-bowlH,by=depth*.23,m=6,col='#b0c6c3';add('Dno komory zlewu',ax,by,z,aw,ad,m,'appliance',col);add('Komora zlewu – przód',ax,by,z+m,aw,m,bowlH-m,'appliance',col);add('Komora zlewu – tył',ax,by+ad-m,z+m,aw,m,bowlH-m,'appliance',col);for(const x of [ax,ax+aw-m])add('Komora zlewu – bok',x,by+m,z+m,m,ad-2*m,bowlH-m,'appliance',col);add('Odpływ',w/2-16,depth*.48,z-65,32,32,65,'appliance','#7e928c');add('Odpływ do tyłu',w/2-16,depth*.48,z-65,32,depth*.52,22,'appliance','#7e928c');add('Bateria',w/2-10,by+ad-18,h,20,20,105,'appliance','#a5b8b2');add('Wylewka',w/2-10,by+ad-78,h+85,20,80,20,'appliance','#a5b8b2')}
    if(cfg.purpose==='hob')add('Płyta grzewcza',ax,depth*.17,h-25,aw,ad,28,'appliance','#536661');
    if(['oven','microwave'].includes(cfg.purpose)){const z=cfg.location==='built'?h*.42:Math.min(120,h*.15);add('Podparcie urządzenia (schemat)',t,0,Math.max(t,z-t),w-2*t,depth*.8,t,'reference',mat);add('Urządzenie',ax,8,z,aw,depth*.7,Math.min(cfg.purpose==='oven'?590:350,h-z-40),'appliance','#889c98');if(p.at(-1)?.name==='Urządzenie')p.at(-1).deviceType=cfg.purpose}
    if(cfg.kit)for(const a of kitchen(c,fallback).inside){
      add(a.name,a.x,a.y,a.z,a.w,a.d,a.h,a.kind,a.kind==='panel'?mat:a.name==='Lodówka'?'#bcc8c5':'#303a3e',a.kind==='panel'?[a.w,a.d]:null);
      if(a.deviceType&&p.at(-1)?.name===a.name)p.at(-1).deviceType=a.deviceType;
    }
    if(!cfg.kit&&cfg.purpose==='fridge'){
      add('Lodówka',ax,8,t,aw,depth*.75,h-2*t,'appliance','#becac6');
      if(p.at(-1)?.name==='Lodówka')p.at(-1).deviceType='fridge';
    }
    return p;
  }
  // Cabinet-local mm: X right, Y from front to back, Z up.
  // Workshop positions only; fastener geometry is nominal, not a CNC program.
  const constructionPolicy=Object.freeze({version:1,front:20,rear:2,sideClearance:1,longInset:50,shortInset:20,maxPitch:250,backPitch:150,pinInset:50,pinContact:2});
  function partition(span,ratio,t){const offset=span*ratio,valid=Number.isFinite(offset)&&offset-t/2>=1&&span-offset-t/2>=1;return {offset,thickness:t,valid}}
  function shelfSettings(n){const s=n?.shelfConfig;return {version:1,kind:s?.version===1&&s.kind==='adjustable'?'adjustable':'fixed',front:s?.version===1&&Number.isFinite(s.front)?clamp(s.front,0,200):constructionPolicy.front,rear:constructionPolicy.rear}}
  function resolveConstruction(c,fallback){
    if(Array.isArray(c.panels)){
      const g=BoardUI.geometry(c);
      if(c.appliances)g.shell=ApplianceUI.resolve(c,g.shell,fallback);
      return g;
    }
    if(CornerUI.has(c)){
      const m=CornerUI.model(c,board(c,fallback));
      return {version:1,reference:false,kit:null,policy:'corner-preview',shell:m.pieces.map((p,i)=>({...p,id:c.id+'/corner/'+i})),
        interior:[],openings:[],connections:[],mounts:[],supportSites:[],warnings:[],collisionReport:{blocked:[],supportConflicts:[],clashes:[],unresolved:[]},productionReady:false};
    }
    const t=board(c,fallback),cfg=config(c),policy=constructionPolicy,raw=geometry(c,fallback),warnings=[],interior=[],openings=[],connections=[],mounts=[],supportSites=[],blocked=[];
    const reference=sampleFit(c,cfg,t);
    const issue=(id,message)=>{if(!warnings.some(w=>w.id===id&&w.message===message))warnings.push({id,message})};
    const baseShell=(raw||[]).map((p,i)=>({...p,id:c.id+'/shell/'+(p.name==='Nóżka'?p.role||'leg-'+i:({Dno:'bottom','Bok lewy':'left','Bok prawy':'right',Góra:'top','Pasek przedni':'front-rail','Pasek tylny':'rear-rail'}[p.name]||(p.name.startsWith('Plecy')?'back':p.name.startsWith('Pasek')?(p.name.includes('przedni')?'front-rail':'rear-rail'):'item-'+i)))}));
    const shell=ApplianceUI.resolve(c,c.boardEdits?BoardMode.resolve(c,baseShell):baseShell,t);
    const box=(id,name,x,y,z,w,d,h,cut,extra={})=>({...extra,id,name,x,y,z,w,d,h,cut,kind:'panel',color:colors[materials.indexOf(c.material)]||colors[0]});
    // Preserve the old shell and do not infer its assembly method.
    const expected=raw?shell.filter(p=>p.kind==='panel'&&p.name!=='Cokół'):[],rear=shell.find(p=>p.name.startsWith('Plecy'));
    const limit=rear?rear.y:raw?Math.min(c.d,...shell.filter(p=>p.name==='Bok lewy'||p.name==='Bok prawy').map(p=>p.d)):c.d-t;
    if(c.reference==='gtv18-v1'&&!reference)issue('reference','Zmieniono konstrukcję wzorca. Sprawdź ponownie dobór okuć i podparcie.');
    if(!raw)issue('legacy','Starszy korpus: otwórz Ustawienia korpusu, aby wyznaczyć mocowania konstrukcji.');
    if(cfg?.back==='groove'||cfg?.back==='partial')issue('back','Plecy cofnięte lub częściowe: obróbka i mocowania wymagają osobnego potwierdzenia.');
    if(cfg?.location==='wall')issue('wall','Zawieszenie: pokazano strefy do doboru zawieszek, nie otwory ani kotwy. Wymaga właściwego systemu i oceny ściany oraz nośności.');
    if(cfg&&!['general','open','cargo'].includes(cfg.purpose))issue('appliance','AGD/instalacje: przestrzeń i mocowania urządzenia nie są zweryfikowane.');
    if(t!==18)issue('board','Profil mocowań dotyczy płyty 18 mm. Pozostałe grubości: tylko geometria.');
    // A partition borders a face only when its plane is the actual edge of the
    // opening. Following the touching children avoids flushing unrelated shelves.
    function meetsFace(n,axis,high){
      if(n.frontConfig||n.front||n.kind==='drawers'&&n.drawerConfig?.fit!=='internal')return true;
      if(!n.axis)return false;
      if(n.axis===axis)return meetsFace(high?n.b:n.a,axis,high);
      return meetsFace(n.a,axis,high)||meetsFace(n.b,axis,high);
    }
    function walk(n,x,z,w,h,bounds,behind=null){
      behind=behind||n.frontConfig?.fit||(n.front==='Wpuszczany'?'inset':n.front?'overlay':null);
      if(!(w>0&&h>0)){issue(n.id,'Pole ma nieprawidłowy wymiar.');return}
      openings.push({id:n.id,x,z,w,h});
      if(!n.axis)return;
      const isX=n.axis==='x',s=partition(isX?w:h,n.ratio,t);
      if(!s.valid){issue(n.id,'Brak miejsca na płytę o zadanej grubości. Zmień podział.');return}
      const id=c.id+'/interior/'+n.id,settings=shelfSettings(n),adjustable=!isX&&settings.kind==='adjustable';
      const boundary=!behind&&(meetsFace(n.a,n.axis,true)||meetsFace(n.b,n.axis,false));
      const y=boundary?0:Math.max(isX?policy.front:settings.front,behind==='inset'?t+2:0);
      const depth=limit-y-settings.rear,side=adjustable?policy.sideClearance:0;
      let p;
      if(isX)p=box(id,'Przegroda',x+s.offset-t/2,y,z,t,depth,h,[h,depth],{nodeId:n.id,axis:'x',supports:[bounds.bottom,bounds.top]});
      else p=box(id,adjustable?'Półka wyjmowana':'Półka stała',x+side,y,z+h-s.offset-t/2,w-2*side,depth,t,[w-2*side,depth],{nodeId:n.id,axis:'y',adjustable,supports:[bounds.left,bounds.right]});
      if(p.w>0&&p.h>0&&p.d>0)interior.push(p);else issue(n.id,'Brak przestrzeni na półkę lub przegrodę przy wybranym cofnięciu.');
      if(isX){walk(n.a,x,z,s.offset-t/2,h,{...bounds,right:id},behind);walk(n.b,x+s.offset+t/2,z,w-s.offset-t/2,h,{...bounds,left:id},behind)}
      else{walk(n.a,x,z+h-s.offset+t/2,w,s.offset-t/2,{...bounds,bottom:id},behind);walk(n.b,x,z,w,h-s.offset-t/2,{...bounds,top:id},behind)}
    }
    const root=c.id+'/shell/';
    if(cfg?.purpose==='hood'){
      issue('appliance','Okap teleskopowy · sprawdź wymiary, wycięcia i pionowy wylot według instrukcji urządzenia.');
      if(c.tree?.axis||c.tree?.front||c.tree?.frontConfig||c.tree?.kind!=='empty')issue('hood-tree','Istniejące wyposażenie wymaga sprawdzenia przed zmianą na okap.');
    }else walk(c.tree,t,t,c.w-2*t,c.h-2*t,{left:root+'left',right:root+'right',bottom:root+'bottom',top:root+'top'});
    if(c.boardEdits)interior.splice(0,interior.length,...BoardMode.resolve(c,interior));
    const panels=[...expected,...interior],byId=new Map(panels.map(p=>[p.id,p]));
    // A shared face is intentional. Only positive volume on all axes is a clash.
    const clashes=[];
    function checkPair(a,b,appliance=false){
      const size=['x','y','z'].map((k,i)=>{
        const d=['w','d','h'][i];
        return Math.min(a[k]+a[d],b[k]+b[d])-Math.max(a[k],b[k]);
      });
      if(size.some(v=>v<=.001))return;
      const id=a.id+'>'+b.id;
      clashes.push({id,parts:[a.id,b.id],size,appliance});
      issue(id,appliance?a.name+' wchodzi w obszar AGD ('+b.name+'). Sprawdź wymiary urządzenia.':
        'Płyty nachodzą na siebie: '+a.name+' i '+b.name+'. Zmień podział.');
    }
    panels.forEach((a,i)=>{for(let j=0;j<i;j++)checkPair(a,panels[j])});
    for(const a of interior)for(const b of shell)if(b.kind==='appliance')checkPair(a,b,true);
    // Bounds of nominal swept shaft. Exact drill geometry is intentionally absent.
    function extent(m){const a=m.type==='dowel'?m.insertion.host:0,b=m.type==='dowel'?m.insertion.target:m.length??t;return [m.point.map((v,i)=>v-m.axis[i]*a),m.point.map((v,i)=>v+m.axis[i]*b)]}
    function envelope(m){const r=m.diameter/2+.5,[a,b]=extent(m);return a.map((v,i)=>[Math.min(v,b[i])-r,Math.max(v,b[i])+r])}
    function collision(m){const a=envelope(m),other=mounts.find(q=>{const b=envelope(q);return a.every((r,i)=>r[0]<b[i][1]&&r[1]>b[i][0])});if(other)return {kind:'fastener',id:other.id};
      // Do not pierce unrelated plates or enter through another board. Appliances
      // remain unverified envelopes and are not treated as precision obstacles.
      const [start,end]=extent(m),shaft=start.map((v,i)=>{const r=m.axis[i]?0:m.diameter/2+.5;return [Math.min(v,end[i])-r,Math.max(v,end[i])+r]});
      const before=m.point.map((v,i)=>v-m.axis[i]*.5);
      const obstacle=panels.find(p=>{if(p.id===m.hostId||p.id===m.targetId)return false;const b=[p.x,p.y,p.z],e=[p.x+p.w,p.y+p.d,p.z+p.h];
        return shaft.every((r,i)=>r[0]<e[i]-.01&&r[1]>b[i]+.01)||m.type!=='dowel'&&before.every((v,i)=>v>b[i]+.01&&v<e[i]-.01)});
      return obstacle?{kind:'panel',id:obstacle.id}:null;
    }
    function stations(lo,hi,inset,pitch){const length=hi-lo;if(length<2*inset+1)return [];const count=Math.max(2,Math.ceil((length-2*inset)/pitch)+1);return Array.from({length:count},(_,i)=>lo+inset+(length-2*inset)*i/(count-1))}
    const actualOverlap=(p,q,axis)=>{const a=axis==='x'?'w':axis==='y'?'d':'h';return [Math.max(p[axis],q[axis]),Math.min(p[axis]+p[a],q[axis]+q[a])]};
    const size=(p,i)=>p[['w','d','h'][i]],coords=p=>[p.x,p.y,p.z];
    function touches(a,b,i,sign,gap=0){const u=coords(a),v=coords(b);return Math.abs((sign>0?u[i]+size(a,i)-v[i]:u[i]-v[i]-size(b,i)) + sign*gap)<.01}
    function joint(host,target,i,sign,stationsAxis,center,lo,hi,type='confirmat',gap=0){
      if(type==='confirmat'&&cfg?.joinery==='hidden')type='dowel';
      const id=host.id+'>'+target.id+'/'+i+'/'+sign,record={id,hostId:host.id,targetId:target.id,type,mountIds:[]};
      connections.push(record);
      if(t!==18){record.status='unsupported';return}
      const isPin=type==='pin',isBack=type==='back',isDowel=type==='dowel',length=isPin?null:isBack?16:isDowel?30:50,diameter=isPin?5:isBack?3:isDowel?8:7,hostT=size(host,i);
      if(host.adjustable||target.adjustable&&!isPin){issue(id,'Płyta wyjmowana nie może być podporą stałego połączenia. Zmień ją na stałą.');record.status='unresolved';return}
      if(!isPin&&!touches(host,target,i,sign,gap)){issue(id,'Brak styku płyt w miejscu mocowania.');record.status='unresolved';return}
      if(isDowel&&(hostT<15||size(target,i)<21)){issue(id,'Za mało materiału na nominalne osadzenie kołka.');record.status='unresolved';return}
      if(!isPin&&!isDowel&&(length<=hostT||length-hostT>=size(target,i))){issue(id,'Łącznik nie mieści się w płytach.');record.status='unresolved';return}
      const inset=isPin?policy.pinInset:hi-lo>=140?policy.longInset:policy.shortInset,n=isBack?policy.backPitch:isPin?1e6:policy.maxPitch;
      const bases=stations(lo,hi,isBack?policy.shortInset:inset,n);
      if(!bases.length){issue(id,'Za mało miejsca na bezpieczne rozmieszczenie punktów.');record.status='unresolved';return}
      const a=coords(host),entry=isPin||isDowel?(sign>0?a[i]+hostT:a[i]):(sign>0?a[i]:a[i]+hostT),axis=[0,0,0];axis[i]=isPin?-sign:sign;
      const placed=[];
      for(let index=0;index<bases.length;index++){
        const point=[...center];point[i]=entry;
        let found=null;const reasons=[];
        for(const shift of [0,32,-32,64,-64,96,-96]){
          const v=bases[index]+shift;
          if(v<lo+(isBack?policy.shortInset:inset)-.001||v>hi-(isBack?policy.shortInset:inset)+.001)continue;
          if(placed.some(x=>Math.abs(x-v)<20))continue;
          point[stationsAxis]=v;
          const m={id:id+'/'+index,connectionId:id,hostId:host.id,targetId:target.id,type,stationsAxis,point:[...point],axis:[...axis],diameter,length,source:'workshop@1',drilling:null,face:['X','Y','Z'][i]+(isDowel?(sign>0?'+':'-'):(axis[i]>0?'-':'+')),local:point.map((v,k)=>v-a[k])};
          if(isDowel){m.insertion={host:12,target:18,nominal:true};m.mate={partId:target.id,face:['X','Y','Z'][i]+(sign>0?'-':'+'),local:point.map((v,k)=>v-coords(target)[k]),point:[...point]};}
          // Point lies on the named plate's face, at the common contact.
          if(point.some((q,k)=>k!==i&&(q<a[k]||q>a[k]+size(host,k))))continue;
          // Check the nominal shaft centre at BOTH entries and the side margin.
          const contact=isDowel?point:point.map((v,k)=>v+axis[k]*hostT);
          const edge=(p,at)=>coords(p).some((v,k)=>k!==i&&(at[k]-v<diameter/2-.001||v+size(p,k)-at[k]<diameter/2-.001));
          if(edge(host,point)||!isPin&&edge(target,contact)){reasons.push({kind:'edge',id:edge(host,point)?host.id:target.id});continue}
          const conflict=collision(m);
          if(!conflict){found=m;break}reasons.push(conflict);
        }
        if(found){mounts.push(found);record.mountIds.push(found.id);placed.push(found.point[stationsAxis])}else {blocked.push({id:id+'/'+index,connectionId:id,hostId:host.id,targetId:target.id,at:bases[index],reasons:reasons.filter((r,i,a)=>a.findIndex(x=>x.kind===r.kind&&x.id===r.id)===i)});issue(id,'Możliwa kolizja łączników lub brak dostępnego punktu.');}
      }
      record.status=record.mountIds.length===bases.length?'nominal':'unresolved';
      if(placed.slice().sort((a,b)=>a-b).some((v,i,a)=>i&&v-a[i-1]>n+.001)){issue(id,'Po ominięciu kolizji rozstaw punktów przekracza założenie warsztatowe.');record.status='unresolved';}
    }
    // Shell: detect real contacts, not prescribed points for a nominal rectangle.
    if(raw){
      for(const side of expected.filter(p=>p.id===root+'left'||p.id===root+'right')){
        for(const plate of expected.filter(p=>p!==side&&p.id!==root+'left'&&p.id!==root+'right'&&!p.name.startsWith('Plecy'))){
          const zsign=touches(plate,side,2,1)?1:touches(plate,side,2,-1)?-1:0;
          const [xl,xh]=actualOverlap(side,plate,'x'),[yl,yh]=actualOverlap(side,plate,'y'),[zl,zh]=actualOverlap(side,plate,'z');
          if(zsign&&xh-xl>=t-.01&&yh>yl)joint(plate,side,2,zsign,1,[(xl+xh)/2,0,0],yl,yh);
          else {const sign=touches(side,plate,0,1)?1:touches(side,plate,0,-1)?-1:0;
            if(sign&&yh>yl&&zh>zl){const vertical=plate.h>plate.d; joint(side,plate,0,sign,vertical?2:1,[0,(yl+yh)/2,(zl+zh)/2],vertical?zl:yl,vertical?zh:yh)}}
        }
      }
      // A board back touches the side faces and the upper/lower panels; use
      // the same joint machinery for these real contacts, not HDF screws.
      if(cfg.back==='board'&&rear){
        for(const p of expected.filter(p=>p!==rear)){
          if(p.id===root+'left'||p.id===root+'right'){
            const sign=p.id===root+'left'?1:-1,[lo,hi]=actualOverlap(p,rear,'z'),[yl,yh]=actualOverlap(p,rear,'y');
            if(hi>lo&&yh>yl&&touches(p,rear,0,sign))joint(p,rear,0,sign,2,[0,(yl+yh)/2,0],lo,hi);
          }else{
            const sign=touches(p,rear,2,1)?1:touches(p,rear,2,-1)?-1:0,[xl,xh]=actualOverlap(p,rear,'x'),[yl,yh]=actualOverlap(p,rear,'y');
            if(sign&&xh>xl&&yh>yl)joint(p,rear,2,sign,0,[0,(yl+yh)/2,0],xl,xh);
          }
        }
      }
      // Full overlay HDF only. Screws enter from the rear and are centred on supporting rear edges.
      if(cfg.back==='overlay'&&rear)for(const p of expected.filter(p=>Math.abs(p.y+p.d-rear.y)<.01)){
        const [xl,xh]=actualOverlap(p,rear,'x'),[zl,zh]=actualOverlap(p,rear,'z');if(xh<=xl||zh<=zl)continue;
        const vertical=p.h>p.w;
        joint(rear,p,1,-1,vertical?2:0,[p.x+p.w/2,0,p.z+p.h/2],vertical?zl:xl,vertical?zh:xh,'back');
      }
    }
    for(const p of interior){
      for(let j=0;j<2;j++){
        const i=p.axis==='y'?0:2,sign=j===0?1:-1,host=byId.get(p.supports[j]);
        const hosts=host?[host]:p.supports[j]===root+'top'&&p.axis==='x'&&cfg?.roof==='rails'?expected.filter(q=>q.name.startsWith('Pasek')&&touches(q,p,2,-1)&&actualOverlap(q,p,'x')[1]>actualOverlap(q,p,'x')[0]):[];
        if(!hosts.length){
          connections.push({id:p.id+'/missing/'+j,hostId:p.supports[j],targetId:p.id,status:'missing',mountIds:[]});
          issue(p.id,'Brak rzeczywistej płyty podpierającej.');continue}
        for(const h of hosts){
          const [lo,hi]=actualOverlap(p,h,'y');
          if(!(hi>lo)){
            connections.push({id:h.id+'>'+p.id+'/depth',hostId:h.id,targetId:p.id,status:'missing',mountIds:[]});
            issue(p.id,'Brak wspólnej głębokości mocowania.');continue}
          const point=[p.x+p.w/2,0,p.adjustable?p.z-(reference?7.5/2:policy.pinContact):p.z+p.h/2];
          if(p.adjustable&&!touches(h,p,i,sign,policy.sideClearance)){
            connections.push({id:h.id+'>'+p.id+'/support',hostId:h.id,targetId:p.id,status:'missing',mountIds:[]});
            issue(p.id,'Brak właściwego podparcia półki wyjmowanej.');continue}
          joint(h,p,i,sign,1,point,lo,hi,p.adjustable?'pin':'confirmat',p.adjustable?policy.sideClearance:0);
        }
      }
    }
    // Positioning only: no fictitious hole patterns, screw lengths or wall rail.
    const bottom=byId.get(root+'bottom');
    if(bottom)for(const leg of shell.filter(p=>p.kind==='support')){const point=[leg.x+leg.w/2,leg.y+leg.d/2,bottom.z];supportSites.push({id:leg.id+'/site',hostId:bottom.id,targetId:leg.id,type:'foot',point,local:point.map((v,i)=>v-coords(bottom)[i]),face:'Z-',axis:[0,0,1],region:[leg.w,leg.d],status:'planning',drilling:null})}
    if(cfg?.location==='wall'){
      for(const side of expected.filter(p=>p.id===root+'left'||p.id===root+'right')){
        const sign=side.id.endsWith('/left')?1:-1,backY=Math.min(side.y+side.d,limit),u=Math.min(60,backY-side.y),v=Math.min(60,side.h);
        if(u<=0||v<=0)continue;
        const point=[sign>0?side.x+side.w:side.x,backY-u/2,side.z+side.h-v/2];
        supportSites.push({id:side.id+'/hanger-site',hostId:side.id,targetId:null,type:'hanger',point,local:point.map((x,i)=>x-coords(side)[i]),face:sign>0?'X+':'X-',axis:[-sign,0,0],region:[u,v],status:'planning',drilling:null});
      }
    }
    // A support footprint is only a reservation: do not infer actual screw holes.
    const supportConflicts=[];
    for(const site of supportSites){
      // A foot outline gives no screw positions. Keep its placement guide only.
      if(site.type==='foot')continue;
      const i='XYZ'.indexOf(site.face[0]),axes=[0,1,2].filter(k=>k!==i);
      for(const m of mounts){const a=envelope(m);
        if(site.point[i]>=a[i][0]&&site.point[i]<=a[i][1]&&axes.every((k,j)=>a[k][0]<site.point[k]+site.region[j]/2&&a[k][1]>site.point[k]-site.region[j]/2))
          supportConflicts.push({siteId:site.id,mountId:m.id,hostId:site.hostId});
      }
    }
    // GTV catalogue PL 2025, PDF 258, 274, 556. Quantities come from actual relations.
    const kit=reference?[
      ['confirmat','GTV WK-CF0750-01','Konfirmat 7 × 50 · imbus 4',274],
      ['pin','GTV MR-ZSL011-01','Podpórka z nakładką · trzpień Ø5',258],
      ['foot','GTV NM-DAP77-100','Nóżka DAP77 · 100 + 7 mm',556],
      ['back','','Wkręt HDF 3 × 16 · do potwierdzenia',null]
    ].map(([type,sku,label,page])=>({type,sku,label,page,count:(type==='foot'?supportSites:mounts).filter(m=>m.type===type).length})):null;
    return {version:1,reference:!!reference,kit,policy:'workshop@1',shell,interior,openings,connections,mounts,supportSites,warnings,collisionReport:{blocked,supportConflicts,clashes,unresolved:connections.filter(c=>c.status!=='nominal').map(c=>c.id).concat(clashes.map(x=>x.id))},productionReady:false};
  }
  // Derive two per-plate marking entries from each physical fastener. The
  // nominal diameter belongs to the fastener, never to a pilot/step drill.
  function mountingPlan(g){
    const panels=[...g.shell,...g.interior].filter(p=>p.kind==='panel'||p.kind==='hdf');
    const sheets=panels.map((part,i)=>({part,code:'P'+String(i+1).padStart(2,'0'),faces:[]})).filter(s=>!s.part.shared);
    const index=new Map(sheets.map(s=>[s.part.id,s]));
    const dims=p=>[p.w,p.d,p.h],origin=p=>[p.x,p.y,p.z];
    const faceNames={'X-':'Lewa','X+':'Prawa','Y-':'Przednia','Y+':'Tylna','Z-':'Dolna','Z+':'Górna'};
    function add(partId,face,point,details){
      const sheet=index.get(partId);if(!sheet)return;
      const p=sheet.part,i='XYZ'.indexOf(face[0]),axes=[0,1,2].filter(k=>k!==i),d=dims(p),local=point.map((v,j)=>v-origin(p)[j]);
      // Looking at the named face from outside, its displayed axes must
      // have an outward cross product; minus faces are not transparent views.
      const flip=(i===1?-1:1)!==(face[1]==='+'?1:-1);
      const u=flip?d[axes[0]]-local[axes[0]]:local[axes[0]],v=local[axes[1]];
      const thicknessAxis=p.kind==='hdf'?1:d.indexOf(Math.min(...d));
      let f=sheet.faces.find(f=>f.face===face);
      if(!f){f={face,label:faceNames[face],kind:i===thicknessAxis?'surface':'edge',width:d[axes[0]],height:d[axes[1]],uAxis:'XYZ'[axes[0]]+(flip?'-':'+'),vAxis:'XYZ'[axes[1]]+'+',points:[]};sheet.faces.push(f)}
      f.points.push({...details,u,v,local,point:[...point]});
    }
    for(const [i,m] of g.mounts.entries()){
      const code='M'+String(i+1).padStart(2,'0'),host=index.get(m.hostId)?.part,target=index.get(m.targetId)?.part;
      const common={id:m.id,code,type:m.type,diameter:m.diameter,drilling:null};
      add(m.hostId,m.face,m.point,{...common,role:m.type==='pin'?'support':'entry',otherCode:index.get(m.targetId)?.code});
      if(m.type==='pin'||!host||!target)continue;
      const axis=m.axis.findIndex(v=>v!==0);
      const point=m.mate?.point??m.point.map((v,j)=>v+m.axis[j]*dims(host)[axis]);
      const face=m.mate?.face??'XYZ'[axis]+(m.axis[axis]>0?'-':'+');
      add(m.targetId,face,point,{...common,role:'mate',otherCode:index.get(m.hostId)?.code});
    }
    for(const [i,m] of g.supportSites.entries())add(m.hostId,m.face,m.point,{id:m.id,code:'S'+(i+1),type:m.type,role:'planning',region:m.region,drilling:null});
    return sheets;
  }
  // Stages describe the actual parts and their dependencies, not a validated
  // tool-access or load-bearing assembly sequence. Fixed partitions belong
  // to the open structure; recessed backs cannot be added like overlay HDF.
  function assemblyPlan(g){
    const sheets=mountingPlan(g),shell=g.shell.filter(p=>p.kind==='panel'&&!p.name.startsWith('Plecy')&&p.name!=='Cokół'),back=g.shell.filter(p=>p.name.startsWith('Plecy')),fixed=g.interior.filter(p=>!p.adjustable),loose=g.interior.filter(p=>p.adjustable),support=g.shell.filter(p=>p.kind==='support'||p.name==='Cokół'&&!p.shared);
    if(!shell.length)return [];
    const steps=[],assembled=[];
    const step=(key,title,description,parts,add=true)=>{if(!parts.length&&key!=='square')return;const focus=parts.map(p=>p.id);if(add)assembled.push(...focus.filter(id=>!assembled.includes(id)));steps.push({key,title,description,focus,visible:add?[...assembled]:focus})};
    step('prepare','Przygotuj płyty','Porównaj oznaczenia i wymiary. Sprawdź sposób wiercenia dla wybranego łącznika.',sheets.map(s=>s.part),false);
    const overlay=back.filter(p=>p.name==='Plecy HDF 3 mm'),inside=back.filter(p=>!overlay.includes(p));
    if(g.reference){
      const bottom=shell.find(p=>p.id.endsWith('/bottom')),sides=shell.filter(p=>p.id.endsWith('/left')||p.id.endsWith('/right'));
      const roof=shell.filter(p=>!sides.includes(p)&&p!==bottom);
      const diag=Math.hypot(bottom.w,roof[0].z+roof[0].h).toFixed(1).replace('.',',');
      step('test','Sprawdź na odpadzie','Zestaw dwie płyty 18 mm pod kątem prostym. Dobierz wiercenie do karty łącznika. Sprawdź połączenie, zagłębienie łba i osadzenie podpórki przed obróbką części.',[bottom,sides[0]],false);
      step('pins','Oznacz wnętrze boków','Połóż boki lustrzanie. Zaznacz przód i dół. Zaznacz podpórki od środka.',sides,false);
      step('base','Połącz dno z bokami','Podeprzyj oba boki. Dno przykrywa ich dolne krawędzie. Sprawdź równość przodów. Wkręć konfirmaty od spodu.',[bottom,...sides]);
      step('roof',roof.length===1?'Nałóż górę':'Nałóż oba paski',(roof.length===1?'Wyrównaj krawędzie z bokami.':'Jeden pasek z przodu, drugi z tyłu. Zostaw środek otwarty.')+' Wkręć konfirmaty od góry.',roof);
      step('square','Porównaj przekątne','Zmierz obie przekątne zewnętrzne. Każda powinna mieć około '+diag+' mm. Wyrównaj korpus przed zamocowaniem pleców.',[]);
      step('back','Zamocuj plecy HDF','Połóż korpus przodem na zabezpieczonym podłożu. Wyśrodkuj HDF po 2 mm od krawędzi. Sprawdź przekątne ponownie.',overlay);
      step('support','Przymierz nóżki','Sprawdź płytki na spodzie dna. Złote prostokąty to obrysy. Potwierdź nośność, wkręty i dostęp do konfirmatów przed montażem. Po ustawieniu wypoziomuj korpus.',support);
      step('shelves','Włóż półkę','Osadź cztery podpórki. Sprawdź, czy półka opiera się na wszystkich i nie kołysze się. Cofnięcie od przodu: '+loose[0].y+' mm.',loose);
      return steps;
    }
    const duct=shell.filter(p=>p.notch);
    if(duct.length)step('duct','Przymierz kanał okapu','Sprawdź wymiary z instrukcją okapu. Wycięcia od tyłu na środku płyt muszą się pokrywać. Oklej ich trzy krawędzie.',duct,false);
    step('structure','Złóż konstrukcję','Złóż boki, dno i górę lub paski. Stałe podziały i plecy wewnętrzne dopasuj przed zamknięciem korpusu; sprawdź dostęp do łączników.',[...shell,...fixed,...inside]);
    step('square','Sprawdź przekątne',overlay.length?'Ustaw korpus bez przekoszenia, zanim zamocujesz plecy nakładane.':'Porównaj obie przekątne i wyrównaj korpus.',[],true);
    step('back','Zamocuj plecy nakładane','Sprawdź równe przekątne i punkty na tylnych krawędziach.',overlay);
    step('support','Zaplanuj podparcie','Złote strefy nie są rozstawem otworów. Dobierz rzeczywiste okucia i sprawdź nośność.',support.length?support:g.supportSites.length?shell.filter(p=>g.supportSites.some(m=>m.hostId===p.id)):[]);
    step('shelves','Włóż półki wyjmowane','Dopiero po zamknięciu konstrukcji włóż podpórki i dopasuj półki.',loose);
    return steps;
  }
  function art(key){let shell='<path d="M16 20L37 10H92L71 20V75H16Z" fill="#dfc5a5"/><path d="M71 20L92 10V65L71 75Z" fill="#bba383"/><path d="M22 26H65V69H22Z" fill="#f0eee7"/><path d="M22 69L35 62H65V69Z" fill="#cbb393"/>';let mark='';
    if(key==='screw'||key==='hidden'){return '<svg class="drawer-art" viewBox="0 0 108 88" aria-hidden="true"><rect x="14" y="12" width="80" height="18" rx="1" fill="#e1ceb2" stroke="#9e845e"/><rect x="44" y="30" width="20" height="46" fill="#e1ceb2" stroke="#9e845e"/>'+(key==='screw'?'<path d="M54 12V55" stroke="#596b75" stroke-width="5"/><path d="M48 13H60" stroke="#596b75" stroke-width="4"/>':'<rect x="50" y="18" width="8" height="30" rx="3" fill="#b18c52" stroke="#946c32"/>')+'</svg>'}
    if(key==='counter')mark='<path d="M12 17L37 5H96L71 17Z" fill="#7b8b83"/><path d="M23 75V84M64 75V84" stroke="#66756e" stroke-width="5"/>';
    if(key==='wall')mark='<path d="M7 8V86M7 27H16M7 56H16" stroke="#79a691" stroke-width="3"/>';
    if(key==='floor')mark='<path d="M23 75V84M64 75V84" stroke="#66756e" stroke-width="5"/>';if(key==='built')mark='<path d="M8 3H96V85H8Z" fill="none" stroke="#6e9a85" stroke-dasharray="3 3"/>';if(key==='fridge')mark='<path d="M8 3H96V85H8Z" fill="none" stroke="#6e9a85" stroke-dasharray="3 3"/><rect x="22" y="26" width="43" height="43" rx="2" fill="#bccac5"/><path d="M22 47H65M59 31V43M59 52V63" stroke="#61796d"/>';
    if(key==='sink')mark='<path d="M20 20L37 12H87L70 20Z" fill="#8ea9a2"/><path d="M27 21H61L56 38H32Z" fill="#afc6c1"/><path d="M46 20V10Q46 4 54 7V12M44 38V49H58V56" stroke="#577b70" stroke-width="2" fill="none"/>';
    if(key==='hob')mark='<path d="M16 20L37 10H92L71 20Z" fill="#4c615b"/><ellipse cx="43" cy="15" rx="7" ry="3" fill="none" stroke="#c6d9cd"/><ellipse cx="67" cy="15" rx="7" ry="3" fill="none" stroke="#c6d9cd"/>';
    if(['oven','microwave','dishwasher'].includes(key))mark='<rect x="22" y="26" width="43" height="43" rx="2" fill="#8a9b96"/><rect x="27" y="37" width="33" height="25" rx="1" fill="'+(key==='dishwasher'?'#dce4df':'#465d54')+'"/><path d="M28 34H58" stroke="#ebeee9"/>';
    if(CornerUI.is(key))return '<svg class="drawer-art" viewBox="0 0 108 88"><path fill="#e4caab" stroke="#917756" d="M17 10H91V42L'+(key==='corner45'?'49 78':'49 42V78')+'H17Z"/><path stroke="#08796c" stroke-width="4" fill="none" d="'+(key==='corner45'?'M49 78L91 42':key==='cornerFold'?'M49 78V42H91':'M49 78V46M54 42H91')+'"/>'+(key==='cornerFold'?'<circle cx="49" cy="42" r="5" fill="#08796c"/>':'')+'</svg>';
    if(key==='corner')mark='<path d="M16 20H44V75H16Z" fill="#ad9174"/><path d="M45 20L69 48L45 75" fill="none"/>';
    if(key==='stack')mark='<path d="M17 33H70V46H17ZM17 48H70V65H17Z" fill="#475957"/>';
    if(key==='hood')mark='<path d="M34 26H53V43L65 50H22L34 43Z" fill="#9aaca3"/>';if(key==='cargo'||key==='open')mark='<path d="M22 39H65M22 55H65" stroke="#7c9a89" stroke-width="3"/>';
    if(['overlay','groove','board','none'].includes(key))mark=key==='none'?'':`<rect x="${key==='overlay'?16:24}" y="${key==='overlay'?20:28}" width="${key==='overlay'?55:39}" height="${key==='overlay'?55:39}" fill="${key==='board'?'#c5a77e':'#8cb7a1'}" opacity=".8"/>`;
    if(key==='rails'||key==='full')mark=key==='full'?'<path d="M16 20L37 10H92L71 20Z" fill="#8cb7a1"/>':'<path d="M16 20L22 17H77L71 20ZM31 13L37 10H92L86 13Z" fill="#8cb7a1"/>';
    return `<svg class="drawer-art" viewBox="0 0 108 88" aria-hidden="true"><g stroke="#829587" stroke-width=".8" stroke-linejoin="round">${shell}${mark}</g></svg>`;
  }
  function preview(c,fallback,explode=false,reverse=false,gapValue=3){if(CornerUI.has(c))return CornerUI.planSVG(c,board(c,fallback),gapValue);const source=geometry(c,fallback);if(!source?.length)return '';const pieces=source.flatMap(visualPieces);
    if(config(c)?.kit)for(const f of kitchen(c,fallback).faces)pieces.push({...f,color:f.action==='fixed'?'#b59d80':'#dfc5a5'});const gap=explode?Math.min(100,c.w*.12):0,points=[];const a=reverse?-0.63:0.63,co=Math.cos(a),si=Math.sin(a),e=.42;const proj=(x,y,z)=>[x*co+y*si,(x*si-y*co)*Math.sin(e)-z*Math.cos(e),(x*si-y*co)*Math.cos(e)+z*Math.sin(e)];
    for(const k of pieces){const x=k.x+(k.name==='Bok lewy'?-gap:k.name==='Bok prawy'?gap:0),y=k.y+(k.name.startsWith('Plecy')?gap:0),z=k.z+(k.name==='Dno'?-gap:k.name==='Góra'||k.name.startsWith('Pasek')?gap:0);const {w,d,h}=k,p=[[x,y,z],[x+w,y,z],[x+w,y+d,z],[x,y+d,z],[x,y,z+h],[x+w,y,z+h],[x+w,y+d,z+h],[x,y+d,z+h]].map(v=>proj(...v));const fs=[[[0,1,5,4],co,.97],[[1,2,6,5],si,.81],[[2,3,7,6],-co,.84],[[3,0,4,7],-si,.86],[[4,5,6,7],1,1.04]];for(const [ids,vis,shade] of fs){if(vis<=0)continue;const face=ids.map(i=>p[i]);points.push({face,depth:face.reduce((s,n)=>s+n[2],0)/4,color:k.color,shade,kind:k.kind})}}
    const all=points.flatMap(p=>p.face),xs=all.map(p=>p[0]),ys=all.map(p=>p[1]),minx=Math.min(...xs),maxx=Math.max(...xs),miny=Math.min(...ys),maxy=Math.max(...ys),s=Math.min(285/Math.max(1,maxx-minx),255/Math.max(1,maxy-miny));return points.sort((a,b)=>a.depth-b.depth).map(p=>`<polygon points="${p.face.map(v=>`${180+(v[0]-(minx+maxx)/2)*s},${150+(v[1]-(miny+maxy)/2)*s}`).join(' ')}" fill="${p.color}" fill-opacity="${p.kind==='appliance'?0.55:1}" stroke="#70877b" stroke-width=".7" ${p.kind==='appliance'?'stroke-dasharray="3 2"':''}/>`).join('')+`<text x="180" y="302" text-anchor="middle" fill="#465f54" font-size="12">${c.w} × ${c.h} × ${c.d} mm</text>`}
  function mount(el,existing,projectBoard,actions){let cfg=existing?config(existing)||defaults('built'):defaults(actions.initialLocation||'counter',actions.initialPurpose),w=existing?.w??locations[cfg.location][1],h=existing?.h??locations[cfg.location][2],d=existing?.d??locations[cfg.location][3],material=existing?.material||'Dąb naturalny',advanced=false,exploded=false,reverse=false;
    if(!existing&&CornerUI.is(cfg.purpose))w=d=860;
    const oldTree=existing?.tree;
    const vacant=n=>n?.kind==='empty'&&!n.front&&!n.frontConfig&&!n.axis;
    const standardShelf=existing?.cabinetConfig?.purpose==='corner'&&oldTree?.axis==='y'&&oldTree.ratio===.5&&
      !oldTree.front&&!oldTree.frontConfig&&oldTree.shelfConfig?.kind==='adjustable'&&oldTree.shelfConfig.front===10&&
      vacant(oldTree.a)&&vacant(oldTree.b);
    function draft(){return {w,h,d,material,cabinetConfig:{...cfg}}}function issue(){
      if((CornerUI.is(cfg.purpose)||cfg.purpose==='hood')&&existing?.tree&&(existing.tree.axis||existing.tree.front||existing.tree.frontConfig||existing.tree.kind!=='empty'))
        return 'W tym korpusie jest wyposażenie. Dodaj osobną szafkę.';
      return kitError(draft(),cfg.board??projectBoard,actions.gap);
    }
    function valid(){const t=cfg.board??projectBoard;return !issue()&&cfg.purpose!=='dishwasher'&&Object.entries({w,h,d}).every(([key,v])=>{const [lo,hi]=sizeRange(cfg,key);return Number.isFinite(v)&&v>=lo&&v<=hi})&&w>2*t+20&&h>2*t+20&&d>t+30&&(!['legs','plinth'].includes(cfg.support)||Number.isFinite(cfg.leg)&&cfg.leg>=50&&cfg.leg<=300)}
    const cards=(id,choices,value,graphic=true)=>`<div class="drawer-cards cabinet-cards" id="${id}">${choices.map(([v,n])=>`<button type="button" class="drawer-card" data-cab-key="${id}" data-cab-value="${v}" aria-pressed="${v===value}">${graphic?art(v):''}<span>${esc(n)}</span></button>`).join('')}</div>`;
    const field=(id,n,v,min,max)=>`<label class="field">${n}<input type="number" id="cab-${id}" min="${min}" max="${max}" value="${Number.isFinite(v)?v:''}"></label>`;
    let previousDecor=material==='Biały'?'Dąb naturalny':material;
    const fields=()=>`<div class="cabinet-dim">${field('w',CornerUI.is(cfg.purpose)?'Ramię A':'Szer. [mm]',w,...sizeRange(cfg,'w'))}${field('h','Wys. [mm]',h,...sizeRange(cfg,'h'))}${field('d',CornerUI.is(cfg.purpose)?'Ramię B':'Głęb. [mm]',d,...sizeRange(cfg,'d'))}</div>`;
    function setup(){
      if(!cfg.kit)return '';
      let out='';
      if(cfg.purpose==='hood'){
        return '<div class="drawer-label">Okap teleskopowy · wylot w górę</div>'+
          cards('doors',[['1','1 front'],['2','2 fronty']],String(cfg.doors),false)+
          field('shelves','Liczba półek',cfg.shelves,0,3)+
          field('panelH','Wysokość panelu [mm]',cfg.panelH,10,150)+
          field('motorH','Obudowa nad panelem [mm]',cfg.motorH,50,600)+
          field('duct','Wycięcie na kanał [mm]',cfg.duct,80,350)+
          '<div class="drawer-note">Wysokość szafki razem z panelem. Sprawdź wymiary w instrukcji okapu.</div>';
      }
      if(CornerUI.is(cfg.purpose)){
        out=field('arm','Głębokość boku [mm]',cfg.arm,150,1200);
        if(cfg.purpose!=='cornerL')out+='<div class="drawer-label">Zawiasy główne</div>'+cards('hand',[['left','Lewe'],['right','Prawe']],cfg.hand,false);
        out+=cards('inside',[['shelf','Półki'],['spin','Karuzela ¾']],cfg.carousel?'spin':'shelf',false);
        if(!cfg.carousel)out+=field('shelves','Liczba półek',cfg.shelves,0,8);
        return out;
      }
      if(cfg.purpose==='stack')out=field('sill','Dół piekarnika od dna [mm]',cfg.sill,50,2500)+field('ovenH','Wnęka piekarnika [mm]',cfg.ovenH,200,1200)+field('microH','Wnęka mikrofali [mm]',cfg.microH,200,1000);
      if(cfg.purpose==='fridge')out=field('niche','Wysokość wnęki [mm]',cfg.niche,400,3000)+field('splitHeight','Podział drzwi od dna [mm]',cfg.splitHeight,100,2500);
      if(cfg.purpose==='corner')out=field('blind','Do osi szczeliny [mm]',cfg.blind,100,1500)+'<div class="drawer-note">Sprawdź miejsce na uchwyty w narożniku.</div>';
      if(cfg.purpose==='corner'&&cfg.location==='counter'&&(!existing||standardShelf||vacant(oldTree)))out+=cards('baskets',[['shelf','Półka'],['swing','Nerka'],['slide','Kosze wysuwane']],cfg.baskets,false);
      if(cfg.purpose!=='cargo')out+='<div class="drawer-label">'+(cfg.purpose==='corner'?'Ślepa strona':'Zawiasy')+'</div>'+cards('hand',[['left','Lewa'],['right','Prawa']],cfg.hand,false);
      return out;
    }
    function refresh(){
      if(!existing&&cfg.support==='plinth')cfg.support='legs';
      const c=draft(),o=options(cfg),ok=valid(),t=cfg.board??projectBoard;
      if(existing?.cabinetConfig?.support!=='plinth')o.support=o.support.filter(v=>v!=='plinth');
      const location=actions.direct&&!advanced?'':'<div class="drawer-label">Gdzie będzie mebel?</div>'+cards('location',Object.entries(locations).map(([v,n])=>[v,n[0]]),cfg.location);
      el.innerHTML=`<div class="drawer-layout cabinet-layout"><div class="drawer-controls"><div class="drawer-brand">${['Prosty','Zaawansowany'].map((n,i)=>`<button data-cab-mode="${i}" aria-pressed="${advanced===!!i}">${n}</button>`).join('')}</div>${location}${purposes[cfg.location].length>1?`<div class="drawer-label">Przeznaczenie</div>${cards('purpose',purposes[cfg.location],cfg.purpose)}`:''}${cfg.purpose==='dishwasher'?'<div class="drawer-warning">Zmywarka zajmuje miejsce między szafkami. Nie dodawaj korpusu. W widoku Mebel wybierz AGD / wnęka.</div>'+(actions.addDishwasher?'<button type="button" class="primary" data-cab-space="1">Dodaj miejsce na zmywarkę</button>':''):''}<div class="drawer-label">${cfg.purpose==='dishwasher'?'Szerokość wnęki':'Wymiary korpusu'}</div>${cfg.purpose==='dishwasher'?cards('space',[['450','45 cm'],['600','60 cm']],String(w),false):fields()}<div class="drawer-note">Bez frontu i nóżek.</div>${setup()}<div id="kitError" role="status">${issue()}</div><button data-cab-white="1" aria-pressed="${material==='Biały'}">${material==='Biały'?'✓ ':''}Biały korpus</button>${cfg.location==='floor'?`<div class="drawer-label">Jak ma stać?</div>${cards('support',o.support.map(v=>[v,label[v]]),cfg.support,false)}`:''}${advanced?`<div class="drawer-tech"><div class="drawer-label">Grubość płyty</div>${cards('board',[16,18,19,22,25].map(v=>[String(v),v+' mm']),String(t),false)}<div class="drawer-label">Połączenia</div>${cards('joinery',[['screw','Skręcane'],['hidden','Niewidoczne (klejone)']],cfg.joinery)}${cfg.joinery==='hidden'?'<div class="drawer-note">Kołki Ø8 × 30 – połączenie klejone, bez potwierdzonych wierceń.</div>':''}<div class="drawer-label">Materiał</div>${cards('material',materials.map((v,i)=>[String(i),v]),String(materials.indexOf(material)),false)}${o.roof.length>1?`<div class="drawer-label">Góra</div>${cards('roof',o.roof.map(v=>[v,label[v]]),cfg.roof)}`:''}${o.back.length>1?`<div class="drawer-label">Plecy</div>${cards('back',o.back.map(v=>[v,label[v]]),cfg.back)}`:''}${cfg.location!=='floor'&&o.support.length>1?`<div class="drawer-label">Podparcie</div>${cards('support',o.support.map(v=>[v,label[v]]),cfg.support,false)}`:''}${['legs','plinth'].includes(cfg.support)?field('leg','Wys. nóżek [mm]',cfg.leg,50,300):''}<div class="drawer-note">Wieńce nakładane; połączenia i nośność do weryfikacji.</div></div>`:''}</div><div class="drawer-preview"><div class="drawer-preview-head"><div><strong>${CornerUI.is(cfg.purpose)?'Rzut z góry':'Podgląd korpusu'}</strong><small>${esc(locations[cfg.location][0])} · ${esc(purposes[cfg.location].find(p=>p[0]===cfg.purpose)[1])}</small></div></div><div class="drawer-paper"><svg id="cabinetPreview" viewBox="0 0 360 320" width="100%" aria-label="Schemat przestrzenny korpusu">${ok?preview(c,projectBoard,exploded,reverse,actions.gap):'<text x="180" y="150" text-anchor="middle">Sprawdź wymiary</text>'}</svg></div><div class="drawer-brand" ${CornerUI.is(cfg.purpose)?'hidden':''}><button data-cab-rotate="1" aria-pressed="${reverse}">Obróć</button><button data-cab-explode="1" aria-pressed="${exploded}">Rozłóż</button></div><div class="drawer-summary" id="cab-summary">✓ ${cfg.purpose==='hood'?'Góra z wycięciem':label[cfg.roof]}<br>✓ ${label[cfg.back]}<br>✓ ${label[cfg.support]}${['legs','plinth'].includes(cfg.support)?` · wysokość całkowita ${Number.isFinite(h)?h+cfg.leg:'–'} mm`:''}</div>${cfg.location==='wall'?'<div class="drawer-note">Dobór zawieszek wymaga nośności i rodzaju ściany.</div>':''}${!CornerUI.is(cfg.purpose)&&!['general','cargo','open','dishwasher','corner'].includes(cfg.purpose)?'<div class="drawer-warning">Urządzenie to schemat; potrzebne wymiary, wentylacja, mocowania i wymagania producenta. Nie generujemy wycięć.</div>':''}${cfg.purpose==='sink'?'<div class="drawer-note">Miejsce na komorę, syfon i instalacje. Brak pełnych pleców, pionowe paski; fronty i szuflady osobno.</div>':''}${cfg.purpose==='cargo'?'<div class="drawer-note">Dostępna przestrzeń i system cargo wymagają doboru okuć.</div>':''}${existing?'<div class="drawer-note">Dotychczasowe wyposażenie pozostaje. Kolizje wymagają sprawdzenia.</div>':''}</div></div><div class="drawer-footer"><span>Dane demonstracyjne</span><div class="actions"><button data-cab-cancel="1">Anuluj</button><button class="primary" data-cab-apply="1" ${ok?'':'disabled'}>${existing?'Zapisz zmiany':'Dodaj korpus'}</button></div></div>`;}
    el.onclick=e=>{const b=e.target.closest('button');if(!b)return;const x=b.dataset;if(x.cabWhite!==undefined){if(material!=='Biały'){previousDecor=material;material='Biały'}else material=previousDecor;refresh();return}if(x.cabCancel!==undefined)return actions.cancel();if(x.cabSpace!==undefined&&cfg.purpose==='dishwasher'&&actions.addDishwasher)return actions.addDishwasher(w===450?450:600);if(x.cabApply!==undefined){if(valid())actions.apply(draft());return}if(x.cabMode!==undefined)advanced=x.cabMode==='1';if(x.cabRotate!==undefined)reverse=!reverse;if(x.cabExplode!==undefined)exploded=!exploded;const k=x.cabKey,v=x.cabValue;if(k==='location'&&Object.hasOwn(locations,v)){const b=cfg.board,j=cfg.joinery;cfg=defaults(v);cfg.board=b;cfg.joinery=j;[,w,h,d]=locations[v]}if(k==='purpose'&&purposes[cfg.location].some(p=>p[0]===v)){const b=cfg.board,l=cfg.leg,j=cfg.joinery;cfg=defaults(cfg.location,v);cfg.board=b;cfg.leg=l;cfg.joinery=j;if(!existing&&v==='dishwasher')w=600;
      if(CornerUI.is(v)){
        const wall=cfg.location==='wall';
        if(!existing||!CornerUI.has(existing)){
          w=d=wall?600:v==='corner45'?900:860;
          h=cfg.location==='built'?2100:720;
        }else if(v==='corner45')d=w;
      }else if(cfg.location==='built'&&['fridge','stack','cargo'].includes(v)||v==='corner'){
        cfg=normalize({...cfg,kit:true});
        if(v==='corner'&&cfg.location==='wall')cfg.blind=380;
        if(!existing){w=v==='corner'?(cfg.location==='wall'?830:1180):v==='cargo'?300:600;h=cfg.location==='built'?2100:720;d=v==='corner'?(cfg.location==='wall'?320:510):580}
      }
    }if(k==='doors')cfg.doors=Number(v);if(k==='inside')cfg.carousel=v==='spin';if(k==='baskets')cfg.baskets=v;if(k==='hand'&&cfg.kit)cfg.hand=v;if(k==='space')w=Number(v);if(['roof','back','support'].includes(k)&&options(cfg)[k].includes(v))cfg[k]=v;if(k==='board'&&[16,18,19,22,25].includes(+v))cfg.board=+v;if(k==='joinery'&&['screw','hidden'].includes(v))cfg.joinery=v;if(k==='material'&&materials[+v])material=materials[+v];refresh()};
    el.onchange=null;el.oninput=e=>{const k=e.target.id?.replace('cab-',''),v=e.target.value===''?NaN:Number(e.target.value);if(k==='w')w=v;if(k==='h')h=v;if(k==='d')d=v;if(k==='leg')cfg.leg=v;if(cfg.purpose==='corner45'&&['w','d'].includes(k)){w=d=v;el.querySelector(k==='w'?'#cab-d':'#cab-w').value=e.target.value}
    if(['panelH','motorH','duct','arm','shelves','sill','ovenH','microH','blind','niche','splitHeight'].includes(k))cfg[k]=v;const ok=valid();el.querySelector('#kitError').textContent=issue();el.querySelector('#cabinetPreview').innerHTML=ok?preview(draft(),projectBoard,exploded,reverse,actions.gap):'<text x="180" y="150" text-anchor="middle">Sprawdź wymiary</text>';el.querySelector('[data-cab-apply]').disabled=!ok;el.querySelector('#cab-summary').innerHTML=`✓ ${cfg.purpose==='hood'?'Góra z wycięciem':label[cfg.roof]}<br>✓ ${label[cfg.back]}<br>✓ ${label[cfg.support]}${['legs','plinth'].includes(cfg.support)&&ok?` · wysokość całkowita ${h+cfg.leg} mm`:''}`};refresh();
  }
  return {mount,config,board,sizeRange,geometry,visualPieces,visibleRaw,kitchen,kitError,edging,defaults,normalize,options,preview,partition,shelfSettings,resolveConstruction,constructionPolicy,mountingPlan,assemblyPlan};
})();

