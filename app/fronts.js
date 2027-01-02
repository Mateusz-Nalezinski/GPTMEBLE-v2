/* GPTMEBLE V2 — front intent, shared demonstration geometry and contextual editor. */
const FrontUI=(()=>{
  const clone=v=>JSON.parse(JSON.stringify(v)), clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), num=(v,d)=>Number.isFinite(Number(v))?Number(v):d, mm=v=>Math.round(v*10)/10;
  const types={swing:'Drzwiczki',lift:'Klapa do góry',drop:'Klapa w dół',fold:'Łamany w górę',over:'Nad korpus',parallel:'Równolegle w górę',slide:'Przesuwny'};
  const fits={overlay:'Nakładany',inset:'Wpuszczany',half:'Półnakładany'};
  const methods={handle:'Uchwyt',push:'Na wcisk',grip:'Chwyt dłonią'};
  // Each hinge choice resolves to a commercially offered hinge + mounting plate kit.
  // P2O also requires a separately packaged magnetic ejector, shown without another selector.
  const hingeKits={
    GTV:{
      hinge:{name:'INHC 2BAG',label:'Cichy domyk',codes:{overlay:'ZM-INHC09H04-BE-2BAG',half:'ZM-INHC08H04-BE-2BAG',inset:'ZM-INHC07H04-BE-2BAG'},pack:2,contents:'2 zawiasy, 2 prowadniki H0, zaślepki puszek i ramion, wkręty'},
      spring:{name:'BIDI 3D',label:'Zwykły domyk · bez hamulca',codes:{overlay:'ZP-BIDI09-3DBEO',half:'ZP-BIDI08-3DBEO',inset:'ZP-BIDI07-3DBEO'},pack:1,contents:'1 zawias, 1 prowadnik, zaślepka ramienia; wkręty osobno'},
      wide:{name:'HCKT 165°',label:'Szerokie otwarcie',codes:{overlay:'ZM-HCKT165-3DBEO-S'},pack:1,contents:'1 zawias, 1 prowadnik H0; wkręty osobno'},
      widePush:{name:'COCA 165° + odbojnik',label:'Szerokie otwarcie · na wcisk',codes:{overlay:'ZP-COCAKT165H2-ZE'},pack:1,contents:'1 zawias, 1 prowadnik H2, eurowkręty; wkręty do frontu osobno'},
      coca:{name:'COCA',label:'Na wcisk · bez sprężyny',codes:{overlay:'ZP-COCA450-BE-F',half:'ZP-COCA8450-BE-F',inset:'ZP-COCA7450-BE'},pack:1,contents:'1 zawias, 1 prowadnik H0; wkręty osobno'}
    },
    Blum:{
      clip:{name:'CLIP top BLUMOTION 110°',label:'Cichy domyk',codes:{overlay:'71B3550',half:'71B3650',inset:'71B3750'},pack:1,contents:'1 zawias, 1 prowadnik 173L6100 H0; wkręty osobno'},
      spring:{name:'CLIP top 110°',label:'Zwykły domyk · bez hamulca',codes:{overlay:'71T3550',half:'71T3650',inset:'71T3750'},pack:1,contents:'1 zawias, 1 prowadnik 173L6100 H0; wkręty osobno'},
      wide:{name:'CLIP top BLUMOTION 155°',label:'Szerokie otwarcie · zerowy uskok',codes:{overlay:'71B7550'},pack:1,contents:'1 zawias, 1 prowadnik 173L6100 H0; wkręty osobno'},
      widePush:{name:'CLIP top 155° + TIP-ON',label:'Szerokie otwarcie · zerowy uskok',codes:{overlay:'70T7550.TLMB'},pack:1,contents:'1 zawias, 1 prowadnik 173L6100 H0; wkręty osobno'},
      tip:{name:'CLIP top 110° + TIP-ON',label:'Na wcisk · bez sprężyny',codes:{overlay:'70T3550',half:'70T3650',inset:'70T3750'},pack:1,contents:'1 zawias, 1 prowadnik 173L6100 H0; wkręty osobno'}
    }
  };
  function hingeKit(cfg,r){const k=cfg.type==='swing'&&hingeKits[r.brand]?.[r.system],code=k&&k.codes[cfg.fit];return code?{...k,code,order:r.brand==='Blum'?code+' + 173L6100':code}:null}
  function ejector(cfg,r,h){if(cfg.type!=='swing'||r.method!=='push')return '';if(r.brand==='GTV')return 'AM-PL-DL-MAG (magnes, adapter, płytka; luz w głąb min. 2,5 mm)';
    return (cfg.fit==='inset'||h>=1300?'956A1004 (długi)':Number.isFinite(h)?'956.1004 (krótki)':'956.1004 / 956A1004 wg wysokości')+' · TIP-ON z magnesem i płytką; luz w głąb 2,6 / 3,1 mm wg płytki';}
  function kitDescription(cfg,r,h){const k=hingeKit(cfg,r);if(!k)return '';const e=ejector(cfg,r,h);return k.order+' · komplet: '+k.contents+(e?' · osobny zestaw odbojnika: '+e:'');}
  const families={
    swing:{GTV:[['hinge','INHC 2BAG',['handle','grip']],['spring','BIDI 3D',['handle','grip']],['wide','HCKT 165°',['handle','grip']],['coca','COCA + odbojnik',['push']],['widePush','COCA 165° + odbojnik',['push']]],Blum:[['clip','CLIP top BLUMOTION 110°',['handle','grip']],['spring','CLIP top 110°',['handle','grip']],['tip','CLIP top 110° + TIP-ON',['push']],['widePush','CLIP top 155° + TIP-ON',['push']],['wide','CLIP top BLUMOTION 155°',['handle','grip']]]},
    lift:{GTV:[['gas','Podnośnik gazowy',['handle','grip']],['mechanical','Podnośnik mechaniczny',['handle','grip']],['horizon','HORIZON · cichy domyk',['handle','grip']]],Blum:[['hk','AVENTOS HK top',['handle','grip','push']],['hki','AVENTOS HKi',['handle','grip','push']],['hks','AVENTOS HK-S',['handle','grip']],['hkxs','AVENTOS HK-XS',['handle','grip']]]},
    drop:{GTV:[['drop','Podpórka mechaniczna 90°',['handle','grip']],['vim','VIM · barek',['handle','grip']]]},
    fold:{GTV:[['skr','SKR · zawias między frontami',['handle','grip']]],Blum:[['hf','AVENTOS HF top',['handle','grip']]]},
    over:{Blum:[['hs','AVENTOS HS top',['handle','grip']]]},
    parallel:{Blum:[['hl','AVENTOS HL top',['handle','grip']]]},
    slide:{GTV:[['pro18','PRO · system bezramowy 18 mm',['handle','grip']]]}
  };
  function choices(type,fit,brand,method){return (families[type]?.[brand]||[]).filter(s=>s[2].includes(method)&&(type!=='swing'||!!hingeKits[brand]?.[s[0]]?.codes[fit]))}
  function normalize(cfg={}){
    const type=types[cfg.type]?cfg.type:'swing', fit=fits[cfg.fit]?cfg.fit:'overlay';
    const rows=(Array.isArray(cfg.rows)&&cfg.rows.length?cfg.rows:[{}]).slice(0,type==='swing'||type==='slide'?4:1).map((r,i)=>{
      let method=methods[r.method]?r.method:'handle',brand=r.brand==='Blum'?'Blum':'GTV';
      if(type==='slide')return {weight:Math.max(.001,num(r.weight,1)),method:method==='push'?'handle':method,grip:clamp(num(r.grip,30),15,60),side:i%2?'right':'left',brand:r.system==='pro18'?'GTV':null,system:r.system==='pro18'?'pro18':null};
      // An unsupported imported GTV method must not opt in to an archived brand.
      if(brand==='GTV'&&!FittingAccess.blum&&!choices(type,fit,brand,method).length&&choices(type,fit,brand,'handle').length)method='handle';
      if(!choices(type,fit,brand,method).length){const other=brand==='GTV'?'Blum':'GTV';if(choices(type,fit,other,method).length)brand=other;else{method='handle';brand=choices(type,fit,brand,method).length?brand:other}}
      const systems=choices(type,fit,brand,method);
      return {density:r.density===760?760:680,massKg:Number.isFinite(r.massKg)&&r.massKg>0?r.massKg:null,
        handleG:Number.isFinite(r.handleG)?clamp(r.handleG,0,5000):0,weight:Math.max(.001,num(r.weight,1)),method,grip:clamp(num(r.grip,30),15,60),side:r.side==='left'||r.side==='right'?r.side:i%2?'right':'left',brand,system:systems.some(s=>s[0]===r.system)?r.system:systems[0]?.[0]};
    });
    return {version:1,type,fit,rows};
  }
  function config(n){if(n.frontConfig)return normalize(n.frontConfig);const f=n.front;if(!f)return null;return normalize({type:f==='Klapa górna'?'lift':f==='Łamany'?'fold':f==='Przesuwny'?'slide':'swing',fit:f==='Wpuszczany'?'inset':f==='Półnakładany'?'half':'overlay'})}
  const typeVim=cfg=>cfg.type==='drop'&&cfg.rows[0].system==='vim';
  // The preview's upper rail runs from Y=2 to Y=92. This is a
  // conservative envelope for layout, never a drilling dimension.
  const pro={start:2,depth:90,edge:3.5,
    warning:'Brak prześwitu na wysuw szuflady za drzwiami PRO. Zmień podział wnętrza lub typ drzwi.'};
  function proRows(cfg,c){
    if(cfg?.type!=='slide'||!Array.isArray(cfg.rows)||cfg.rows.length<2||c.board!==18||!cfg.rows.every(r=>r?.system==='pro18'))return null;
    const pitch=(c.w-28)/cfg.rows.length,span=pitch+28;
    return cfg.rows.map((_,i)=>{
      const sign=i%2||i===cfg.rows.length-1?-1:1;
      // The next leaf on this track is two pitches away. Include both profiles.
      const travel=cfg.rows[i+2*sign]?Math.max(0,2*pitch-span):pitch;
      return {x:c.x+pro.edge+i*pitch,w:span-2*pro.edge,track:i%2,step:sign*travel,depth:10+45*(i%2)};
    });
  }
  function proClear(rows,cell,state){
    return rows.every((d,i)=>{
      const t=state(i),x=d.x+d.step*t*t*(3-2*t);
      return x+d.w+pro.edge<=cell.x+.0001||x-pro.edge>=cell.x+cell.w-.0001;
    });
  }
  function canExpose(rows,cell){
    // At most four leaves. Reject impossible combinations on a shared track.
    for(let mask=0;mask<2**rows.length;mask++){
      const at=i=>(mask>>i)&1;
      if(rows.some((d,i)=>i>=2&&at(i)&&at(i-2)&&d.step<0&&rows[i-2].step>0))continue;
      if(proClear(rows,cell,at))return true;
    }
    return false;
  }
  function layout(cfg,c){
    const ext=cfg.fit==='inset'?{l:0,r:0,t:0,b:0}:c.ext;
    const edge=cfg.fit==='inset'?{l:c.gap,r:c.gap,t:c.gap,b:c.gap}:c.edge;
    const e={x:c.x-ext.l,y:c.y-ext.t,w:c.w+ext.l+ext.r,h:c.h+ext.t+ext.b};
    const space=e.w-edge.l-edge.r-c.gap*(cfg.rows.length-1),sum=cfg.rows.reduce((a,r)=>a+r.weight,0);let x=e.x+edge.l;
    const rows=cfg.rows.map((r,i)=>{const w=space*r.weight/sum,grip=r.method==='grip'?Math.max(0,r.grip-edge.t):0,h=e.h-edge.t-edge.b-grip,y=e.y+edge.t+grip;const d={x,y,w,h,row:r,index:i};x+=w+c.gap;return d});
    // The GTV bar hinge requires 2 mm bottom overlay with 18 mm stock.
    if(typeVim(cfg)&&c.board===18)rows[0].h=c.y+c.h+2-rows[0].y;
    // GTV PRO with ERGO, 18 mm, no brush or upper/lower profiles.
    // Preserve unprofiled panels in archived sketches.
    const tracks=proRows(cfg,c),slide=!!tracks;
    if(slide)for(const d of rows)Object.assign(d,tracks[d.index],{h:c.h-40,y:c.y+20});
    const ok=rows.every(d=>d.w>=45&&d.h>=45&&(cfg.type!=='fold'||d.h>=93));
    // GTV SKR specifies a 2 mm joint. The cabinet reveal is unchanged.
    const joint=rows[0].row.system==='skr'?2:c.gap;
    const panels=cfg.type==='fold'?rows.flatMap(d=>[{...d,h:(d.h-joint)/2,panel:0},{...d,y:d.y+(d.h+joint)/2,h:(d.h-joint)/2,panel:1}]):rows;
    const problems=[];
    if(!ok)problems.push('Brak miejsca na poprawny podział.');
    const blocked=slide&&c.drawerCells?.some(cell=>!canExpose(tracks,cell));
    if(blocked)problems.push(pro.warning);
    // cell.ext already halves only the edges shared with another opening.
    if(cfg.fit==='half'&&rows.some(({row})=>c.ext[row.side==='left'?'l':'r']!==c.board/2))
      problems.push('Zawias bliźniaczy wymaga wspólnej przegrody po stronie zawiasu.');
    if(cfg.type==='swing'&&rows.length>2)problems.push('Podziel wnętrze. Środkowe drzwi potrzebują boku do zawiasów.');
    if(cfg.type!=='swing'&&cfg.fit!=='overlay')problems.push('Ten front wymaga osadzenia nakładanego.');
    // Blum PL, PDF 10, 18, 30, 36, 42, 52, 58. Necessary limits only.
    const limits={hf:[480,1200,264],hs:[350,800,264],hl:[300,580,264],hk:[205,600,187],hki:[0,600,271],hks:[0,600,163],hkxs:[240,600,125]};
    for(const {row} of rows){
      const range=limits[row.system];
      if(row.brand!=='Blum'||!range)continue;
      const [min,max,depth]=range, name=family(cfg,row);
      if(e.h<min||e.h>max)problems.push(name+' – wysokość '+(min?min+'–':'do ')+max+' mm.');
      if(row.system==='hk'&&c.h<173||row.system==='hks'&&(c.h<150||c.board>22))problems.push('Sprawdź wysokość wewnętrzną i grubość wieńca.');
      const wallDepth={hk:261,hks:240,hkxs:200}[row.system];
      if(c.wall&&c.depth>=depth&&c.depth<wallDepth)problems.push('Sprawdź miejsce na zawieszkę w szafce wiszącej.');
      if(depth&&c.depth<depth)problems.push(name+' wymaga minimum '+depth+' mm głębokości wewnętrznej.');
      if(['hf','hs','hl','hk','hki'].includes(row.system)&&e.w>1800)problems.push(name+' – maksymalna szerokość 1800 mm.');
      if(row.system==='hki'&&(c.board<16||c.board>25))problems.push('HKi wymaga boków 16–25 mm.');
    }
    if(cfg.type==='swing'&&rows.length===2&&(rows[0].row.side!=='left'||rows[1].row.side!=='right'))
      problems.push('Ustaw zawiasy na zewnętrznych bokach pary drzwi.');
    const l={envelope:e,rows,panels,space,ok:ok&&!blocked,problems,slide};
    l.plans=rows.map(d=>frontPlan(cfg,c,l,d));
    return l;
  }
  function resize(cfg,c,i,w){const l=layout(cfg,c),n=cfg.rows.length;if(n<2||!l.ok||l.slide)return false;const j=i===n-1?i-1:i+1,total=l.rows[i].w+l.rows[j].w;const widths=l.rows.map(d=>d.w);widths[i]=clamp(num(w,widths[i]),45,total-45);widths[j]=total-widths[i];cfg.rows.forEach((r,k)=>{if(Math.abs(widths[k]-l.rows[k].w)>.001)r.massKg=null;r.weight=widths[k]});return true}
  const family=(cfg,r)=>families[cfg.type]?.[r.brand]?.find(s=>s[0]===r.system)?.[1]||'Do doboru';
  // Blum 2027/28 PDF 10,18–21,30,36,42,46,52,58. Screw-on versions.
  const ranges={
    hk:[[420,1610,'22K2300'],[930,2800,'22K2500'],[1730,5200,'22K2700'],[3200,9000,'22K2900']],
    hki:[[420,1610,'24K2300'],[930,2800,'24K2500'],[1730,5200,'24K2700'],[2600,7800,'24K2800']],
    hks:[[220,500,'20K2B00.06'],[400,1000,'20K2C00.06'],[960,2215,'20K2E00.06']],
    hkxs:[[200,1000,'20K1101'],[500,1500,'20K1301'],[800,1800,'20K1501']],
    hf:[[2700,13500,'22F2500'],[10000,19300,'22F2800']]
  };
  const lastMatch=(table,v)=>table.filter(([a,b])=>v>=a&&v<=b).at(-1)?.[2];
  function liftPlan(r,l,c,mass,handle){
    const s=r.system,h=l.envelope.h,w=l.envelope.w;
    const kg=mass+handle*(['hf','hl'].includes(s)?1:2);
    const lf=h*kg,parts=[],push=r.method==='push';
    let code,arm,qty=1;
    if(s==='hs'){
      code=lastMatch([[350,450,'22S2200',2,11.5],[450,540,'22S2200',2.5,12.5],
        [480,660,'22S2500',2.75,15.25],[650,800,'22S2800',3.5,18.5]]
        .filter(a=>kg>=a[3]&&kg<=a[4]),h);
      arm='22S3500';
    }else if(s==='hl'){
      arm=lastMatch([[300,339,'22L3200',1.5,9],[340,389,'22L3500',1.75,10],
        [390,540,'22L3800',2,12.25],[480,580,'22L3900',2.5,14]]
        .filter(a=>kg>=a[3]&&kg<=a[4]),h);
      if(arm&&c.w>113)code=h<390?'22L2200':'22L2500';
      parts.push('stabilizator '+mm(c.w-113)+' mm');
    }else if(ranges[s]){
      code=lastMatch(ranges[s],lf);
      if(s==='hf'){
        arm=lastMatch([[480,610,'22F3200'],[600,910,'22F3500'],[840,1200,'22F3900']],h);
        const n=w>=1800||kg>=20?4:w>=1200||kg>=12?3:2;
        parts.push(n+' × 70T5550.TL',n+' × 78Z5500T',(2*n+2)+' × 175H3100');
      }
      if(['hk','hki'].includes(s)){
        if(kg>18)code=null;
        if(push&&code){code+='T';parts.push('TIP-ON do klapy')}
      }
      if(s==='hki')parts.push('2 × 24K4201A','frez w boku');
      if(s==='hks')parts.push('2 × 175H3100');
      if(s==='hkxs'){
        if(!code){code=lastMatch(ranges[s],lf/2);qty=2}
        const n=w>=1200||lf>=2700?4:w>=900||lf>=1800?3:2;
        parts.push(qty+' × 20K5101',qty+' × 20K4101',n+' × 71B3550 + prowadniki');
      }
    }
    if(['hs','hl','hk'].includes(s))parts.push('20S4200');
    if(arm)parts.unshift(arm);
    if(!code||l.problems.length||c.partial)return {reason:c.partial?'Sprawdź zabudowę podnośnika w wydzielonym polu.':'Sprawdź zakres wymiarów i masę klapy.'};
    return {kg,lf:ranges[s]?lf:null,code,parts,qty};
  }
  // Axis heights are layout suggestions, distinct from drilling data.
  function axesFor(d,c,n,fit,wide){
    const left=d.row.side==='left',x=left?c.x:c.x+c.w;
    const clearance=wide?40:32;
    const forbidden=(c.panels||[]).filter(p=>p.d>0&&p.y<95&&p.x<x+65&&p.x+p.w>x-65&&
      !(p.axis==='x'&&(Math.abs(p.x-x)<.01||Math.abs(p.x+p.w-x)<.01)));
    const lo=90+(fit==='half'&&!left?42:0),hi=d.h-90-(fit==='half'&&left?42:0);
    if(hi-lo<80*(n-1))return [];
    const marks=[];
    for(let j=0;j<n;j++){
      const expected=lo+(hi-lo)*j/(n-1);
      let found=false;
      for(let delta=0;delta<=d.h&&!found;delta++){
        for(const y of [expected+delta,expected-delta]){
          if(y<lo-.001||y>hi+.001||y<(marks.at(-1)??-Infinity)+80||hi-y<80*(n-j-1)-.001)continue;
          const z=c.cabHeight-d.y-y;
          if(forbidden.some(p=>z>=p.z-clearance&&z<=p.z+p.h+clearance))continue;
          marks.push(Math.round(y*1000)/1000);found=true;break;
        }
      }
      if(!found)return [];
    }
    return marks;
  }
  // GTV 2025 PDF 119,123. 90 degrees. Never extrapolate the graph.
  function gtvStay(r,l,c,mass,handle){
    // Round only binary arithmetic noise before comparing catalogue thresholds.
    // 1.3 kg plus a 100 g handle must stay within the 1.4 kg column.
    const kg=Number((mass+handle).toFixed(12)),h=l.rows[0].h;
    const manual={reason:'Sprawdź wysokość, masę i mocowanie klapy w tabeli GTV.'};
    if(r.system==='skr'){
      const width=l.rows[0].w;
      if(l.problems.length||width<120||l.panels[0].h<32)return {reason:'Za mało miejsca na zawiasy SKR.'};
      // Symmetric preview locations, not a certified load rating or lifting kit.
      const inset=Math.min(100,width/4);
      const hinge=hingeKits.GTV.hinge.codes.overlay;
      return {preview:'ZP-SKR-00-80',centres:[inset,width-inset],foldLift:{hinge,inset},visuals:['ZP-SKR-00-80',hinge],
        reason:'GTV ZP-SKR-00-80 · szczelina 2 mm. Szkic z dwoma ramionami i zawiasami górnymi. Dobierz zestaw podnoszenia i mocowania przed montażem.'};
    }
    if(r.system==='vim'){
      const width=l.rows[0].w;
      const arm=h>=250&&h<=340?'P1':h>=350&&h<=400?'P2':null;
      if(c.depth<80)return {reason:'VIM · wymagana głębokość wewnętrzna co najmniej 80 mm.'};
      if(!arm||width<120||width>900||c.board!==18||c.h<(arm==='P1'?140:210)||c.partial||l.problems.length)
        return {reason:'VIM · płyta 18 mm, klapa 250–340 lub 350–400 mm, szerokość do 900 mm. Sprawdź kartę.'};
      const count=width<=600||arm==='P1'&&width<=700&&h<=270?1:2;
      const code='PD-MDLIFT-'+arm+'-D';
      const inset=Math.min(100,width/4);
      return {code,qty:count,kg,parts:['PD-MD-ZB-01-KPL','sprawdź liczbę zawiasów'],
        vim:{H:arm==='P1'?63:115,L:arm==='P1'?58:89,centres:[inset,width-inset]},
        visuals:[code+'-PZ',code+'-PO','PD-MD-ZB-01-PZ','PD-MD-ZB-01-PO']};
    }
    if(r.system==='horizon'){
      const lf=Number((h*(mass+2*handle)).toFixed(9));
      const range=[['LIGHT',300,450,2,5,500,1350],['MEDIUM',300,650,2.8,7,1100,2250],
        ['STRONG',350,650,4.5,10,2000,4050],['STRONG-PLUS',400,650,8,12,3500,5200]];
      const choice=range.find(([,a,b,min,max,u,v])=>h>=a&&h<=b&&kg>=min&&kg<=max&&lf>=u&&lf<=v);
      if(!choice||c.partial||l.problems.length||c.h<300||c.depth<200||l.envelope.w>1200||c.w<100||c.board<16||c.board>26)
        return {reason:'HORIZON poza zakresem. Sprawdź wysokość, szerokość, głębokość i masę z uchwytem.'};
      return {code:'PD-H-'+choice[0]+'-10',kg,lf,qty:1,parts:['komplet lewy + prawy','cichy domyk']};
    }
    if(c.partial||l.problems.length||h<300||h>600)return manual;
    let code,qty=1;
    if(r.system==='gas'){
      if(c.h<280)return manual;
      const column=Math.ceil((h-300)/100);
      const force=[[50,1.5,1.1,.9,.7],[60,1.8,1.3,1.1,.9],[80,2.4,1.8,1.4,1.2],
        [100,3,2.2,1.8,1.5],[120,3.6,2.7,2.1,1.8],[150,4.1,3.2,2.3,2.1]]
        .find(a=>a[1+column]>=kg)?.[0];
      if(!force)return manual;
      code='PD-G'+String(force).padStart(4,'0')+'-02-N02';
    }else{
      if(h>500||c.depth<150||c.h<200)return manual;
      const i=Math.ceil((h-300)/50);
      if(kg<[1.5,1.5,1.25,1,.9][i]||kg>[12,9.4,7.8,6.7,6][i])return manual;
      qty=kg<=[6,4.6,3.7,3.2,3][i]?1:2;
      code='PD-PD000-001B';
    }
    return {kg,code,qty,parts:['90°','zawiasy do osobnego doboru']};
  }
  function frontPlan(cfg,c,l,d){
    if(cfg.type==='slide')return {reason:l.slide?
      'GTV PRO · ERGO, zakładka 28 mm. A-WD-PRO + A-PG-18. Sprawdź tory, miejsce na prowadnice i frez pod wózek.':
      'Szkic podziału. Dla GTV PRO wybierz 2–4 skrzydła i płytę 18 mm.'};
    const r=d.row,handle=r.method==='handle'?r.handleG/1000:0;
    const area=l.panels.filter(p=>p.index===d.index).reduce((a,p)=>a+p.w*p.h,0);
    const mass=r.massKg??area*c.board*r.density/1e9;
    const base={mass,estimated:r.massKg==null,handle};
    if(!l.ok)return {...base,reason:'Popraw wymiary.'};
    if(cfg.type==='lift'&&r.brand==='GTV'&&r.system==='gas'){
      const stay=gtvStay(r,l,c,mass,handle);
      if(l.problems.length||d.w<180||d.h<250||c.depth<100)return {...base,...stay};
      // A visual example does not select a hinge SKU, create a drilling plan or certify a force.
      const mount={H:237,L:60,C:12,pitch:24,side:25};
      // Limit only the visual pose to the pivot span of the fully extended
      // PD-G0 Lite. This does not change the 90° force table or mounting axes.
      const rise=c.y-d.y,arm=rise+mount.L+mount.pitch/2,back=c.board+16.1;
      const span=a=>Math.hypot(mount.side+c.board+arm*Math.sin(a)-back*Math.cos(a),
        mount.H+rise-arm*Math.cos(a)-back*Math.sin(a));
      const limit=Math.hypot(248.8,9.9);
      let angle=Math.PI/2;
      if(span(angle)>limit){
        let lo=0,hi=angle;
        for(let i=0;i<24;i++){
          const mid=(lo+hi)/2;
          if(span(mid)>limit)hi=mid;else lo=mid;
        }
        angle=lo;
      }
      const gas={mount,angle,hinge:hingeKits.GTV.hinge.codes.overlay,inset:Math.min(100,d.w/4)};
      if(!stay.code)return {...base,gas,visuals:['PD-G0_-N02_full_extension',gas.hinge],reason:'Szkic klapy gazowej. Nie dobrano siły. Sprawdź masę, wysokość i mocowania według tabeli GTV.'};
      return {...base,...stay,gas,visuals:[stay.code,gas.hinge],
        parts:['tabela 90°','podgląd do '+Math.round(gas.angle*180/Math.PI)+'°','2 zawiasy górne w podglądzie, dobierz osobno']};
    }
    if(cfg.type!=='swing')return {...base,...(r.brand==='Blum'?liftPlan(r,l,c,mass,handle):gtvStay(r,l,c,mass,handle))};
    const side=r.side==='left'?'l':'r',shared=c.ext[side]===c.board/2;
    const fit=cfg.fit==='overlay'&&shared?'half':cfg.fit;
    const kit=hingeKit({...cfg,fit},r),wide=['wide','widePush'].includes(r.system);
    const gtv=r.brand==='GTV',special=gtv&&wide,kg=mass+handle;
    const caps=special?[4.5,9,12.5,15]:[6,12,17,gtv?20:22];
    const heights=[750,1500,2100,2500];
    const index=caps.findIndex((limit,i)=>kg<=limit&&d.h<=heights[i]);
    const fa=fit==='inset'?-c.gap:c.ext[side]-c.edge[side];
    const result={...base,fit,shared,kit,fa,kg,wide};
    if(!kit||l.problems.length)return {...result,reason:'Sprawdź stronę i rodzaj zawiasu.'};
    if(index<0||d.w>(special?450:600))return {...result,reason:'Poza wykresem zawiasów. Sprawdź masę lub podziel front.'};
    const count=index+2,axes=axesFor(d,c,count,fit,wide);
    if(!axes.length)return {...result,reason:'Brak miejsca na zawiasy. Sprawdź półki.'};
    const tb=fit==='inset'?7+fa:fit==='half'?fa-1.5:fa-11;
    if(!gtv&&(tb<3||tb>(wide?8:7)))return {...result,reason:'Nałożenie poza tabelą prowadnika H0.'};
    const bore=!gtv&&c.board===18?{cup:17.5+tb,plate:37+(fit==='inset'?c.board+1.5:0)}:null;
    const plateAxes=axes.map(v=>v+d.y-(c.sideTop?.[side]??c.board));
    return {...result,count,axes,plateAxes,bore,packs:Math.ceil(count/kit.pack)};
  }
  function summary(p){
    if(p.reason)return p.reason;
    const mass=(p.estimated?'~':'')+mm(p.mass+p.handle)+' kg';
    return mass+' · '+(p.count?p.count+' zaw. · '+fits[p.fit]:p.qty+' × '+p.code)+(p.gas?' · 2 zawiasy w podglądzie, dobierz osobno':'');
  }
  function hardwareRows(cfg,l){
    const rows=cfg.rows.map((r,i)=>{
      const p=l.plans[i],name=(r.brand?r.brand+' ':'')+family(cfg,r);
      if(cfg.type==='swing'){
        const use={...cfg,fit:p.fit??cfg.fit};
        const catalog=r.brand==='Blum'&&r.method==='push'&&p.kit?' · katalog '+p.kit.code.split('.')[0]+'.TL':'';
        const desc=p.kit?kitDescription(use,r,l.rows[i].h)+catalog:'';
        return [types.swing,name+' · '+fits[use.fit]+' · '+desc,p.count?
          p.count+' zaw. · '+p.packs+' kompl.'+(r.method==='push'?' + 1 odbojnik':'')+' (szac.)':p.reason];
      }
      return [types[cfg.type],name+(p.code?' · '+[p.code,...p.parts].join(' + '):''),p.code?p.qty+' × mechanizm (szac.)':p.reason];
    });
    if(rows.length===2&&l.plans.every(p=>p.count&&p.kit.pack===2)&&rows[0][1]===rows[1][1]){
      const total=l.plans.reduce((sum,p)=>sum+p.count,0);
      return [[types.swing,rows[0][1],total+' zaw. · '+Math.ceil(total/2)+' kompl. (szac.)']];
    }
    return rows;
  }
  let artId=0;
  const wood='#e4caab', edge='#aa8965', accent='#087d70';
  const poly=(p,f,s='#987f63',w=.85)=>'<polygon points="'+p.map(a=>a.map(v=>Math.round(v*10)/10).join(',')).join(' ')+'" fill="'+f+'" stroke="'+s+'" stroke-width="'+w+'" stroke-linejoin="round"/>';
  const stroke=(d,c=accent,w=2,dash='')=>'<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round" '+(dash?'stroke-dasharray="'+dash+'"':'')+'/>';
  function frame(kind,content,id){return '<svg class="drawer-art" data-diagram="'+kind+'" viewBox="0 -8 160 124" aria-hidden="true"><defs><linearGradient id="'+id+'w" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#fff5e3"/><stop offset="1" stop-color="#c5a27c"/></linearGradient><linearGradient id="'+id+'d" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#d9ede5"/><stop offset="1" stop-color="#88b9a9"/></linearGradient><linearGradient id="'+id+'s" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#f8fafb"/><stop offset=".35" stop-color="#bac7c8"/><stop offset=".62" stop-color="#f2f5f4"/><stop offset="1" stop-color="#859496"/></linearGradient></defs>'+content+'</svg>'}
  const fill=(id,k)=>'url(#'+id+k+')';
  const arrow=(x,y,dx,dy)=>stroke('M'+x+' '+y+'l'+dx+' '+dy+'m'+(-dx*.25-dy*.22)+' '+(-dy*.25+dx*.22)+'l'+(dx*.25+dy*.22)+' '+(dy*.25-dx*.22)+'l'+(-dx*.25+dy*.22)+' '+(-dy*.25-dx*.22),accent,2);
  function fitArt(fit,id){
    const R=(x,y,w,h,f)=>poly([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],f);
    let b=R(18,30,18,70,wood)+R(124,30,18,70,wood);
    if(fit==='overlay')b+=R(20,16,120,12,fill(id,'d'))+stroke('M28 15V31','#4c897c',1,'2 2');
    if(fit==='inset')b+=R(40,34,80,13,fill(id,'d'))+stroke('M36 40h4 M120 40h4',accent,2);
    if(fit==='half')b+=R(71,30,18,70,wood)+R(20,16,58,12,fill(id,'d'))+R(82,16,58,12,fill(id,'d'))+stroke('M80 10v23',accent,1,'2 2');
    b+=stroke('M18 100h124','#bba78f',.7,'3 3')+'<text x="80" y="112" text-anchor="middle" fill="#62766d" font-size="9">Widok z góry</text>';
    return frame('fit-'+fit,b,id);
  }
  function art(type='swing',fit='overlay',method='handle',side='left',mode='type'){
    const id='frontArt'+(++artId);if(mode==='fit')return fitArt(fit,id);
    const p=([x,y,z])=>[51+x*.93+y*.53,91+x*.12-y*.34-z*.88];
    const q=(v,f,s,w)=>poly(v.map(p),f,s,w);
    const P=(x,y,z)=>p([x,y,z]).join(' ');
    const bar=(a,b)=>stroke('M'+p(a).join(' ')+'L'+p(b).join(' '),'#35574f',3);
    const W=62,H=65,D=34,T=4;
    let a='<ellipse cx="92" cy="99" rx="43" ry="7" fill="#607367" opacity=".10"/>';
    a+=q([[0,D,0],[W,D,0],[W,D,H],[0,D,H]],'#acb8a8');
    a+=q([[0,0,0],[W,0,0],[W,D,0],[0,D,0]],wood);
    a+=q([[0,0,0],[0,D,0],[0,D,H],[0,0,H]],'#e5d0b4');
    a+=q([[W,0,0],[W,D,0],[W,D,H],[W,0,H]],'#b99b77');
    a+=q([[T,0,29],[W-T,0,29],[W-T,D,29],[T,D,29]],'#ecd7bc');
    a+=q([[T,0,25],[W-T,0,25],[W-T,0,29],[T,0,29]],'#c6a37c');
    a+=q([[0,0,H],[W,0,H],[W,D,H],[0,D,H]],'#f1e0c5');
    a+=q([[0,0,0],[W,0,0],[W,0,T],[0,0,T]],wood);
    a+=q([[0,0,0],[T,0,0],[T,0,H],[0,0,H]],wood);
    a+=q([[W-T,0,0],[W,0,0],[W,0,H],[W-T,0,H]],wood);
    a+=q([[0,0,H-T],[W,0,H-T],[W,0,H],[0,0,H]],wood);
    const door=(v)=>q(v.map(([x,y,z])=>[x+1.5,y-1.6,z-1]),'#719b8d','#52776a')+q(v,fill(id,'d'),'#497e70',1.05);
    if(mode==='method'){
      const x=fit==='inset'?5:1,x2=fit==='inset'?57:61,z=method==='grip'?53:64;
      a+=door([[x,-2,2],[x2,-2,2],[x2,-2,z],[x,-2,z]]);
      if(method==='handle')a+=bar([x2-7,-3,25],[x2-7,-3,40]);
      if(method==='push')a+='<circle cx="99" cy="56" r="13" fill="#f3faf7" stroke="#087d70" stroke-width="1.5"/><circle cx="99" cy="56" r="4" fill="none" stroke="#087d70"/>'+arrow(127,69,-18,-9);
      if(method==='grip')a+=stroke('M'+P(12,-2,60)+'L'+P(49,-2,60),'#54786d',3)+arrow(128,36,-24,8);
      return frame('method-'+method,a,id);
    }
    if(type==='swing'){
      a+=door([[0,0,1],[9,-57,1],[9,-57,64],[0,0,64]])+bar([7,-49,26],[7,-49,39])+stroke('M'+P(0,0,8)+'L'+P(0,0,57),'#627b72',2)+stroke('M82 97Q51 114 28 103',accent,1.8)+arrow(38,106,-10,-3);
      if(side==='right')a='<g transform="translate(160 0) scale(-1 1)">'+a+'</g>';
    }else if(type==='lift'){
      a+=door([[0,0,H],[W,0,H],[W,-42,87],[0,-42,87]])+bar([25,-34,82],[39,-34,82])+stroke('M'+P(4,8,45)+'L'+P(4,-25,79),'#73817b',2)+arrow(18,52,5,-26);
    }else if(type==='drop'){
      a+=door([[0,0,2],[W,0,2],[W,-46,17],[0,-46,17]])+bar([24,-40,15],[38,-40,15])+stroke('M'+P(4,6,40)+'L'+P(4,-38,15),'#73817b',1.8)+arrow(20,58,5,21);
    }else if(type==='fold'){
      a+=door([[0,0,H],[W,0,H],[W,-20,88],[0,-20,88]])+door([[0,-20,88],[W,-20,88],[W,-41,64],[0,-41,64]])+bar([23,-36,70],[39,-36,70])+stroke('M'+P(0,-20,88)+'L'+P(W,-20,88),'#446e61',2)+arrow(16,54,10,-22);
    }else if(type==='over'){
      a+=door([[0,26,76],[W,26,76],[W,10,102],[0,10,102]])+stroke('M'+P(4,5,46)+'L'+P(4,26,76),'#73817b',2)+arrow(18,49,12,-31);
    }else if(type==='parallel'){
      a+=door([[0,-6,39],[W,-6,39],[W,-6,100],[0,-6,100]])+bar([24,-7,44],[38,-7,44])+stroke('M'+P(4,5,19)+'L'+P(4,-6,46),'#73817b',2)+arrow(20,65,0,-29);
    }else if(type==='slide'){
      a+=door([[1,-1,2],[32,-1,2],[32,-1,64],[1,-1,64]])+door([[12,-5,2],[43,-5,2],[43,-5,64],[12,-5,64]])+bar([39,-6,27],[39,-6,39])+arrow(86,93,26,3);
    }
    return frame('opening-'+type,a,id);
  }
  function hingeArt(fit,wide,push,pack,system){
    const id='hingeArt'+(++artId),steel=fill(id,'s'),variant=fit==='inset'?12:fit==='half'?6:0;
    const rect=(x,y,w,h,r=2)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+steel+'" stroke="#748485" stroke-width=".8"/>';
    const hole=(x,y,r=2.8)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="#556568" stroke="#f2f5f5" stroke-width=".65"/>';
    let a=poly([[10,13],[71,22],[71,94],[10,85]],'#ead7b9')+poly([[10,85],[71,94],[71,99],[10,90]],'#b49470')+poly([[92,21],[149,11],[149,85],[92,95]],'#d3b48e');
    a+='<ellipse cx="32" cy="55" rx="16" ry="24" fill="#b3a38b" opacity=".45"/>'+rect(19,24,26,60,8)+hole(32,29)+hole(32,79)+'<ellipse cx="32" cy="54" rx="15" ry="18" fill="'+steel+'" stroke="#627375"/><ellipse cx="32" cy="54" rx="10" ry="13" fill="#68797c" stroke="#e8eded"/>';
    a+=poly([[105,32],[130,28],[135,36],[135,69],[109,74],[102,66]],steel,'#68797c',1)+hole(119,38)+hole(119,63)+rect(105,46,25,11,3);
    const arm=wide?[[33,46],[55,25],[72,27],[89,43],[109,43],[109,58],[80,61],[65,47],[46,66],[33,62]]:[[33,46],[52,37-variant],[70,37-variant],[79,45],[109,45],[109,58],[72,59],[59,52-variant],[48,65],[33,62]];
    a+=poly(arm,steel,'#596d70',1.1)+hole(43,54,3.2)+hole(96,51,3.2);
    if(wide)a+=hole(57,38,3)+hole(80,48,3)+stroke('M43 54L57 38 80 48 96 51','#7e9293',1.8);
    else a+=stroke('M47 54L59 '+(43-variant)+' 76 51','#819496',2);
    if(push)a+=rect(96,82,39,9,3)+stroke('M96 86h-11','#437e70',3);
    else if(system==='spring')a+=stroke('M58 76l3 -4 3 8 3 -8 3 8 3 -8 3 4','#46675c',1.8);
    else a+=rect(55,73,28,8,3)+stroke('M82 77h8','#698482',2);
    a+='<text x="80" y="111" text-anchor="middle" fill="#506d62" font-size="10">'+pack+' × zawias + prowadnik</text>';
    return frame('hinge-'+fit+'-'+system,a,id);
  }
  function specialArt(kind){
    const id='special'+(++artId), panel=fill(id,'d'),R=(pts,f=wood)=>poly(pts,f);
    let a='';
    if(kind==='corner')a=R([[28,20],[134,20],[134,100],[123,100],[123,31],[39,31],[39,76],[28,76]])+stroke('M39 76H82V111','#82988b',1.5,'4 3')+R([[39,76],[44,70],[89,93],[84,99]],panel)+R([[84,99],[89,93],[116,72],[121,78]],panel)+'<circle cx="86" cy="96" r="3" fill="#466d60"/>'+arrow(66,60,17,14);
    if(kind==='angled')a=R([[27,12],[112,12],[112,22],[37,22],[37,95],[27,95]])+stroke('M37 95L112 20','#82988b',1.5,'4 3')+R([[37,95],[38,88],[105,100],[104,107]],panel)+arrow(90,65,8,17);
    if(kind==='blind')a=R([[22,20],[138,20],[138,95],[127,95],[127,31],[33,31],[33,95],[22,95]])+R([[33,85],[72,85],[72,95],[33,95]])+stroke('M72 90H127','#82988b',1.5,'4 3')+R([[70,85],[75,85],[91,35],[85,33]],panel)+arrow(111,83,-12,-23);
    return frame('special-'+kind,a,id);
  }
  function preset(key){
    const type=['lift','fold','over','parallel'].includes(key)?key:'swing';
    const row={brand:'Blum',side:key==='right'?'right':'left',system:key==='wide'?'wide':undefined};
    return normalize({type,fit:key==='inset'?'inset':'overlay',rows:key==='pair'?[row,{...row,side:'right'}]:[row]});
  }
  // Keep the original presets for existing projects. Gate only new choices.
  const initialFor=cell=>FittingAccess.blum&&cell?.board===18&&cell.gap===3?preset('left'):normalize({});
  function mount(root,initial,scopes,{apply,cancel,remove}){
    const availableType=type=>type==='slide'||!!families[type]?.GTV||FittingAccess.blum&&!!families[type]?.Blum;
    const supports=(type,fit,method)=>type==='slide'?method!=='push':
      Object.keys(families[type]||{}).some(b=>FittingAccess.accepts(b)&&choices(type,fit,b,method).length);
    const fresh=(r,type,fit)=>({...r,brand:'GTV',system:type==='slide'?'pro18':null,method:supports(type,fit,r.method)?r.method:'handle'});
    if(FittingAccess.archived(root,initial,cancel,()=>{
      const type=availableType(initial.type)?initial.type:'lift';
      const rows=initial.rows.map(r=>r.brand==='Blum'?fresh(r,type,initial.fit):r);
      mount(root,{...initial,type,rows},scopes,{apply,cancel,remove});
    },()=>remove(scopes[0].id)))return;
    let scope=0,draft=normalize(initial),active=-1,advanced=false,drag=null,notice='';
    const $=s=>root.querySelector(s), c=()=>scopes[scope].cell, L=()=>layout(draft,c()), current=()=>draft.rows[active<0?0:active], selectedRows=()=>active<0?draft.rows:[current()];
    root.innerHTML=`<div class="drawer-layout front-layout">
      <section class="drawer-controls">
      <label class="field" id="frontAreaWrap">Zakres frontów<select id="frontArea"></select></label>
      <div class="drawer-label">Rodzaj frontu</div>
      <div id="frontTypes" class="drawer-cards"></div>
      <div id="frontCountWrap">
      <div class="drawer-label">Liczba drzwiczek</div><div class="drawer-count"><button data-front-count="-1" aria-label="Mniej drzwiczek">−</button><input id="frontCount" type="number" min="1" max="4" aria-label="Liczba drzwiczek"><button data-front-count="1" aria-label="Więcej drzwiczek">+</button></div></div>
      <div class="drawer-label" id="frontFitLabel">Osadzenie frontu</div>
      <div id="frontFits" class="drawer-cards drawer-three"></div>
      <div class="drawer-scope" id="frontSelection"><strong id="frontScope"></strong><button data-front-all>Wszystkie</button></div>
      <div class="drawer-label">Sposób otwierania</div>
      <div id="frontMethods" class="drawer-cards drawer-three"></div>
      <label id="frontGripWrap" class="field" hidden>Szczelina na dłoń [mm]<input id="frontGrip" type="number" min="15" max="60"></label>
      <div id="frontSideWrap">
      <div class="drawer-label">Zawiasy po stronie</div>
      <div id="frontSides" class="drawer-brand"></div></div>
      <section class="drawer-tech"><button data-front-advanced class="drawer-advanced-btn">Okucia i masa ▾</button>
      <div id="frontAdvanced" hidden>
      <label class="field">Materiał frontu<select id="faceDensity"><option value="680">Płyta wiórowa</option><option value="760">MDF</option></select></label>
      <label class="field">Masa bez uchwytu [kg] · puste = oblicz<input type="number" min="0" step="0.01" id="faceMass"></label>
      <label class="field" id="handleWrap">Uchwyt [g]<input type="number" id="handleG" min="0" max="5000"></label>
      <div id="frontBrands" class="drawer-brand"></div>
      <label id="frontSystemWrap" class="field">System<select id="frontSystem"></select></label>
      <div id="frontHingeWrap" hidden>
      <div class="drawer-label">Komplet zawiasów</div>
      <div id="frontHingeKits" class="drawer-variants"></div></div>
      <div id="frontTechNote" class="drawer-note"></div><small>Przy froncie łamanym wpisz masę obu części razem. Sprawdź dobór przed zakupem.</small></div></section>
      <details class="front-special"><summary>Nietypowe fronty narożne i przy blendzie</summary>
      <div id="frontSpecial" class="drawer-cards drawer-three"></div><div class="drawer-note">Podgląd informacyjny. Tych frontów nie można dodać do prostego korpusu.</div></details></section>
      <section class="drawer-preview">
      <div class="drawer-preview-head"><div><strong>Widok od przodu</strong><small><span id="frontHelp"></span></small></div><button data-front-equal>Wyrównaj</button></div>
      <div class="drawer-paper"><svg id="frontPreview" viewBox="0 0 420 435" role="img" aria-label="Interaktywny widok drzwiczek"></svg></div>
      <div id="frontWidthWrap" class="drawer-inline-dimension" hidden>
      <label class="field">Szerokość zaznaczonego frontu [mm]<input id="frontWidth" type="number" min="45"></label><button data-front-width-ok>Zastosuj</button></div>
      <div id="frontSummary" class="drawer-summary"></div>
      <div id="frontWarning" class="drawer-warning" role="status"></div>
      <div id="frontNotice" class="drawer-note" role="status"></div></section></div>
      <div class="drawer-footer"><span>Podgląd demonstracyjny · nie do produkcji</span>
      <div class="actions"><button id="frontRemove" data-front-remove>Usuń front</button><button data-front-cancel>Anuluj</button><button class="primary" data-front-apply>Zatwierdź</button></div></div>`;
    $('#frontAreaWrap').hidden=scopes.length<2;
    $('#frontSpecial').innerHTML=[['corner','Łamane w bok','GTV 135° + 165°'],['angled','Front ukośny','GTV HCKT 45°'],['blind','Przy blendzie','GTV HCKT 90°']].map(([k,label,models])=>'<div class="drawer-card front-info">'+specialArt(k)+'<span>'+label+'</span><small>'+models+'</small></div>').join('');
    $('#frontArea').innerHTML=scopes.map((s,i)=>'<option value="'+i+'">'+s.label+'</option>').join('');
    const tile=(key,value,label,graphic,pressed,disabled=false)=>'<button type="button" class="drawer-card" data-'+key+'="'+value+'" aria-pressed="'+pressed+'" '+(disabled?'disabled':'')+'>'+graphic+'<span>'+label+'</span></button>';
    const btn=(key,value,label,pressed,disabled=false)=>'<button type="button" data-'+key+'="'+value+'" aria-pressed="'+pressed+'" '+(disabled?'disabled':'')+'>'+label+'</button>';
    function edit(patch){selectedRows().forEach(r=>Object.assign(r,patch));draft=normalize(draft)}
    function count(n){const before=clone(draft);n=clamp(Math.round(num(n,1)),1,4);while(draft.rows.length<n)draft.rows.push({...current(),side:draft.rows.length%2?'right':'left'});draft.rows.splice(n);if(n===2){draft.rows[0].side='left';draft.rows[1].side='right'}draft.rows.forEach(r=>{r.weight=1;r.massKg=null});draft=normalize(draft);active=-1;if(!L().ok){draft=before;notice='Brak miejsca na taki podział.'}}
    function draw(){const l=L(),e=l.envelope,s=Math.min(300/e.w,338/e.h),ox=50+(300-e.w*s)/2-e.x*s,oy=42+(338-e.h*s)/2-e.y*s;
      const rect=(x,y,w,h,f,st,attr='')=>'<rect x="'+(ox+x*s)+'" y="'+(oy+y*s)+'" width="'+Math.max(0,w*s)+'" height="'+Math.max(0,h*s)+'" fill="'+f+'" stroke="'+st+'" '+attr+'/>';
      const t=(x,y,v,attr='')=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" '+attr+'>'+v+'</text>';
      let svg='<defs><linearGradient id="doorFace" x2="0" y2="1"><stop stop-color="#f3e9d8"/><stop offset="1" stop-color="#d8c09f"/></linearGradient><linearGradient id="doorActive" x2="0" y2="1"><stop stop-color="#d4eee6"/><stop offset="1" stop-color="#a8d6ca"/></linearGradient></defs>'+rect(e.x,e.y,e.w,e.h,'#c7af8c','#9e876a')+rect(c().x,c().y,c().w,c().h,'#a4b4aa','#85998d');
      svg+=t(ox+(e.x+e.w/2)*s,oy+e.y*s-15,mm(e.w)+' mm','class="drawer-dim"');
      for(const d of l.panels){const i=d.index,x=ox+d.x*s,y=oy+d.y*s,w=d.w*s,h=d.h*s,r=d.row,sel=active===i;svg+=rect(d.x,d.y,d.w,d.h,sel?'url(#doorActive)':'url(#doorFace)',sel?'#087f71':'#9e896d','data-front-row="'+i+'" class="drawer-face"');const hx=r.side==='left'?x+w-8:x+8,hy=y+h/2;
        if(r.method==='handle')svg+='<path d="'+(draft.type==='swing'?'M'+hx+' '+(hy-9)+'v18':'M'+(x+w/2-9)+' '+(y+h-9)+'h18')+'" stroke="#64776d" stroke-width="2.5" pointer-events="none"/>';
        if(r.method==='push')svg+='<circle cx="'+(x+w/2)+'" cy="'+hy+'" r="4" fill="none" stroke="#64776d" pointer-events="none"/>';
        if(draft.type==='swing'){const xx=r.side==='left'?x+3:x+w-3;for(const axis of l.plans[i].axes||[])svg+='<circle cx="'+xx+'" cy="'+(y+axis*s)+'" r="3" fill="#326953" pointer-events="none"/>'}
        if(w>35&&h>30){
          const vertical=w<100&&h>115,tx=x+w/2,ty=y+h/2+(vertical?0:Math.min(17,h*.24));
          const attrs=draft.rows.length>1?'class="drawer-dim drawer-dim-click" data-front-dim="'+i+'"':'class="drawer-dim" pointer-events="none"';
          const turn=vertical?' transform="rotate(-90 '+tx+' '+ty+')"':'';
          const limit=vertical?h:w;
          svg+=t(tx,ty,mm(d.w)+' mm',attrs+turn+' style="font-size:min(var(--dim-size),'+Math.max(8,limit/5.5)+'px)"');
        }
      }
      l.rows.slice(0,-1).forEach(d=>{const x=ox+(d.x+d.w+c().gap/2)*s,y=oy+d.y*s;svg+='<rect x="'+(x-5)+'" y="'+y+'" width="10" height="'+(d.h*s)+'" fill="transparent" class="front-boundary" data-front-boundary="'+d.index+'"/>'});
      svg+=t(ox+(e.x+e.w/2)*s,oy+(e.y+e.h)*s+22,mm(e.h)+' mm wysokości','class="drawer-dim"');$('#frontPreview').innerHTML=svg;return {s,ox,oy}
    }
    function render(){const r=current(),l=L();
      const many=draft.rows.length>1;
      $('#frontSelection').hidden=!many;
      $('[data-front-equal]').hidden=!many;
      $('#frontFits').hidden=$('#frontFitLabel').hidden=draft.type!=='swing';
      $('#frontHelp').textContent=many?'Kliknij skrzydło lub jego wymiar. Przeciągnij podział.':'';
      $('[data-front-count="-1"]').disabled=draft.rows.length<=1;
      $('[data-front-count="1"]').disabled=draft.rows.length>=4;
      $('#faceMass').value=r.massKg??'';$('#faceDensity').value=r.density||680;
      $('#handleWrap').hidden=r.method!=='handle';$('#handleG').value=r.handleG||0;
      $('#frontTypes').innerHTML=Object.entries(types).filter(([k])=>availableType(k)).map(([k,v])=>tile('front-type',k,v,art(k),draft.type===k)).join('');$('#frontCountWrap').hidden=!['swing','slide'].includes(draft.type);$('#frontCount').value=draft.rows.length;
      $('#frontFits').innerHTML=Object.entries(fits).map(([k,v])=>tile('front-fit',k,v,art('swing',k,'handle','left','fit'),draft.fit===k,draft.type!=='swing'&&k!=='overlay')).join('');
      $('#frontScope').textContent=active<0?'Wszystkie fronty':'Front '+(active+1);$('#frontMethods').innerHTML=Object.entries(methods).map(([k,v])=>tile('front-method',k,v,art('swing',draft.fit,k,'left','method'),r.method===k,!supports(draft.type,draft.fit,k))).join('');
      $('#frontGripWrap').hidden=r.method!=='grip';$('#frontGrip').value=r.grip;$('#frontSideWrap').hidden=draft.type!=='swing'||(draft.rows.length===2&&active<0);$('#frontSides').innerHTML=btn('front-side','left','Lewa',r.side==='left')+btn('front-side','right','Prawa',r.side==='right');
      $('#frontBrands').innerHTML=['GTV','Blum'].map(b=>btn('front-brand',b,b,r.brand===b,!FittingAccess.accepts(b)||!choices(draft.type,draft.fit,b,r.method).length)).join('');
      const systems=choices(draft.type,draft.fit,r.brand,r.method);$('#frontSystemWrap').hidden=!systems.length||draft.type==='swing';$('#frontHingeWrap').hidden=draft.type!=='swing';$('#frontHingeKits').innerHTML=draft.type==='swing'?systems.map(([id])=>{const k=hingeKits[r.brand][id];return '<button type="button" class="drawer-variant" data-front-kit="'+id+'" aria-pressed="'+(r.system===id)+'">'+hingeArt(draft.fit,['wide','widePush'].includes(id),r.method==='push',k.pack,id)+'<b>'+k.name+'</b><small>'+k.label+'</small></button>'}).join(''):'';$('#frontSystem').innerHTML=systems.map(s=>'<option value="'+s[0]+'">'+s[1]+'</option>').join('');$('#frontSystem').value=r.system||'';
      $('#frontTechNote').textContent=draft.type==='swing'?kitDescription({...draft,fit:l.plans[Math.max(0,active)].fit||draft.fit},r,l.rows[Math.max(0,active)]?.h):draft.type==='slide'?'GTV PRO · ERGO bez szczotki, bez profili C i kątowników. Wózki i tory pokazano poglądowo.':family(draft,r)+' · '+summary(l.plans[0])+(r.method==='push'?' Dostępne tylko potwierdzone rodziny.':'');
      $('#frontRemove').hidden=!scopes[scope].config;$('#frontAdvanced').hidden=!advanced;$('#frontWidthWrap').hidden=l.slide||active<0||draft.rows.length<2;$('#frontWidth').value=active<0?'':mm(l.rows[active]?.w||0);
      $('#frontSummary').innerHTML='<strong>'+types[draft.type]+'</strong> · '+[...new Set(l.plans.map(p=>fits[p.fit||draft.fit]))].join(' / ')+' · '+l.panels.length+(l.panels.length===1?' front':' fronty')+'<br>'+l.plans.map((p,i)=>summary(p)+(!p.reason&&draft.rows[i].method==='handle'&&!draft.rows[i].handleG?' · bez masy uchwytu':'')).join('<br>');
      $('[data-front-apply]').disabled=!l.ok;$('[data-front-apply]').textContent=l.problems.length||l.plans.some(p=>p.reason)?'Zapisz szkic':'Zatwierdź';$('#frontWarning').textContent=[...l.problems,scopes[scope].warning].filter(Boolean).join(' ');$('#frontNotice').textContent=notice;draw();
    }
    root.onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const d=b.dataset;notice='';
      if('frontCancel'in d)return cancel();if('frontRemove'in d)return remove(scopes[scope].id);if('frontApply'in d){if(L().ok)apply(clone(draft),scopes[scope].id);return}
      if(d.frontType&&availableType(d.frontType)&&d.frontType!==draft.type){
        const type=d.frontType,fit=type==='swing'?draft.fit:'overlay';
        const rows=draft.rows.map(r=>{
          const row={...r,massKg:null};
          if(!FittingAccess.blum)return fresh(row,type,fit);
          return type==='lift'?{...row,brand:'Blum',system:'hk'}:row;
        });
        if(type==='slide'&&!FittingAccess.blum&&rows.length===1)rows.push({...rows[0],side:'right'});
        draft=normalize({...draft,type,fit,rows});active=-1;
        if(!FittingAccess.blum&&['lift','drop'].includes(type)&&L().plans[0].reason){
          const original=draft;
          for(const system of type==='lift'?['mechanical','horizon']:['vim']){
            draft=normalize({...original,rows:[{...original.rows[0],system}]});
            if(!L().plans[0].reason)break;
            draft=original;
          }
        }
      }
      if(d.frontFit&&(draft.type==='swing'||d.frontFit==='overlay'))draft=normalize({...draft,rows:draft.rows.map(r=>({...r,massKg:null})),fit:d.frontFit});
      if(d.frontMethod&&supports(draft.type,draft.fit,d.frontMethod)){const old=current().brand;edit({method:d.frontMethod});if(current().brand!==old)notice='Zmieniono producenta na zgodny z wybranym sposobem otwierania.'}
      if(d.frontBrand&&draft.type!=='slide'&&FittingAccess.accepts(d.frontBrand)&&choices(draft.type,draft.fit,d.frontBrand,current().method).length)edit({brand:d.frontBrand,system:null});
      if(d.frontKit&&choices(draft.type,draft.fit,current().brand,current().method).some(s=>s[0]===d.frontKit))edit({system:d.frontKit});
      if(d.frontSide){if(draft.rows.length===2&&active<0)notice='Zaznacz pojedynczy front.';else edit({side:d.frontSide})}
      if(d.frontCount)count(draft.rows.length+Number(d.frontCount));
      if('frontAll'in d)active=-1;if('frontEqual'in d)draft.rows.forEach(r=>{r.weight=1;r.massKg=null});if('frontAdvanced'in d)advanced=!advanced;
      if('frontWidthOk'in d&&active>=0)resize(draft,c(),active,$('#frontWidth').value);
      render();
    };
    root.onchange=e=>{const t=e.target;notice='';if(t.id==='faceMass')edit({massKg:Number(t.value)||null});if(t.id==='faceDensity')edit({density:Number(t.value),massKg:null});if(t.id==='handleG')edit({handleG:Number(t.value)});
      if(t.id==='frontArea'){scope=Number(t.value);active=-1;draft=normalize(scopes[scope].config?.rows.some(r=>!FittingAccess.blum&&r.brand==='Blum')?draft:scopes[scope].config||draft)}if(t.id==='frontCount')count(t.value);if(t.id==='frontGrip')edit({grip:num(t.value,30)});if(t.id==='frontSystem')edit({system:t.value});if(t.id==='frontWidth'&&active>=0)resize(draft,c(),active,t.value);render()};
    root.onkeydown=e=>{if(e.key==='Enter'&&e.target.id==='frontWidth'&&active>=0){e.preventDefault();resize(draft,c(),active,e.target.value);render()}};
    const p=$('#frontPreview'),point=e=>{const a=p.createSVGPoint();a.x=e.clientX;a.y=e.clientY;return a.matrixTransform(p.getScreenCTM().inverse())};
    p.addEventListener('pointerdown',e=>{const b=e.target.closest('[data-front-boundary]'),dim=e.target.closest('[data-front-dim]'),r=e.target.closest('[data-front-row]');if(b){const i=Number(b.dataset.frontBoundary),l=L();drag={i,x:point(e).x,w:l.rows[i].w,s:draw().s};active=i;p.setPointerCapture(e.pointerId);e.preventDefault()}else if(dim||r){active=Number(dim?dim.dataset.frontDim:r.dataset.frontRow);render();if(dim){$('#frontWidth').focus();$('#frontWidth').select()}}else{active=-1;render()}});
    p.addEventListener('pointermove',e=>{if(drag){resize(draft,c(),drag.i,drag.w+(point(e).x-drag.x)/drag.s);render()}});p.addEventListener('pointerup',()=>drag=null);p.addEventListener('pointercancel',()=>drag=null);
    render();return {getDraft:()=>clone(draft)};
  }
  return {pro,proRows,proClear,canExpose,types,fits,preset,initialFor,choices,normalize,config,layout,resize,hardwareRows,hingeKit,ejector,mount,art};
})();
