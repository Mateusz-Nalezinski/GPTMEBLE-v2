'use strict';
// Drawer intent and front layout. DrawerBuild resolves real panel sizes and installation limits.
const DrawerUI=(()=>{
  const clone=o=>JSON.parse(JSON.stringify(o)), clamp=(n,a,b)=>Math.max(a,Math.min(b,n)), finite=(v,d)=>Number.isFinite(Number(v))?Number(v):d;
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const mm=n=>String(Math.round(n*10)/10).replace('.',',');
  const spec=(id,label,h,min=null,inside=null,shape='full')=>({id,label,h,min,inside,shape});
  const g=(h,inside=null,shape='full')=>spec('H'+h,'H'+h,h,null,inside,shape);
  const b=(id,h,min,inside,shape='full',label=id)=>spec(id,label,h,min,inside,shape);
  const group=(name,kind,variants,push=[],inner=[])=>({name,kind,variants,push,inner});
  const free=spec('custom','Wysokość skrzynki wg projektu',100,null,null,'wood');
  // GTV 2025, pp. 139–147: rail height is not drawer-box height.
  const ball=(id,label,h,load,lengths,closing,detail,pushOnly=false)=>({...spec(id,label,h,null,null,'wood'),load,lengths,closing,detail,pushOnly});
  const metal=(h,lengths)=>({...g(h),lengths,load:25});
  // Blum 2027/2028: selected concealed runners, clip-on fitting. Drawer side thickness is independent of cabinet board.
  const concealed=(id,label,board,load,lengths,series,partial=false)=>({...spec(id,label,100,null,null,'wood'),board,load,lengths,series,partial});
  const tandemRunners=[
    concealed('full18','Pełny wysuw',18,30,'250–600','560F'),
    concealed('partial18','Częściowy wysuw',18,30,'270–650','550F',true),
    concealed('full16','Pełny wysuw',16,30,'250–600','560H'),
    concealed('partial16','Częściowy wysuw',16,30,'270–650','550H',true)
  ];
  const moventoRunners=[
    concealed('load40','40 kg',16,40,'250–600','760H'),
    concealed('load70','70 kg',16,70,'450, 500, 520, 550, 580, 600, 650','766H'),
    concealed('load60','60 kg',16,60,'700, 750','766H')
  ];
  const catalogue={
    GTV:{
      axis:group('AXIS PRO','slim',[g(69),g(86,86),g(120,120),g(168,168),g(200,200)],['H69','H86','H120','H168','H200'],['H86','H120','H168','H200']),
      modern:group('MODERN BOX','double',[g(83,83),g(146,null,'rail'),g(210,210,'rail')],['H83','H210'],['H83','H210']),
      modernPro:group('MODERN BOX PRO','double',[g(84,84),g(135),g(199)],[],['H84']),
      square:group('MODERN BOX SQUARE','double',[g(83,83),g(146,null,'rail'),g(210,210,'rail')],[],['H83','H210']),
      metal:group('METALBOX','single',[metal(54,'350–500'),metal(86,'270, 300, 350–550'),metal(118,'350–500'),metal(150,'270, 300, 350–550')]),
      ball:group('Skrzynka płytowa · prowadnice kulkowe','wood',[
        ball('soft45','VERSALITE PLUS+ · H45',45,40,'250–600','Cichy domyk','PK-L-H45-…-B; przy 250/300 mm wysuw niepełny.'),
        ball('plain45','Standard H45',45,35,'250–700','Bez domyku','PK-0-H45-…; pełny wysuw.'),
        ball('pro45','PRO H45',45,50,'200–750','Bez domyku','PK-PRO-H45-…; przy 200/250 mm wysuw krótszy o 5 mm.'),
        ball('heavy53','Wzmocniona H53',53,100,'300–1200','Bez domyku','PK-0-H53-…; pełny wysuw.'),
        ball('pushSoft45','VERSALITE PRO · H45',45,30,'300–600, 700','Naciśnięcie + cichy domyk','PK-L-P2O-H45-…; strata wysuwu: 52/35/20 mm dla 300/350/400 mm, 4 mm dla 450–700 mm.',true),
        ball('push45','H45 Push to open',45,25,'300–600','Naciśnięcie bez domyku','PK-P-H45-…-GX; przy 300 mm wysuw niepełny.',true)
      ],['pushSoft45','push45'],['soft45','plain45','pro45','heavy53']),
      wood:group('Skrzynka płytowa · MODERN SLIDE PRO (ukryte)','wood',[free],['custom'])
    },
    Blum:{
      tandem:group('TANDEMBOX','double',[b('N',68.5,82.5,null),b('M',83.6,98.5,106),b('K',115.6,130.5,136.5),b('C',83.6,192,192,'rail','C · reling'),b('D',83.6,224,224,'rail','D · reling')],['N','M','K','C','D'],['M','K','C','D']),
      merivo:group('MERIVOBOX','double',[b('N',68.5,85.5,null),b('M',91,108,106),b('K',129,146,144),b('E-rail',91,209,207,'rail','E · reling'),b('E-cover',91,209,207,'glass','E · BOXCOVER'),b('E-cap',91,209,207,'full','E · BOXCAP')],['N','M','K','E-rail','E-cover','E-cap'],['M','K','E-rail','E-cover','E-cap']),
      legra:group('LEGRABOX','slim',[b('N',66.5,80,null),b('M',90.5,106,104),b('K',128.5,144,142),b('C-pure',177,193,191,'full','C · pure'),b('C-free',177,193,191,'glass','C · free'),b('F',241,257,null)],['N','M','K','C-pure','C-free','F'],['M','K','C-pure','C-free']),
      meta:group('METABOX','single',[b('N',54,78,81),b('M',86,110,113),b('K',118,142,145),b('H',150,174,177),b('B',86,175,null,'rail','B · reling'),b('D',86,239,null,'rail','D · reling'),b('D-boxside',86,239,null,'boxside','D · BOXSIDE')],[],['N','M','K','H']),
      wood:group('Skrzynka płytowa · TANDEM','wood',tandemRunners,tandemRunners.map(v=>v.id),tandemRunners.map(v=>v.id)),
      movento:group('Skrzynka płytowa · MOVENTO (bok 16 mm)','wood',moventoRunners,moventoRunners.map(v=>v.id),moventoRunners.map(v=>v.id))
    }
  };
  const maxCount=12, minimumFront=45;
  function choices(brand,fit,method){
    return Object.entries(catalogue[brand]||catalogue.GTV).filter(([,s])=>(fit!=='internal'||s.inner.length>0)&&(method!=='push'||s.push.length>0));
  }
  function variants(row,fit){const s=catalogue[row.brand]?.[row.system];if(!s)return [];return s.variants.filter(v=>(fit!=='internal'||s.inner.includes(v.id))&&(row.method==='push'?s.push.includes(v.id):!v.pushOnly))}
  function rowDefaults(){return {weight:1,method:'handle',grip:30,brand:'GTV',system:'axis',variant:'H86',motion:'combined',boxHeight:100,metalSoft:false,tandemMount:'clip'}}
  function sanitizeRow(raw,fit){
    const row={...rowDefaults(),...raw};
    row.weight=clamp(finite(row.weight,1),.000001,1e6);row.grip=clamp(Math.round(finite(row.grip,30)),15,60);
    if(!Number.isInteger(row.nl)||row.nl<=0)delete row.nl;
    row.boxHeight=clamp(Math.round(finite(row.boxHeight,100)),30,400);
    if(!['GTV','Blum'].includes(row.brand))row.brand='GTV';
    if(!['handle','push','grip'].includes(row.method))row.method='handle';
    // Internal P2O needs verification of door clearance and activation; not offered in this UI prototype.
    if(fit==='internal'&&row.method==='push')row.method='handle';
    const systems=choices(row.brand,fit,row.method);
    if(!systems.some(([id])=>id===row.system))row.system=systems[0][0];
    const v=variants(row,fit);if(!v.some(x=>x.id===row.variant))row.variant=v[0].id;
    row.motion=row.motion==='plain'?'plain':'combined';row.tandemMount=row.brand==='Blum'&&row.system==='wood'&&row.tandemMount==='pin'?'pin':'clip';row.metalSoft=((row.system==='metal'&&row.brand==='GTV')||(row.system==='meta'&&row.brand==='Blum'))&&row.metalSoft===true;return row;
  }
  function config(node){
    if(node?.drawerConfig&&Array.isArray(node.drawerConfig.rows)&&node.drawerConfig.rows.length){
      const fit=['overlay','inset','internal'].includes(node.drawerConfig.fit)?node.drawerConfig.fit:'overlay';
      return {version:1,fit,rows:node.drawerConfig.rows.slice(0,maxCount).map(r=>sanitizeRow(r,fit))};
    }
    const label=String(node?.system||'').toLowerCase(),r=rowDefaults();
    if(label.includes('blum')){r.brand='Blum';r.system=label.includes('legra')?'legra':label.includes('movento')?'movento':label.includes('metabox')?'meta':label.includes('tandem')&&!label.includes('tandembox')?'wood':'tandem';r.variant='M'}
    else if(label.includes('modern')){r.system='modern';r.variant='H83'}
    else if(label.includes('drewn')){r.system='wood';r.variant='custom'}
    const fit=node?.front?'internal':'overlay',count=node?.kind==='drawers'?clamp(Math.round(finite(node.count,3)),1,maxCount):3;
    return {version:1,fit,rows:Array.from({length:count},()=>sanitizeRow(r,fit))};
  }
  // Returns the opening and the front reference envelope. A shared panel is covered to its centre line.
  function cell(c,id,board,gap,neighbors={}){
    let result=null;
    function walk(n,x,y,w,h,ext,outer){
      if(w<=0||h<=0)return;if(n.id===id){result={x,y,w,h,board,gap,depth:c.d,cabHeight:c.h,ext,edge:{l:outer.l?(neighbors.left?gap/2:gap):gap/2,r:outer.r?(neighbors.right?gap/2:gap):gap/2,t:outer.t?gap:gap/2,b:outer.b?gap:gap/2}};return}
      if(!n.axis)return;
      const span=n.axis==='x'?w:h,division=CabinetUI.partition(span,n.ratio,board),pp=division.thickness,cut=division.offset;if(!division.valid)return;
      if(n.axis==='x'){walk(n.a,x,y,cut-pp/2,h,{...ext,r:pp/2},{...outer,r:false});walk(n.b,x+cut+pp/2,y,w-cut-pp/2,h,{...ext,l:pp/2},{...outer,l:false})}
      else {walk(n.a,x,y,w,cut-pp/2,{...ext,b:pp/2},{...outer,b:false});walk(n.b,x,y+cut+pp/2,w,h-cut-pp/2,{...ext,t:pp/2},{...outer,t:false})}
    }
    walk(c.tree,board,board,c.w-2*board,c.h-2*board,{l:board,r:board,t:board,b:board},{l:true,r:true,t:true,b:true});return result;
  }
  function envelope(cfg,c){
    const overlay=cfg.fit==='overlay',e=overlay?c.ext:{l:0,r:0,t:0,b:0},edge=overlay?c.edge:{l:c.gap,r:c.gap,t:c.gap,b:c.gap};
    return {x:c.x-e.l,y:c.y-e.t,w:c.w+e.l+e.r,h:c.h+e.t+e.b,edge};
  }
  function layout(cfg,c){
    const e=envelope(cfg,c),gaps=cfg.rows.map((r,i)=>r.method==='grip'?Math.max(r.grip,i===0?e.edge.t:c.gap):i===0?e.edge.t:c.gap),space=e.h-e.edge.b-gaps.reduce((s,n)=>s+n,0),width=e.w-e.edge.l-e.edge.r;
    const sum=cfg.rows.reduce((s,r)=>s+r.weight,0),ok=width>0&&space>=minimumFront*cfg.rows.length;
    // Keep front heights proportional, guaranteeing the preview minimum where it is geometrically possible.
    const extra=Math.max(0,space-minimumFront*cfg.rows.length);
    let y=e.y,used=0;
    const rows=cfg.rows.map((r,i)=>{
      const h=i===cfg.rows.length-1?Math.max(0,space-used):Math.max(0,ok?minimumFront+extra*r.weight/sum:space*r.weight/sum);used+=h;
      const start=y;y+=gaps[i]+h;
      return {x:e.x+e.edge.l,y:start+gaps[i],w:Math.max(0,width),h,gap:gaps[i],end:y,index:i,slot:Math.max(0,Math.min(c.y+c.h,y)-Math.max(c.y,start)),row:r};
    });
    const problems=ok?[]:['Za mało miejsca na podział szuflad.'];
    return DrawerBuild.solve(cfg,c,{envelope:e,rows,space,width,ok,problems});
  }
  function setHeights(cfg,cell,heights){
    const L=layout(cfg,cell);if(!L.ok||heights.length!==cfg.rows.length)return false;
    const total=heights.reduce((s,h)=>s+h,0);if(Math.abs(total-L.space)>.1||heights.some(h=>h<minimumFront-.00001))return false;
    cfg.rows.forEach((r,i)=>{r.weight=Math.max(.000001,heights[i]-minimumFront)});return true;
  }
  function resizeBoundary(cfg,c,index,delta,from){
    const L=layout(cfg,c);if(!L.ok||index<0||index>=cfg.rows.length-1)return false;
    const heights=(from||L.rows.map(r=>r.h)).slice(),sum=heights[index]+heights[index+1];
    heights[index]=clamp(heights[index]+delta,minimumFront,sum-minimumFront);heights[index+1]=sum-heights[index];return setHeights(cfg,c,heights);
  }
  function resizeFront(cfg,c,index,target){
    const L=layout(cfg,c),heights=L.rows.map(r=>r.h);
    if(!L.ok||heights.length<2||index<0||index>=heights.length)return false;
    const other=index===heights.length-1?index-1:index+1,sum=heights[index]+heights[other];
    heights[index]=clamp(target,minimumFront,sum-minimumFront);heights[other]=sum-heights[index];return setHeights(cfg,c,heights);
  }
  const tandemPinned=r=>r.brand==='Blum'&&r.system==='wood'&&r.tandemMount==='pin';
  const runnerSeries=(r,v)=>tandemPinned(r)?v.series.replace('0','1'):v.series;
  function runnerLengths(r,v){
    if(tandemPinned(r)){
      if(v.board===18)return '260–560 mm (co 50 mm)';
      // PDF p. 538 (printed p. 534) has a contradictory shortest length (250 vs code 2601T).
      if(v.partial&&r.method==='push')return '285–560 mm (co 25 mm; najkrótszy wariant do weryfikacji)';
      return '260–560 mm (co 25 mm)';
    }
    return (r.system==='movento'&&r.method==='push'&&r.motion==='combined'&&v.id==='load40'?'270–600':v.lengths)+' mm (wybrane nominalne)';
  }
  function mechanism(row,fit){
    const s=catalogue[row.brand][row.system];
    const v=variants(row,fit).find(x=>x.id===row.variant);
    if(row.brand==='GTV'&&row.system==='ball'&&v)return {name:v.closing,detail:'Profil '+v.h+' mm · '+v.load+' kg (katalog) · długości '+v.lengths+' mm. '+v.detail+(row.method==='grip'?' Sprawdź dostęp dłoni.':'')};
    if(row.brand==='GTV'&&row.system==='metal'&&v)return {name:row.metalSoft?'Cichy domyk (osobny AM-MBSOFT-P2)':'Bez domyku',detail:'Bok '+v.h+' mm · 25 kg (katalog) · wysuw częściowy. Długości '+(row.metalSoft?(v.h===54||v.h===118?'350–500':'350–550'):v.lengths)+' mm.'+(row.metalSoft?' Spowalniacz tylko 350–550 mm.':'')+(row.method==='grip'?' Sprawdź dostęp dłoni.':'')};
    if(row.brand==='Blum'&&row.system==='meta'&&v){
      const lengths=v.id==='D-boxside'?'400–550':['N','M'].includes(v.id)?'270, 350–550':'350–550';
      return {name:row.metalSoft?'Cichy domyk BLUMOTION (Z70.0320)':'Bez domyku',detail:'Metalowy bok '+mm(v.h)+' mm · 25 kg (katalog) · częściowy wysuw · długości '+lengths+' mm. Dno skrzynki wg katalogu 16 mm.'+(row.metalSoft?' Jeden spowalniacz do szerokości korpusu 900 mm.':'')};
    }
    if(row.brand==='Blum'&&v?.series){
      const isMov=row.system==='movento',push=row.method==='push',combined=isMov&&push&&row.motion==='combined',name=push?(combined?'TIP-ON BLUMOTION':'TIP-ON bez BLUMOTION'):'Cichy domyk BLUMOTION';
      const lengths=runnerLengths(row,v);
      return {name,detail:runnerSeries(row,v)+' · '+v.load+' kg (katalog) · '+(v.partial?'częściowy':'pełny')+' wysuw · długości '+lengths+'. Bok skrzynki '+v.board+' mm.'+(isMov?' MOVENTO wymaga cieńszych boków; korpus nadal wg ustawień projektu.':v.board===16?' Wariant H przewidziany dla boków 11–16 mm.': ' Wariant F przewidziany dla boków 17–19 mm.')+(!isMov?' Mocowanie '+(tandemPinned(row)?'na bolce.':'na sprzęgło.'):'')+(push?' Szczelina aktywacji według karty mechanizmu.':'')};
    }
    if(row.method==='push'){
      if(row.brand==='GTV')return {name:'Push to open',detail:row.system==='axis'?'Luz aktywacji w głąb '+mm(DrawerBuild.activation(row))+' mm.':'Luz aktywacji według karty wybranego zestawu.'};
      if(row.system==='legra'&&row.motion==='plain')return {name:'TIP-ON',detail:'Luz aktywacji według prowadnicy; nie mylić ze szczeliną między frontami.'};
      return {name:'TIP-ON BLUMOTION',detail:'Luz aktywacji w głąb min. 2,5 mm.'};
    }
    return {name:s.kind==='single'?'Standardowy / osobny spowalniacz':'Cichy domyk (rodzina)',detail:row.method==='grip'?'Sprawdź fizyczny dostęp dłoni za frontem.':'Konkretna prowadnica do późniejszego doboru.'};
  }
  function hardwareRows(cfg,l){
    return cfg.rows.map((r,i)=>{
      const s=catalogue[r.brand][r.system],v=variants(r,cfg.fit).find(x=>x.id===r.variant);
      const b=l?.rows[i]?.build,details=[r.brand+' '+s.name,v.label];
      if(b){
        details.push('prowadnice '+b.nl+' mm'+(s.kind==='wood'?'':' + boki i mocowania'));
        if(b.p.fixing)details.push(b.p.fixing);
        if(b.profile)details.push('profil wewnętrzny'+(b.profile.length?' '+mm(b.profile.length)+' mm':''));
      }
      if(s.kind==='wood')details.push('bok '+r.boxHeight+' mm');
      if(v.board)details.push('płyta boku '+v.board+' mm');
      if(v.series)details.push(runnerSeries(r,v)+(r.system==='wood'?(tandemPinned(r)?' (bolce)':' (sprzęgło)'):''));
      details.push(mechanism(r,cfg.fit).name);
      return ['Szuflada',details.join(' · '),'1 zest.'];
    });
  }
  let artId=0;
  // Original cabinet illustrations: orthographic isometric projection with separately shaded board, metal, floor and rail faces.
  function art({fit='overlay',method='handle',kind='double',shape='full',height=100,totalHeight=height,mode='drawer',runner='',closing='',partial=false,load=0,drawerBoard=18,pinned=false}={}){
    const id='drawerart'+(++artId);let body='';
    const iso=(x,y,z)=>[83+x*.77+y*.43,99+x*.14-y*.24-z*.72];
    const P=(p)=>p.map(a=>iso(...a).map(n=>n.toFixed(1)).join(',')).join(' ');
    const poly=(p,fill,stroke='#76837d',sw=.65)=>'<polygon points="'+P(p)+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'" stroke-linejoin="round"/>';
    const edge=(a,b,c='#73867e',w=1)=>'<line x1="'+iso(...a)[0]+'" y1="'+iso(...a)[1]+'" x2="'+iso(...b)[0]+'" y2="'+iso(...b)[1]+'" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round"/>';
    const box=(x,y,z,w,d,h,mat)=>{const k=['metal','wood','light','front'].includes(mat)?mat:'front';const a=[0,1,2].map(i=>'url(#'+id+k+i+')');return poly([[x,y,z],[x+w,y,z],[x+w,y,z+h],[x,y,z+h]],a[0])+poly([[x+w,y,z],[x+w,y+d,z],[x+w,y+d,z+h],[x+w,y,z+h]],a[1])+poly([[x,y,z+h],[x+w,y,z+h],[x+w,y+d,z+h],[x,y+d,z+h]],a[2])};
    const floor=16,base=4,side=kind==='slim'?2.4:kind==='single'?1.5:kind==='wood'?(drawerBoard===16?4.4:5):4;let wall=Math.max(13,Math.min(53,height*.22)),y0=-36;
    const frontH=shape==='rail'||shape==='glass'||shape==='boxside'?Math.max(wall+10,Math.min(58,totalHeight*.25)):Math.max(wall+7,27);
    const panel=(fit==='inset'||fit==='internal')?{x:6,w:106}:{x:-1,w:120};
    if(mode==='fit'){
      body+=box(0,0,0,120,67,5,'wood')+box(0,62,5,120,5,77,'light')+box(0,0,5,5,67,77,'wood')+box(115,0,5,5,67,77,'wood')+box(0,0,82,120,67,5,'wood');
      const fy=fit==='overlay'?-5:1,fx=fit==='overlay'?0:7,fw=fit==='overlay'?120:106;
      body+=box(fx,fy,42,fw,4,36,'front')+box(fx,fy,7,fw,4,31,'front');
      if(fit==='internal'){body+=poly([[-5,-10,5],[-42,-45,5],[-42,-45,83],[-5,-10,83]],'#e4cbaa','#9e8467',1)+edge([-31,-35,38],[-31,-35,52],'#647c74',2)}
      else body+=edge([fx+fw*.38,fy-.15,56],[fx+fw*.62,fy-.15,56],'#687a73',2.4);
      body+=edge([fx,fy,41],[fx+fw,fy,41],'#078477',1.8);
    }else{
      // Visible rear and drawer floor; front projected away from the cabinet.
      body+=box(5,y0+76,floor,110,3,wall,'light');
      body+=box(5,y0,floor,110,76,base,'wood');
      body+=box(5,y0,floor+base,side,76,wall,kind==='wood'?'wood':'metal');
      body+=box(115-side,y0,floor+base,side,76,wall,kind==='wood'?'wood':'metal');
      if(runner!=='metal'&&runner!=='ball'&&runner!=='hidden'){body+=edge([115.2,y0+4,13],[115.2,y0+68,13],'#526f72',3.3)+edge([115.3,y0+6,10],[115.3,y0+68,10],'#bfccca',2)+edge([115.4,y0+8,15],[115.4,y0+62,15],'#e9efed',1);
      for(const d of [14,39,65]){const pt=iso(115.6,y0+d,18);body+='<circle cx="'+pt[0]+'" cy="'+pt[1]+'" r="1.7" fill="#758f90" stroke="#edf4f2" stroke-width=".6"/><path d="M'+(pt[0]-1)+' '+pt[1]+'h2" stroke="#465b5c" stroke-width=".6"/>'}}
      // Furniture-grade visual distinction: lateral telescopic rails vs. roller metal sides.
      if(runner==='ball'){
        const thick=closing==='heavy53'?13:10,z=floor+5;
        body+=box(116,y0+12,z,3,68,thick,'metal')+box(119,y0-4,z+2,2,70,thick-4,'metal')+box(121,y0-16,z+3,1.8,53,thick-6,'metal');
        for(const y of [0,12,24,36]){const pt=iso(123,y0+y,z+thick/2);body+='<circle cx="'+pt[0]+'" cy="'+pt[1]+'" r="1.15" fill="#e8f1f0" stroke="#51696a" stroke-width=".55"/>'}
        if(closing==='soft45'||closing==='pushSoft45'){body+=box(119,y0+59,z+2,3,17,5,'light')+edge([122,y0+52,z+4],[122,y0+70,z+4],'#078477',2.4)}
      }else if(runner==='hidden'){
        // Cutaway-style visible underside: the guide is below, not on the side of the wooden box.
        const z=5,d=partial?57:91,start=partial?12:-9,t=load>=60?5:3.6;
        body+=box(11,y0+start,z,t,d,5,'metal')+box(105,y0+start,z,t,d,5,'metal');
        body+=box(107,y0-7,z+5,t-1,partial?48:71,4,'metal');
        body+=box(107,y0+3,z+6,3,9,5,'light');
        if(pinned){
          for(const y of [y0+6,y0+52]){const pt=iso(110,y,13);body+='<circle cx="'+pt[0]+'" cy="'+pt[1]+'" r="2.4" fill="#adb9b8" stroke="#51696a" stroke-width=".8"/>';body+=edge([110,y,10],[110,y,15],'#687d7d',2)}
        }else body+=poly([[105,y0+4,10],[112,y0+4,10],[112,y0+13,10],[105,y0+13,10]],'#e69b4b','#b46d2e');
        if(closing!=='plain')body+=edge([109,y0+49,z+4],[109,y0+65,z+4],'#078477',2.2);
      }else if(runner==='metal'){
        const z=floor+base+wall-3;
        body+=box(116,y0+4,z,2.5,73,3,'light')+edge([117,y0+8,z-5],[117,y0+65,z-5],'#91a5a4',1.2);
        for(const y of [y0+7,y0+72]){const pt=iso(118,y,z);body+='<circle cx="'+pt[0]+'" cy="'+pt[1]+'" r="3.3" fill="#f3f5ed" stroke="#6b7979" stroke-width="1"/><circle cx="'+pt[0]+'" cy="'+pt[1]+'" r=".9" fill="#647777"/>'}
        if(closing==='soft')body+=box(119,y0+46,z-9,3,23,5,'metal')+edge([122,y0+46,z-6],[122,y0+66,z-6],'#078477',2.3);
      }
      body+=edge([5+side,y0+1,floor+base+wall],[5+side,y0+75,floor+base+wall],'#e8efeb',.8)+edge([115,y0+1,floor+base+wall],[115,y0+75,floor+base+wall],'#e8efeb',.8);
      if(shape==='rail'||shape==='glass'||shape==='boxside'){
        if(shape==='glass'||shape==='boxside'){body+=poly([[115-side,y0+3,floor+wall],[115-side,y0+73,floor+wall],[115-side,y0+73,floor+frontH],[115-side,y0+3,floor+frontH]],shape==='boxside'?'url(#'+id+'metal0)':'url(#'+id+'glass)','#90afb0',.7)}
        body+=edge([115-side,y0+3,floor+frontH],[115-side,y0+73,floor+frontH],'#718a8d',3);
        body+=edge([5+side,y0+3,floor+frontH],[5+side,y0+73,floor+frontH],'#718a8d',3);
      }
      body+=box(panel.x,y0-4,9,panel.w,4,frontH+12,'front');
      if(method==='handle')body+=edge([panel.x+panel.w*.37,y0-4.4,frontH*.66+9],[panel.x+panel.w*.63,y0-4.4,frontH*.66+9],'#5d726a',3);
      if(method==='push'){const p=iso(59,y0-5,frontH*.6+9);body+='<circle cx="'+p[0]+'" cy="'+p[1]+'" r="7" fill="#ffffff" fill-opacity=".66" stroke="#087e70" stroke-width="1.5"/><circle cx="'+p[0]+'" cy="'+p[1]+'" r="2" fill="#087e70"/>'}
      if(method==='grip'){body+=box(panel.x,y0-4,frontH+29,panel.w,4,9,'front');body+=edge([panel.x,y0-4.5,frontH+22],[panel.x+panel.w,y0-4.5,frontH+22],'#087e70',2);const p=iso(panel.x+panel.w+9,y0-4.5,frontH+25);body+='<path d="M'+p[0]+' '+(p[1]-6)+'v12m-3 -8 3 -4 3 4m-6 4 3 4 3 -4" fill="none" stroke="#078477" stroke-width="1.5" stroke-linejoin="round"/>'}
    }
    const gradients={metal:[['#e7efef','#9fb2b4'],['#b6c8c9','#667d80'],['#f5f9f8','#c4d2d1']],wood:[['#ead0ab','#c09b75'],['#d1ac87','#9d7959'],['#f8e4c8','#dbc09f']],light:[['#f5f8f6','#d9e3dc'],['#d7e2dc','#a3b2a7'],['#fffefa','#e4ece5']],front:[['#f4e9d8','#dfc8a9'],['#c8af90','#9c846b'],['#fff8e9','#ead5b6']]};
    const defs=Object.entries(gradients).flatMap(([k,arr])=>arr.map(([a,b],i)=>'<linearGradient id="'+id+k+i+'" x1="0" y1="0" x2="'+(i===1?'1':'0')+'" y2="1"><stop stop-color="'+a+'"/><stop offset="1" stop-color="'+b+'"/></linearGradient>')).join('');
    return '<svg viewBox="22 6 220 145" class="drawer-art" aria-hidden="true"><defs><linearGradient id="'+id+'" x2="0" y2="1"><stop stop-color="#f8faf7"/><stop offset="1" stop-color="#e4ede7"/></linearGradient><linearGradient id="'+id+'glass" x2="0" y2="1"><stop stop-color="#e7f6f7" stop-opacity=".83"/><stop offset="1" stop-color="#8cb7bc" stop-opacity=".65"/></linearGradient><radialGradient id="'+id+'shadow"><stop stop-color="#587369" stop-opacity=".23"/><stop offset="1" stop-color="#587369" stop-opacity="0"/></radialGradient>'+defs+'</defs><rect x="22" y="6" width="220" height="145" rx="8" fill="url(#'+id+')"/><ellipse cx="145" cy="135" rx="86" ry="13" fill="url(#'+id+'shadow)"/>'+body+'</svg>';
  }
  function mount(root,initial,c,{apply,cancel,lockedFit=false}){
    if(FittingAccess.archived(root,initial,cancel,()=>{
      const rows=initial.rows.map(r=>r.brand!=='Blum'?r:sanitizeRow({...rowDefaults(),weight:r.weight,method:r.method,grip:r.grip},initial.fit));
      mount(root,{...initial,rows},c,{apply,cancel,lockedFit});
    }))return;
    let draft=clone(initial),active=-1,drag=null,notice='',advanced=false;
    const $=s=>root.querySelector(s), $$=s=>Array.from(root.querySelectorAll(s));
    root.innerHTML='<div class="drawer-layout"><section class="drawer-controls"><div class="drawer-label">Liczba szuflad</div><div class="drawer-count"><button type="button" data-count="-1" aria-label="Mniej szuflad">−</button><input id="drawerCount" type="number" min="1" max="'+maxCount+'" aria-label="Liczba szuflad"><button type="button" data-count="1" aria-label="Więcej szuflad">+</button></div><div class="drawer-label">Rodzaj frontu</div><div id="drawerFits" class="drawer-cards drawer-three"></div><div class="drawer-scope"><strong id="drawerScope"></strong><button type="button" data-drawer-all>Wszystkie</button></div><div class="drawer-label">Sposób otwierania</div><div id="drawerMethods" class="drawer-cards drawer-three"></div><label id="drawerGripWrap" class="field" hidden>Szczelina na dłoń [mm]<input id="drawerGrip" type="number" min="15" max="60"></label><section class="drawer-tech"><div class="drawer-label">Rozwiązanie techniczne</div><div id="drawerBrands" class="drawer-brand"></div><label class="field">System<select id="drawerSystem"></select></label><div id="drawerVariantLabel" class="drawer-label">Wysokość / wariant skrzynki</div><div id="drawerVariants" class="drawer-variants"></div><label id="drawerWoodWrap" class="field" hidden>Wysokość boku skrzynki [mm]<input id="drawerWood" type="number" min="30" max="400"></label><label id="drawerMetalSoftWrap" class="field" hidden>Zamykanie<select id="drawerMetalSoft"><option value="false">Standardowe (bez domyku)</option><option value="true">Cichy domyk (spowalniacz)</option></select></label><label id="drawerMotionWrap" class="field" hidden>Mechanizm<select id="drawerMotion"><option value="combined">TIP-ON BLUMOTION</option><option value="plain">TIP-ON bez domyku</option></select></label><div id="drawerTechNote" class="drawer-note"></div><button type="button" data-drawer-advanced class="drawer-advanced-btn">Ustawienia zaawansowane ▾</button><label id="drawerLengthWrap" class="field" hidden>Długość prowadnic [mm]<select id="drawerLength"></select></label><label id="drawerTandemMountWrap" class="field" hidden>Mocowanie skrzynki<select id="drawerTandemMount"><option value="clip">Na sprzęgło (standard)</option><option value="pin">Na bolce</option></select></label><div id="drawerAdvanced" hidden class="drawer-note"></div></section></section><section class="drawer-preview"><div class="drawer-preview-head"><div><strong>Widok od przodu</strong><small>Kliknij front • przeciągnij krawędź • kliknij wymiar</small></div><button type="button" data-drawer-equal>Wyrównaj</button></div><div class="drawer-paper"><svg id="drawerPreview" viewBox="0 0 420 435" role="img" aria-label="Interaktywny widok frontów"></svg></div><div id="drawerHeightWrap" class="drawer-inline-dimension" hidden><label class="field">Wysokość zaznaczonego frontu [mm]<input id="drawerHeight" type="number" min="45" step="1"></label><button type="button" data-drawer-height-ok>Zastosuj</button></div><div id="drawerSummary" class="drawer-summary"></div><div id="drawerWarning" class="drawer-warning" role="status"></div><div id="drawerNotice" class="drawer-note" role="status"></div></section></div><div class="drawer-footer"><span>Podgląd demonstracyjny · nie do produkcji</span><div class="actions"><button type="button" data-drawer-cancel>Anuluj</button><button type="button" class="primary" data-drawer-apply>Zatwierdź</button></div></div>';
    const preview=$('#drawerPreview');
    const scope=()=>active<0?draft.rows:draft.rows.slice(active,active+1),current=()=>scope()[0],L=()=>layout(draft,c);
    const rowChanged=patch=>{scope().forEach(r=>{if(['brand','system','variant','tandemMount','method','motion','metalSoft'].some(k=>k in patch&&patch[k]!==r[k]))delete r.nl;Object.assign(r,patch)});draft.rows=draft.rows.map(r=>sanitizeRow(r,draft.fit))};
    const resetWeights=()=>draft.rows.forEach(r=>r.weight=1);
    function tryEdit(fn){
      const before=clone(draft);fn();
      if(!L().ok&&layout(before,c).ok){draft=before;notice='Brak miejsca na taki podział. Zmniejsz liczbę szuflad lub szczelinę.';return false}return true;
    }
    function count(n){
      n=clamp(Math.round(finite(n,1)),1,maxCount);if(n===draft.rows.length)return;
      const old=clone(draft),r=clone(current());
      while(draft.rows.length<n)draft.rows.push(clone(r));draft.rows.splice(n);
      resetWeights();
      if(!L().ok&&n>old.rows.length){draft=old;notice='W tym polu nie ma miejsca na więcej frontów.'}else{active=-1;notice='Wysokości frontów wyrównano.'}
    }
    function tile(key,value,graphic,name,pressed,disabled=false){return '<button type="button" class="drawer-card" data-'+key+'="'+esc(value)+'" aria-pressed="'+pressed+'" '+(disabled?'disabled':'')+'>'+graphic+'<span>'+esc(name)+'</span></button>'}
    function drawPreview(){
      const l=L(),e=l.envelope,s=Math.min(300/Math.max(1,e.w),338/Math.max(1,e.h)),ox=50+(300-e.w*s)/2-e.x*s,oy=42+(338-e.h*s)/2-e.y*s;
      const box=(x,y,w,h,fill,stroke,attrs='')=>'<rect x="'+(ox+x*s)+'" y="'+(oy+y*s)+'" width="'+Math.max(0,w*s)+'" height="'+Math.max(0,h*s)+'" fill="'+fill+'" stroke="'+stroke+'" '+attrs+'/>';
      const text=(x,y,v,attrs='')=>'<text x="'+x+'" y="'+y+'" '+attrs+'>'+esc(v)+'</text>';
      const x0=ox+e.x*s,y0=oy+e.y*s,w=e.w*s,h=e.h*s;
      let svg='<defs><linearGradient id="drawerFaceGrad" x2="0" y2="1"><stop stop-color="#f3e9d9"/><stop offset="1" stop-color="#dac4a6"/></linearGradient><linearGradient id="drawerActiveGrad" x2="0" y2="1"><stop stop-color="#d4eee6"/><stop offset="1" stop-color="#a8d6ca"/></linearGradient><pattern id="drawerGrain" width="14" height="14" patternUnits="userSpaceOnUse"><path d="M0 5H14M3 11H10" stroke="#806a4d" opacity=".07" stroke-width=".6"/></pattern></defs>';
      svg+=box(e.x,e.y,e.w,e.h,'#c7af8c','#9e876a')+box(c.x,c.y,c.w,c.h,'#a6b5ac','#849c90');
      svg+='<path d="M'+x0+' '+(y0-16)+'H'+(x0+w)+' M'+x0+' '+(y0-20)+'v8 M'+(x0+w)+' '+(y0-20)+'v8" stroke="#74887d" fill="none"/>';
      svg+=text(x0+w/2,y0-23,mm(e.w)+' mm','text-anchor="middle" class="drawer-dim"');
      svg+='<path d="M'+(x0-18)+' '+y0+'V'+(y0+h)+' M'+(x0-22)+' '+y0+'h8 M'+(x0-22)+' '+(y0+h)+'h8" stroke="#74887d" fill="none"/>';
      svg+=text(x0-25,y0+h/2,mm(e.h)+' mm','text-anchor="middle" transform="rotate(-90 '+(x0-25)+' '+(y0+h/2)+')" class="drawer-dim"');
      l.rows.forEach((a,i)=>{
        const x=ox+a.x*s,y=oy+a.y*s,ww=a.w*s,hh=a.h*s,selected=active===i,mid=x+ww/2;
        svg+=box(a.x,a.y,a.w,a.h,!a.build.ok?'#ffe9df':selected?'url(#drawerActiveGrad)':'url(#drawerFaceGrad)',!a.build.ok?'#b84428':selected?'#078477':'#aa977b','data-drawer-row="'+i+'" rx=".8" class="drawer-face" stroke-width="'+(selected?2:1)+'"');
        svg+=box(a.x,a.y,a.w,a.h,'url(#drawerGrain)','none','pointer-events="none"');
        if(a.row.method==='handle'&&hh>16){svg+='<rect pointer-events="none" x="'+(mid-Math.min(28,ww*.17))+'" y="'+(y+Math.min(15,hh*.23))+'" width="'+Math.min(56,ww*.34)+'" height="4" rx="2" fill="#6a7c73"/>'}
        if(a.row.method==='push'&&hh>12)svg+='<circle pointer-events="none" cx="'+(x+10)+'" cy="'+(y+hh/2)+'" r="3.8" fill="none" stroke="#087e70"/>';
        if(a.row.method==='grip')svg+=box(a.x,a.y-a.gap,a.w,a.gap,'#238f7440','none','pointer-events="none"');
        if(hh>14){svg+=text(mid,y+hh/2+(a.row.method==='handle'&&hh>35?9:4),mm(a.w)+' × '+mm(a.h),'data-drawer-height="'+i+'" class="drawer-dim drawer-dim-click" text-anchor="middle"')}
        if(i<l.rows.length-1){
          const yy=oy+a.end*s,xx=x+ww+6;
          svg+='<g data-drawer-boundary="'+i+'" class="drawer-boundary"><rect x="'+x+'" y="'+(yy-6)+'" width="'+(ww+36)+'" height="12" fill="transparent"/><path d="M'+x+' '+yy+'H'+(xx+10)+'" stroke="#078477" stroke-width=".9" fill="none"/><rect x="'+xx+'" y="'+(yy-9)+'" width="25" height="18" rx="5" fill="#f7fcfa" stroke="#078477"/><text x="'+(xx+12.5)+'" y="'+(yy+4)+'" text-anchor="middle" fill="#078477" font-size="12">↕</text></g>';
        }
      });
      if(draft.fit==='internal')svg+=text(x0+w/2,405,'Szuflady schowane za drzwiami · schemat','class="drawer-dim" text-anchor="middle"');
      preview.innerHTML=svg;drawPreview.scale=s;
      const total=l.rows.reduce((a,r)=>a+r.h,0);
      $('#drawerSummary').innerHTML='<strong>'+mm(l.width)+' mm</strong> szerokości frontu <span>·</span> '+mm(total)+' mm sumy wysokości frontów <span>·</span> '+mm(e.h-total)+' mm przerw'+(active>=0?'<br><b>Szuflada '+(active+1)+'</b>: '+mm(l.rows[active].h)+' mm, szczelina nad nią '+mm(l.rows[active].gap)+' mm':'');
      $('#drawerWarning').textContent=l.rows[active]?.build.problem||l.problems.slice(0,2).join(' ');
      const sizes=[...new Set(l.rows.filter(d=>active<0||active===d.index).map(d=>d.build.nl))];
      $('#drawerNotice').textContent=notice||(!l.problems.length?'Prowadnice '+sizes.join(' / ')+' mm. '+l.notes.join(' '):'');
      $('[data-drawer-apply]').disabled=!l.fits;
      if(active>=0&&!$('#drawerHeightWrap').hidden)$('#drawerHeight').value=Math.round(l.rows[active].h*10)/10;
    }
    function sync(){
      const r=current(),s=catalogue[r.brand][r.system],l=L();
      $('#drawerCount').value=draft.rows.length;$$('[data-count]').forEach(b=>b.disabled=Number(b.dataset.count)<0?draft.rows.length<=1:draft.rows.length>=maxCount);
      $('#drawerScope').textContent=active<0?'Wszystkie szuflady':'Szuflada '+(active+1)+' z '+draft.rows.length;$('[data-drawer-all]').hidden=active<0;
      $('#drawerFits').innerHTML=[['overlay','Nakładany'],['inset','Wpuszczany'],['internal','Za drzwiami']].map(([id,name])=>tile('fit',id,art({mode:'fit',fit:id}),name,draft.fit===id,lockedFit&&id!=='internal')).join('');
      $('#drawerMethods').innerHTML=[['handle','Uchwyt'],['push','Naciśnięcie'],['grip','Chwyt za krawędź']].map(([id,name])=>tile('method',id,art({method:id,kind:'slim',height:117}),name,scope().every(x=>x.method===id),id==='push'&&draft.fit==='internal')).join('');
      $('#drawerGripWrap').hidden=r.method!=='grip';$('#drawerGrip').value=r.grip;
      $('#drawerBrands').innerHTML=['GTV','Blum'].map(brand=>'<button type="button" data-brand="'+brand+'" '+(FittingAccess.accepts(brand)?'':'disabled title="Tymczasowo niedostępne" ')+'aria-pressed="'+scope().every(x=>x.brand===brand)+'">'+brand+'</button>').join('');
      $('#drawerSystem').innerHTML=choices(r.brand,draft.fit,r.method).map(([id,s])=>'<option value="'+id+'">'+esc(s.name)+'</option>').join('');$('#drawerSystem').value=r.system;
      const isBall=r.brand==='GTV'&&r.system==='ball',isMeta=r.brand==='Blum'&&r.system==='meta',isMetal=r.brand==='GTV'&&r.system==='metal',isConcealed=r.brand==='Blum'&&['wood','movento'].includes(r.system);
      $('#drawerVariantLabel').textContent=isBall||isConcealed?'Rodzaj prowadnicy':isMetal||isMeta?'Wariant metalowego boku':'Wysokość / wariant skrzynki';
      $('#drawerMetalSoftWrap').hidden=!(isMetal||isMeta);$('#drawerMetalSoft').value=String(r.metalSoft);
      $('#drawerVariants').innerHTML=variants(r,draft.fit).map(v=>{
        const m=draft.fit==='internal'?v.inside:v.min,sub=isConcealed?(r.system==='wood'?'Bok '+v.board+' mm · 30 kg':'Pełny wysuw · bok 16 mm'):isMeta?'Bok '+mm(v.h)+' mm · 25 kg':isBall?v.closing+' · '+v.load+' kg':isMetal?'Bok '+v.h+' mm · 25 kg':s.kind==='wood'?'dowolna wysokość boku':m&&r.brand==='Blum'?'min. '+mm(m)+' mm':'H'+v.h+' mm';
        return '<button type="button" class="drawer-variant" data-variant="'+v.id+'" aria-pressed="'+scope().every(x=>x.variant===v.id&&x.system===r.system&&x.brand===r.brand)+'">'+art({kind:s.kind,shape:v.shape,height:isBall||isConcealed?Math.max(100,Math.min(190,r.boxHeight)):v.id==='E-cap'?193:r.brand==='GTV'&&v.shape==='rail'?83:v.h,totalHeight:v.min??v.h,method:r.method,fit:draft.fit,runner:isBall?'ball':isMetal||isMeta?'metal':isConcealed?'hidden':'',closing:isBall?v.id:(isMetal||isMeta)&&r.metalSoft?'soft':isConcealed&&r.method==='push'&&(r.system==='wood'||r.motion==='plain')?'plain':'',partial:v.partial,load:v.load,drawerBoard:v.board,pinned:tandemPinned(r)})+'<b>'+esc(v.label)+'</b><small>'+esc(sub)+'</small></button>'
      }).join('');
      $('#drawerWoodWrap').hidden=s.kind!=='wood';$('#drawerWood').value=r.boxHeight;
      $('#drawerMotionWrap').hidden=!(r.brand==='Blum'&&['legra','movento'].includes(r.system)&&r.method==='push');$('#drawerMotion').value=r.motion;
      const mixed=scope().some(x=>x.brand!==r.brand||x.system!==r.system||x.variant!==r.variant||x.method!==r.method||x.metalSoft!==r.metalSoft||x.boxHeight!==r.boxHeight||x.motion!==r.motion||x.tandemMount!==r.tandemMount);
      const m=mechanism(r,draft.fit);$('#drawerTechNote').textContent=(mixed?'Różne ustawienia. Zmiana dotyczy wszystkich zaznaczonych. ':'')+m.name+' · '+m.detail+(draft.fit==='internal'?' Wewnętrzny front: szerokość tylko poglądowa, P2O do weryfikacji.':'');
      const lengths=l.rows.filter(d=>active<0||active===d.index).map(d=>d.build.p.lengths);
      $('#drawerLengthWrap').hidden=!advanced;
      $('#drawerLength').innerHTML='<option value="0">Automatycznie</option>'+lengths[0].filter(n=>lengths.every(a=>a.includes(n))).map(n=>'<option>'+n+'</option>').join('');
      $('#drawerLength').value=String(r.nl||0);
      $('#drawerTandemMountWrap').hidden=!(advanced&&r.brand==='Blum'&&r.system==='wood');$('#drawerTandemMount').value=r.tandemMount;
      $('#drawerAdvanced').hidden=!advanced;$('#drawerAdvanced').textContent='Płyta '+mm(c.board)+' mm · szczelina '+mm(c.gap)+' mm. Krawędzie L/P: '+mm(l.envelope.edge.l)+' / '+mm(l.envelope.edge.r)+' mm. Automat dobiera długość do głębokości wnęki. Przed zakupem sprawdź obciążenie i mocowania wybranego kompletu.'+(isMetal?' Reling RS-SZ: nominalnie 400, 450, 500 mm (biały); dobór do wysokości i głębokości do weryfikacji.':'')+(isBall?' H45/H53 oznacza wysokość prowadnicy, nie boku skrzynki. Sprawdź dopuszczalną szerokość skrzynki (dla VERSALITE i PRO nie większa od nominalnej długości prowadnicy) oraz obciążenie łącznie z masą skrzynki.':'')+'';
      $('[data-drawer-advanced]').textContent=advanced?'Ustawienia zaawansowane ▴':'Ustawienia zaawansowane ▾';
      if(active<0||draft.rows.length<2)$('#drawerHeightWrap').hidden=true;
      drawPreview();
    }
    function select(i,edit=false){active=i;$('#drawerHeightWrap').hidden=!(edit&&i>=0&&draft.rows.length>1);sync();if(edit&&!$('#drawerHeightWrap').hidden){$('#drawerHeight').focus?.();$('#drawerHeight').select?.()}}
    function editHeight(){if(active<0)return;const v=finite($('#drawerHeight').value,L().rows[active].h);resizeFront(draft,c,active,v);$('#drawerHeightWrap').hidden=true;sync()}
    root.onclick=e=>{
      const b=e.target.closest('button');if(!b||b.disabled)return;const d=b.dataset;notice='';
      if(d.drawerCancel!==undefined)return cancel();
      if(d.drawerApply!==undefined){if(L().fits)return apply(clone(draft));return}
      if(d.count!==undefined)count(draft.rows.length+Number(d.count));
      else if(d.fit&&(!lockedFit||d.fit==='internal')){tryEdit(()=>{const hadPush=draft.rows.some(r=>r.method==='push');draft.fit=d.fit;draft.rows=draft.rows.map(r=>sanitizeRow(r,draft.fit));if(hadPush&&draft.fit==='internal')notice='Otwieranie na nacisk ukryte dla szuflad wewnętrznych – kombinacja do weryfikacji.'})}
      else if(d.method){tryEdit(()=>{const old=current().system;rowChanged({method:d.method});if(old!==current().system)notice='System zmieniono na rodzinę z potwierdzonym sposobem otwierania.'})}
      else if(d.brand&&FittingAccess.accepts(d.brand))rowChanged({brand:d.brand});
      else if(d.variant)rowChanged({brand:current().brand,system:current().system,variant:d.variant});
      else if(d.drawerAll!==undefined)return select(-1);
      else if(d.drawerEqual!==undefined){resetWeights();notice='Wyrównano wysokości frontów.'}
      else if(d.drawerAdvanced!==undefined)advanced=!advanced;
      else if(d.drawerHeightOk!==undefined)return editHeight();
      sync();
    };
    root.onchange=e=>{notice='';const id=e.target.id,v=e.target.value;if(id==='drawerCount')count(Number(v));else if(id==='drawerLength')rowChanged({nl:Number(v)});else if(id==='drawerSystem')rowChanged({brand:current().brand,system:v});else if(id==='drawerGrip')tryEdit(()=>rowChanged({grip:clamp(finite(v,30),15,60)}));else if(id==='drawerMetalSoft')rowChanged({metalSoft:v==='true'});else if(id==='drawerTandemMount'&&current().brand==='Blum'&&current().system==='wood')rowChanged({tandemMount:v});else if(id==='drawerMotion')rowChanged({motion:v});else if(id==='drawerWood')rowChanged({boxHeight:finite(v,100)});else if(id==='drawerHeight')return editHeight();sync()};
    root.onkeydown=e=>{if(e.target.id==='drawerHeight'&&e.key==='Enter'){e.preventDefault();editHeight()}};
    const localY=e=>{const p=preview.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(preview.getScreenCTM().inverse()).y};
    preview.addEventListener('pointerdown',e=>{
      const b=e.target.closest('[data-drawer-boundary]'),h=e.target.closest('[data-drawer-height]'),f=e.target.closest('[data-drawer-row]');
      if(b){const i=Number(b.dataset.drawerBoundary);e.preventDefault();drag={index:i,start:localY(e),heights:L().rows.map(r=>r.h)};active=i;$('#drawerHeightWrap').hidden=true;preview.setPointerCapture(e.pointerId);sync()}
      else if(h)select(Number(h.dataset.drawerHeight),true);else if(f)select(Number(f.dataset.drawerRow));else select(-1);
    });
    preview.addEventListener('pointermove',e=>{if(drag){resizeBoundary(draft,c,drag.index,(localY(e)-drag.start)/drawPreview.scale,drag.heights);drawPreview()}});
    ['pointerup','pointercancel','lostpointercapture'].forEach(event=>preview.addEventListener(event,()=>{if(drag){drag=null;sync()}}));
    sync();
    // Exposed only as a pure draft reader for the existing simulated-DOM tests.
    return {getDraft:()=>clone(draft)};
  }
  return {catalogue,config,cell,layout,resizeBoundary,resizeFront,hardwareRows,mechanism,choices,variants,mount,art};
})();
