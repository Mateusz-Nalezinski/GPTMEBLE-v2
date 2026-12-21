/* GPTMEBLE V2 — front intent, shared demonstration geometry and contextual editor. */
const FrontUI=(()=>{
  const clone=v=>JSON.parse(JSON.stringify(v)), clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), num=(v,d)=>Number.isFinite(Number(v))?Number(v):d, mm=v=>Math.round(v*10)/10;
  const types={swing:'Drzwiczki',lift:'Klapa do góry',drop:'Klapa w dół',fold:'Front łamany',over:'Nad korpus',parallel:'Równolegle w górę',slide:'Przesuwny'};
  const fits={overlay:'Nakładany',inset:'Wpuszczany',half:'Półnakładany'};
  const methods={handle:'Uchwyt',push:'Na wcisk',grip:'Chwyt dłonią'};
  // Each hinge choice resolves to a commercially offered hinge + mounting plate kit.
  // P2O also requires a separately packaged magnetic ejector, shown without another selector.
  const hingeKits={
    GTV:{
      hinge:{name:'INHC 2BAG',label:'Cichy domyk',codes:{overlay:'ZM-INHC09H04-BE-2BAG',half:'ZM-INHC08H04-BE-2BAG',inset:'ZM-INHC07H04-BE-2BAG'},pack:2,contents:'2 zawiasy, 2 prowadniki H0, zaślepki puszek i ramion, wkręty'},
      wide:{name:'HCKT 165°',label:'Szerokie otwarcie',codes:{overlay:'ZM-HCKT165-3DBEO-S'},pack:1,contents:'1 zawias, 1 prowadnik H0; wkręty osobno'},
      coca:{name:'COCA',label:'Na wcisk · bez sprężyny',codes:{overlay:'ZP-COCA450-BE-F',half:'ZP-COCA8450-BE-F',inset:'ZP-COCA7450-BE'},pack:1,contents:'1 zawias, 1 prowadnik H0; wkręty osobno'}
    },
    Blum:{
      clip:{name:'CLIP top BLUMOTION 110°',label:'Cichy domyk',codes:{overlay:'71B3550',half:'71B3650',inset:'71B3750'},pack:1,contents:'1 zawias, 1 prowadnik 173L6100 H0; wkręty osobno'},
      wide:{name:'CLIP top BLUMOTION 155°',label:'Szerokie otwarcie · zerowy uskok',codes:{overlay:'71B7550'},pack:1,contents:'1 zawias, 1 prowadnik 173L6100 H0; wkręty osobno'},
      tip:{name:'CLIP top 110° + TIP-ON',label:'Na wcisk · bez sprężyny',codes:{overlay:'70T3550',half:'70T3650',inset:'70T3750'},pack:1,contents:'1 zawias, 1 prowadnik 173L6100 H0; wkręty osobno'}
    }
  };
  function hingeKit(cfg,r){const k=cfg.type==='swing'&&hingeKits[r.brand]?.[r.system],code=k&&k.codes[cfg.fit];return code?{...k,code,order:r.brand==='Blum'?code+' + 173L6100':code}:null}
  function ejector(cfg,r,h){if(cfg.type!=='swing'||r.method!=='push')return '';if(r.brand==='GTV')return 'AM-PL-DL-MAG (magnes, adapter, płytka; luz w głąb min. 2,5 mm)';
    return (cfg.fit==='inset'||h>=1300?'956A1004 (długi)':Number.isFinite(h)?'956.1004 (krótki)':'956.1004 / 956A1004 wg wysokości')+' · TIP-ON z magnesem i płytką; luz w głąb 2,6 / 3,1 mm wg płytki';}
  function kitDescription(cfg,r,h){const k=hingeKit(cfg,r);if(!k)return '';const e=ejector(cfg,r,h);return k.order+' · komplet: '+k.contents+(e?' · osobny zestaw odbojnika: '+e:'');}
  const families={
    swing:{GTV:[['hinge','INHC 2BAG',['handle','grip']],['wide','HCKT 165°',['handle','grip']],['coca','COCA + odbojnik',['push']]],Blum:[['clip','CLIP top BLUMOTION 110°',['handle','grip']],['tip','CLIP top 110° + TIP-ON',['push']],['wide','CLIP top BLUMOTION 155°',['handle','grip']]]},
    lift:{GTV:[['gas','Podnośnik gazowy',['handle','grip']],['mechanical','Podnośnik mechaniczny',['handle','grip']]],Blum:[['hk','AVENTOS HK top',['handle','grip','push']],['hki','AVENTOS HKi',['handle','grip','push']],['hks','AVENTOS HK-S',['handle','grip']],['hkxs','AVENTOS HK-XS',['handle','grip']]]},
    drop:{GTV:[['drop','Mechanizm klapy opuszczanej',['handle','grip']]]},
    fold:{Blum:[['hf','AVENTOS HF top',['handle','grip']]]},
    over:{Blum:[['hs','AVENTOS HS top',['handle','grip']]]},
    parallel:{Blum:[['hl','AVENTOS HL top',['handle','grip']]]},
    slide:{}
  };
  function choices(type,fit,brand,method){return (families[type]?.[brand]||[]).filter(s=>s[2].includes(method)&&(type!=='swing'||!!hingeKits[brand]?.[s[0]]?.codes[fit]))}
  function normalize(cfg={}){
    const type=types[cfg.type]?cfg.type:'swing', fit=fits[cfg.fit]?cfg.fit:'overlay';
    const rows=(Array.isArray(cfg.rows)&&cfg.rows.length?cfg.rows:[{}]).slice(0,type==='swing'||type==='slide'?4:1).map((r,i)=>{
      let method=methods[r.method]?r.method:'handle',brand=r.brand==='Blum'?'Blum':'GTV';
      if(type==='slide')return {weight:Math.max(.001,num(r.weight,1)),method:method==='push'?'handle':method,grip:clamp(num(r.grip,30),15,60),side:i%2?'right':'left',brand:null,system:null};
      if(!choices(type,fit,brand,method).length){const other=brand==='GTV'?'Blum':'GTV';if(choices(type,fit,other,method).length)brand=other;else{method='handle';brand=choices(type,fit,brand,method).length?brand:other}}
      const systems=choices(type,fit,brand,method);
      return {weight:Math.max(.001,num(r.weight,1)),method,grip:clamp(num(r.grip,30),15,60),side:r.side==='left'||r.side==='right'?r.side:i%2?'right':'left',brand,system:systems.some(s=>s[0]===r.system)?r.system:systems[0]?.[0]};
    });
    return {version:1,type,fit,rows};
  }
  function config(n){if(n.frontConfig)return normalize(n.frontConfig);const f=n.front;if(!f)return null;return normalize({type:f==='Klapa górna'?'lift':f==='Łamany'?'fold':f==='Przesuwny'?'slide':'swing',fit:f==='Wpuszczany'?'inset':f==='Półnakładany'?'half':'overlay'})}
  function layout(cfg,c){
    const ext=cfg.fit==='inset'?{l:0,r:0,t:0,b:0}:Object.fromEntries(Object.entries(c.ext).map(([k,v])=>[k,cfg.fit==='half'&&['l','r'].includes(k)?Math.min(v,c.board/2):v]));
    const edge=cfg.fit==='inset'?{l:c.gap,r:c.gap,t:c.gap,b:c.gap}:c.edge;
    const e={x:c.x-ext.l,y:c.y-ext.t,w:c.w+ext.l+ext.r,h:c.h+ext.t+ext.b};
    const space=e.w-edge.l-edge.r-c.gap*(cfg.rows.length-1),sum=cfg.rows.reduce((a,r)=>a+r.weight,0);let x=e.x+edge.l;
    const rows=cfg.rows.map((r,i)=>{const w=space*r.weight/sum,grip=r.method==='grip'?Math.max(0,r.grip-edge.t):0,h=e.h-edge.t-edge.b-grip,y=e.y+edge.t+grip;const d={x,y,w,h,row:r,index:i};x+=w+c.gap;return d});
    const ok=rows.every(d=>d.w>=45&&d.h>=45&&(cfg.type!=='fold'||d.h>=93));
    const panels=cfg.type==='fold'?rows.flatMap(d=>[{...d,h:(d.h-c.gap)/2,panel:0},{...d,y:d.y+(d.h+c.gap)/2,h:(d.h-c.gap)/2,panel:1}]):rows;
    return {envelope:e,rows,panels,space,ok};
  }
  function resize(cfg,c,i,w){const l=layout(cfg,c),n=cfg.rows.length;if(n<2||!l.ok)return false;const j=i===n-1?i-1:i+1,total=l.rows[i].w+l.rows[j].w;const widths=l.rows.map(d=>d.w);widths[i]=clamp(num(w,widths[i]),45,total-45);widths[j]=total-widths[i];cfg.rows.forEach((r,k)=>r.weight=widths[k]);return true}
  const family=(cfg,r)=>families[cfg.type]?.[r.brand]?.find(s=>s[0]===r.system)?.[1]||'Do doboru';
  function hardwareRows(cfg,l){return cfg.rows.map((r,i)=>[types[cfg.type],(r.brand?r.brand+' ':'')+family(cfg,r)+(cfg.type==='swing'?' · '+fits[cfg.fit]+' · '+kitDescription(cfg,r,l?.rows[i]?.h):''),'Liczba kompletów do doboru (demo)'])}
  let artId=0;
  function art(type='swing',fit='overlay',method='handle',side='left',mode='type'){
    const poly=(p,f,s='#85765e')=>'<polygon points="'+p+'" fill="'+f+'" stroke="'+s+'" stroke-linejoin="round"/>';
    const path=(p,c='#687c70',w=1.5)=>'<path d="'+p+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round"/>';
    const id='woodFront'+(++artId);let a='<svg class="drawer-art" viewBox="0 -5 120 95" aria-hidden="true"><defs><linearGradient id="'+id+'" x2="0" y2="1"><stop stop-color="#f8efdf"/><stop offset="1" stop-color="#cfb28c"/></linearGradient></defs>'+poly('25,18 42,8 96,19 80,29','#f0e2c9')+poly('80,29 96,19 96,67 80,79','#b7986d')+poly('25,18 80,29 80,79 25,68','#d9c2a0')+poly('31,25 74,34 74,71 31,62','#a4afa2')+poly('34,55 74,64 88,55 47,47','#dec6a4')+path('M31 25L47 18M47 18V47');
    let p=fit==='inset'?'32,26 73,34 73,70 32,62':fit==='half'?'29,21 77,31 77,75 29,65':'24,17 81,28 81,80 24,69',handle='M71 48v12';
    if(mode==='type'){if(type==='swing'){p='24,17 5,29 5,79 24,69';handle='M10 46v13'}if(type==='lift'){p='25,18 80,29 105,4 50,-1';handle='M53 9l13 3'}if(type==='drop'){p='25,68 80,79 110,64 55,53';handle='M69 64l13 3'}if(type==='fold'){p='25,18 80,29 103,12 48,1';a+=poly('48,1 103,12 98,35 43,24','#dbc3a3');handle='M72 24l12 2'}if(type==='over'){p='41,4 96,15 98,40 43,29';handle='M67 28l12 2'}if(type==='parallel'){p='24,1 81,12 81,47 24,36';handle='M52 32l12 2'}if(type==='slide'){p='43,21 99,32 99,82 43,71';handle='M90 53v12'}}
    if(mode==='method'&&method==='grip')p='24,26 81,37 81,80 24,69';
    a+=poly(p,'url(#'+id+')')+path(method==='handle'?handle:method==='push'?'M48 50h13m-5 -5 5 5-5 5':'M38 20l22 4','#51746b',2);
    if(type==='swing'&&mode==='type'&&side==='right')return a.replace('<svg class="drawer-art"','<svg style="transform:scaleX(-1)" class="drawer-art"')+'</svg>';
    return a+'</svg>';
  }
  function hingeArt(fit,wide,push,pack){
    // Schematic open hinge, with separate plate and mounting holes; not CAD.
    const variant=fit==='inset'?12:fit==='half'?6:0;
    return '<svg class="drawer-art" viewBox="0 0 120 86" aria-hidden="true"><polygon points="9,9 58,17 58,72 9,64" fill="#e0c7a6" stroke="#a58d70"/><polygon points="62,15 111,6 111,68 62,77" fill="#d2b58e" stroke="#a58d70"/><ellipse cx="27" cy="39" rx="13" ry="17" fill="#9ba5a5" stroke="#6b7978"/><ellipse cx="27" cy="39" rx="9" ry="12" fill="#e2e7e6" stroke="#768484"/><circle cx="27" cy="19" r="2" fill="#5b6d6c"/><circle cx="27" cy="59" r="2" fill="#5b6d6c"/><path d="M75 26L98 21 98 49 75 54Z" fill="#b9c3c0" stroke="#6b7978"/><circle cx="86" cy="29" r="3" fill="#647575"/><circle cx="86" cy="46" r="3" fill="#647575"/><path d="M28 34L'+(46+variant)+' '+(wide?'19':'29')+' 79 32 79 43 '+(46+variant)+' '+(wide?'55':'45')+' 28 44Z" fill="#d8e0de" stroke="#667975" stroke-width="1.5"/><path d="M33 39L'+(46+variant)+' '+(wide?'28':'37')+' 74 37" stroke="#879b93" fill="none" stroke-width="2"/>'+(push?'<rect x="76" y="58" width="31" height="8" rx="3" fill="#627f75"/><path d="M75 62h-9" stroke="#637772" stroke-width="3"/>':'')+'<text x="60" y="83" text-anchor="middle" fill="#4a6358" font-size="9">'+pack+' × zawias + prowadnik</text></svg>';
  }
  function mount(root,initial,scopes,{apply,cancel,remove}){
    let scope=0,draft=normalize(initial),active=-1,advanced=false,drag=null,notice='';
    const $=s=>root.querySelector(s), c=()=>scopes[scope].cell, L=()=>layout(draft,c()), current=()=>draft.rows[active<0?0:active], selectedRows=()=>active<0?draft.rows:[current()];
    root.innerHTML='<div class="drawer-layout"><section class="drawer-controls"><label class="field">Zakres frontów<select id="frontArea"></select></label><div class="drawer-label">Rodzaj otwierania</div><div id="frontTypes" class="drawer-cards drawer-three"></div><div id="frontCountWrap"><div class="drawer-label">Liczba drzwiczek</div><div class="drawer-count"><button data-front-count="-1">−</button><input id="frontCount" type="number" min="1" max="4" aria-label="Liczba drzwiczek"><button data-front-count="1">+</button></div></div><div class="drawer-label">Rodzaj frontu</div><div id="frontFits" class="drawer-cards drawer-three"></div><div class="drawer-scope"><strong id="frontScope"></strong><button data-front-all>Wszystkie</button></div><div class="drawer-label">Sposób otwierania</div><div id="frontMethods" class="drawer-cards drawer-three"></div><label id="frontGripWrap" class="field" hidden>Szczelina na dłoń [mm]<input id="frontGrip" type="number" min="15" max="60"></label><div id="frontSideWrap"><div class="drawer-label">Zawiasy po stronie</div><div id="frontSides" class="drawer-brand"></div></div><section class="drawer-tech"><div class="drawer-label">Rozwiązanie techniczne</div><div id="frontBrands" class="drawer-brand"></div><label id="frontSystemWrap" class="field">System<select id="frontSystem"></select></label><div id="frontHingeWrap" hidden><div class="drawer-label">Komplet zawiasów</div><div id="frontHingeKits" class="drawer-variants"></div></div><div id="frontTechNote" class="drawer-note"></div><button data-front-advanced class="drawer-advanced-btn">Ustawienia zaawansowane ▾</button><div id="frontAdvanced" class="drawer-note" hidden>Komplet oznacza zawias z prowadnikiem, nie komplet na całe drzwi. Liczba zawiasów zależy od wymiarów i masy frontu; wiercenia, mocowanie i dobór podnośników wymagają weryfikacji. Szczelina między frontami nie jest luzem aktywacji.</div></section></section><section class="drawer-preview"><div class="drawer-preview-head"><div><strong>Widok od przodu</strong><small>Kliknij front • przeciągnij krawędź • kliknij wymiar</small></div><button data-front-equal>Wyrównaj</button></div><div class="drawer-paper"><svg id="frontPreview" viewBox="0 0 420 435" role="img" aria-label="Interaktywny widok drzwiczek"></svg></div><div id="frontWidthWrap" class="drawer-inline-dimension" hidden><label class="field">Szerokość zaznaczonego frontu [mm]<input id="frontWidth" type="number" min="45"></label><button data-front-width-ok>Zastosuj</button></div><div id="frontSummary" class="drawer-summary"></div><div id="frontWarning" class="drawer-warning" role="status"></div><div id="frontNotice" class="drawer-note" role="status"></div></section></div><div class="drawer-footer"><span>Podgląd demonstracyjny · nie do produkcji</span><div class="actions"><button id="frontRemove" data-front-remove>Usuń front</button><button data-front-cancel>Anuluj</button><button class="primary" data-front-apply>Zatwierdź</button></div></div>';
    $('#frontArea').innerHTML=scopes.map((s,i)=>'<option value="'+i+'">'+s.label+'</option>').join('');
    const tile=(key,value,label,graphic,pressed,disabled=false)=>'<button type="button" class="drawer-card" data-'+key+'="'+value+'" aria-pressed="'+pressed+'" '+(disabled?'disabled':'')+'>'+graphic+'<span>'+label+'</span></button>';
    const btn=(key,value,label,pressed,disabled=false)=>'<button type="button" data-'+key+'="'+value+'" aria-pressed="'+pressed+'" '+(disabled?'disabled':'')+'>'+label+'</button>';
    function edit(patch){selectedRows().forEach(r=>Object.assign(r,patch));draft=normalize(draft)}
    function count(n){const before=clone(draft);n=clamp(Math.round(num(n,1)),1,4);while(draft.rows.length<n)draft.rows.push({...current(),side:draft.rows.length%2?'right':'left'});draft.rows.splice(n);draft.rows.forEach(r=>r.weight=1);draft=normalize(draft);active=-1;if(!L().ok){draft=before;notice='Brak miejsca na taki podział.'}}
    function draw(){const l=L(),e=l.envelope,s=Math.min(300/e.w,338/e.h),ox=50+(300-e.w*s)/2-e.x*s,oy=42+(338-e.h*s)/2-e.y*s;
      const rect=(x,y,w,h,f,st,attr='')=>'<rect x="'+(ox+x*s)+'" y="'+(oy+y*s)+'" width="'+Math.max(0,w*s)+'" height="'+Math.max(0,h*s)+'" fill="'+f+'" stroke="'+st+'" '+attr+'/>';
      const t=(x,y,v,attr='')=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" '+attr+'>'+v+'</text>';
      let svg='<defs><linearGradient id="doorFace" x2="0" y2="1"><stop stop-color="#f3e9d8"/><stop offset="1" stop-color="#d8c09f"/></linearGradient><linearGradient id="doorActive" x2="0" y2="1"><stop stop-color="#d4eee6"/><stop offset="1" stop-color="#a8d6ca"/></linearGradient></defs>'+rect(e.x,e.y,e.w,e.h,'#c7af8c','#9e876a')+rect(c().x,c().y,c().w,c().h,'#a4b4aa','#85998d');
      svg+=t(ox+(e.x+e.w/2)*s,oy+e.y*s-15,mm(e.w)+' mm','class="drawer-dim"');
      for(const d of l.panels){const i=d.index,x=ox+d.x*s,y=oy+d.y*s,w=d.w*s,h=d.h*s,r=d.row,sel=active===i;svg+=rect(d.x,d.y,d.w,d.h,sel?'url(#doorActive)':'url(#doorFace)',sel?'#087f71':'#9e896d','data-front-row="'+i+'" class="drawer-face"');const hx=r.side==='left'?x+w-8:x+8,hy=y+h/2;
        if(r.method==='handle')svg+='<path d="'+(draft.type==='swing'?'M'+hx+' '+(hy-9)+'v18':'M'+(x+w/2-9)+' '+(y+h-9)+'h18')+'" stroke="#64776d" stroke-width="2.5" pointer-events="none"/>';
        if(r.method==='push')svg+='<circle cx="'+(x+w/2)+'" cy="'+hy+'" r="4" fill="none" stroke="#64776d" pointer-events="none"/>';
        if(draft.type==='swing'){const xx=r.side==='left'?x+3:x+w-3;svg+='<path d="M'+xx+' '+(y+6)+'v8 M'+xx+' '+(y+h-14)+'v8" stroke="#6b8276" stroke-width="2" pointer-events="none"/>'}
        if(w>35&&h>30)svg+=t(x+w/2,y+h/2+17,mm(d.w)+' mm','class="drawer-dim drawer-dim-click" data-front-dim="'+i+'"');
      }
      l.rows.slice(0,-1).forEach(d=>{const x=ox+(d.x+d.w+c().gap/2)*s,y=oy+d.y*s;svg+='<rect x="'+(x-5)+'" y="'+y+'" width="10" height="'+(d.h*s)+'" fill="transparent" class="front-boundary" data-front-boundary="'+d.index+'"/>'});
      svg+=t(ox+(e.x+e.w/2)*s,oy+(e.y+e.h)*s+22,mm(e.h)+' mm wysokości','class="drawer-dim"');$('#frontPreview').innerHTML=svg;return {s,ox,oy}
    }
    function render(){const r=current(),l=L();$('#frontTypes').innerHTML=Object.entries(types).map(([k,v])=>tile('front-type',k,v,art(k),draft.type===k)).join('');$('#frontCountWrap').hidden=!['swing','slide'].includes(draft.type);$('#frontCount').value=draft.rows.length;
      $('#frontFits').innerHTML=Object.entries(fits).map(([k,v])=>tile('front-fit',k,v,art('swing',k,'handle','left','fit'),draft.fit===k,draft.type!=='swing'&&k!=='overlay')).join('');
      $('#frontScope').textContent=active<0?'Wszystkie fronty':'Front '+(active+1);$('#frontMethods').innerHTML=Object.entries(methods).map(([k,v])=>tile('front-method',k,v,art('swing',draft.fit,k,'left','method'),r.method===k,draft.type==='slide'?k==='push':!['GTV','Blum'].some(b=>choices(draft.type,draft.fit,b,k).length))).join('');
      $('#frontGripWrap').hidden=r.method!=='grip';$('#frontGrip').value=r.grip;$('#frontSideWrap').hidden=draft.type!=='swing';$('#frontSides').innerHTML=btn('front-side','left','Lewa',r.side==='left')+btn('front-side','right','Prawa',r.side==='right');
      $('#frontBrands').innerHTML=['GTV','Blum'].map(b=>btn('front-brand',b,b,r.brand===b,!choices(draft.type,draft.fit,b,r.method).length)).join('');
      const systems=choices(draft.type,draft.fit,r.brand,r.method);$('#frontSystemWrap').hidden=!systems.length||draft.type==='swing';$('#frontHingeWrap').hidden=draft.type!=='swing';$('#frontHingeKits').innerHTML=draft.type==='swing'?systems.map(([id])=>{const k=hingeKits[r.brand][id];return '<button type="button" class="drawer-variant" data-front-kit="'+id+'" aria-pressed="'+(r.system===id)+'">'+hingeArt(draft.fit,id==='wide',r.method==='push',k.pack)+'<b>'+k.name+'</b><small>'+k.label+'</small></button>'}).join(''):'';$('#frontSystem').innerHTML=systems.map(s=>'<option value="'+s[0]+'">'+s[1]+'</option>').join('');$('#frontSystem').value=r.system||'';
      $('#frontTechNote').textContent=draft.type==='swing'?kitDescription(draft,r,l.rows[active<0?0:active]?.h)+'. Liczba kompletów do doboru.':draft.type==='slide'?'System przesuwny do późniejszego doboru; pokazano tylko schemat podziału.':family(draft,r)+' · rodzina okuć, dobór wymiarowy planowany.'+(r.method==='push'?' Dostępne tylko potwierdzone rodziny.':'');
      $('#frontRemove').hidden=!scopes[scope].config;$('#frontAdvanced').hidden=!advanced;$('#frontWidthWrap').hidden=active<0||draft.rows.length<2;$('#frontWidth').value=active<0?'':mm(l.rows[active]?.w||0);
      $('#frontSummary').innerHTML='<strong>'+types[draft.type]+'</strong> · '+fits[draft.fit]+' · '+l.panels.length+' front(y)<br>Płyta '+c().board+' mm · szczelina '+c().gap+' mm';
      $('#frontWarning').textContent=!l.ok?'Brak miejsca na poprawny podział.':scopes[scope].warning||'';$('#frontNotice').textContent=notice;draw();
    }
    root.onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const d=b.dataset;notice='';
      if('frontCancel'in d)return cancel();if('frontRemove'in d)return remove(scopes[scope].id);if('frontApply'in d){if(L().ok)apply(clone(draft),scopes[scope].id);return}
      if(d.frontType){draft=normalize({...draft,type:d.frontType,fit:d.frontType==='swing'?draft.fit:'overlay'});active=-1}
      if(d.frontFit&&(draft.type==='swing'||d.frontFit==='overlay'))draft=normalize({...draft,fit:d.frontFit});
      if(d.frontMethod){const old=current().brand;edit({method:d.frontMethod});if(current().brand!==old)notice='Zmieniono producenta na zgodny z wybranym sposobem otwierania.'}
      if(d.frontBrand&&choices(draft.type,draft.fit,d.frontBrand,current().method).length)edit({brand:d.frontBrand,system:null});
      if(d.frontKit&&choices(draft.type,draft.fit,current().brand,current().method).some(s=>s[0]===d.frontKit))edit({system:d.frontKit});
      if(d.frontSide)edit({side:d.frontSide});
      if(d.frontCount)count(draft.rows.length+Number(d.frontCount));
      if('frontAll'in d)active=-1;if('frontEqual'in d)draft.rows.forEach(r=>r.weight=1);if('frontAdvanced'in d)advanced=!advanced;
      if('frontWidthOk'in d&&active>=0)resize(draft,c(),active,$('#frontWidth').value);
      render();
    };
    root.onchange=e=>{const t=e.target;notice='';if(t.id==='frontArea'){scope=Number(t.value);active=-1;draft=normalize(scopes[scope].config||draft)}if(t.id==='frontCount')count(t.value);if(t.id==='frontGrip')edit({grip:num(t.value,30)});if(t.id==='frontSystem')edit({system:t.value});if(t.id==='frontWidth'&&active>=0)resize(draft,c(),active,t.value);render()};
    root.onkeydown=e=>{if(e.key==='Enter'&&e.target.id==='frontWidth'&&active>=0){e.preventDefault();resize(draft,c(),active,e.target.value);render()}};
    const p=$('#frontPreview'),point=e=>{const a=p.createSVGPoint();a.x=e.clientX;a.y=e.clientY;return a.matrixTransform(p.getScreenCTM().inverse())};
    p.addEventListener('pointerdown',e=>{const b=e.target.closest('[data-front-boundary]'),dim=e.target.closest('[data-front-dim]'),r=e.target.closest('[data-front-row]');if(b){const i=Number(b.dataset.frontBoundary),l=L();drag={i,x:point(e).x,w:l.rows[i].w,s:draw().s};active=i;p.setPointerCapture(e.pointerId);e.preventDefault()}else if(dim||r){active=Number(dim?dim.dataset.frontDim:r.dataset.frontRow);render();if(dim){$('#frontWidth').focus();$('#frontWidth').select()}}else{active=-1;render()}});
    p.addEventListener('pointermove',e=>{if(drag){resize(draft,c(),drag.i,drag.w+(point(e).x-drag.x)/drag.s);render()}});p.addEventListener('pointerup',()=>drag=null);p.addEventListener('pointercancel',()=>drag=null);
    render();return {getDraft:()=>clone(draft)};
  }
  return {types,fits,choices,normalize,config,layout,resize,hardwareRows,hingeKit,ejector,mount,art};
})();
