const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const model=fs.readFileSync(path.join(__dirname,'../app/drawers.js'),'utf8');
const frontModel=fs.readFileSync(path.join(__dirname,'../app/fronts.js'),'utf8');
const cabinetModel=fs.readFileSync(path.join(__dirname,'../app/cabinets.js'),'utf8');
const src=fs.readFileSync(path.join(__dirname,'../app/app.js'),'utf8');
const html=fs.readFileSync(path.join(__dirname,'../app/index.html'),'utf8');

// Exercise the dormant multi-brand configuration separately from the deployed UI.
const access=fs.readFileSync(path.join(__dirname,'../app/fitting-access.js'),'utf8');
const bothBrands=storage=>boot(storage,'/','',true);
function boot(storage=new Map(),pathname="/",search="",multiBrand=false){
  const nodes=new Map(), listeners=new Map();
  const context2d=new Proxy({}, {get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
  function node(selector){
    if(!nodes.has(selector))nodes.set(selector,{innerHTML:'',textContent:'',hidden:false,style:{},handlers:new Map(),fields:[],
      addEventListener(type,fn){this.handlers.set(type,fn)},getContext:()=>context2d,
      getBoundingClientRect:()=>({left:0,top:0,width:900,height:700}),
      querySelector:node,querySelectorAll(s){return s==='input,select'?this.fields:[]},classList:{add(){},remove(){}},setPointerCapture(){},createSVGPoint(){return {matrixTransform(){return {y:this.y}}}},getScreenCTM(){return {inverse(){return {}}}},focus(){},select(){},click(){}});
    return nodes.get(selector);
  }
  const doc={querySelector:node,addEventListener:(k,v)=>listeners.set(k,v),createElement:()=>({click(){}})};
  const ctx=vm.createContext({document:doc,TextDecoder,DecompressionStream,location:{pathname,search},devicePixelRatio:1,ResizeObserver:class{observe(){}},setTimeout:()=>0,clearTimeout(){},Blob,URL,localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)}});
  if(multiBrand)ctx.FittingAccess=Object.freeze({...vm.runInNewContext(access+'\nFittingAccess'),blum:true});
  else vm.runInContext(access,ctx,{filename:'fitting-access.js'});
  vm.runInContext(model,ctx,{filename:'drawers.js'});
  vm.runInContext(frontModel,ctx,{filename:'fronts.js'});
  vm.runInContext(fs.readFileSync(path.join(__dirname,'../app/corners.js'),'utf8'),ctx,{filename:'corners.js'});
  vm.runInContext(fs.readFileSync(path.join(__dirname,'../app/openings.js'),'utf8'),ctx,{filename:'openings.js'});
  vm.runInContext(fs.readFileSync(path.join(__dirname,'../app/panels.js'),'utf8'),ctx,{filename:'panels.js'});
  vm.runInContext(fs.readFileSync(path.join(__dirname,'../app/board-mode.js'),'utf8'),ctx,{filename:'board-mode.js'});
  vm.runInContext(fs.readFileSync(path.join(__dirname,'../app/boards.js'),'utf8'),ctx,{filename:'boards.js'});
  vm.runInContext(fs.readFileSync(path.join(__dirname,'../app/panel-editor.js'),'utf8'),ctx,{filename:'panel-editor.js'});
  vm.runInContext(cabinetModel,ctx,{filename:'cabinets.js'});
  for(const name of ['surfaces.js','guides.js','room-fit.js','view-tools.js','appliances.js','drawer-build.js','fitting-plan.js','gtv-library.js','gtv-cad.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../app/'+name),'utf8'),ctx,{filename:name});
  vm.runInContext(fs.readFileSync(path.join(__dirname,'../app/viewport.js'),'utf8'),ctx,{filename:'viewport.js'});
  vm.runInContext(fs.readFileSync(path.join(__dirname,'../app/extensions.js'),'utf8'),ctx,{filename:'extensions.js'});
  vm.runInContext(fs.readFileSync(path.join(__dirname,'../app/dimensions.js'),'utf8'),ctx,{filename:'dimensions.js'});
  vm.runInContext(src,ctx,{filename:'app.js'});
  const run=expr=>vm.runInContext(expr,ctx);
  const click=(dataset)=>listeners.get('click')({target:{closest:()=>({dataset})}});
  const choose=(choice,fields=[])=>{node('#modalBody').fields=fields;node('#modalBody').onclick({target:{closest:()=>({dataset:{choice}})}})};
  const pointer=(type,x,y)=>node('#canvas').handlers.get(type)({clientX:x,clientY:y,pointerId:1});
  const drawerClick=dataset=>node('#modalBody').onclick({target:{closest:()=>({dataset})}});
  const drawerChange=(id,value)=>node('#modalBody').onchange({target:{id,value}});
  const drawerPointer=(type,target,y=0)=>node('#drawerPreview').handlers.get(type)({target:{closest:s=>target&&target.selector===s?{dataset:target.dataset}:null},clientX:0,clientY:y,pointerId:1,preventDefault(){}});
  return {run,node,click,choose,pointer,drawerClick,drawerChange,drawerPointer,listeners,storage};
}
test('Start: oryginalny HTML, model demo 18/3 i kafelki korpusu',()=>{
  const b=boot();assert.match(html,/PROTOTYP/);assert.match(html,/src="drawers\.js\?v=\d+"/);
  for(const file of ['app.js','boards.js','cabinets.js','viewport.js','style.css']){
    const attr=file.endsWith('.css')?'href':'src';
    assert.ok(html.includes(attr+'="'+file+'?v='),file);
  }
  assert.equal(b.run('project.board'),18);assert.equal(b.run('project.gap'),3);
  assert.equal(b.run('level'),'cabinet');assert.match(b.node('#tools').innerHTML,/Półka/);
  assert.equal(b.node('#advancedContent').hidden,true);
  assert.doesNotMatch(b.node('#views').innerHTML,/Rozkrój|data-view="cut"/);
});
test('Półka i przegroda: nowe pola, wspólny model formatek, undo/redo',()=>{
  const b=boot();const count=()=>b.run('hits.length');
  const start=count();b.click({tool:'shelf'});assert.equal(count(),start+1);
  b.click({tool:'divider'});assert.equal(count(),start+2);
  assert.ok(b.run('parts().some(p=>p.name.includes("Przegroda"))'));
  b.click({act:'undo'});assert.equal(count(),start+1);
  b.click({act:'redo'});assert.equal(count(),start+2);
});
test('Kliknięcie pola i przeciągnięcie krawędzi podziału',()=>{
  const b=boot();const h=JSON.parse(b.run('JSON.stringify(hits[1])'));
  b.pointer('pointerdown',h.x+h.w/2,h.y+h.h/2);assert.equal(b.run('selected'),h.id);
  const s=JSON.parse(b.run('JSON.stringify(segments.at(-1))'));const before=s.model.ratio;
  const x=s.axis==='x'?s.x:s.x+s.w/2, y=s.axis==='y'?s.y:s.y+s.h/2;
  b.pointer('pointerdown',x,y);b.pointer('pointermove',x+(s.axis==='x'?20:0),y+(s.axis==='y'?20:0));b.pointer('pointerup',x,y);
  assert.notEqual(b.run('segments.at(-1).model.ratio'),before);
  b.click({act:'undo'});assert.equal(b.run('segments.at(-1).model.ratio'),before);
});
// 4 fronts with unequal heights or 3 high BOXSIDE sets require more than the sample's 466 mm.
function drawerBench(start=boot){
  const b=start();b.run("C().tree.ratio=.42;render()");return b;
}
test('Obie marki · Kreator szuflad: wybór z rysunku, zapis, undo/redo i wspólny model',()=>{
  const b=drawerBench(bothBrands);const original=b.run('JSON.stringify(project)'),history=b.run('undoStack.length');
  b.click({tool:'drawers'});assert.equal(b.node('#modal').hidden,false);
  assert.match(b.node('#modalBody').innerHTML,/Liczba szuflad/);assert.doesNotMatch(b.node('#modalBody').innerHTML,/Edytowana szuflada/);
  assert.match(b.node('#drawerFits').innerHTML,/polygon/);
  b.drawerChange('drawerCount','4');b.drawerClick({brand:'Blum'});b.drawerChange('drawerSystem','legra');
  b.drawerClick({variant:'M'});
  b.drawerPointer('pointerdown',{selector:'[data-drawer-row]',dataset:{drawerRow:'1'}});
  b.drawerClick({method:'push'});b.drawerChange('drawerMotion','plain');
  b.drawerPointer('pointerdown',{selector:'[data-drawer-height]',dataset:{drawerHeight:'1'}});
  assert.equal(b.node('#drawerHeightWrap').hidden,false);b.drawerChange('drawerHeight','155');
  assert.equal(b.run('JSON.stringify(project)'),original);assert.equal(b.run('undoStack.length'),history);
  b.drawerClick({drawerApply:''});
  assert.equal(b.run('getNode(selected).count'),4);assert.equal(b.run('getNode(selected).drawerConfig.rows[1].method'),'push');
  assert.equal(b.run('getNode(selected).drawerConfig.rows[0].method'),'handle');
  assert.equal(b.run('getNode(selected).drawerConfig.rows[1].motion'),'plain');
  assert.equal(b.run('undoStack.length'),history+1);assert.equal(b.node('#modal').hidden,true);
  assert.equal(b.run('parts().filter(p=>p.name.includes("Front szuflady")).length')>=4,true);
  b.click({view:'hardware'});assert.match(b.node('#doc').innerHTML,/Blum LEGRABOX/);assert.match(b.node('#doc').innerHTML,/TIP-ON/);
  const saved=b.run('JSON.stringify(project)');b.click({act:'undo'});assert.equal(b.run('JSON.stringify(project)'),original);
  b.click({act:'redo'});assert.equal(b.run('JSON.stringify(project)'),saved);
  b.click({view:'plan'});b.click({tool:'drawers'});b.drawerChange('drawerCount','2');b.drawerClick({drawerCancel:''});assert.equal(b.run('JSON.stringify(project)'),saved);
});
test('Przeciąganie w podglądzie szuflad zmienia sąsiednie wysokości, zachowuje pole',()=>{
  const b=drawerBench();b.click({tool:'drawers'});
  const before=b.node('#drawerPreview').innerHTML;
  b.drawerPointer('pointerdown',{selector:'[data-drawer-boundary]',dataset:{drawerBoundary:'0'}},100);
  b.drawerPointer('pointermove',null,125);b.drawerPointer('pointerup',null,125);
  assert.notEqual(b.node('#drawerPreview').innerHTML,before);
  b.drawerClick({drawerApply:''});
  const h=JSON.parse(b.run('JSON.stringify(drawerGeometry(C(),getNode(selected)).rows.map(r=>r.h))'));
  assert.ok(h[0]>h[1]);assert.equal(h.length,3);
  assert.equal(b.run('undoStack.length'),1);
});
test('Geometria frontów 18/3: własny korpus, zabudowa, wpuszczany, chwyt i przeciąganie',()=>{
  const b=boot();
  const data=JSON.parse(b.run(`JSON.stringify((()=>{const c=newCab(600,720),cfg=DrawerUI.config(c.tree),free=DrawerUI.cell(c,c.tree.id,18,3),shared=DrawerUI.cell(c,c.tree.id,18,3,{left:true,right:true});const a=DrawerUI.layout(cfg,free),bb=DrawerUI.layout(cfg,shared);cfg.fit='inset';const i=DrawerUI.layout(cfg,free);cfg.fit='overlay';cfg.rows[0].method='grip';const g=DrawerUI.layout(cfg,free);const before=g.rows[0].h;DrawerUI.resizeBoundary(cfg,free,0,31);const after=DrawerUI.layout(cfg,free);return {a:a.width,b:bb.width,i:i.width,h:a.rows.map(r=>r.h),grip:g.rows[0].gap,delta:after.rows[0].h-before,total:after.rows.reduce((s,r)=>s+r.h+r.gap,0)+after.envelope.edge.b}})())`));
  assert.equal(data.a,594);assert.equal(data.b,597);assert.equal(data.i,558);assert.equal(data.grip,30);
  assert.deepEqual(data.h,[236,236,236]);assert.ok(Math.abs(data.delta-31)<.01);assert.ok(Math.abs(data.total-720)<.01);
});
test('Obie marki · Potwierdzone rodziny push-to-open; warianty i szuflady wewnętrzne filtrowane',()=>{
  const b=bothBrands();b.click({tool:'drawers'});b.drawerClick({method:'push'});
  assert.match(b.node('#drawerSystem').innerHTML,/AXIS PRO/);assert.match(b.node('#drawerSystem').innerHTML,/MODERN BOX/);
  assert.doesNotMatch(b.node('#drawerSystem').innerHTML,/MODERN BOX PRO|SQUARE|METALBOX/);
  b.drawerChange('drawerSystem','modern');
  assert.match(b.node('#drawerVariants').innerHTML,/H83/);assert.match(b.node('#drawerVariants').innerHTML,/H210/);
  assert.doesNotMatch(b.node('#drawerVariants').innerHTML,/H146|H68/);
  b.drawerClick({brand:'Blum'});assert.doesNotMatch(b.node('#drawerSystem').innerHTML,/METABOX/);
  b.drawerClick({fit:'internal'});assert.match(b.node('#drawerMethods').innerHTML,/data-method="push"[^>]*disabled/);
  b.drawerClick({drawerApply:''});assert.equal(b.run('getNode(selected).drawerConfig.fit'),'internal');
  assert.equal(b.run('getNode(selected).drawerConfig.rows.every(r=>r.method!=="push")'),true);
});
test('Nawigacja poziomów, obrót i przeciąganie mebla, ściana i okno',()=>{
  const b=boot();b.click({level:'room'});assert.match(b.node('#tools').innerHTML,/Ściana/);
  const h=JSON.parse(b.run('JSON.stringify(hits[0])'));const x=h.x+h.w/2,y=h.y+h.h/2;
  const before=b.run('F().x');b.pointer('pointerdown',x,y);b.pointer('pointermove',x+30,y+20);b.pointer('pointerup',x+30,y+20);assert.notEqual(b.run('F().x'),before);
  b.click({tool:'rotate'});assert.equal(b.run('F().rotation'),90);
  const tr=JSON.parse(b.run('JSON.stringify(transform)'));
  b.click({tool:'wall'});b.pointer('pointerdown',tr.x+80,tr.y+90);b.pointer('pointerdown',tr.x+150,tr.y+90);assert.equal(b.run('project.room.walls.length'),1);
  b.click({tool:'window'});b.pointer('pointerdown',tr.x+150,tr.y+1);assert.equal(b.run('project.room.openings.length'),3);
  b.click({level:'furniture'});assert.match(b.node('#tools').innerHTML,/Korpus/);b.click({level:'cabinet'});assert.equal(b.run('level'),'cabinet');
});
test('Wymiary, widoki i dokumentacja z jednego projektu',()=>{
  const b=boot();b.listeners.get('change')({target:{dataset:{field:'cab.w'},type:'number',value:'800',min:'200',max:'3000'}});
  assert.equal(b.run('C().w'),800);
  for(const view of ['iso','plan','parts','hardware','assembly','cost']){
    b.click({view});assert.equal(b.run('view'),view);
    if(!['iso','plan'].includes(view))assert.match(b.node('#doc').innerHTML,/Dane demonstracyjne/);
  }
  assert.ok(b.run('parts().some(p=>p.w===764)'));
});
test('Import JSON oraz nieprawidłowy plik',async()=>{
  const b=boot();const json=b.run('JSON.stringify(project)');const file=b.node('#file');
  b.click({tool:'shelf'});
  await file.onchange({target:{files:[{text:async()=>json}],value:'sample.json'}});
  assert.equal(b.run('JSON.stringify(project)'),json);
  await file.onchange({target:{files:[{text:async()=>'invalid'}],value:'bad.json'}});
  assert.match(b.node('#status').textContent,/Nieprawidłowy/);assert.equal(b.run('JSON.stringify(project)'),json);
});

test('GTV skrzynka płytowa: prowadnice kulkowe, wysokość boku, filtrowanie i zapis',()=>{
  const b=boot();b.click({tool:'drawers'});b.drawerChange('drawerSystem','ball');
  const variants=b.node('#drawerVariants').innerHTML;
  assert.match(variants,/VERSALITE PLUS\+.*40 kg/);assert.match(variants,/PRO H45.*50 kg/);assert.match(variants,/H53.*100 kg/);
  assert.doesNotMatch(variants,/data-variant="push/);assert.equal(b.node('#drawerWoodWrap').hidden,false);
  b.drawerClick({variant:'heavy53'});b.drawerChange('drawerWood','125');
  assert.match(b.node('#drawerTechNote').textContent,/Bez domyku.*100 kg/);
  b.drawerClick({method:'push'});assert.match(b.node('#drawerVariants').innerHTML,/data-variant="pushSoft45"/);
  assert.doesNotMatch(b.node('#drawerVariants').innerHTML,/data-variant="heavy53"/);
  assert.match(b.node('#drawerTechNote').textContent,/Naciśnięcie \+ cichy domyk/);
  b.drawerClick({variant:'push45'});assert.match(b.node('#drawerTechNote').textContent,/25 kg/);
  b.drawerClick({method:'handle'});assert.match(b.node('#drawerVariants').innerHTML,/data-variant="soft45" aria-pressed="true"/);
  b.drawerClick({variant:'pro45'});b.drawerClick({drawerApply:''});
  assert.equal(b.run('getNode(selected).drawerConfig.rows[0].boxHeight'),125);
  assert.equal(b.run('getNode(selected).drawerConfig.rows[0].variant'),'pro45');
  b.click({view:'hardware'});assert.match(b.node('#doc').innerHTML,/PRO H45.*bok 125 mm.*Bez domyku/);
});
test('GTV Metalbox: cztery wysokości, domyk jako opcja, rysunek i zapis',()=>{
  const b=drawerBench();b.click({tool:'drawers'});b.drawerChange('drawerSystem','metal');
  for(const h of [54,86,118,150])assert.match(b.node('#drawerVariants').innerHTML,new RegExp('data-variant="H'+h+'"'));
  assert.equal(b.node('#drawerWoodWrap').hidden,true);assert.equal(b.node('#drawerMetalSoftWrap').hidden,false);
  assert.match(b.node('#drawerTechNote').textContent,/Bez domyku.*wysuw częściowy/);
  b.drawerClick({variant:'H54'});const oldArt=b.node('#drawerVariants').innerHTML;
  b.drawerChange('drawerMetalSoft','true');assert.notEqual(b.node('#drawerVariants').innerHTML,oldArt);
  assert.match(b.node('#drawerTechNote').textContent,/AM-MBSOFT-P2.*350–500/);
  b.drawerClick({variant:'H150'});assert.match(b.node('#drawerTechNote').textContent,/350–550/);
  b.drawerClick({drawerApply:''});assert.equal(b.run('getNode(selected).drawerConfig.rows[0].metalSoft'),true);
  b.click({view:'hardware'});assert.match(b.node('#doc').innerHTML,/METALBOX.*H150.*AM-MBSOFT-P2/);
  b.click({view:'plan'});b.click({tool:'drawers'});b.drawerClick({method:'push'});
  assert.doesNotMatch(b.node('#drawerSystem').innerHTML,/METALBOX/);
  b.drawerClick({drawerApply:''});assert.equal(b.run('getNode(selected).drawerConfig.rows.every(r=>!r.metalSoft)'),true);
});

test('Obie marki · Blum TANDEM: pełny/częściowy wysuw, boki 18/16, BLUMOTION i TIP-ON',()=>{
  const b=drawerBench(bothBrands);b.click({tool:'drawers'});b.drawerClick({brand:'Blum'});b.drawerChange('drawerSystem','wood');
  for(const id of ['full18','partial18','full16','partial16'])assert.match(b.node('#drawerVariants').innerHTML,new RegExp('data-variant="'+id+'"'));
  assert.match(b.node('#drawerTechNote').textContent,/BLUMOTION.*560F.*30 kg.*18 mm/);
  b.drawerClick({variant:'partial18'});assert.match(b.node('#drawerTechNote').textContent,/550F.*częściowy/);
  b.drawerChange('drawerWood','130');b.drawerClick({method:'push'});
  assert.match(b.node('#drawerTechNote').textContent,/TIP-ON bez BLUMOTION.*550F/);assert.equal(b.node('#drawerMotionWrap').hidden,true);
  b.drawerClick({variant:'full16'});b.drawerClick({drawerApply:''});
  assert.equal(b.run('getNode(selected).drawerConfig.rows[0].variant'),'full16');
  assert.equal(b.run('getNode(selected).drawerConfig.rows[0].boxHeight'),130);
  assert.equal(b.run('project.board'),18);
  b.click({view:'hardware'});assert.match(b.node('#doc').innerHTML,/TANDEM.*płyta boku 16 mm.*TIP-ON bez BLUMOTION/);
  assert.equal(b.run('DrawerUI.config({drawerConfig:{fit:"overlay",rows:[{brand:"Blum",system:"wood",variant:"custom"}]}}).rows[0].variant'),'full18');
});
test('Obie marki · Blum MOVENTO: 40/60/70 kg, długości, 16 mm i dwa mechanizmy na nacisk',()=>{
  const b=bothBrands();b.click({tool:'drawers'});b.drawerClick({brand:'Blum'});b.drawerChange('drawerSystem','movento');
  for(const id of ['load40','load60','load70'])assert.match(b.node('#drawerVariants').innerHTML,new RegExp('data-variant="'+id+'"'));
  assert.match(b.node('#drawerTechNote').textContent,/760H.*40 kg.*250–600.*16 mm/);
  b.drawerClick({method:'push'});assert.equal(b.node('#drawerMotionWrap').hidden,false);
  assert.match(b.node('#drawerTechNote').textContent,/TIP-ON BLUMOTION.*270–600/);
  b.drawerChange('drawerMotion','plain');assert.match(b.node('#drawerTechNote').textContent,/TIP-ON bez BLUMOTION.*250–600/);
  b.drawerClick({variant:'load60'});assert.match(b.node('#drawerTechNote').textContent,/60 kg.*700, 750/);
  b.drawerClick({variant:'load70'});assert.match(b.node('#drawerTechNote').textContent,/70 kg.*450, 500, 520, 550, 580, 600, 650/);
  b.drawerClick({drawerApply:''});assert.equal(b.run('getNode(selected).drawerConfig.rows[0].variant'),'load70');
  assert.equal(b.run('project.board'),18);
  b.click({view:'hardware'});assert.match(b.node('#doc').innerHTML,/MOVENTO.*70 kg.*TIP-ON bez BLUMOTION/);
});
test('Obie marki · Blum METABOX: N/M/K/H, relingi i BOXSIDE, opcjonalny BLUMOTION',()=>{
  const b=drawerBench(bothBrands);b.click({tool:'drawers'});b.drawerClick({brand:'Blum'});b.drawerChange('drawerSystem','meta');
  for(const id of ['N','M','K','H','B','D','D-boxside'])assert.match(b.node('#drawerVariants').innerHTML,new RegExp('data-variant="'+id+'"'));
  assert.equal(b.node('#drawerMetalSoftWrap').hidden,false);assert.match(b.node('#drawerTechNote').textContent,/Bez domyku.*25 kg/);
  b.drawerClick({variant:'D-boxside'});b.drawerChange('drawerMetalSoft','true');
  assert.match(b.node('#drawerTechNote').textContent,/Z70.0320.*400–550.*900 mm/);
  b.drawerClick({drawerApply:''});b.click({view:'hardware'});assert.match(b.node('#doc').innerHTML,/METABOX.*BOXSIDE.*Z70.0320/);
  b.click({view:'plan'});b.click({tool:'drawers'});b.drawerClick({fit:'internal'});
  assert.doesNotMatch(b.node('#drawerVariants').innerHTML,/data-variant="D-boxside"/);
  b.drawerClick({fit:'overlay'});b.drawerClick({method:'push'});assert.doesNotMatch(b.node('#drawerSystem').innerHTML,/METABOX/);
});

test('Obie marki · TANDEM na bolce: tylko zaawansowane, seria i długości zgodne z katalogiem, ponowna edycja i undo',()=>{
  const b=bothBrands();b.click({tool:'drawers'});b.drawerClick({brand:'Blum'});b.drawerChange('drawerSystem','wood');
  assert.equal(b.node('#drawerTandemMountWrap').hidden,true);
  b.drawerClick({drawerAdvanced:''});assert.equal(b.node('#drawerTandemMountWrap').hidden,false);
  assert.equal(b.node('#drawerTandemMount').value,'clip');
  b.drawerChange('drawerTandemMount','pin');assert.match(b.node('#drawerTechNote').textContent,/561F.*260–560.*co 50 mm.*na bolce/);
  b.drawerClick({variant:'partial18'});assert.match(b.node('#drawerTechNote').textContent,/551F.*częściowy/);
  b.drawerClick({variant:'partial16'});assert.match(b.node('#drawerTechNote').textContent,/551H.*co 25 mm/);
  b.drawerClick({method:'push'});assert.match(b.node('#drawerTechNote').textContent,/TIP-ON bez BLUMOTION.*551H.*285–560.*najkrótszy wariant do weryfikacji/);
  b.drawerPointer('pointerdown',{selector:'[data-drawer-row]',dataset:{drawerRow:'1'}});
  b.drawerChange('drawerTandemMount','clip');b.drawerClick({drawerApply:''});
  assert.equal(b.run('getNode(selected).drawerConfig.rows[0].tandemMount'),'pin');
  assert.equal(b.run('getNode(selected).drawerConfig.rows[1].tandemMount'),'clip');
  b.click({view:'hardware'});assert.match(b.node('#doc').innerHTML,/551H \(bolce\)/);assert.match(b.node('#doc').innerHTML,/550H \(sprzęgło\)/);
  b.click({view:'plan'});b.click({tool:'drawers'});b.drawerClick({drawerAdvanced:''});
  assert.equal(b.node('#drawerTandemMount').value,'pin');
  b.drawerChange('drawerSystem','movento');assert.equal(b.node('#drawerTandemMountWrap').hidden,true);
  b.drawerClick({drawerCancel:''});assert.equal(b.run('getNode(selected).drawerConfig.rows[0].tandemMount'),'pin');
  b.click({act:'undo'});assert.notEqual(b.run('getNode(selected).kind'),'drawers');
});
test('Obie marki · Kreator drzwiczek: cały korpus, podział, kliknięcie frontu, szerokość i undo',()=>{
  const b=bothBrands();b.run('selected=first(C().tree).id');
  const before=b.run('JSON.stringify(project)');
  b.click({tool:'front'});assert.match(b.node('#modalBody').innerHTML,/Liczba drzwiczek/);
  assert.match(b.node('#frontTypes').innerHTML,/polygon/);
  b.drawerChange('frontArea',String(b.run('frontAncestors(C(), selected).length-1')));
  b.drawerChange('frontCount','2');
  b.node('#frontPreview').handlers.get('pointerdown')({target:{closest:s=>s==='[data-front-row]'?{dataset:{frontRow:'1'}}:null}});
  b.drawerClick({frontMethod:'push'});b.drawerClick({frontBrand:'Blum'});b.drawerChange('frontWidth','220');
  b.drawerClick({frontApply:''});
  assert.equal(b.run('C().tree.frontConfig.rows.length'),2);
  assert.equal(b.run('C().tree.frontConfig.rows[1].method'),'push');
  assert.equal(b.run('C().tree.frontConfig.rows[1].brand'),'Blum');
  assert.equal(b.run('Math.round(frontGroups(C())[0].l.rows[1].w)'),220);
  assert.equal(b.run('frontGroups(C()).length'),1);
  assert.equal(b.run('parts().filter(p=>p.name.includes("Front drzwiczek")).length'),2);
  assert.ok(b.run('hardware().some(r=>r[1].includes("TIP-ON"))'));
  b.click({act:'undo'});assert.equal(b.run('JSON.stringify(project)'),before);
  b.click({act:'redo'});assert.equal(b.run('C().tree.frontConfig.rows.length'),2);
  b.click({tool:'front'});b.drawerClick({frontCancel:''});assert.equal(b.run('C().tree.frontConfig.rows.length'),2);
});
test('Drzwiczki: geometria 18/3, łamany, rodziny zgodne i niezależne od półek',()=>{
  const b=boot();assert.equal(b.run('FrontUI.choices("fold","overlay","GTV","handle").map(x=>x[0]).join()'),"skr");
  assert.equal(b.run('FrontUI.choices("fold","overlay","Blum","push").length'),0);
  const c=b.run('newCab(600,800,550)'); 
  b.run('globalThis.demoCab=newCab(600,800,550);globalThis.cell=drawerContext(demoCab,demoCab.tree.id);globalThis.cfg=FrontUI.normalize({rows:[{},{}]})');
  assert.equal(b.run('FrontUI.layout(cfg,cell).rows.reduce((s,d)=>s+d.w,0)'),591);
  assert.equal(b.run('FrontUI.layout(FrontUI.normalize({fit:"inset"}),cell).rows[0].w'),558);
  assert.equal(b.run('FrontUI.layout(FrontUI.normalize({type:"fold"}),cell).panels.length'),2);
  b.run('selected=first(C().tree).id;getNode(selected).frontConfig=FrontUI.normalize({})');
  const old=b.run('frontGroups(C()).length');b.click({tool:'shelf'});assert.equal(b.run('frontGroups(C()).length'),old);
  b.click({tool:'drawers'});assert.match(b.node('#drawerFits').innerHTML,/data-fit="overlay"[^>]*disabled/);
  b.drawerClick({drawerApply:''});assert.equal(b.run('getNode(selected).drawerConfig.fit'),'internal');
});

test('Komplety zawiasów: GTV INHC 2BAG, szerokokątne i COCA z odbojnikiem',()=>{
  const b=boot();b.click({tool:'front'});
  assert.equal(b.node('#frontHingeWrap').hidden,false);
  b.drawerClick({frontBrand:'GTV'});
  assert.match(b.node('#frontHingeKits').innerHTML,/INHC 2BAG.*HCKT 165°/);
  assert.match(b.node('#frontTechNote').textContent,/ZM-INHC09H04-BE-2BAG.*2 zawiasy, 2 prowadniki H0.*wkręty/);
  b.drawerClick({frontKit:'wide'});assert.match(b.node('#frontTechNote').textContent,/ZM-HCKT165-3DBEO-S/);
  b.drawerClick({frontFit:'half'});assert.doesNotMatch(b.node('#frontHingeKits').innerHTML,/HCKT/);
  assert.match(b.node('#frontTechNote').textContent,/ZM-INHC08H04-BE-2BAG/);
  b.drawerClick({frontFit:'inset'});assert.match(b.node('#frontTechNote').textContent,/ZM-INHC07H04-BE-2BAG/);
  b.drawerClick({frontMethod:'push'});assert.match(b.node('#frontTechNote').textContent,/ZP-COCA7450-BE.*AM-PL-DL-MAG/);
  assert.doesNotMatch(b.node('#frontHingeKits').innerHTML,/INHC|HCKT/);
  b.drawerClick({frontFit:'half'});assert.match(b.node('#frontTechNote').textContent,/ZP-COCA8450-BE-F/);
  b.drawerClick({frontFit:'overlay'});assert.match(b.node('#frontTechNote').textContent,/ZP-COCA450-BE-F/);
  b.drawerClick({frontApply:''});assert.equal(b.run('getNode(selected).frontConfig.rows[0].brand'),'GTV');
  assert.equal(b.run('getNode(selected).frontConfig.rows[0].system'),'coca');
  assert.ok(b.run('hardware().some(r=>r[1].includes("ZP-COCA450-BE-F")&&r[1].includes("AM-PL-DL-MAG"))'));
  b.click({tool:'front'});assert.match(b.node('#frontTechNote').textContent,/ZP-COCA450-BE-F/);
  b.drawerClick({frontCancel:''});
});
test('Obie marki · Komplety Blum: automatyczne osadzenie, 155° i magnetyczny TIP-ON',()=>{
  const b=bothBrands();b.click({tool:'front'});b.drawerClick({frontBrand:'Blum'});
  assert.match(b.node('#frontTechNote').textContent,/71B3550 \+ 173L6100/);
  b.drawerClick({frontKit:'wide'});assert.match(b.node('#frontTechNote').textContent,/71B7550 \+ 173L6100/);
  b.drawerClick({frontFit:'half'});assert.match(b.node('#frontTechNote').textContent,/71B3650 \+ 173L6100/);
  b.drawerClick({frontFit:'inset'});assert.match(b.node('#frontTechNote').textContent,/71B3750 \+ 173L6100/);
  b.drawerClick({frontMethod:'push'});assert.match(b.node('#frontTechNote').textContent,/70T3750 \+ 173L6100.*956A1004/);
  b.drawerClick({frontFit:'half'});assert.match(b.node('#frontTechNote').textContent,/70T3650 \+ 173L6100/);
  b.drawerClick({frontFit:'overlay'});assert.match(b.node('#frontTechNote').textContent,/70T3550 \+ 173L6100/);
  assert.match(b.run('FrontUI.ejector({type:"swing",fit:"overlay"},{brand:"Blum",method:"push"},1300)'),/956A1004/);
  assert.match(b.run('FrontUI.ejector({type:"swing",fit:"overlay"},{brand:"Blum",method:"push"},1299)'),/956\.1004/);
  b.drawerClick({frontType:'lift'});assert.equal(b.node('#frontHingeWrap').hidden,true);
  assert.equal(b.node('#frontSystemWrap').hidden,false);assert.match(b.node('#frontSystem').innerHTML,/AVENTOS/);
  b.drawerClick({frontCancel:''});
});

test('Obie marki · Komplety sprężynowe: BIDI i CLIP top z filtrowaniem osadzenia i sposobu otwierania',()=>{
  const b=bothBrands();b.click({tool:'front'});b.drawerClick({frontBrand:'GTV'});
  b.drawerClick({frontKit:'spring'});assert.match(b.node('#frontTechNote').textContent,/ZP-BIDI09-3DBEO.*prowadnik/);
  b.drawerClick({frontFit:'half'});assert.match(b.node('#frontTechNote').textContent,/ZP-BIDI08-3DBEO/);
  b.drawerClick({frontFit:'inset'});assert.match(b.node('#frontTechNote').textContent,/ZP-BIDI07-3DBEO/);
  b.drawerClick({frontBrand:'Blum'});b.drawerClick({frontKit:'spring'});assert.match(b.node('#frontTechNote').textContent,/71T3750 \+ 173L6100/);
  b.drawerClick({frontFit:'half'});assert.match(b.node('#frontTechNote').textContent,/71T3650/);
  b.drawerClick({frontFit:'overlay'});assert.match(b.node('#frontTechNote').textContent,/71T3550/);
  b.drawerClick({frontApply:''});assert.equal(b.run('getNode(selected).frontConfig.rows[0].system'),'spring');
  b.click({tool:'front'});b.drawerClick({frontMethod:'push'});assert.doesNotMatch(b.node('#frontHingeKits').innerHTML,/data-front-kit="spring"/);assert.match(b.node('#frontTechNote').textContent,/TIP-ON/);
});
test('Obie marki · Grafiki frontów: odrębne ruchy, przekroje i informacyjne narożniki bez fałszywej konfiguracji',()=>{
  const b=bothBrands();b.click({tool:'front'});b.drawerClick({frontBrand:'GTV'});
  for(const id of ['swing','lift','drop','fold','over','parallel','slide'])assert.match(b.node('#frontTypes').innerHTML,new RegExp('data-diagram="opening-'+id+'"'));
  for(const id of ['overlay','inset','half'])assert.match(b.node('#frontFits').innerHTML,new RegExp('data-diagram="fit-'+id+'"'));
  for(const id of ['handle','push','grip'])assert.match(b.node('#frontMethods').innerHTML,new RegExp('data-diagram="method-'+id+'"'));
  for(const id of ['corner','angled','blind'])assert.match(b.node('#frontSpecial').innerHTML,new RegExp('data-diagram="special-'+id+'"'));
  assert.doesNotMatch(b.node('#frontSpecial').innerHTML,/data-front-type|<button/);
  assert.match(b.node('#modalBody').innerHTML,/Podgląd informacyjny/);
  assert.match(b.node('#frontHingeKits').innerHTML,/data-diagram="hinge-overlay-hinge"/);
});

test('Obie marki · Szerokokątne bez sprężyny: komplet z odbojnikiem, tylko nakładany',()=>{
  const b=bothBrands();b.click({tool:'front'});b.drawerClick({frontBrand:'GTV'});b.drawerClick({frontMethod:'push'});b.drawerClick({frontKit:'widePush'});
  assert.match(b.node('#frontTechNote').textContent,/ZP-COCAKT165H2-ZE.*prowadnik H2.*AM-PL-DL-MAG/);
  b.drawerClick({frontBrand:'Blum'});b.drawerClick({frontKit:'widePush'});
  assert.match(b.node('#frontTechNote').textContent,/70T7550\.TLMB \+ 173L6100.*TIP-ON/);
  b.drawerClick({frontFit:'inset'});assert.doesNotMatch(b.node('#frontHingeKits').innerHTML,/data-front-kit="widePush"/);
  b.drawerClick({frontFit:'overlay'});b.drawerClick({frontMethod:'handle'});assert.doesNotMatch(b.node('#frontHingeKits').innerHTML,/data-front-kit="widePush"/);
});

test('Kreator korpusu: tryb prosty i zaawansowany, kontekst wiszącego, zapis i cofanie',()=>{
  const b=boot();b.click({level:'furniture'});const old=b.run('JSON.stringify(project)'),history=b.run('undoStack.length');
  b.click({tool:'upperCabinet'});assert.doesNotMatch(b.node('#modalBody').innerHTML,/Gdzie będzie mebel/);assert.doesNotMatch(b.node('#modalBody').innerHTML,/Grubość płyty/);
  b.drawerClick({cabMode:'1'});let body=b.node('#modalBody').innerHTML;assert.match(body,/Gdzie będzie mebel/);assert.match(body,/Grubość płyty/);assert.match(body,/HDF cofnięty/);assert.doesNotMatch(body,/Wys\. nóżek|data-cab-key="support"|data-cab-value="overlay"/);
  b.drawerClick({cabKey:'board',cabValue:'22'});assert.equal(b.run('JSON.stringify(project)'),old);b.drawerClick({cabApply:'1'});assert.equal(b.run('C().cabinetConfig.location'),'wall');assert.equal(b.run('C().cabinetConfig.back'),'groove');assert.equal(b.run('cabBoard(C())'),22);assert.equal(b.run('project.board'),18);assert.equal(b.run('undoStack.length'),history+1);assert.equal(b.run('CabinetUI.geometry(C(),project.board).filter(x=>x.kind==="support").length'),0);
  b.click({act:'undo'});assert.equal(b.run('JSON.stringify(project)'),old);b.click({act:'redo'});assert.equal(b.run('C().cabinetConfig.location'),'wall');
});
test('Korpus pod zlew: rzeczywisty wariant schematu komory, odpływu i wzmocnień bez HDF',()=>{
  const b=boot();b.click({level:'furniture'});b.click({tool:'cabinet'});b.drawerClick({cabKey:'purpose',cabValue:'sink'});assert.match(b.node('#modalBody').innerHTML,/syfon/);assert.match(b.node('#modalBody').innerHTML,/polygon/);b.drawerClick({cabMode:'1'});assert.doesNotMatch(b.node('#modalBody').innerHTML,/id="back"|id="roof"/);
  b.drawerClick({cabApply:'1'});const g=JSON.parse(b.run('JSON.stringify(CabinetUI.geometry(C(),project.board))'));assert.equal(b.run('C().cabinetConfig.purpose'),'sink');assert.ok(g.some(x=>x.name==='Dno komory zlewu'));assert.ok(g.some(x=>x.name==='Odpływ'));assert.ok(g.some(x=>x.name==='Bateria'));assert.ok(g.some(x=>x.name==='Pasek przedni'));assert.ok(!g.some(x=>x.kind==='hdf'||x.name==='Góra'));assert.ok(g.filter(x=>x.kind==='appliance').every(x=>x.cut===null));assert.equal(b.run('parts().filter(p=>p.name.includes("komory zlewu")).length'),0);assert.equal(b.run('level'),'cabinet');assert.match(b.node('#tools').innerHTML,/data-tool="drawers"/);assert.match(b.node('#tools').innerHTML,/data-tool="front"/);assert.match(b.node('#panelHint').textContent,/koliduje/);
});
test('Hob, piekarnik, lodówka i zmywarka: filtrowanie i brak fikcyjnego korpusu zmywarki',()=>{
  const b=boot();b.click({level:'furniture'});b.click({tool:'cabinet'});const before=b.run('JSON.stringify(project)');b.drawerClick({cabKey:'purpose',cabValue:'dishwasher'});assert.match(b.node('#modalBody').innerHTML,/Nie dodawaj korpusu/);assert.match(b.node('#modalBody').innerHTML,/data-cab-apply="1" disabled/);b.drawerClick({cabApply:'1'});assert.equal(b.run('JSON.stringify(project)'),before);b.drawerClick({cabKey:'purpose',cabValue:'hob'});b.drawerClick({cabApply:'1'});assert.equal(b.run('C().cabinetConfig.roof'),'lowered');assert.equal(b.run('C().cabinetConfig.back'),'partial');b.click({level:'furniture'});b.click({tool:'cabinet'});b.drawerClick({cabKey:'location',cabValue:'built'});b.drawerClick({cabKey:'purpose',cabValue:'fridge'});b.drawerClick({cabApply:'1'});assert.equal(b.run('C().cabinetConfig.back'),'none');assert.equal(b.run('CabinetUI.geometry(C(),project.board).some(k=>k.name==="Lodówka")'),true);b.click({level:'furniture'});b.click({tool:'cabinet'});b.drawerClick({cabKey:'purpose',cabValue:'oven'});b.drawerClick({cabApply:'1'});assert.equal(b.run('CabinetUI.geometry(C(),project.board).some(k=>k.name.startsWith("Podparcie urządzenia"))'),true);
});
test('Nowy pojedynczy korpus: anulowanie, edycja wymiarów i zachowanie wnętrza',()=>{
  const b=boot(),old=b.run('JSON.stringify(project)');b.click({act:'new'});b.choose('cabinet');assert.match(b.node('#modalTitle').textContent,/Dodaj korpus/);b.drawerClick({cabCancel:'1'});assert.equal(b.run('JSON.stringify(project)'),old);b.click({act:'new'});b.choose('cabinet');b.node('#modalBody').oninput({target:{id:'cab-w',value:'760'}});b.drawerClick({cabApply:'1'});assert.equal(b.run('C().w'),760);assert.equal(b.run('C().cabinetConfig.back'),'overlay');assert.equal(b.run('C().cabinetConfig.roof'),'rails');b.click({tool:'shelf'});const tree=b.run('JSON.stringify(C().tree)');b.click({act:'editConstruction'});b.node('#modalBody').oninput({target:{id:'cab-h',value:'900'}});b.drawerClick({cabApply:'1'});assert.equal(b.run('C().h'),900);assert.equal(b.run('JSON.stringify(C().tree)'),tree);assert.equal(b.run('CabinetUI.geometry(C(),project.board).find(x=>x.name==="Dno").w'),760);assert.equal(b.run('CabinetUI.geometry(C(),project.board).find(x=>x.name==="Dno").d'),507);
});

test('Nowy korpus w meblu: od razu zaznaczone wnętrze, front i szuflady bez zmiany poziomu',()=>{
  const b=boot();b.click({level:'furniture'});b.click({view:'iso'});const count=b.run('F().cabinets.length');
  b.click({tool:'cabinet'});b.drawerClick({cabApply:'1'});
  assert.equal(b.run('F().cabinets.length'),count+1);assert.equal(b.run('level'),'cabinet');assert.equal(b.run('view'),'plan');assert.equal(b.run('selected'),b.run('C().tree.id'));
  b.click({tool:'front'});assert.match(b.node('#modalTitle').textContent,/Dodaj front/);b.drawerClick({frontApply:''});assert.ok(b.run('C().tree.frontConfig'));
  b.click({tool:'drawers'});assert.match(b.node('#modalTitle').textContent,/Dodaj szuflady/);b.drawerClick({drawerApply:''});assert.equal(b.run('C().tree.kind'),'drawers');assert.equal(b.run('C().tree.drawerConfig.fit'),'internal');
  assert.ok(b.run('C().tree.frontConfig'));b.click({act:'undo'});assert.notEqual(b.run('C().tree.kind'),'drawers');b.click({act:'redo'});assert.equal(b.run('C().tree.kind'),'drawers');
});
test('Korpusy specjalistyczne: szuflady mieszczą się pod płytą, urządzenia i odpływ blokują montaż',()=>{
  for(const [location,purpose] of [['counter','sink'],['counter','hob'],['built','oven'],['built','fridge']]){
    const b=boot();b.click({level:'furniture'});b.click({tool:'cabinet'});b.drawerClick({cabKey:'location',cabValue:location});b.drawerClick({cabKey:'purpose',cabValue:purpose});b.drawerClick({cabApply:'1'});
    assert.equal(b.run('C().cabinetConfig.purpose'),purpose);
    assert.equal(b.run('level'),'cabinet');assert.match(b.node('#panelHint').textContent,/koliduje/);
    for(const k of ['front','drawers','shelf','divider','split'])assert.ok(b.node('#tools').innerHTML.includes('data-tool="'+k+'"'));
    b.click({tool:'shelf'});assert.ok(b.run('C().tree.axis'));
    b.click({tool:'drawers'});assert.match(b.node('#modalTitle').textContent,/Dodaj szuflady/);b.drawerClick({drawerCancel:''});assert.notEqual(b.run('getNode(selected).kind'),'drawers');
    const before=b.run('JSON.stringify(project)');
    b.click({tool:'drawers'});b.drawerClick({drawerApply:''});
    if(purpose!=='hob'){
      assert.match(b.node('#drawerWarning').textContent,new RegExp(({sink:'Odpływ',fridge:'Lodówka',oven:'Piekarnik'})[purpose]));
      assert.equal(b.node('[data-drawer-apply]').disabled,true);
      assert.equal(b.run('JSON.stringify(project)'),before);
      b.drawerClick({drawerCancel:''});continue;
    }
    assert.equal(b.run('getNode(selected).kind'),'drawers');
    b.click({tool:'front'});assert.match(b.node('#modalTitle').textContent,/Dodaj front/);b.drawerClick({frontApply:''});assert.ok(b.run('getNode(selected).frontConfig'));assert.equal(b.run('getNode(selected).drawerConfig.fit'),'internal');
  }
});

test('Kontekst pustego pola, szuflad i drążka: bez przypadkowego zastąpienia',()=>{
  const b=boot();assert.match(b.node('#tools').innerHTML,/data-tool="shelf"/);b.click({tool:'drawers'});b.drawerClick({drawerApply:''});
  const old=b.run('JSON.stringify(project)');assert.match(b.node('#tools').innerHTML,/Edytuj szuflady/);assert.doesNotMatch(b.node('#tools').innerHTML,/data-tool="shelf"|data-tool="divider"|data-tool="rail"/);
  b.click({tool:'shelf'});b.click({tool:'rail'});assert.equal(b.run('JSON.stringify(project)'),old);
  b.click({tool:'removeEquipment'});b.choose('cancel');assert.equal(b.run('JSON.stringify(project)'),old);
  b.click({tool:'removeEquipment'});b.choose('ok');assert.equal(b.run('getNode(selected).kind'),'empty');b.click({act:'undo'});assert.equal(b.run('JSON.stringify(project)'),old);
});
test('Kliknięcie frontu na rysunku, widoczność wnętrza, usunięcie tylko frontu i undo',()=>{
  const b=boot();b.click({tool:'drawers'});b.drawerClick({drawerApply:''});b.click({tool:'front'});b.drawerClick({frontApply:''});
  assert.equal(b.node('#frontVisibility').hidden,false);assert.equal(b.node('#frontVisibility').textContent,'Pokaż wnętrze');
  const h=JSON.parse(b.run('JSON.stringify(hits.findLast(x=>x.type==="front"))'));
  b.pointer('pointerdown',h.x+h.w/2,h.y+h.h/2);assert.equal(b.run('selectionType'),'front');assert.match(b.node('#tools').innerHTML,/Usuń front/);assert.doesNotMatch(b.node('#tools').innerHTML,/data-tool="drawers"/);
  b.click({act:'toggleFront'});assert.equal(b.run('showFronts'),false);assert.equal(b.run('selectionType'),'cell');assert.match(b.node('#tools').innerHTML,/Edytuj szuflady/);
  b.click({act:'toggleFront'});b.pointer('pointerdown',h.x+h.w/2,h.y+h.h/2);b.click({tool:'removeFront'});b.choose('ok');
  assert.equal(b.run('frontGroups(C()).length'),0);assert.equal(b.run('getNode(selected).kind'),'drawers');assert.equal(b.node('#frontVisibility').hidden,true);
  b.click({act:'undo'});assert.equal(b.run('frontGroups(C()).length'),1);assert.equal(b.run('selectionType'),'front');
});
test('Półka: zaznaczenie, wpisany wymiar i bezpieczne usunięcie wyłącznie pustych pól',()=>{
  const b=boot();b.click({act:'new'});b.choose('cabinet');b.drawerClick({cabApply:'1'});b.click({tool:'shelf'});
  const seg=JSON.parse(b.run('JSON.stringify(segments[0])'));b.pointer('pointerdown',seg.x+seg.w/2,seg.y);b.pointer('pointerup',seg.x+seg.w/2,seg.y);
  assert.equal(b.run('selectionType'),'partition');assert.match(b.node('#tools').innerHTML,/Usuń półkę/);
  b.click({tool:'partitionSize'});b.choose('ok',[{name:'v',value:'240',type:'number'}]);assert.ok(Math.abs(b.run('C().tree.ratio*(C().h-2*cabBoard(C()))')-240)<.1);
  b.click({tool:'removePartition'});assert.equal(b.run('C().tree.axis'),undefined);b.click({act:'undo'});assert.equal(b.run('C().tree.axis'),'y');
  const h=JSON.parse(b.run('JSON.stringify(hits[0])'));b.pointer('pointerdown',h.x+h.w/2,h.y+h.h/2);b.click({tool:'drawers'});b.drawerClick({drawerApply:''});
  const seg2=JSON.parse(b.run('JSON.stringify(segments[0])'));b.pointer('pointerdown',seg2.x+seg2.w/2,seg2.y);b.pointer('pointerup',seg2.x+seg2.w/2,seg2.y);
  const old=b.run('JSON.stringify(project)');assert.doesNotMatch(b.node('#tools').innerHTML,/removePartition/);b.click({tool:'removePartition'});assert.equal(b.run('JSON.stringify(project)'),old);
});
test('Powielenie szuflad do pustego pola, anulowanie i cofnięcie',()=>{
  const b=boot();b.click({act:'new'});b.choose('cabinet');b.drawerClick({cabApply:'1'});b.click({tool:'shelf'});
  b.click({tool:'drawers'});b.drawerClick({drawerApply:''});const src=b.run('selected'),before=b.run('JSON.stringify(project)');
  b.click({tool:'copyEquipment'});assert.match(b.node('#tools').innerHTML,/Anuluj/);b.click({tool:'cancelCopy'});assert.equal(b.run('JSON.stringify(project)'),before);
  b.click({tool:'copyEquipment'});const h=JSON.parse(b.run('JSON.stringify(hits.find(x=>x.id!==copySource))'));b.pointer('pointerdown',h.x+h.w/2,h.y+h.h/2);
  assert.equal(b.run('getNode(selected).kind'),'drawers');assert.notEqual(b.run('selected'),src);assert.equal(b.run('JSON.stringify(getNode(selected).drawerConfig)'),b.run('JSON.stringify(getNode(C().tree.a.id).drawerConfig)'));b.click({act:'undo'});assert.equal(b.run('JSON.stringify(project)'),before);
});
test('Autozapis: odtworzenie po odświeżeniu, anulowanie nie zapisuje, undo i redo zapisują',()=>{
  const b=drawerBench();const key=b.run('DRAFT_KEY');assert.equal(b.storage.has(key),false);
  b.click({tool:'drawers'});b.drawerChange('drawerCount','4');b.drawerClick({drawerCancel:''});assert.equal(b.storage.has(key),false);
  b.click({tool:'drawers'});b.drawerChange('drawerCount','4');b.drawerClick({drawerApply:''});const saved=b.run('JSON.stringify(project)');assert.match(b.node('#draftStatus').textContent,/Zapisano lokalnie/);
  let re=boot(b.storage);assert.equal(re.run('JSON.stringify(project)'),saved);assert.match(re.node('#draftStatus').textContent,/Przywrócono/);
  b.click({act:'undo'});assert.notEqual(boot(b.storage).run('JSON.stringify(project)'),saved);b.click({act:'redo'});assert.equal(boot(b.storage).run('JSON.stringify(project)'),saved);
});
test('Autozapis przesunięcia podziału, anulowany gest nie zmienia projektu',()=>{
  const b=boot();const old=b.run('JSON.stringify(project)'),s=JSON.parse(b.run('JSON.stringify(segments[0])'));let x=s.x+s.w/2,y=s.y;
  b.pointer('pointerdown',x,y);b.pointer('pointermove',x,y+40);b.pointer('pointercancel',x,y+40);assert.equal(b.run('JSON.stringify(project)'),old);
  b.pointer('pointerdown',x,y);b.pointer('pointermove',x,y+40);b.pointer('pointerup',x,y+40);
  assert.notEqual(b.run('JSON.stringify(project)'),old);assert.equal(boot(b.storage).run('JSON.stringify(project)'),b.run('JSON.stringify(project)'));
});
test('Uszkodzony lub niedostępny autozapis nie blokuje edytora',()=>{
  const corrupted=new Map([['gptmeble-v2-draft-1','{']]);const b=boot(corrupted);assert.match(b.node('#draftStatus').textContent,/uszkodzony/);
  b.click({tool:'shelf'});assert.match(b.node('#draftStatus').textContent,/Zapisano lokalnie/);
  b.run('localStorage.setItem=()=>{throw Error("quota")}');b.click({tool:'divider'});assert.match(b.node('#draftStatus').textContent,/zapisz plik/);assert.ok(b.run('undoStack.length')>=2);
});
test('Mobile: przycisk frontów nie jest częścią ukrywanego zoomu, ostrzeżenie AGD zachowane',()=>{
  const css=fs.readFileSync(path.join(__dirname,'../app/style.css'),'utf8');
  assert.match(html,/<button id="frontVisibility"[^>]*>.*?<\/button><div class="canvas-actions">/);
  assert.match(css,/#panelHint\.appliance-warning\{display:block/);
  assert.match(html,/id="draftStatus"/);
});
// Existing files can still opt into the original derived top and joined toe kick.
function legacySurfaces(b){
 b.run('for(const c of F().cabinets)if(c.cabinetConfig?.support==="legs"){c.cabinetConfig.support="plinth";c.plinth=c.cabinetConfig.leg}setLayout(F(),{worktop:true,continuousPlinth:true});render()');
}
function kitchen(b){b.click({act:'new'});b.choose('kitchen');b.drawerClick({cabApply:'1'});assert.equal(b.run('level'),'furniture')}
function addRow(b,upper=false){b.click({tool:upper?'upperCabinet':'cabinet'});b.drawerClick({cabApply:'1'});b.click({level:'furniture'})}
function changeField(b,field,value,min,max){b.listeners.get('change')({target:{dataset:{field},type:'number',value:String(value),min:String(min),max:String(max)}})}
test('Kuchnia: dwa rzędy, osobne domyślne wymiary, prawdziwa wysokość i wspólny tył',()=>{
 const b=boot();kitchen(b);addRow(b);addRow(b,true);legacySurfaces(b);
 assert.equal(b.run('C().cabinetConfig.location'),'wall');assert.equal(b.run('C().d'),320);
 assert.deepEqual(JSON.parse(b.run('JSON.stringify(furnitureLayout(F()).items.map(a=>[a.row,a.x,a.y,a.z]))')),[['lower',0,25,100],['lower',600,25,100],['upper',0,215,1400]]);
 assert.equal(b.run('furnitureWidth(F())'),1200);assert.equal(b.run('furnitureLayout(F()).height'),2120);
 changeField(b,'layout.upperHeight',1500,0,5000);changeField(b,'layout.upperOffset',300,0,10000);changeField(b,'cab.w',900,200,3000);
 assert.equal(b.run('furnitureLayout(F()).items[2].x'),300);assert.equal(b.run('furnitureLayout(F()).height'),2220);
 assert.equal(b.run('furnitureWidth(F())'),1200);
 b.click({view:'iso'});b.click({level:'room'});b.click({tool:'rotate'});b.click({view:'iso'});
 assert.deepEqual(JSON.parse(b.run('JSON.stringify(rotatePlan(F(),0,0))')),[535,0]);
 assert.equal(boot(b.storage).run('F().layout.upperHeight'),1500);
});
test('Szczeliny frontów: tylko sąsiedzi w tym samym rzędzie',()=>{
 const b=boot();kitchen(b);addRow(b,true);assert.equal(b.run('drawerContext(F().cabinets[0],F().cabinets[0].tree.id).edge.r'),3);
 addRow(b);assert.equal(b.run('drawerContext(F().cabinets[0],F().cabinets[0].tree.id).edge.r'),1.5);
 assert.equal(b.run('drawerContext(F().cabinets[1],F().cabinets[1].tree.id).edge.l'),3);
 addRow(b,true);assert.equal(b.run('drawerContext(F().cabinets[1],F().cabinets[1].tree.id).edge.r'),1.5);
});
test('Dwa rzędy: niezależna zmiana kolejności, przeciąganie, anulowanie, undo',()=>{
 const b=boot();kitchen(b);addRow(b,true);addRow(b);addRow(b,true);
 const orig=b.run('JSON.stringify(F().cabinets.map(c=>c.id))'),upper=b.run('C().id');
 b.click({tool:'cabLeft'});assert.equal(b.run('F().cabinets[1].id'),upper);assert.equal(b.run('ci'),1);
 b.click({act:'undo'});assert.equal(b.run('JSON.stringify(F().cabinets.map(c=>c.id))'),orig);
 const h=JSON.parse(b.run('JSON.stringify(hits.find(a=>a.i===3))')),dest=JSON.parse(b.run('JSON.stringify(hits.find(a=>a.i===1))'));
 const x=h.x+h.w/2,y=h.y+h.h/2,dx=dest.x+dest.w/2-5;
 b.pointer('pointerdown',x,y);b.pointer('pointermove',dx,y);b.pointer('pointercancel',dx,y);assert.equal(b.run('JSON.stringify(F().cabinets.map(c=>c.id))'),orig);
 b.pointer('pointerdown',x,y);b.pointer('pointermove',dx,y);b.pointer('pointerup',dx,y);
 assert.equal(b.run('F().cabinets[3].id'),upper);assert.equal(b.run('ci'),3);
 assert.equal(b.run('JSON.stringify(F().cabinets.map(c=>c.id))'),orig);
 assert.equal(b.run('furnitureLayout(F()).collision'),false);
});
test('Górna szafka: edycja wnętrza, powielenie, usuwanie i ostrzeżenie o kolizji',()=>{
 const b=boot();kitchen(b);addRow(b,true);b.click({act:'editCabinet'});b.click({tool:'shelf'});b.click({tool:'front'});b.drawerClick({frontApply:''});b.click({level:'furniture'});
 b.click({tool:'copy'});assert.equal(b.run('cabRow(C())'),'upper');assert.equal(b.run('frontGroups(C()).length'),1);assert.equal(b.run('F().cabinets.length'),3);
 b.click({tool:'delete'});assert.equal(b.run('F().cabinets.length'),2);
 changeField(b,'layout.upperHeight',500,0,5000);assert.equal(b.run('furnitureLayout(F()).collision'),false);assert.equal(b.run('layoutConfig(F()).upperHeight'),1400);
 b.click({act:'undo'});assert.equal(b.run('furnitureLayout(F()).collision'),false);
});
test('Stary projekt bez layout pozostaje poprawny, niepoprawne parametry są odrzucane',()=>{
 const b=boot();assert.equal(b.run('validProject(project)'),true);assert.equal(b.run('F().layout'),undefined);assert.equal(b.run('furnitureWidth(F())'),1800);assert.equal(b.run('furnitureLayout(F()).height'),2100);
 assert.equal(b.run('F().layout={version:1,upperHeight:-1,upperOffset:0};validProject(project)'),false);
});
function pickExtra(b,type){b.click({tool:'addExtra'});b.choose(type)}
test('Kuchnia demonstracyjna: prawdziwe wnęki, blat, cokół, blendy i fronty – bez fikcyjnych formatek',()=>{
 const b=boot();b.click({act:'new'});b.choose('kitchenDemo');
 assert.equal(b.run('level'),'furniture');assert.equal(b.run('validProject(project)'),true);
 assert.equal(b.run('F().cabinets.length'),8);assert.equal(b.run('furnitureLayout(F()).width'),3100);
 assert.equal(b.run('furnitureLayout(F()).worktops.length'),1);assert.equal(b.run('furnitureLayout(F()).worktops[0].w'),2450);
 assert.equal(b.run('furnitureLayout(F()).worktops[0].z'),820);assert.equal(b.run('furnitureLayout(F()).plinths.length'),2);
 assert.equal(b.run('furnitureLayout(F()).items.at(6).top'),2100);
 assert.equal(b.run('furnitureLayout(F()).collision'),false);
 assert.equal(b.run('parts().some(p=>p.name.includes("Zmywarka"))'),false);
 assert.equal(b.run('parts().some(p=>p.name.includes("Blat"))'),false);
 b.click({view:'iso'});b.click({level:'room'});b.click({tool:'rotate'});b.click({view:'iso'});
});
test('AGD jako niezależna wnęka między korpusami: geometria, szczeliny, cofanie i zapis',()=>{
 const b=boot();kitchen(b);addRow(b);legacySurfaces(b);const id=b.run('F().cabinets[1].id');pickExtra(b,'dishwasher');
 assert.equal(b.run('F().cabinets.length'),2);assert.equal(b.run('selectedExtra().type'),'dishwasher');assert.doesNotMatch(b.node('#properties').innerHTML,/Edytuj wnętrze/);
 b.click({tool:'cabLeft'});assert.equal(b.run('slotEntries(F())[1].c.type'),'dishwasher');
 assert.equal(b.run('drawerContext(F().cabinets[0],F().cabinets[0].tree.id).edge.r'),3);
 assert.equal(b.run('furnitureLayout(F()).items.find(a=>a.c.id===F().cabinets[1].id).x'),1200);
 assert.equal(b.run('furnitureLayout(F()).worktops[0].w'),1800);assert.equal(b.run('furnitureLayout(F()).plinths.length'),2);
 changeField(b,'extra.w',450,100,3000);assert.equal(b.run('furnitureWidth(F())'),1650);assert.equal(b.run('furnitureLayout(F()).worktops[0].w'),1650);
 let re=boot(b.storage);assert.equal(re.run('selectedExtra().w'),450);assert.equal(re.run('validProject(project)'),true);
 b.click({act:'undo'});assert.equal(b.run('selectedExtra().w'),600);
 b.click({tool:'delete'});assert.equal(b.run('F().cabinets.length'),2);assert.equal(b.run('furnitureWidth(F())'),1200);
 b.click({act:'undo'});assert.equal(b.run('selectedExtra().type'),'dishwasher');
});
test('Wolna przestrzeń dzieli blat; świadome przykrycie łączy odcinki; zmiana poziomu ostrzega',()=>{
 const b=boot();kitchen(b);addRow(b);legacySurfaces(b);pickExtra(b,'gap');b.click({tool:'cabLeft'});
 assert.equal(b.run('furnitureLayout(F()).worktops.length'),2);b.click({act:'toggleCover'});
 assert.equal(b.run('furnitureLayout(F()).worktops.length'),1);assert.equal(b.run('furnitureLayout(F()).worktops[0].w'),1500);
 changeField(b,'extra.h',780,100,4000);assert.equal(b.run('furnitureLayout(F()).worktops.length'),2);assert.match(b.node('#panelHint').textContent,/Różne wysokości/);
 b.click({act:'undo'});b.click({act:'toggleWorktop'});assert.equal(b.run('furnitureLayout(F()).worktops.length'),0);
 b.click({act:'undo'});assert.equal(b.run('furnitureLayout(F()).worktops.length'),1);
});
test('Blenda dopasowuje się do sąsiada i ściany, nie zmienia szerokości korpusu; unieważnia za dużą resztę',()=>{
 const b=boot();kitchen(b);addRow(b);b.click({tool:'addFiller'});assert.equal(b.run('selectedExtra().type'),'filler');
 changeField(b,'layout.targetWidth',1320,100,20000);b.click({act:'fitFiller'});
 assert.equal(b.run('selectedExtra().w'),120);assert.equal(b.run('furnitureWidth(F())'),1320);assert.equal(b.run('F().cabinets[1].w'),600);
 assert.equal(b.run('furnitureLayout(F()).items.at(-1).top'),820);
 changeField(b,'layout.targetWidth',2000,100,20000);b.click({act:'fitFiller'});assert.equal(b.run('selectedExtra().w'),120);
 b.click({tool:'copy'});assert.equal(b.run('layoutConfig(F()).extras.length'),2);
});
test('Przeciąganie wnęki, przejście do korpusu i nowa szafka bez zgubienia kolejności',()=>{
 const b=boot();kitchen(b);addRow(b);pickExtra(b,'washer');const id=b.run('selectedExtra().id');
 const h=JSON.parse(b.run('JSON.stringify(hits.find(a=>a.type==="extra"))')),d=JSON.parse(b.run('JSON.stringify(hits.find(a=>a.i===0))'));
 const x=h.x+h.w/2,y=h.y+h.h/2,dx=d.x+d.w/2-5;b.pointer('pointerdown',x,y);b.pointer('pointermove',dx,y);b.pointer('pointerup',dx,y);
 assert.equal(b.run('slotEntries(F())[2].id'),id);assert.equal(b.run('selectedExtra().id'),id);
 b.click({tool:'cabinet'});b.drawerClick({cabApply:'1'});assert.equal(b.run('level'),'cabinet');assert.equal(b.run('extraSelected'),null);b.click({level:'furniture'});
 assert.equal(b.run('slotEntries(F())[2].id'),id);assert.equal(b.run('slotEntries(F())[3].id'),b.run('C().id'));
 b.click({act:'editCabinet'});assert.equal(b.run('level'),'cabinet');
});
test('Walidacja układu: odrzuca zduplikowane identyfikatory, nieznane AGD i błędne wartości',()=>{
 const b=boot();kitchen(b);pickExtra(b,'dishwasher');assert.equal(b.run('validProject(project)'),true);
 assert.equal(b.run('selectedExtra().type="unknown";validProject(project)'),false);
 assert.equal(b.run('selectedExtra().type="dishwasher";F().layout.order.push(F().layout.order[0]);validProject(project)'),false);
 assert.equal(b.run('F().layout.order.pop();F().layout.overhang=-1;validProject(project)'),false);
});
test('Stary plik pozbawiony identyfikatorów korpusów zachowuje wszystkie elementy',()=>{
 const b=boot();b.run('project.furniture[0].cabinets.forEach(c=>delete c.id);render()');assert.equal(b.run('furnitureLayout(F()).items.length'),3);assert.equal(b.run('new Set(F().cabinets.map(c=>c.id)).size'),3);
});
test('Zmywarka wybrana z kreatora korpusu: bezpośrednie dodanie wnęki zamiast korpusu',()=>{
 const b=boot();kitchen(b);b.click({tool:'cabinet'});b.drawerClick({cabKey:'purpose',cabValue:'dishwasher'});assert.match(b.node('#modalBody').innerHTML,/Dodaj miejsce na zmywarkę/);
 b.drawerClick({cabSpace:'1'});assert.equal(b.run('F().cabinets.length'),1);assert.equal(b.run('selectedExtra().type'),'dishwasher');assert.equal(b.run('level'),'furniture');assert.equal(b.node('#modal').hidden,true);
});

test('Konstrukcja: 18 mm, HDF nakładany, półka 562×485 i cztery podpórki, wspólne formatki',()=>{
 const b=boot();b.click({act:'new'});b.choose('cabinet');b.drawerClick({cabApply:'1'});b.click({tool:'shelf'});
 const g=JSON.parse(b.run('JSON.stringify(CabinetUI.resolveConstruction(C(),18))'));
 assert.deepEqual(g.interior[0].cut,[562,485]);assert.equal(g.interior[0].h,18);assert.equal(g.interior[0].y,20);assert.equal(g.interior[0].z,351);
 assert.equal(g.mounts.filter(m=>m.type==='confirmat').length,14);assert.equal(g.mounts.filter(m=>m.type==='pin').length,4);assert.equal(g.mounts.filter(m=>m.type==='back').length,22);
 assert.deepEqual(g.warnings,[]);assert.equal(g.productionReady,false);
 assert.ok(g.mounts.every(m=>m.drilling===null));assert.ok(g.mounts.filter(m=>m.type==='pin').every(m=>m.point[2]===349));
 assert.ok(g.mounts.filter(m=>m.type==='confirmat'&&m.hostId.endsWith('/bottom')).every(m=>m.axis[2]===1&&m.point[2]===0&&[9,591].includes(m.point[0])));
 assert.ok(b.run('parts().some(p=>p.name.includes("Półka")&&p.w===562&&p.h===485)'));
 assert.ok(b.run('hardware().some(r=>r[1].includes("Konfirmat")&&r[2]==="14 szt.")'));
 b.click({view:'assembly'});assert.match(b.node('#doc').innerHTML,/Punkty mocowań/);assert.match(b.node('#doc').innerHTML,/mount-diagrams/);
 b.click({act:'toggleMounts'});assert.equal(b.run('view'),'iso');assert.equal(b.run('showMounts'),true);
});
test('Półka stała: wybór graficzny, cofnięcie i undo, zapis intencji bez współrzędnych',()=>{
 const b=boot();b.click({act:'new'});b.choose('cabinet');b.drawerClick({cabApply:'1'});b.click({tool:'shelf'});
 const seg=JSON.parse(b.run('JSON.stringify(segments[0])'));b.pointer('pointerdown',seg.x+seg.w/2,seg.y);b.pointer('pointerup',seg.x+seg.w/2,seg.y);
 b.click({tool:'shelfSettings'});assert.match(b.node('#modalBody').innerHTML,/Wyjmowana/);b.choose('fixed',[{name:'front',value:'30',type:'number'}]);
 assert.equal(b.run('C().tree.shelfConfig.kind'),'fixed');assert.equal(b.run('CabinetUI.resolveConstruction(C(),18).interior[0].w'),564);
 assert.equal(b.run('CabinetUI.resolveConstruction(C(),18).interior[0].d'),475);assert.equal(b.run('CabinetUI.resolveConstruction(C(),18).mounts.filter(m=>m.type==="pin").length'),0);
 assert.equal(b.run('JSON.stringify(project).includes("mountIds")'),false);
 b.click({act:'undo'});assert.equal(b.run('C().tree.shelfConfig.kind'),'adjustable');b.click({act:'redo'});
 const re=boot(b.storage);assert.equal(re.run('C().tree.shelfConfig.front'),30);
});
test('Przegroda automatycznie usztywnia półkę; połączenia z oboma paskami są rzeczywiste',()=>{
 const b=boot();b.click({act:'new'});b.choose('cabinet');b.drawerClick({cabApply:'1'});b.click({tool:'shelf'});b.click({tool:'divider'});
 assert.equal(b.run('C().tree.shelfConfig.kind'),'fixed');
 const g=JSON.parse(b.run('JSON.stringify(CabinetUI.resolveConstruction(C(),18))'));
 const divider=g.interior.find(p=>p.axis==='x');assert.equal(divider.w,18);
 assert.ok(g.connections.some(c=>c.targetId===divider.id&&c.hostId.endsWith('/front-rail')));
 assert.ok(g.connections.some(c=>c.targetId===divider.id&&c.hostId.endsWith('/rear-rail')));
 assert.ok(g.mounts.some(m=>m.targetId===divider.id&&m.hostId.endsWith('/front-rail')&&m.axis[2]===-1));
 b.click({act:'undo'});assert.equal(b.run('C().tree.shelfConfig.kind'),'adjustable');
});
test('Po zmianie wymiaru punkty są deterministyczne, wewnątrz płyt, nie kupujemy mocowań dla innych grubości',()=>{
 const b=boot();b.click({act:'new'});b.choose('cabinet');b.drawerClick({cabApply:'1'});b.click({tool:'shelf'});
 const key=b.run('CabinetUI.resolveConstruction(C(),18).interior[0].id');
 b.listeners.get('change')({target:{dataset:{field:'cab.d'},type:'number',value:'600',min:'150',max:'1500'}});
 assert.equal(b.run('CabinetUI.resolveConstruction(C(),18).interior[0].id'),key);
 assert.equal(b.run('CabinetUI.resolveConstruction(C(),18).interior[0].d'),575);
 assert.equal(b.run('JSON.stringify(CabinetUI.resolveConstruction(C(),18))===JSON.stringify(CabinetUI.resolveConstruction(C(),18))'),true);
 const g=JSON.parse(b.run('JSON.stringify(CabinetUI.resolveConstruction(C(),18))')),parts=new Map([...g.shell,...g.interior].map(p=>[p.id,p]));
 for(const m of g.mounts){const p=parts.get(m.hostId);assert.ok(p);assert.ok(m.local.every((v,i)=>v>=-1e-8&&v<=[p.w,p.d,p.h][i]+1e-8));assert.ok(parts.has(m.targetId))}
 b.run('C().cabinetConfig.board=22');assert.equal(b.run('CabinetUI.resolveConstruction(C(),18).mounts.length'),0);
});
test('Przeciwległe półki na wspólnej przegrodzie: brak fikcyjnych wkrętów w zablokowanym wejściu',()=>{
 const b=boot();b.click({act:'new'});b.choose('cabinet');b.drawerClick({cabApply:'1'});
 b.run('C().tree=split("x",split("y",leaf(),leaf()),split("y",leaf(),leaf()))');
 const g=JSON.parse(b.run('JSON.stringify(CabinetUI.resolveConstruction(C(),18))'));
 const div=g.interior.find(p=>p.axis==='x');assert.ok(g.warnings.some(w=>w.message.includes('kolizja')||w.message.includes('punktu')));
 assert.equal(g.mounts.filter(m=>m.hostId===div.id&&m.type==='confirmat').length,0);
});
test('Plecy i urządzenia: tylko nakładany pełny HDF ma punkty, nieznane obróbki pozostają jawne',()=>{
 const b=boot();b.click({act:'new'});b.choose('cabinet');b.drawerClick({cabKey:'purpose',cabValue:'sink'});b.drawerClick({cabApply:'1'});
 assert.equal(b.run('CabinetUI.resolveConstruction(C(),18).mounts.some(m=>m.type==="back")'),false);
 assert.ok(b.run('CabinetUI.resolveConstruction(C(),18).warnings.some(w=>w.id==="appliance")'));
 b.run('C().cabinetConfig=CabinetUI.defaults("wall")');assert.equal(b.run('CabinetUI.resolveConstruction(C(),18).mounts.some(m=>m.type==="back")'),false);
 assert.ok(b.run('CabinetUI.resolveConstruction(C(),18).warnings.some(w=>w.id==="wall")'));
});
test('Front wpuszczany zachowuje minimalną przestrzeń na płytę frontu przed półką',()=>{
 const b=boot();b.click({act:'new'});b.choose('cabinet');b.drawerClick({cabApply:'1'});b.click({tool:'shelf'});
 b.run('C().tree.shelfConfig.front=0;C().tree.frontConfig=FrontUI.normalize({fit:"inset",type:"swing",rows:[{}]})');
 assert.equal(b.run('CabinetUI.resolveConstruction(C(),18).interior[0].y'),20);
 assert.equal(b.run('C().tree.shelfConfig.front'),0);
});

test('Kołki: wybór zaawansowany, wspólne punkty obu płyt, BOM bez podwójnego liczenia, undo i zapis',()=>{
 const b=boot();b.click({act:'new'});b.choose('cabinet');b.drawerClick({cabMode:'1'});assert.match(b.node('#modalBody').innerHTML,/Niewidoczne/);
 b.drawerClick({cabKey:'joinery',cabValue:'hidden'});b.drawerClick({cabApply:'1'});
 const g=JSON.parse(b.run('JSON.stringify(CabinetUI.resolveConstruction(C(),18))')),ds=g.mounts.filter(m=>m.type==='dowel'),ps=new Map([...g.shell,...g.interior].map(p=>[p.id,p]));
 assert.equal(ds.length,14);assert.equal(g.mounts.filter(m=>m.type==='confirmat').length,0);assert.equal(g.mounts.filter(m=>m.type==='back').length,22);
 for(const m of ds){assert.equal(m.length,30);assert.equal(m.diameter,8);assert.equal(m.insertion.host+m.insertion.target,30);assert.equal(m.drilling,null);assert.deepEqual(m.point,m.mate.point);assert.notEqual(m.face,m.mate.face);const p=ps.get(m.mate.partId);assert.ok(m.mate.local.every((v,i)=>v>=-1e-8&&v<=[p.w,p.d,p.h][i]+1e-8))}
 assert.ok(b.run('hardware().some(r=>r[1].includes("Kołek")&&r[2]==="14 szt.")'));assert.equal(b.run('JSON.stringify(project).includes("insertion")'),false);
 b.click({view:'assembly'});assert.match(b.node('#doc').innerHTML,/Kołek 8 × 30/);assert.match(b.node('#doc').innerHTML,/Złote strefy/);
 b.click({act:'editConstruction'});b.drawerClick({cabMode:'1'});b.drawerClick({cabKey:'joinery',cabValue:'screw'});b.drawerClick({cabApply:'1'});assert.equal(b.run('C().cabinetConfig.joinery'),'screw');b.click({act:'undo'});assert.equal(b.run('C().cabinetConfig.joinery'),'hidden');assert.equal(boot(b.storage).run('C().cabinetConfig.joinery'),'hidden');
});
test('Kołki przeciwległych półek: przesunięcie stacji, brak przecięcia obwiedni, płyty bez zmian',()=>{
 const b=boot();b.click({act:'new'});b.choose('cabinet');b.drawerClick({cabApply:'1'});
 b.run('C().tree=split("x",split("y",leaf(),leaf()),split("y",leaf(),leaf()))');
 const before=b.run('JSON.stringify(CabinetUI.resolveConstruction(C(),18).interior)');b.run('C().cabinetConfig.joinery="hidden"');
 const g=JSON.parse(b.run('JSON.stringify(CabinetUI.resolveConstruction(C(),18))')),div=g.interior.find(p=>p.axis==='x');
 const ds=g.mounts.filter(m=>m.type==='dowel'&&m.hostId===div.id);assert.equal(ds.length,6);
 for(const a of ds)for(const d of ds)if(a.axis[0]!==d.axis[0])assert.ok(Math.abs(a.point[1]-d.point[1])>=9);
 assert.equal(JSON.stringify(g.interior),before);assert.equal(g.warnings.length,0);
});
test('Nóżki: cztery strefy wąskiej szafki, podparcie boków, dodatkowa para po rozszerzeniu, stabilne identyfikatory',()=>{
 const b=boot();b.click({act:'new'});b.choose('cabinet');b.drawerClick({cabApply:'1'});
 let g=JSON.parse(b.run('JSON.stringify(CabinetUI.resolveConstruction(C(),18))'));
 assert.equal(g.supportSites.length,4);assert.deepEqual([...new Set(g.supportSites.map(m=>m.point[0]))],[18,582]);assert.deepEqual([...new Set(g.supportSites.map(m=>m.point[1]))],[60,447]);
 assert.ok(g.supportSites.every(m=>m.face==='Z-'&&m.drilling===null&&m.status==='planning'));
 const ids=g.supportSites.map(m=>m.id);b.run('C().w=1100');g=JSON.parse(b.run('JSON.stringify(CabinetUI.resolveConstruction(C(),18))'));
 assert.equal(g.supportSites.length,6);assert.ok(ids.every(id=>g.supportSites.some(m=>m.id===id)));
 assert.ok(g.supportSites.every(m=>g.shell.some(p=>p.id===m.targetId&&p.x+p.w/2===m.point[0]&&p.y+p.d/2===m.point[1])));
 b.run('C().cabinetConfig={...CabinetUI.defaults("floor"),support:"floor"}');assert.equal(b.run('CabinetUI.resolveConstruction(C(),18).supportSites.length'),0);
});
test('Szafka wisząca: dwie strefy na wewnętrznych bokach, bez fikcyjnego wiercenia i kotew',()=>{
 const b=boot();b.click({act:'new'});b.choose('cabinet');b.drawerClick({cabKey:'location',cabValue:'wall'});b.drawerClick({cabApply:'1'});
 const g=JSON.parse(b.run('JSON.stringify(CabinetUI.resolveConstruction(C(),18))'));assert.equal(g.supportSites.length,2);
 assert.deepEqual(g.supportSites.map(m=>m.face),['X+','X-']);assert.ok(g.supportSites.every(m=>m.type==='hanger'&&m.targetId===null&&m.drilling===null));assert.ok(g.warnings.some(w=>w.id==='wall'));
 assert.equal(g.mounts.filter(m=>m.type==='hanger').length,0);b.click({view:'assembly'});assert.match(b.node('#doc').innerHTML,/2 miejsc podparcia/);
});
test('Plecy z płyty: styki rzeczywistych płyt, nie wkręty HDF; brak automatycznych wierceń',()=>{
 const b=boot();b.click({act:'new'});b.choose('cabinet');b.drawerClick({cabMode:'1'});b.drawerClick({cabKey:'back',cabValue:'board'});b.drawerClick({cabApply:'1'});
 const g=JSON.parse(b.run('JSON.stringify(CabinetUI.resolveConstruction(C(),18))'));assert.equal(g.mounts.filter(m=>m.type==='back').length,0);
 assert.ok(g.connections.some(m=>m.targetId.endsWith('/back')&&m.hostId.endsWith('/left')));assert.ok(g.connections.some(m=>m.targetId.endsWith('/back')&&m.hostId.endsWith('/bottom')));assert.ok(g.mounts.every(m=>m.drilling===null));
});
test('Otworowanie: każdy łącznik ma właściwe dwa wejścia (podpórka jedno), realny styk, brak średnic i głębokości wierceń',()=>{
 const b=boot();b.click({act:'new'});b.choose('cabinet');b.drawerClick({cabApply:'1'});b.click({tool:'shelf'});
 const verify=()=>{
  const g=JSON.parse(b.run('JSON.stringify(CabinetUI.resolveConstruction(C(),18))')),sheets=JSON.parse(b.run('JSON.stringify(CabinetUI.mountingPlan(CabinetUI.resolveConstruction(C(),18)))')),entries=sheets.flatMap(s=>s.faces.flatMap(f=>f.points.map(p=>({p,f,s}))));
  for(const m of g.mounts){
   const ps=entries.filter(x=>x.p.id===m.id);assert.equal(ps.length,m.type==='pin'?1:2);
   assert.ok(ps.every(({p,f,s})=>p.drilling===null&&p.u>=-1e-8&&p.u<=f.width+1e-8&&p.v>=-1e-8&&p.v<=f.height+1e-8));
   if(ps.length===2){
    assert.equal(ps[0].p.code,ps[1].p.code);
    const host=ps.find(x=>x.p.role==='entry'),mate=ps.find(x=>x.p.role==='mate'),axis=m.axis.findIndex(v=>v!==0);
    assert.equal(host.s.part.id,m.hostId);assert.equal(mate.s.part.id,m.targetId);
    assert.equal(mate.f.face,'XYZ'[axis]+(m.axis[axis]>0?'-':'+'));
    const thickness=[host.s.part.w,host.s.part.d,host.s.part.h][axis];
    assert.deepEqual(mate.p.point,m.mate?.point??m.point.map((v,i)=>v+m.axis[i]*thickness));
   }
  }
  assert.equal(entries.filter(x=>x.p.role==='planning').length,g.supportSites.length);
  assert.ok(sheets.every(s=>s.faces.every(f=>f.points.every(p=>Number.isFinite(p.u)&&Number.isFinite(p.v)))));
  assert.ok(b.run('parts().some(p=>p.name.includes("P01 · Dno"))'));
 };
 verify();b.run('C().cabinetConfig.joinery="hidden"');verify();
});
test('Odbicie stron fizycznych: patrzenie od zewnątrz, ta sama oś na obu płytach i brak dublowania w BOM',()=>{
 const b=boot();b.click({act:'new'});b.choose('cabinet');b.drawerClick({cabApply:'1'});
 const g=JSON.parse(b.run('JSON.stringify(CabinetUI.resolveConstruction(C(),18))')),sheets=JSON.parse(b.run('JSON.stringify(CabinetUI.mountingPlan(CabinetUI.resolveConstruction(C(),18)))'));
 for(const s of sheets)for(const f of s.faces){
  const [u,v]=[f.uAxis,f.vAxis],i='XYZ'.indexOf(f.face[0]),ui='XYZ'.indexOf(u[0]),vi='XYZ'.indexOf(v[0]),sign=(i===1?-1:1)*(u[1]==='-'?-1:1);
  assert.equal(sign,f.face[1]==='+'?1:-1);
  for(const p of f.points){assert.equal(p.u,u[1]==='-'?f.width-p.local[ui]:p.local[ui]);assert.equal(p.v,p.local[vi]);}
 }
 const count=b.run('hardware().find(r=>r[1]==="Konfirmat 7 × 50")[2]');assert.equal(parseInt(count),g.mounts.filter(m=>m.type==='confirmat').length);
 b.click({view:'assembly'});assert.match(b.node('#doc').innerHTML,/Rysunki otworowania/);assert.match(b.node('#doc').innerHTML,/krawędź/);assert.match(b.node('#doc').innerHTML,/powierzchnia/);assert.match(b.node('#doc').innerHTML,/U \[mm\]/);assert.match(b.node('#doc').innerHTML,/M01/);
});
test('Raport: przeciwległe półki blokują wejścia, nie fikcyjne wkręty; strefy podparcia oddzielone',()=>{
 const b=boot();b.click({act:'new'});b.choose('cabinet');b.drawerClick({cabApply:'1'});
 b.run('C().tree=split("x",split("y",leaf(),leaf()),split("y",leaf(),leaf()))');
 const g=JSON.parse(b.run('JSON.stringify(CabinetUI.resolveConstruction(C(),18))'));
 assert.ok(g.collisionReport.unresolved.length>0);assert.ok(g.collisionReport.blocked.some(x=>x.reasons.some(r=>r.kind==='panel')));
 assert.ok(g.collisionReport.blocked.every(x=>!g.mounts.some(m=>m.id===x.id)));
 assert.ok(g.collisionReport.supportConflicts.every(x=>g.supportSites.some(s=>s.id===x.siteId)&&g.mounts.some(m=>m.id===x.mountId)));
 b.click({view:'assembly'});assert.match(b.node('#doc').innerHTML,/nierozwiązanych/);assert.match(b.node('#doc').innerHTML,/Przyczyny pominiętych punktów/);
});
test('Instrukcja zależna od korpusu: stałe podziały przed zamknięciem, nakładane plecy po przekątnych, wyjmowane osobno',()=>{
 const b=boot();b.click({act:'new'});b.choose('cabinet');b.drawerClick({cabApply:'1'});b.click({tool:'shelf'});
 let g=JSON.parse(b.run('JSON.stringify(CabinetUI.resolveConstruction(C(),18))')),steps=JSON.parse(b.run('JSON.stringify(CabinetUI.assemblyPlan(CabinetUI.resolveConstruction(C(),18)))'));
 assert.deepEqual(steps.map(s=>s.key),['prepare','structure','square','back','support','shelves']);
 assert.ok(!steps.find(s=>s.key==='structure').visible.includes(g.interior[0].id));assert.ok(steps.at(-1).focus.includes(g.interior[0].id));
 b.run('C().tree.shelfConfig.kind="fixed"');steps=JSON.parse(b.run('JSON.stringify(CabinetUI.assemblyPlan(CabinetUI.resolveConstruction(C(),18)))'));
 assert.ok(steps.find(s=>s.key==='structure').focus.includes(g.interior[0].id));assert.ok(!steps.some(s=>s.key==='shelves'));
 b.run('C().cabinetConfig=CabinetUI.defaults("wall")');steps=JSON.parse(b.run('JSON.stringify(CabinetUI.assemblyPlan(CabinetUI.resolveConstruction(C(),18)))'));
 assert.ok(!steps.some(s=>s.key==='back'));assert.ok(steps.find(s=>s.key==='structure').focus.some(id=>id.endsWith('/back')));
 b.run('C().cabinetConfig=CabinetUI.defaults("counter","sink")');steps=JSON.parse(b.run('JSON.stringify(CabinetUI.assemblyPlan(CabinetUI.resolveConstruction(C(),18)))'));
 assert.ok(!steps.some(s=>s.key==='back'));assert.ok(!steps.some(s=>s.focus.some(id=>id.endsWith('/back'))));
 b.click({view:'assembly'});assert.match(b.node('#doc').innerHTML,/Składanie korpusu/);assert.match(b.node('#doc').innerHTML,/Przygotowanie oznaczonych formatek/);assert.match(b.node('#doc').innerHTML,/Sprawdź przekątne/);assert.doesNotMatch(b.node('#doc').innerHTML,/Zamocuj plecy nakładane/);
});
test('Otworowanie aktualizuje się po wymiarze, cofnięciu i zapisie; nie zapisuje pochodnych w projekcie',()=>{
 const b=boot();b.click({act:'new'});b.choose('cabinet');b.drawerClick({cabApply:'1'});
 const plan=()=>b.run('JSON.stringify(CabinetUI.mountingPlan(CabinetUI.resolveConstruction(C(),18)))'),before=plan();
 b.listeners.get('change')({target:{dataset:{field:'cab.d'},type:'number',value:'600',min:'150',max:'1500'}});
 assert.notEqual(plan(),before);const after=plan();b.click({act:'undo'});assert.equal(plan(),before);b.click({act:'redo'});assert.equal(plan(),after);
 assert.equal(boot(b.storage).run('JSON.stringify(CabinetUI.mountingPlan(CabinetUI.resolveConstruction(C(),18)))'),after);
 assert.ok(!b.run('JSON.stringify(project).includes("collisionReport")||JSON.stringify(project).includes("drilling")'));
 b.run('C().cabinetConfig.board=22');assert.equal(b.run('CabinetUI.mountingPlan(CabinetUI.resolveConstruction(C(),18)).flatMap(s=>s.faces).flatMap(f=>f.points).filter(p=>p.role!=="planning").length'),0);
});

function auditCabinet(){
 const b=boot();b.click({act:'new'});b.choose('cabinet');b.drawerClick({cabApply:'1'});
 b.run('Object.assign(C(),{w:600,h:720,d:510,tree:leaf()});selected=C().tree.id');
 return b;
}
test('Rozkrój zachowuje połówki i poprawnie cytuje pola CSV',()=>{
 const b=auditCabinet();
 b.run('C().w=601;C().h=721;C().tree=split("x",split("y",leaf(),leaf()),split("y",leaf(),leaf(),.35));C().material=\'A;"B"\'');
 assert.equal(b.run('parts().filter(p=>p.name.includes("Półka")).reduce((v,p)=>v+p.w,54)'),601);
 const csv=b.run('partsCSV()');
 assert.match(csv,/273\.5/);assert.match(csv,/"A;""B"""/);assert.match(csv,/DEMO/);
});
test('Zlew: styk to nie przenikanie, konflikt blokuje CSV do poprawki',()=>{
 const b=auditCabinet();
 assert.equal(b.run('CabinetUI.resolveConstruction(C(),18).collisionReport.clashes.length'),0);
 b.run('C().cabinetConfig=CabinetUI.defaults("counter","sink");C().tree=split("y",leaf(),leaf(),.1)');
 assert.equal(b.run('CabinetUI.resolveConstruction(C(),18).collisionReport.clashes.filter(x=>!x.appliance).map(x=>x.size[1]).sort((a,b)=>a-b).join()'),'1,16');
 assert.equal(b.run('partsCSV()'),null);
 b.click({view:'parts'});assert.match(b.node('#doc').innerHTML,/Płyty nachodzą/);
 b.run('C().tree=leaf()');assert.ok(b.run('partsCSV()'));
 assert.doesNotMatch(b.run('CabinetUI.assemblyPlan(CabinetUI.resolveConstruction(C(),18)).find(s=>s.key==="square").description'),/plecy/);
});
test('Brak podparcia figuruje w raporcie piekarnika',()=>{
 const b=auditCabinet();
 b.run('C().cabinetConfig=CabinetUI.defaults("counter","oven");C().tree=split("x",leaf(),leaf())');
 assert.ok(b.run('CabinetUI.resolveConstruction(C(),18).collisionReport.unresolved.some(x=>x.includes("/missing/"))'));
 assert.equal(b.run('partsCSV()'),null);
});
test('HF, LEGRABOX i MOVENTO ponownie sprawdzane przy zmianie wymiaru',()=>{
 const b=auditCabinet();
 b.run('C().h=300;C().d=200;C().tree.frontConfig={type:"fold",rows:[{brand:"Blum"}]}');
 assert.match(b.run('equipmentProblems(C()).join()'),/480.*264/);
 assert.equal(b.run('partsCSV()'),null);
 b.run('C().h=480;C().d=267');assert.equal(b.run('equipmentProblems(C()).length'),0);
 b.run('C().tree=leaf("drawers");C().h=300;C().tree.drawerConfig={rows:Array(3).fill({brand:"Blum",system:"legra",variant:"F"})}');
 assert.equal(b.run('equipmentProblems(C()).filter(x=>x.includes("257")).length'),3);
 b.run('C().h=720;C().d=320;C().tree.drawerConfig={rows:[{brand:"Blum",system:"movento",variant:"load60"}]}');
 assert.match(b.run('equipmentProblems(C()).join()'),/700/);
 assert.equal(b.run('partsCSV()'),null);
});
test('Równe pola uwzględniają wszystkie grubości i wadliwy import nie przechodzi',()=>{
 const b=auditCabinet();b.run('addSplit("x",3)');
 assert.equal(b.run('CabinetUI.resolveConstruction(C(),18).openings.filter(x=>x.w===176).length'),3);
 assert.equal(b.run('C().tree.frontConfig={type:"swing",rows:[null]};validProject(project)'),false);
});
test('Dokumentacja zachowuje K5 i wykazuje blat i cokół jednokrotnie',()=>{
 const b=auditCabinet();legacySurfaces(b);
 b.run('const base=clone(C());F().cabinets=Array.from({length:5},(_,i)=>({...clone(base),id:"c"+i}));ci=4;render()');
 assert.match(b.run('parts()[0].name'),/^K5/);assert.match(b.run('mountingDoc()'),/Korpus 5/);
 b.run('F().cabinets.length=2;ci=0;level="furniture";setLayout(F(),{continuousPlinth:true,worktop:true})');
 assert.equal(b.run('sharedParts().map(p=>[p.w,p.h].join("x")).join()'),'1200x535,1200x97');
 assert.equal(b.run('parts().filter(p=>p.name.includes("Cokół")).length'),0);
 assert.equal(b.run('furnitureLayout(F()).plinths[0].y-furnitureLayout(F()).items[0].y'),40);
});
test('Zawias bliźniaczy dzieli tylko wspólną krawędź',()=>{
 const b=auditCabinet();
 b.run('C().tree=split("x",leaf(),leaf());C().tree.a.frontConfig={fit:"half",rows:[{side:"right"}]};C().tree.b.frontConfig={fit:"half",rows:[{side:"left"}]}');
 assert.equal(b.run('frontGroups(C()).map(g=>g.l.rows[0].w).join()'),'295.5,295.5');
 assert.equal(b.run('equipmentProblems(C()).length'),0);
 b.run('C().tree.a.frontConfig.rows[0].side="left"');assert.equal(b.run('partsCSV()'),null);
});

for(const roof of ['full','rails'])test('Wzorzec GTV 18 mm · '+roof+' · części, punkty i montaż',()=>{
 const b=boot();b.click({act:'new'});assert.match(b.node('#modalBody').innerHTML,/Pełna góra/);b.choose(roof);
 const g=JSON.parse(b.run('JSON.stringify(CabinetUI.resolveConstruction(C(),18))'));
 assert.equal(g.reference,true);assert.equal(g.productionReady,false);
 assert.equal(b.run('view'),'assembly');assert.equal(b.run('parts().length'),roof==='full'?6:7);
 assert.deepEqual(g.interior[0].cut,[562,485]);assert.deepEqual(g.shell.find(p=>p.kind==='hdf').cut,[596,716]);
 assert.deepEqual(g.kit.map(k=>k.count),[roof==='full'?12:14,4,4,22]);
 assert.deepEqual(g.collisionReport.unresolved,[]);assert.deepEqual(g.collisionReport.supportConflicts,[]);
 assert.deepEqual(g.supportSites.map(s=>s.point),[[44,60,0],[44,447,0],[556,60,0],[556,447,0]]);
 assert.ok(g.supportSites.every(s=>s.region.join()==='40,48'&&s.drilling===null));
 assert.ok(g.mounts.every(m=>m.drilling===null));
 assert.ok(g.mounts.filter(m=>m.type==='pin').every(m=>m.local[2]===329.25));
 const doc=b.node('#doc').innerHTML;
 assert.match(doc,/937,2 mm/);assert.match(doc,/Spód dna/);assert.match(doc,/Tył korpusu/);
 assert.equal((doc.match(/<figure class="assembly-card"/g)||[]).length,9);
 assert.match(doc,/MR-ZSL011-01/);assert.match(doc,/NM-DAP77-100/);
 b.click({view:'hardware'});assert.match(b.node('#doc').innerHTML,/WK-CF0750-01/);
 b.click({view:'iso'});b.click({view:'parts'});assert.ok(b.run('partsCSV()'));
});
test('Wzorzec zachowuje parametry po zmianie, przywróceniu i wyjściu',()=>{
 const b=boot();b.click({act:'new'});b.choose('full');
 b.run('commit(()=>{C().w=701;C().h=800;C().d=560})');
 const other=boot(b.storage);assert.equal(other.run('C().reference'),'gtv18-v1');
 assert.equal(other.run('CabinetUI.resolveConstruction(C(),18).interior[0].cut.join()'),'663,535');
 other.run('commit(()=>{C().cabinetConfig.board=16})');
 assert.equal(other.run('CabinetUI.resolveConstruction(C(),18).kit'),null);
 assert.equal(other.run('partsCSV()'),null);
 other.click({act:'undo'});assert.equal(other.run('CabinetUI.resolveConstruction(C(),18).reference'),true);
 other.click({act:'leaveReference'});assert.equal(other.run('C().reference'),undefined);
 other.click({act:'undo'});assert.equal(other.run('C().reference'),'gtv18-v1');
});

for(const roof of ['full','rails'])test('Karta próbna • '+roof+' • wymiary gotowe i pary punktów',()=>{
 const b=boot();b.click({act:'new'});b.choose(roof);
 const card=JSON.parse(b.run('JSON.stringify(sampleCard())'));
 assert.equal(card.productionReady,false);
 assert.equal(card.rows.length,roof==='full'?6:7);
 assert.equal(card.total,3130);
 assert.equal(card.rows.filter(r=>r.band).length,5);
 assert.ok(card.rows.filter(r=>!r.band).every(r=>r.t===3||r.name==='Pasek tylny'));
 assert.deepEqual(card.rows.filter(r=>r.grain.includes('pion')).map(r=>[r.a,r.b]),[[684,507],[684,507]]);
 assert.equal(card.points.length,roof==='full'?76:80);
 assert.equal(card.points.filter(p=>p[1].startsWith('S')).length,4);
 for(const [code,id,,,u,v,mate] of card.points){
   assert.ok(u>=0&&v>=0);
   if(mate!=='—'&&!card.points.find(p=>p[1]===id&&p[0]===mate&&p[6]===code))
     assert.match(card.points.find(p=>p[1]===id)[3],/Podpórka/);
 }
 assert.match(b.node('#doc').innerHTML,/Drukuj kartę/);
 assert.equal(b.run('trialCSV("points")').split('\r\n').length,card.points.length+1);
 assert.match(b.run('trialCSV("trial")'),/"562";"485"/);
 b.run('commit(()=>{C().w=700})');assert.equal(b.run('sampleCard().total'),3430);
 b.click({act:'undo'});assert.equal(b.run('sampleCard().total'),3130);
 b.click({act:'leaveReference'});assert.equal(b.run('trialCSV("trial")'),null);
});
test('Karta znika po zmianie grubości i nie miesza kilku korpusów',()=>{
 const b=boot();b.click({act:'new'});b.choose('full');
 b.run('commit(()=>{C().cabinetConfig.board=16})');
 assert.equal(b.run('sampleCard()'),null);assert.doesNotMatch(b.node('#doc').innerHTML,/Drukuj kartę/);
 b.click({act:'undo'});b.run("level='furniture'");
 assert.equal(b.run('trialCSV("points")'),null);
});
for(const roof of ['full','rails'])test('Prosty montaż · '+roof+' · linie zamiast tabeli punktów',()=>{
 const b=boot();b.click({act:'new'});b.choose(roof);
 const doc=b.node('#doc').innerHTML,first=doc.split('<details>')[0];
 assert.match(first,/9 mm od każdej strony.*konfirmaty po 3 szt/);
 assert.match(first,/7 mm od góry.*wkręty 16 mm × 5/);
 assert.match(first,/329,25 mm od dołu.*70 i 455 mm od przodu/);
 assert.doesNotMatch(first,/XYZ|CSV|M01|głębokoś|<table/);
 assert.match(doc,/<details><summary>Wkręt 16 czy 30 mm/);
 assert.match(doc,/<details><summary>Szczegóły techniczne/);
 assert.equal(b.run('CabinetUI.resolveConstruction(C(),18).mounts.filter(m=>m.type==="back"&&m.length===16).length'),22);
 if(roof==='rails')assert.match(first,/Pasek przedni.*konfirmaty po 2 szt/);
});
test('Stała półka i przegroda · wymiar osi od krawędzi płyty',()=>{
 const b=boot();b.click({act:'new'});b.choose('full');b.click({act:'leaveReference'});
 b.run('C().tree.shelfConfig.kind="fixed"');
 const lines=()=>b.run('simpleAssembly(CabinetUI.resolveConstruction(C(),18))');
 assert.match(lines(),/Dno · od spodu.*konfirmaty po 3 szt/);
 assert.match(lines(),/Półka stała · <b>342 mm od dołu/);
 b.run('C().tree.axis="x";C().tree.ratio=0.25');
 assert.match(lines(),/Przegroda · <b>159 mm od lewej/);
 b.run('C().cabinetConfig.board=16');assert.equal(lines(),'');
});

test('Nóżka nad konfirmatem nie ukrywa mocowań dna ani nie wyświetla błędu',()=>{
 const b=boot();b.click({act:'new'});b.choose('full');b.click({act:'leaveReference'});
 const g=JSON.parse(b.run('JSON.stringify(CabinetUI.resolveConstruction(C(),18))'));
 const feet=g.supportSites.filter(s=>s.type==='foot');
 assert.equal(feet.length,4);
 assert.ok(feet.some(s=>g.mounts.some(m=>m.type==='confirmat'&&m.hostId===s.hostId&&
   s.region.every((width,i)=>Math.abs(m.point[i]-s.point[i])<=width/2))));
 assert.deepEqual(g.collisionReport.supportConflicts,[]);
 assert.equal(g.mounts.filter(m=>m.type==='confirmat').length,12);
 b.click({view:'assembly'});
 const html=b.node('#doc').innerHTML;
 assert.match(html,/Dno · od spodu.*konfirmaty po 3 szt/);
 assert.doesNotMatch(html,/Pominięto mocowania|Możliwe nakładanie punktów|mount-alert/);
 assert.ok(b.run('partsCSV()'));
});

function frontBench(){
 const b=boot();
 b.run(`globalThis.face=(key,w=600,h=720,d=500,extra={})=>{
   const c=newCab(w,h,d),cfg=FrontUI.preset(key);
   Object.assign(cfg.rows[0],extra);
   return FrontUI.layout(cfg,frontContext(c,c.tree.id));
 }`);
 return expr=>JSON.parse(b.run('JSON.stringify('+expr+')'));
}
test('4A · para zachowuje szczelinę, a masa dotyczy jednego skrzydła',()=>{
 const calc=frontBench(),l=calc('face("pair")');
 assert.deepEqual(l.rows.map(d=>[d.x,d.w,d.h]),[[3,295.5,714],[301.5,295.5,714]]);
 const p=calc('face("right").plans[0]');
 assert.equal(p.kit.code,'71B3550');assert.equal(p.count,2);
 assert.equal(p.mass,594*714*18*680/1e9);
 assert.deepEqual(p.axes,[90,624]);assert.deepEqual(p.plateAxes,[75,609]);
 assert.deepEqual(p.bore,{cup:21.5,plate:37});
});
test('4B · wpuszczane oraz dwie strony jednej przegrody',()=>{
 const calc=frontBench(),l=calc('face("inset")');
 assert.deepEqual([l.rows[0].w,l.rows[0].h,l.plans[0].kit.code],[558,678,'71B3750']);
 assert.deepEqual(l.plans[0].bore,{cup:21.5,plate:56.5});
 const plans=calc(`(()=>{const c=newCab(900,720,510);Object.assign(c.tree,{axis:'x',ratio:.5,a:leaf(),b:leaf()});
 return [c.tree.a,c.tree.b].map((n,i)=>FrontUI.layout(FrontUI.preset(i?'left':'right'),frontContext(c,n.id)).plans[0])})()`);
 for(const p of plans){assert.equal(p.kit.code,'71B3650');assert.equal(p.fa,7.5);assert.equal(p.bore.cup,23.5)}
 assert.notDeepEqual(plans[0].axes,plans[1].axes);
});
test('4C · liczba zawiasów, duży kąt, granice masy i szerokości',()=>{
 const calc=frontBench();
 assert.equal(calc('face("wide").plans[0].kit.code'),'71B7550');
 assert.deepEqual(calc('[720,1200,1800,2300].map(h=>face("left",450,h).plans[0].count)'),[2,3,4,5]);
 for(const x of ['face("wide",607)','face("left",600,720,510,{massKg:22.01})','face("left",600,2507)'])
   assert.ok(calc(x+'.plans[0]').reason);
});
test('4A · środkowy zawias omija półkę, paczki GTV liczone razem',()=>{
 const calc=frontBench(),l=calc(`(()=>{const c=newCab(800,1200,500);Object.assign(c.tree,{axis:'y',ratio:.5,a:leaf(),b:leaf()});
 const cfg=FrontUI.normalize({rows:[{},{}]}),l=FrontUI.layout(cfg,frontContext(c,c.tree.id));
 return [l.plans[0],FrontUI.hardwareRows(cfg,l)]})()`);
 assert.equal(l[0].count,3);assert.ok(Math.abs(l[0].axes[1]-597)>41);
 assert.match(l[1][0][2],/6 zaw. · 3 kompl/);
});
test('4D · HF top liczy dwa panele i jeden uchwyt',()=>{
 const calc=frontBench(),l=calc('face("fold",600,720,500,{handleG:100})');
 assert.deepEqual(l.panels.map(d=>[d.w,d.h]),[[594,355.5],[594,355.5]]);
 const p=l.plans[0];assert.equal(p.lf,720*(594*711*18*680/1e9+.1));
 assert.equal(p.code,'22F2500');assert.ok(p.parts.includes('22F3500'));
});
test('4D · HK, HKi, HK-S, HK-XS, HL i HS według masy, głębokości i wysokości',()=>{
 const calc=frontBench();
 const plan=(system,massKg,h=400,d=320,key='lift')=>calc('face("'+key+'",600,'+h+','+d+',{system:"'+system+'",massKg:'+massKg+',handleG:100}).plans[0]');
 const hk=plan('hk',4);assert.equal(hk.lf,1680);assert.equal(hk.code,'22K2500');
 assert.equal(plan('hki',4).code,'24K2500');assert.ok(plan('hki',4,400,270).reason);
 assert.equal(plan('hks',3).code,'20K2E00.06');assert.equal(plan('hkxs',5).qty,2);
 const hl=plan('hl',4,400,320,'parallel');assert.equal(hl.kg,4.1);assert.ok(hl.parts.includes('22L3800'));
 const hs=plan('hs',4,500,320,'over');assert.equal(hs.kg,4.2);assert.equal(hs.code,'22S2500');
 assert.ok(plan('hk',4,601).reason);assert.ok(plan('hk',4,400,186).reason);
});
test('4D · GTV 90° według wysokości płyty',()=>{
 const calc=frontBench();
 const plan=(system,massKg)=>calc('face("lift",600,406,320,{brand:"GTV",system:"'+system+'",massKg:'+massKg+'}).plans[0]');
 assert.equal(plan('gas',1.8).code,'PD-G0080-02-N02');assert.ok(plan('gas',3.3).reason);
 assert.equal(plan('mechanical',5).qty,2);assert.ok(plan('mechanical',9).reason);
});
test('Obie marki · 4 · kafelek, otwarcie 3D, montaż, zapis i cofnięcie',()=>{
 const b=bothBrands();b.click({act:'new'});b.choose('full');
 b.run("selected=C().tree.id;selectionType='partition';view='plan'");
 b.click({tool:'front'});b.drawerClick({frontCount:'1'});b.drawerClick({frontAdvanced:''});
 b.drawerClick({frontBrand:'Blum'});b.drawerClick({frontApply:''});
 assert.equal(b.run('C().tree.frontConfig.rows.length'),2);
 assert.equal(b.run('C().reference'),undefined);
 b.click({view:'iso'});assert.equal(b.node('#openingButton').hidden,false);assert.equal(b.node('#openingButton').textContent,'Otwórz fronty');
 b.click({act:'opening'});assert.equal(b.run("PreviewMotion.at('front',C().tree.id,0)"),1);
 b.click({act:'opening'});assert.equal(b.run("PreviewMotion.at('front',C().tree.id,0)"),0);
 b.click({view:'assembly'});assert.match(b.node('#doc').innerHTML,/Puszka Ø35/);
 assert.equal(boot(b.storage).run('frontGroups(C())[0].l.plans[1].kit.code'),'71B3550');
 b.click({act:'undo'});assert.equal(b.run('C().reference'),'gtv18-v1');
});
test('4 · ruch zachowuje wymiary skrzydeł i obu części HF',()=>{
 const b=boot();
 for(const key of ['left','right','pair','wide','inset','fold','lift','parallel','over']){
  const ok=b.run(`(()=>{const c=newCab(600,500,510),cfg=FrontUI.preset("${key}"),l=FrontUI.layout(cfg,frontContext(c,c.tree.id));
   return l.panels.every(d=>[0,.5,1].every(t=>{
    const v=movingFace(d,cfg,l,c,t),length=i=>Math.hypot(...v[i].map((x,j)=>x-v[0][j]));
    return v.flat().every(Number.isFinite)&&Math.abs(length(1)-d.w)<1e-6&&Math.abs(length(3)-d.h)<1e-6&&Math.abs(length(4)-18)<1e-6;
   }))})()`);
  assert.ok(ok,key);
 }
});
test('Obie marki · 4 · edycja masy w zaawansowanych i ponowne otwarcie projektu',()=>{
 const b=bothBrands();b.click({act:'new'});b.choose('full');b.run("selected=C().tree.id;selectionType='partition';view='plan'");
 b.click({tool:'front'});b.drawerClick({frontType:'fold'});b.drawerClick({frontApply:''});b.click({tool:'front'});
 b.drawerClick({frontAdvanced:''});b.drawerChange('faceMass','5');b.drawerChange('handleG','100');b.drawerClick({frontApply:''});
 assert.equal(boot(b.storage).run('frontGroups(C())[0].l.plans[0].lf'),720*5.1);
});
test('3D · brak WebGL zachowuje podgląd, otwieranie i powrót do 2D',()=>{
 const b=boot();b.click({view:'iso'});
 assert.equal(b.node('#orbit').hidden,true);
 assert.match(b.node('#stageLabel').textContent,/uproszczony/);
 assert.equal(b.node('#openingButton').hidden,true);
 b.click({view:'plan'});assert.equal(b.node('#angles').hidden,true);
 assert.ok(b.run('hits.length>0'));
});
test('3D · dekor, kierunek słojów i cofanie korzystają ze wspólnego projektu',()=>{
 const b=boot();b.click({view:'iso'});
 const dims=b.run('JSON.stringify(parts().map(p=>[p.w,p.h,p.n]))');
 b.click({act:'grain'});assert.equal(b.run('C().grain'),'horizontal');
 b.click({act:'finish-3'});assert.equal(b.run('C().material'),'Grafit');
 assert.equal(boot(b.storage).run('C().material'),'Grafit');
 assert.equal(b.run('JSON.stringify(parts().map(p=>[p.w,p.h,p.n]))'),dims);
 b.click({act:'undo'});assert.equal(b.run('C().material'),'Dąb naturalny');
 b.click({act:'undo'});assert.equal(b.run('C().grain'),undefined);
});

function motionBench(){
 const b=boot();
 b.run(`C().tree=leaf('drawers');C().tree.frontConfig=FrontUI.preset('pair');
 C().tree.drawerConfig={fit:'internal',rows:[{},{}]};
 showFronts=true;view='iso';render();
 globalThis.preview=(kind,i)=>PreviewMotion.toggle(kind,C().tree.id,i);
 globalThis.positions=()=>['front','drawer'].flatMap(k=>[0,1].map(i=>PreviewMotion.at(k,C().tree.id,i))).join(',');`);
 return b;
}
test('3D · skrzydła działają niezależnie i nie zmieniają projektu',()=>{
 const b=motionBench(),before=b.run('JSON.stringify(project)');
 b.run("preview('front',0)");assert.equal(b.run('positions()'),'1,0,0,0');
 b.run("preview('front',1);preview('front',0)");assert.equal(b.run('positions()'),'0,1,0,0');
 b.click({act:'opening'});assert.equal(b.run('positions()'),'0,0,0,0');
 b.click({act:'opening'});assert.equal(b.run('positions()'),'1,1,0,0');
 assert.equal(b.run('JSON.stringify(project)'),before);assert.equal(b.run('undoStack.length'),0);
});
test('3D · szuflada wewnętrzna czeka na drugie skrzydło, drzwi czekają na wsunięcie',()=>{
 const b=motionBench();
 b.run(`globalThis.requestAnimationFrame=f=>{globalThis.tick5=f;return 1};
 globalThis.cancelAnimationFrame=()=>{globalThis.tick5=null};
 globalThis.step5=t=>tick5(t);preview('front',0);for(let t=0;t<=560;t+=80)step5(t);
 preview('drawer',1);step5(600);step5(680)`);
 assert.equal(b.run("PreviewMotion.at('drawer',C().tree.id,1)"),0);
 b.run('for(let t=760;t<=1560;t+=80)step5(t)');
 assert.equal(b.run('positions()'),'1,1,0,1');
 b.run("preview('front',0);step5(1600);step5(1680)");
 assert.equal(b.run("PreviewMotion.at('front',C().tree.id,0)"),1);
 b.run('for(let t=1760;t<=2560;t+=80)step5(t)');
 assert.equal(b.run('positions()'),'0,1,0,0');
});
test('3D · zmiana widoku zatrzymuje ruch, dwa kliknięcia odwracają kierunek',()=>{
 const b=motionBench();
 b.run(`globalThis.requestAnimationFrame=f=>{globalThis.cb5=f;return 1};
 globalThis.cancelAnimationFrame=()=>{globalThis.cb5=null};
 preview('front',1);cb5(0);cb5(60)`);
 assert.ok(b.run("PreviewMotion.at('front',C().tree.id,1)>0"));
 b.run("preview('front',1);cb5(130)");assert.equal(b.run('positions()'),'0,0,0,0');
 b.run("preview('front',0)");b.click({view:'plan'});assert.equal(b.run('cb5'),null);
 b.click({view:'iso'});assert.equal(b.run('positions()'),'0,0,0,0');
});
test('3D · skrzynka mieści się w polu, a TANDEM częściowy ma krótszy ruch',()=>{
 const b=motionBench();
 const result=b.run(`['full18','partial18'].map(variant=>{
  const c=C(),n=c.tree,op=CabinetUI.resolveConstruction(c,18).openings[0];
  const context=drawerContext(c,n.id);
  const cfg=DrawerUI.config({drawerConfig:{fit:'internal',rows:[{brand:'Blum',system:'wood',variant}]}});
  const d=DrawerUI.layout(cfg,context).rows[0];
  const p=drawerPreview(c,op,d,context,'internal');
  if(p.y+p.depth>context.depth||p.x<op.x||p.x+p.w>op.x+op.w||p.z+p.h>op.z+op.h)throw Error('pole');
  return p.travel
 })`);
 assert.ok(result[0]>result[1]&&result[1]>0);
});

function kitchenKit(purpose,location='built'){
 const b=boot();b.click({act:'new'});b.choose('kitchen');
 b.drawerClick({cabKey:'location',cabValue:location});
 b.drawerClick({cabKey:'purpose',cabValue:purpose});b.drawerClick({cabWhite:'1'});b.drawerClick({cabApply:'1'});
 assert.equal(b.run('C().cabinetConfig.purpose'),purpose);
 assert.equal(b.run('validProject(project)'),true);
 return b;
}
test('Kuchnia · biały słupek, niezależne fronty i dwie wnęki',()=>{
 const b=kitchenKit('stack');
 assert.equal(b.run('C().material'),'Biały');assert.equal(b.run('frontFinish(C())'),'Dąb naturalny');
 assert.equal(b.run('CabinetUI.kitchen(C(),18).inside.map(p=>[p.z,p.h].join("/")).join()'),'702/18,1320/18,1718/18,720/600,1338/380');
 assert.equal(b.run('parts().filter(p=>p.name.includes("Podpora wnęki")).length'),3);
 assert.equal(b.run('kitFaces(C()).length'),2);
 b.click({level:'cabinet'});b.click({view:'iso'});b.click({act:'faceColor-3'});
 assert.equal(b.run('frontFinish(C())'),'Grafit');assert.equal(b.run('C().material'),'Biały');
 b.run('C().h=1500');assert.ok(b.run('equipmentProblems(C()).length'));assert.equal(b.run('partsCSV()'),null);
});
test('Lodówka · podział drzwi, nadstawka i brak HDF',()=>{
 const b=kitchenKit('fridge');
 assert.equal(b.run('kitFaces(C()).length'),3);
 assert.equal(b.run('CabinetUI.geometry(C(),18).some(p=>p.kind==="hdf")'),false);
 b.run('C().cabinetConfig.splitHeight=650');assert.equal(b.run('kitFaces(C())[0].h'),645.5);
 b.run('C().h=1816');assert.equal(b.run('kitFaces(C()).length'),2);
 b.run('C().h=1815');assert.equal(b.run('kitFaces(C()).length'),0);
});
test('Cargo · wysuw podglądu nie zmienia formatek',()=>{
 const b=kitchenKit('cargo');b.click({level:'cabinet'});b.click({view:'iso'});
 const before=b.run('partsCSV()');assert.equal(b.run('C().w'),300);
 assert.equal(b.run('kitFaces(C())[0].action'),'pull');
 b.click({act:'opening'});assert.equal(b.run("PreviewMotion.at('kit',C().tree.id,0)"),1);
 assert.equal(b.run('partsCSV()'),before);
});
test('Narożna · lustrzane strony, stały front i półka',()=>{
 const b=kitchenKit('corner','counter');
 assert.equal(b.run('C().tree.axis'),'y');
 assert.equal(b.run('kitFaces(C())[0].action'),'fixed');assert.equal(b.run('kitFaces(C())[1].hand'),'right');
 assert.equal(b.run('kitFaces(C()).reduce((a,p)=>a+p.w,0)+9'),1180);
 b.run('C().cabinetConfig.hand="right"');assert.equal(b.run('kitFaces(C())[1].x'),3);
 assert.equal(b.run('kitFaces(C())[1].hand'),'left');
});
test('Zmywarka 45 i 60 · front bez dodatkowego korpusu oraz cienka blenda',()=>{
 const b=boot();kitchen(b);b.click({tool:'cabinet'});b.drawerClick({cabKey:'purpose',cabValue:'dishwasher'});
 b.drawerClick({cabKey:'space',cabValue:'450'});b.drawerClick({cabSpace:'1'});
 assert.equal(b.run('F().cabinets.length'),1);assert.equal(b.run('extraPanel(selectedExtra()).w'),444);
 b.click({act:'dish60'});assert.equal(b.run('extraPanel(selectedExtra()).w'),594);
 assert.equal(b.run('sharedParts().filter(p=>p.name.includes("Front zmywarki")).length'),1);
 b.click({tool:'addFiller'});assert.equal(b.run('extraPanel(selectedExtra()).d'),18);
 assert.ok(b.run('sharedParts().find(p=>p.name.includes("Blenda")).material.includes("18 mm")'));
 assert.equal(boot(b.storage).run('validProject(project)'),true);
});
test('Krawędzie · czerwone tylko surowe wąskie boki, bez HDF i frontów',()=>{
 const b=boot();kitchen(b);
 b.run('globalThis.ed=()=>CabinetUI.resolveConstruction(C(),18).shell.map(p=>[p.name,CabinetUI.edging(p,C())])');
 assert.equal(b.run('ed().find(([n])=>n==="Dno")[1].raw.join()'),'0,1,5');
 assert.equal(b.run('ed().find(([n])=>n==="Bok lewy")[1].raw.join()'),'2,3,5');
 assert.equal(b.run('ed().find(([n])=>n.startsWith("Plecy"))[1]'),null);
 assert.equal(b.run('parts().find(p=>p.name.includes("Dno")).band'),600);
 b.click({level:'cabinet'});b.click({view:'iso'});b.click({act:'raw'});assert.equal(b.run('showRaw'),false);
 b.click({act:'bodyGrain'});assert.equal(b.run('parts().find(p=>p.name.includes("Dno")).grain'),'B');
 b.click({act:'bandAll'});assert.equal(b.run('parts().find(p=>p.name.includes("Dno")).band'),2214);
 assert.ok(b.run('ed().every(([,p])=>!p||!p.raw.length)'));
});
test('Kuchnia · widoczność pasków nie zmienia ceny, obrzeża nie zmieniają kosztu cięcia',()=>{
 const b=boot();kitchen(b);b.click({level:'cabinet'});
 function prices(){
   b.click({view:'cost'});
   const doc=b.node('#doc').innerHTML;
   return ['Obrzeża według formatek','Cięcie'].map(label=>doc.split(label)[1].split('</td><td>')[1].split('</td>')[0]);
 }
 const a=prices();b.click({view:'iso'});b.click({act:'raw'});assert.deepEqual(prices(),a);
 b.click({view:'iso'});b.click({act:'bandAll'});const c=prices();
 assert.equal(a[1],c[1]);assert.ok(parseFloat(a[0])<parseFloat(c[0]));
});

test('Narożniki · wszystkie poziomy, zapis, dokumenty i powrót do 2D',()=>{
 for(const location of ['counter','wall','built'])for(const purpose of ['corner','cornerL','cornerFold','corner45']){
  const b=kitchenKit(purpose,location);
  b.click({level:'cabinet'});
  assert.equal(b.run('CabinetUI.config(C()).purpose'),purpose);
  assert.equal(b.run('kitFaces(C()).length'),purpose==='corner45'?1:2);
  assert.equal(b.run('documentProblems().length'),0);
  for(const view of ['iso','hardware','parts','assembly','plan'])b.click({view});
  assert.equal(boot(b.storage).run('C().cabinetConfig.purpose'),purpose);
  if(purpose!=='corner'){
    assert.equal(b.run('cornerModel(C()).pieces.filter(p=>p.kind==="support").length'),location==='wall'?0:6);
    assert.ok(b.run('parts().some(p=>p.name.includes("wycięcie L")||p.name.includes("skos"))'));
    assert.doesNotMatch(b.node('#tools').innerHTML,/data-tool="drawers"/);
  }
  b.click({level:'room'});b.click({tool:'rotate'});b.click({view:'iso'});
 }
});
test('Narożna L · dwa różne ramiona, wycięcie i długość obrzeża',()=>{
 assert.equal(kitchenKit('cornerL','built').run('furnitureLayout(F()).worktops.length'),0);
 const b=kitchenKit('cornerL','counter');legacySurfaces(b);b.run('C().d=730;C().w=878');
 const a=b.run('cornerModel(C()).pieces[0]');
 assert.equal(a.area,878*730-368*220);assert.equal(a.band,368+220+2*510);
 assert.equal(a.cutLength,2*(878+730));
 assert.equal(b.run('kitFaces(C()).map(v=>v.w).join()'),'197.5,345.5');
 assert.equal(b.run('furnitureLayout(F()).worktops[0].contour.area'),878*730-(368-25)*(220-25));
 assert.equal(b.run('furnitureLayout(F()).plinths.length'),0);
 assert.equal(b.run('parts().filter(p=>p.name.includes("Cokół")).length'),2);
 b.run('C().allEdges=true');assert.equal(b.run('cornerModel(C()).pieces[0].raw.length'),0);
 b.run('C().d=510');assert.equal(b.run('partsCSV()'),null);
});
test('Narożna 45° · przekątna, lewa i prawa strona, kontrola ramion',()=>{
 const b=kitchenKit('corner45');const diagonal=Math.hypot(390,390);
 assert.equal(b.run('kitFaces(C())[0].w'),diagonal-6);
 assert.equal(b.run('cornerModel(C()).pieces[0].area'),900**2-390**2/2);
 assert.equal(b.run('cornerModel(C()).pieces[0].band'),diagonal+2*510);
 const pose=()=>b.run('(()=>{const m=cornerModel(C());return CornerUI.pose(m,m.faces[0],0)})()');
 const a=pose();b.run("C().cabinetConfig.hand='right'");const other=pose();
 assert.ok(Math.hypot(a.x-other.x,a.y-other.y)<1e-6);
 b.run('C().w=800');assert.equal(b.run('partsCSV()'),null);
});
test('Narożniki · dwa skrzydła otwierają się niezależnie lub razem',()=>{
 for(const purpose of ['cornerL','cornerFold']){
  const b=kitchenKit(purpose);b.click({level:'cabinet'});b.click({view:'iso'});
  b.run("PreviewMotion.toggle('kit',C().tree.id,0)");
  assert.equal(b.run("kitFaces(C()).filter(q=>PreviewMotion.at('kit',C().tree.id,q.index)).length"),purpose==='cornerFold'?2:1);
  b.click({act:'opening'});assert.equal(b.run('PreviewMotion.opening()'),false);
 }
});
test('Narożna · karuzela zastępuje półki, półki wracają po wyłączeniu',()=>{
 const b=kitchenKit('cornerL','wall');b.click({act:'editConstruction'});
 b.drawerClick({cabKey:'inside',cabValue:'spin'});b.drawerClick({cabApply:'1'});
 assert.equal(b.run('cornerModel(C()).pieces.filter(p=>p.kind==="metal"&&p.points).length'),2);
 assert.equal(b.run('parts().some(p=>p.name.includes("Półka"))'),false);
 assert.ok(b.run('hardware().some(p=>p[1].includes("Karuzela"))'));
 b.click({act:'undo'});assert.equal(b.run('parts().filter(p=>p.name.includes("Półka")).length'),2);
});
test('Ślepa · system koszy zajmuje miejsce standardowej półki',()=>{
 for(const v of ['swing','slide']){
  const b=boot();kitchen(b);b.click({tool:'cabinet'});b.drawerClick({cabKey:'purpose',cabValue:'corner'});
  b.drawerClick({cabKey:'baskets',cabValue:v});b.drawerClick({cabApply:'1'});
  assert.equal(b.run('hasBaskets(C())'),true);assert.equal(b.run('C().tree.axis'),undefined);
  assert.ok(b.run('hardware().some(p=>p[1].includes("Nerka")||p[1].includes("Kosze"))'));
 }
});
test('Ślepa · zamiana fabrycznej półki na kosze i z powrotem',()=>{
 const b=kitchenKit('corner','counter');
 for(const v of ['swing','slide','shelf']){
  b.click({act:'editConstruction'});
  assert.match(b.node('#modalBody').innerHTML,/data-cab-key="baskets"/);
  b.drawerClick({cabKey:'baskets',cabValue:v});b.drawerClick({cabApply:'1'});
  assert.equal(b.run('C().tree.axis==="y"'),v==='shelf');
  assert.equal(b.run('hasBaskets(C())'),v!=='shelf');
 }
});
test('Narożnik → blenda → zlew · wspólna linia frontów, blatu i cokołu',()=>{
 for(const purpose of ['cornerL','cornerFold','corner45']){
  const b=kitchenKit(purpose,'counter');
  b.click({tool:'cabinet'});b.drawerClick({cabKey:'purpose',cabValue:'sink'});b.drawerClick({cabApply:'1'});
  b.click({level:'furniture'});legacySurfaces(b);b.run('ci=0');b.click({tool:'addFiller'});
  for(const overhang of [25,0,50]){
   b.run('setLayout(F(),{overhang:'+overhang+'})');
   const l=b.run('furnitureLayout(F())'),[corner,filler,sink]=l.items;
   assert.equal(filler.c.type,'filler');assert.equal(filler.c.d,510);assert.equal(filler.y,sink.y);
   const end=l.worktops.find(t=>t.contour),straight=l.worktops.find(t=>!t.contour);
   assert.equal(end.x+end.w,straight.x);assert.equal(end.z,straight.z);
   assert.equal(straight.d,510+overhang);assert.equal(straight.w,sink.c.w+filler.c.w);
   assert.equal(straight.y,end.y+end.contour.points.at(-2)[1]);
   assert.equal(l.plinths[0].x,corner.c.w);assert.equal(l.plinths[0].y,sink.y+40);
  }
  assert.equal(b.run('parts().find(p=>p.name.endsWith("Dno")).band'),1620);
  assert.equal(b.run('parts().find(p=>p.name.endsWith("Bok prawy")).band'),720-18+510);
 }
});
test('Narożnik · oba końce wieńców i pleców oklejone, półki zachowują obrzeża od przodu',()=>{
 const b=kitchenKit('cornerL','counter'),p=b.run('cornerModel(C()).pieces');
 assert.equal(p[0].raw.join(), '0,5');assert.equal(p[0].band,1720);
 assert.equal(p[1].band,2*(350-18));assert.equal(p[1].w,860-36);
 for(const a of p.slice(0,2))assert.equal(b.run('parts().find(p=>p.name.includes('+JSON.stringify(a.name)+')).band'),a.band);
 assert.equal(p[2].raw.includes(4),false);assert.equal(p[3].raw.includes(0),false);
 assert.equal(p.find(a=>a.name.startsWith('Półka')).band,2*(350-18));
});
test('Wisząca · dno nakładane, góra między bokami, obrzeża tylko na widocznych końcach',()=>{
 const b=boot();b.click({act:'new'});b.choose('cabinet');b.drawerClick({cabKey:'location',cabValue:'wall'});b.drawerClick({cabApply:'1'});
 const shell=b.run('CabinetUI.geometry(C(),18)'),bottom=shell.find(p=>p.name==='Dno'),top=shell.find(p=>p.name==='Góra'),side=shell.find(p=>p.name==='Bok lewy');
 assert.deepEqual([bottom.x,bottom.w,top.x,top.w,side.z,side.h],[0,600,18,564,18,702]);
 assert.equal(b.run('CabinetUI.edging(CabinetUI.geometry(C(),18).find(p=>p.name==="Dno"),C()).mm'),1240);
 assert.equal(b.run('CabinetUI.edging(CabinetUI.geometry(C(),18).find(p=>p.name==="Góra"),C()).mm'),564);
 assert.equal(b.run('CabinetUI.visibleRaw(CabinetUI.geometry(C(),18).find(p=>p.name==="Góra"),C()).join()'),'5');
 assert.equal(b.run('CabinetUI.edging(CabinetUI.geometry(C(),18).find(p=>p.name==="Bok lewy"),C()).covered.includes(2)'),true);
 assert.equal(b.run('CabinetUI.resolveConstruction(C(),18).collisionReport.clashes.length'),0);
 assert.equal(b.run('parts().find(p=>p.name.endsWith("Góra")).w'),564);
});
test('Okap · panel pod bokami, maskownica, wycięcie w każdym wieńcu i półce',()=>{
 const b=kitchenKit('hood','wall');b.click({level:'cabinet'});
 const g=b.run('CabinetUI.resolveConstruction(C(),18)'),part=n=>g.shell.find(p=>p.name===n);
 assert.equal(part('Bok lewy').h,680);assert.equal(part('Bok prawy').z,40);
 assert.equal(part('Maskownica okapu').h,132);assert.equal(part('Dno').z,172);
 assert.equal(part('Góra').z,702);assert.equal(part('Panel wysuwany').z,0);
 assert.equal(g.shell.filter(p=>p.notch===160).length,3);assert.equal(g.supportSites.length,2);
 assert.equal(b.run('kitFaces(C())[0].h'),674);
 assert.equal(b.run('documentProblems().join()'),'');
 assert.equal(b.run('parts().filter(p=>p.name.includes("wycięcie z tyłu")).length'),3);
 assert.equal(b.run('parts().find(p=>p.name.includes("Bok lewy")).band'),1320);
 assert.match(b.run('partsCSV()'),/160 × 160/);
 b.click({view:'iso'});b.click({act:'opening'});assert.equal(b.run('PreviewMotion.opening()'),true);
 b.click({view:'assembly'});b.click({view:'plan'});
 b.click({act:'editConstruction'});b.drawerClick({cabKey:'doors',cabValue:'2'});b.drawerClick({cabApply:'1'});
 assert.equal(b.run('kitFaces(C()).map(p=>p.w).join()'),'295.5,295.5');
 assert.equal(boot(b.storage).run('C().cabinetConfig.doors'),2);
 b.run('C().cabinetConfig.duct=300');assert.equal(b.run('partsCSV()'),null);
});
test('Okap · przeliczenie według urządzenia i schemat wycięcia',()=>{
 const b=kitchenKit('hood','wall');
 b.run('C().h=1125; Object.assign(C().cabinetConfig,{shelves:2,duct:150})');
 const g=b.run('CabinetUI.resolveConstruction(C(),18)');
 assert.equal(g.shell.find(p=>p.name==='Bok lewy').h,1085);
 assert.equal(g.shell.filter(p=>p.notch===150).length,4);
 assert.equal(b.run('parts().find(p=>p.name.includes("Półka 1")).band'),564+450);
 assert.equal(b.run('parts().find(p=>p.name.includes("Półka 1")).cutLength'),2*(564+297+150));
 assert.match(b.run('mountingDoc()'),/Tył · 150 × 150 mm/);
 b.run('C().allEdges=true');
 assert.equal(b.run('parts().find(p=>p.name.includes("Półka 1")).band'),2*(564+297+150));
 b.run('C().h=300');assert.equal(b.run('partsCSV()'),null);
});

test('Rozszerzenie JSON: import szablonu, formatki, wadliwa paczka nie nadpisuje stanu',async()=>{
  const b=boot(),file=b.node('#file');
  const pack=JSON.parse(fs.readFileSync(path.join(__dirname,'../app/extensions/basic-cabinet.json'),'utf8'));
  const load=async p=>file.onchange({target:{files:[{text:async()=>JSON.stringify(p)}],value:'template.json'}});
  await load(pack);
  assert.equal(b.run('project.name'),'Korpus próbny');
  assert.equal(b.run('C().w'),600);
  assert.ok(b.run('parts().some(p=>p.name.includes("Przegroda")||p.name.includes("Półka"))'));
  pack.project.furniture[0].cabinets[0].tree.ratio=0;
  await load(pack);
  assert.equal(b.run('C().tree.ratio'),.5);
});

 test('Preview nie nadpisuje autozapisu stabilnej wersji',()=>{
 const storage=new Map(),stable=boot(storage,'/GPTMEBLE-v2/'),preview=boot(storage,'/GPTMEBLE-v2/dev/');
 stable.run('project.name="Stable";saveDraft()');preview.run('project.name="Preview";saveDraft()');
 assert.equal(boot(storage,'/GPTMEBLE-v2/').run('project.name'),'Stable');
 assert.equal(boot(storage,'/GPTMEBLE-v2/dev/').run('project.name'),'Preview');
 });


test('Kuchnia · słupek w środku automatycznie rozdziela górny rząd',()=>{
 const b=boot();kitchen(b);addRow(b);addRow(b);
 b.run('Object.assign(F().cabinets[1],{h:2100,cabinetConfig:CabinetUI.defaults("built")});render()');
 addRow(b,true);addRow(b,true);
 assert.equal(b.run('furnitureLayout(F()).items.filter(a=>a.row==="upper").map(a=>a.x).join()'),'0,1200');
 assert.equal(b.run('furnitureLayout(F()).collision'),false);
 assert.equal(b.run('drawerContext(F().cabinets[3],F().cabinets[3].tree.id).edge.r'),3);
});
test('Kuchnia · rama L z drugim ramieniem w 2D, zapis i obie krawędzie blatu',()=>{
 const b=kitchenKit('cornerL','counter');b.click({act:'armB'});assert.equal(b.run('kitchenArm'),1);
 addRow(b);legacySurfaces(b);assert.equal(b.run('C().arm'),1);
 b.click({tool:'addFiller'});assert.equal(b.run('selectedExtra().arm'),1);
 assert.equal(b.run('validProject(project)'),true);
 const l=b.run('furnitureLayout(F())'),a=l.items.find(x=>!x.arm),r=l.items.filter(x=>x.arm).at(-1);
 assert.equal(l.collision,false);assert.equal(l.worktops.length,2);
 assert.equal(r.angle,90);assert.equal(r.worldY+r.c.w,a.worldY);
 assert.equal(b.run('itemPoint(furnitureLayout(F()).items.find(x=>x.arm),0,510)[0]'),0);
 assert.match(b.run('fillerInstructions()'),/bok prawy/);
 assert.equal(boot(b.storage).run('kitchenArm'),1);
 b.click({view:'iso'});b.click({level:'room'});b.click({tool:'rotate'});b.click({view:'plan'});
 b.click({level:'furniture'});assert.equal(b.run('validProject(project)'),true);
});
test('Kuchnia L demo · obie ściany, AGD, słupek, blat i brak kolizji',()=>{
 const b=boot();b.click({act:'new'});b.choose('kitchenLDemo');
 assert.equal(b.run('validProject(project)'),true);
 assert.equal(b.run('furnitureLayout(F()).collision'),false);
 assert.equal(b.run('furnitureLayout(F()).worktops.length'),3);
 b.click({act:'armB'});assert.equal(b.run('activeElevation(F()).items.every(a=>a.arm===1)'),true);
 b.click({view:'iso'});b.click({view:'parts'});b.click({view:'assembly'});
 assert.match(b.node('#doc').innerHTML,/Blenda · ściana B/);
});
test('Kuchnia · zwykłe dolne i wysokie korpusy zachowują nakładane dno i wpuszczane górne elementy',()=>{
 const b=boot();kitchen(b);
 for(const location of ['counter','built']){
  b.run('C().cabinetConfig=CabinetUI.defaults("'+location+'"); C().h=720; render()');
  const g=b.run('CabinetUI.resolveConstruction(C(),18)'),d=g.shell.find(p=>p.name==='Dno');
  assert.equal(d.w,600);
  for(const p of g.shell.filter(p=>p.name==='Góra'||p.name.startsWith('Pasek')))assert.deepEqual([p.x,p.w],[18,564]);
  assert.equal(g.shell.find(p=>p.name==='Bok lewy').h,702);
  assert.equal(g.collisionReport.clashes.length,0);
 }
});
test('UI-04 · wybór ściany bez szafki narożnej, niezależne moduły i wspólny projekt',()=>{
 const b=boot();kitchen(b);
 assert.doesNotMatch(b.node('#tools').innerHTML,/data-tool="rotate"/);
 b.click({level:'room'});assert.doesNotMatch(b.node('#properties').innerHTML,/wall-plan/);assert.match(b.node('#roomNav').innerHTML,/room-left/);
 b.click({level:'furniture'});assert.match(b.node('#properties').innerHTML,/wall-plan/);b.click({act:'armB'});addRow(b);
 assert.equal(b.run('F().cabinets.length'),2);assert.equal(b.run('project.furniture.length'),1);
 assert.equal(b.run('furnitureLayout(F()).collision'),false);
 assert.equal(b.run('F().rotation'),0);
 assert.equal(b.run('activeElevation(F()).items.length'),1);
 const first=b.run('roomBox(F(),furnitureLayout(F()).items[0]).join()');
 b.run('let m4=startSingle(F(),C().id);slideSingle(m4,-130);endSingle(m4)');
 assert.equal(b.run('roomBox(F(),furnitureLayout(F()).items[0]).join()'),first);
 assert.equal(b.run('F().layout.spanB'),730);
 b.click({act:'undo'});assert.equal(b.run('F().layout.spanB'),undefined);
});
test('UI-04 · wolny ruch 2D tworzy przerwę, nie przesuwa sąsiada i nie pozwala przeskoczyć przez niego',()=>{
 const b=boot();kitchen(b);addRow(b);legacySurfaces(b);
 const h=b.run('hits.find(x=>x.i===1)'),x=h.x+h.w/2,y=h.y+h.h/2;
 b.pointer('pointerdown',x,y);b.pointer('pointermove',x+70,y);b.pointer('pointerup',x+70,y);
 assert.ok(b.run('C().wallX')>600);
 assert.equal(b.run('F().cabinets[0].wallX'),0);assert.equal(b.run('furnitureLayout(F()).worktops.length'),2);
 assert.equal(boot(b.storage).run('C().wallX'),b.run('C().wallX'));
 changeField(b,'wallX',1,0,100000);assert.equal(b.run('C().wallX'),600);
 assert.equal(b.run('furnitureLayout(F()).collision'),false);
 b.click({act:'undo'});assert.ok(b.run('C().wallX')>600);
 b.click({act:'redo'});assert.equal(b.run('C().wallX'),600);
});
test('UI-04 · rzut pomieszczenia wybiera pojedynczy moduł, anulowanie nie zmienia zapisu',()=>{
 const b=boot();kitchen(b);addRow(b);b.click({level:'room'});
 const h=b.run('hits.find(x=>x.type==="module"&&x.i===1)'),x=h.x+h.w/2,y=h.y+h.h/2;
 const old=b.run('JSON.stringify(project)');
 b.pointer('pointerdown',x,y);b.pointer('pointermove',x+50,y);b.pointer('pointercancel',x+50,y);
 assert.equal(b.run('JSON.stringify(project)'),old);
 b.pointer('pointerdown',x,y);b.pointer('pointermove',x+50,y);b.pointer('pointerup',x+50,y);
 assert.ok(b.run('F().cabinets[1].wallX')>600);assert.equal(b.run('F().cabinets[0].wallX'),0);
});
test('UI-04 · słupek zatrzymuje się przy wiszącej także po zmianie widoku',()=>{
 const b=kitchenKit('stack');addRow(b,true);
 b.click({view:'iso'});b.run('let d4=startSingle(F(),F().cabinets[0].id);slideSingle(d4,1500);endSingle(d4)');
 assert.equal(b.run('furnitureLayout(F()).items[0].x'),0);
 assert.equal(b.run('furnitureLayout(F()).items[1].x'),600);
 assert.equal(b.run('furnitureLayout(F()).collision'),false);
 assert.equal(b.run('C().wallX=-1;validProject(project)'),false);
});
test('UI-04 · przeniesienie na inną ścianę bez kopiowania, cofnięcie i zapis',()=>{
 const b=boot();kitchen(b);addRow(b);const id=b.run('C().id');
 b.click({tool:'otherWall'});
 assert.equal(b.run('C().arm'),1);assert.equal(b.run('C().id'),id);
 assert.equal(b.run('F().cabinets.length'),2);assert.equal(b.run('furnitureLayout(F()).collision'),false);
 assert.equal(boot(b.storage).run('C().arm'),1);
 b.click({act:'undo'});assert.equal(b.run('kitchenArm'),0);
 assert.equal(b.run('F().cabinets.every(c=>!c.arm)'),true);
});
test('UI-05 · cztery strony pustego pokoju, projekcja i powrót bez obrotu',()=>{
 const b=boot();b.click({level:'room'});
 const old=b.run('JSON.stringify(project)');
 for(const side of ['top','right','bottom','left']){
  assert.equal(b.node('#roomNav').innerHTML.match(/Pokaż ścianę/g).length,8);
  b.click({act:'room-'+side});
  assert.equal(b.run('roomSide'),side);
  assert.equal(b.run('hits.filter(h=>h.type==="module").length'),side==='bottom'?3:0);
  assert.match(b.node('#roomNav').innerHTML,/Rzut z góry/);
  b.click({act:'room-topview'});
 }
 assert.equal(b.run('JSON.stringify(project)'),old);
 b.run('project.furniture=[];render()');
 assert.equal(b.node('#roomNav').innerHTML.match(/data-act="room-/g).length,4);
 b.click({act:'room-left'});assert.equal(b.run('hits.length'),0);
 b.click({view:'plan'});assert.equal(b.run('roomSide'),null);
});
function dragPlan(b,h,dx,dy){
 const x=h.x+h.w/2,y=h.y+h.h/2,s=b.run('transform.s');
 b.pointer('pointerdown',x,y);b.pointer('pointermove',x+dx*s,y+dy*s);b.pointer('pointerup',x+dx*s,y+dy*s);
}
test('UI-05 · wysunięcie środkowej szafki, powrót, przeszkoda i autozapis',()=>{
 const b=boot();kitchen(b);addRow(b);addRow(b);b.click({level:'room'});
 const box=i=>b.run('roomBox(F(),furnitureLayout(F()).items['+i+']).join()');
 const get=()=>b.run('hits.find(x=>x.type==="module"&&x.i===1)');
 const left=box(0),center=box(1),right=box(2);
 dragPlan(b,get(),0,920);
 assert.equal(b.run('C().planDepth'),920);assert.equal(box(0),left);assert.equal(box(2),right);
 assert.equal(b.run('furnitureLayout(F()).collision'),false);
 assert.equal(boot(b.storage).run('C().planDepth'),920);
 b.click({act:'undo'});assert.equal(box(1),center);b.click({act:'redo'});
 dragPlan(b,get(),600,0);dragPlan(b,get(),0,-3000);
 assert.equal(b.run('C().planDepth'),b.run('C().d'));
 assert.equal(box(2),right);assert.equal(b.run('furnitureLayout(F()).collision'),false);
 dragPlan(b,get(),9000,9000);assert.equal(box(1).split(',').slice(2).join(),'4400,3400');
});
test('UI-05 · dolny i wiszący wybierane osobno, obrót nie przesuwa sąsiada',()=>{
 const b=boot();kitchen(b);addRow(b,true);b.click({level:'room'});
 b.click({act:'layer-lower'});assert.equal(b.run('hits.length'),1);
 b.click({tool:'rotate'});
 const old=b.run('roomBox(F(),furnitureLayout(F()).items[1]).join()');
 dragPlan(b,b.run('hits[0]'),350,200);
 assert.equal(b.run('F().cabinets[0].planDepth'),-350);
 assert.equal(b.run('roomBox(F(),furnitureLayout(F()).items[1]).join()'),old);
 b.click({act:'layer-upper'});assert.equal(b.run('hits[0].i'),1);
});

test('UI-05 · elewacja wybiera tylko moduły skierowane do właściwej ściany',()=>{
 const b=boot();b.run('project.furniture=[0,90,180,270].map((rotation,i)=>({...clone(F()),id:String(i),rotation,cabinets:[clone(C())]}));render()');b.click({level:'room'});
 for(const [i,side] of ['bottom','left','top','right'].entries()){
  b.click({act:'room-'+side});assert.equal(b.run('hits.length'),1);assert.equal(b.run('hits[0].fi'),i);b.click({act:'room-topview'});
 }
});

test('UI-06 · ściana północna i południowa: niezależny moduł, zapis, cofanie i bezpośrednia edycja',()=>{
 const b=boot();kitchen(b);addRow(b,true);
 b.click({level:'room'});b.click({act:'layer-lower'});
 const lower=b.run('F().cabinets[0].id'),upper=b.run('F().cabinets[1].id');
 const find=id=>b.run('project.furniture.flatMap(f=>furnitureLayout(f).items.map(a=>({f,a,box:roomBox(f,a)}))).find(e=>e.a.id==='+JSON.stringify(id)+')');
 b.pointer('pointerdown',b.run('hits[0].x+hits[0].w/2'),b.run('hits[0].y+hits[0].h/2'));
 b.pointer('pointerup',0,0);
 b.click({act:'place-bottom'});
 const old=find(lower).box.join();
 b.click({act:'layer-upper'});
 const h=b.run('hits[0]');dragPlan(b,h,0,-5000);
 assert.equal(find(upper).box[1],0);
 assert.equal(find(upper).f.rotation,180);
 assert.equal(find(lower).box.join(),old);
 assert.equal(b.run('validProject(project)'),true);
 b.click({act:'room-top'});
 assert.equal(b.run('hits.length'),1);assert.equal(b.run('hits[0].id'),upper);
 assert.match(b.node('#properties').innerHTML,/data-field="cab.w"/);
 assert.match(b.node('#tools').innerHTML,/Korpus dolny/);
 assert.doesNotMatch(b.node('#properties').innerHTML,/Edytuj mebel/);
 const n=b.run('hits[0]');dragPlan(b,n,200,0);
 assert.equal(find(upper).box[0],find(lower).box[0]+200);
 assert.equal(find(lower).box.join(),old);
 b.click({act:'undo'});assert.equal(find(upper).box[0],find(lower).box[0]);
 b.click({act:'redo'});assert.equal(find(upper).box[0],find(lower).box[0]+200);
 const saved=boot(b.storage);assert.equal(saved.run('project.furniture.find(f=>f.cabinets.some(c=>c.id==='+JSON.stringify(upper)+')).rotation'),180);
 b.click({act:'room-bottom'});assert.equal(b.run('hits.length'),1);assert.equal(b.run('hits[0].id'),lower);
 const m=b.run('hits[0]');b.pointer('dblclick',m.x+m.w/2,m.y+m.h/2);assert.equal(b.run('level'),'cabinet');assert.equal(b.run('C().id'),lower);
});

test('UI-06 · pustą ścianę można od razu zabudować, bez zmiany pozostałych mebli',()=>{
 const b=boot();b.click({level:'room'});b.run('project.furniture=[];render()');
 b.click({act:'room-right'});assert.equal(b.run('hits.length'),0);
 b.click({tool:'upperCabinet'});b.drawerClick({cabApply:'1'});
 assert.equal(b.run('level'),'room');assert.equal(b.run('roomSide'),'right');assert.equal(b.run('hits.length'),1);
 assert.equal(b.run('F().rotation'),270);assert.equal(b.run('roomBox(F(),furnitureLayout(F()).items[0])[2]'),4400);
 assert.equal(b.run('validProject(project)'),true);
});

test('UI-06 · starszy autozapis z wiszącą przesuniętą na przeciwległą ścianę odzyskuje orientację bez utraty dolnej',()=>{
 const b=boot();kitchen(b);addRow(b,true);
 b.run('F().cabinets[1].planDepth=-roomBox(F(),furnitureLayout(F()).items[1])[1];saveDraft()');
 const old=b.run('roomBox(F(),furnitureLayout(F()).items[0]).join()'),id=b.run('F().cabinets[1].id');
 const next=boot(b.storage);next.click({level:'room'});next.click({act:'room-top'});
 assert.equal(next.run('hits.length'),1);assert.equal(next.run('hits[0].id'),id);assert.equal(next.run('F().rotation'),180);
 next.click({act:'room-bottom'});assert.equal(next.run('roomBox(F(),furnitureLayout(F()).items[0]).join()'),old);
 assert.equal(next.run('validProject(project)'),true);
});

test('UI-06 · dolne na północy zachowują położenie, wspólny blat powstaje na żądanie',()=>{
 const b=boot();b.click({level:'room'});b.run('project.furniture=[];render()');
 b.click({act:'room-top'});b.click({tool:'cabinet'});b.drawerClick({cabApply:'1'});
 const old=b.run('roomBox(F(),furnitureLayout(F()).items[0]).join()');
 b.click({tool:'cabinet'});b.drawerClick({cabApply:'1'});
 assert.equal(b.run('project.furniture.length'),1);
 assert.equal(b.run('F().cabinets.length'),2);
 assert.equal(b.run('roomBox(F(),furnitureLayout(F()).items[0]).join()'),old);
 assert.equal(b.run('furnitureLayout(F()).worktops.length'),0);
 assert.equal(b.run('layoutConfig(F()).upperHeight'),1400);
 assert.equal(b.run('hits.length'),2);
 b.click({act:'surface-multi'});
 const h=b.run('hits[0]');
 b.pointer('pointerdown',h.x+h.w/2,h.y+h.h/2);
 b.click({act:'surface-worktop'});b.choose('ok');
 assert.equal(b.run('C().panels[0].role'), 'worktop');
 assert.equal(b.run('C().w'),1200);
 assert.equal(b.run('roomBox(F(),furnitureLayout(F()).items[0])[1]'),0);
});

test('UI-09 · jeden przełącznik widoku, zestawienia i powrót ze ściany bez utraty pozycji',()=>{
 const b=boot();kitchen(b);
 b.run("C().tree.front='Nakładany';navigate('room');act('room-bottom')");
 const state=b.run('JSON.stringify(project)');
 assert.match(b.node('#views').innerHTML,/Zestawienia/);
 for(const key of ['parts','hardware','assembly','cost']){
   b.click({view:key});
   assert.equal(b.node('#sidebar').hidden,true);
   b.click({view:'plan'});
   assert.equal(b.run('roomSide'),'bottom');
 }
 b.click({view:'iso'});b.click({view:'plan'});
 assert.equal(b.run('roomSide'),'bottom');
 b.click({act:'editCabinet'});
 assert.equal(b.run('level'),'cabinet');
 assert.equal(b.run('showFronts'),false);
 assert.ok(b.run("hits.some(h=>h.type==='cell')"));
 assert.match(b.node('#levels').innerHTML,/room-bottom/);
 b.click({act:'room-bottom'});
 assert.equal(b.run('JSON.stringify(project)'),state);
});

test('UI-09 · cofanie wyłączenia oklein, słojów i blatu nad wnęką',()=>{
 const b=boot();b.click({view:'iso'});
 for(const [act,key] of [['bandAll','allEdges'],['bodyGrain','rotateBody']]){
   b.click({act});b.click({act});
   assert.equal(boot(b.storage).run('C().'+key),false);
   b.click({act:'undo'});assert.equal(b.run('C().'+key),true);
   b.click({act:'redo'});assert.equal(b.run('C().'+key),false);
 }
 kitchen(b);pickExtra(b,'gap');b.click({act:'toggleCover'});b.click({act:'toggleCover'});
 assert.equal(b.run('selectedExtra().cover'),false);
 b.click({act:'undo'});assert.equal(b.run('selectedExtra().cover'),true);
});

test('UI-09 · narzędzia pomieszczenia kończą pracę po jednej czynności, nowy projekt czyści gesty',()=>{
 const b=boot();b.click({level:'room'});b.click({tool:'wall'});
 b.pointer('pointerdown',240,210);assert.ok(b.run('wallStart'));
 b.click({tool:'cancelMode'});assert.equal(b.run('wallStart'),null);
 b.click({tool:'window'});b.pointer('pointerdown',425,40);
 assert.equal(b.run('mode'),null);assert.equal(b.run('project.room.openings.length'),3);
 b.click({act:'room-bottom'});b.click({act:'zoomin'});
 b.click({act:'new'});b.choose('room');
 assert.equal(b.run('roomSide'),null);assert.equal(b.run('zoom'),1);
 assert.equal(b.run('project.furniture.length'),0);
 b.click({act:'undo'});assert.equal(b.run('roomSide'),'bottom');assert.equal(b.run('zoom'),1.15);
 b.click({act:'redo'});assert.equal(b.run('roomSide'),null);
});

test('UI-10 · współrzędne otworów na obu rzutach po zmianie rozmiaru pokoju',()=>{
 const b=boot();b.click({level:'room'});
 b.run("project.room.openings=[{x:4400,y:500,side:'right',kind:'door',w:900},{x:2800,y:3400,side:'bottom',kind:'window',w:1150}]");
 changeField(b,'room.w',2950,800,20000);changeField(b,'room.h',2800,800,20000);
 assert.equal(b.run('project.room.openings.map(o=>[o.x,o.y]).join()'),'2950,500,1800,2800');
 const lines=b.run('JSON.stringify(resolveViewport().lines)');
 b.click({view:'iso'});assert.equal(b.run('JSON.stringify(resolveViewport().lines)'),lines);
 b.click({view:'plan'});changeField(b,'room.w',850,800,20000);
 assert.equal(b.run('project.room.w'),2950);assert.match(b.node('#status').textContent,/szerszy/);
});

test('UI-10 · filtr piętra zmienia także zaznaczenie i blokuje edycję niewidocznej szafki',()=>{
 const b=boot();kitchen(b);b.click({level:'room'});b.click({act:'layer-upper'});
 assert.equal(b.run('hits.length'),0);assert.doesNotMatch(b.node('#properties').innerHTML,/data-act="editFurniture"|data-act="place-/);
 b.click({act:'layer-all'});b.click({level:'furniture'});addRow(b,true);
 b.click({level:'room'});b.click({act:'layer-lower'});
 assert.equal(b.run('selectedSlot()===hits[0].id'),true);
 b.click({act:'layer-upper'});assert.equal(b.run('selectedSlot()===hits[0].id'),true);
});

test('UI-10 · przybliżenie dwoma palcami anuluje przesunięcie szafki i zachowuje JSON',()=>{
 const b=boot();kitchen(b);b.click({level:'room'});
 const prior=b.run('JSON.stringify(project)'),history=b.run('undoStack.length');
 const h=b.run('hits[0]'),x=h.x+h.w/2,y=h.y+h.h/2;
 const touch=(type,pointerId,clientX,clientY)=>b.node('#canvas').handlers.get('pointer'+type)({pointerType:'touch',pointerId,clientX,clientY});
 touch('down',1,x,y);touch('move',1,x+20,y+20);
 touch('down',2,x+120,y+20);touch('move',2,x+220,y+20);
 touch('up',2,x+220,y+20);touch('up',1,x+20,y+20);
 assert.equal(b.run('zoom'),2);assert.equal(b.run('JSON.stringify(project)'),prior);
 assert.equal(b.run('undoStack.length'),history);
 b.click({act:'fit'});assert.equal(b.run('zoom===1&&pan.x===0&&pan.y===0'),true);
 assert.equal(b.run('hits[0].x'),h.x);
});

test('UI-10 · uszkodzony opis ściany lub otworu nie zastępuje projektu ani historii',async()=>{
 const b=boot(),file=b.node('#file');
 b.click({tool:'shelf'});
 const before=b.run('JSON.stringify(project)'),history=b.run('undoStack.length');
 for(const field of ['walls','openings']){
   const p=JSON.parse(before);p.room[field].push(null);
   await file.onchange({target:{files:[{text:async()=>JSON.stringify(p)}],value:'bad.json'}});
   assert.match(b.node('#status').textContent,/Nieprawidłowy/);
   assert.equal(b.run('JSON.stringify(project)'),before);
   assert.equal(b.run('undoStack.length'),history);
 }
});

test('UI-09 · po odrzuceniu kolizji można poprawić wymiar bez zamykania kreatora',()=>{
 const b=boot();kitchen(b);addRow(b);
 b.run("ci=0;F().cabinets[0].wallX=0;F().cabinets[1].wallX=600;navigate('cabinet')");
 const history=b.run('undoStack.length');
 b.click({act:'editConstruction'});
 const apply=w=>{
   b.node('#modalBody').oninput({target:{id:'cab-w',value:String(w)}});
   b.drawerClick({cabApply:'1'});
 };
 apply(700);
 assert.equal(b.node('#modal').hidden,false);assert.equal(b.run('C().w'),600);
 assert.equal(b.run('undoStack.length'),history);
 apply(500);
 assert.equal(b.node('#modal').hidden,true);assert.equal(b.run('C().w'),500);
 assert.equal(b.node('#toast').hidden,true);
 b.click({act:'undo'});assert.equal(b.run('C().w'),600);
});

test('UI-10 · przeciąganie odświeża położenie bez powtórnego liczenia płyt, zmiana szerokości przelicza płyty',()=>{
 const b=boot();kitchen(b);b.click({level:'room'});
 const h=b.run('hits[0]'),x=h.x+h.w/2,y=h.y+h.h/2;
 b.pointer('pointerdown',x,y);
 const start=b.run('lastScene.groups[0].items[0]');
 b.pointer('pointermove',x+20,y+20);
 const moved=b.run('lastScene.groups[0].items[0]');
 assert.equal(start.geometry,moved.geometry);
 assert.notEqual(start.bounds.join(),moved.bounds.join());
 b.pointer('pointerup',x+20,y+20);
 b.click({act:'room-bottom'});changeField(b,'cab.w',550,200,3000);
 assert.notEqual(b.run('lastScene.groups[0].items[0].geometry'),start.geometry);
 assert.equal(b.run('lastScene.groups[0].items[0].geometry.openings[0].w'),514);
});

function enterSize(b,key,value){
 const label=b.node(key==='w'?'#sizeW':'#sizeH');
 assert.equal(label.hidden,false);
 label.onclick();
 assert.equal(b.node('#sizeEntry').hidden,false);
 b.node('#sizeValue').value=String(value);
 b.node('#sizeEntry').onsubmit({preventDefault(){}});
}
test('UI-11 · jeden edytor przy dodawaniu i zmianie frontu, bez zapisu przed potwierdzeniem',()=>{
 const b=boot(),original=b.run('JSON.stringify(project)');
 b.click({tool:'front'});
 const editor=b.node('#modalBody').innerHTML;
 assert.doesNotMatch(editor,/frontCustom|instantDoors|data-instant|Dostosuj front/);
 assert.match(editor,/id="frontTypes"/);assert.match(editor,/id="frontFits"/);
 assert.equal(b.node('#frontRemove').hidden,true);
 b.drawerClick({frontType:'lift'});assert.equal(b.node('#frontFits').hidden,true);
 b.drawerClick({frontType:'swing'});b.drawerClick({frontFit:'inset'});
 b.drawerClick({frontCount:'1'});b.drawerClick({frontCancel:''});
 assert.equal(b.run('JSON.stringify(project)'),original);
 assert.equal(b.run('undoStack.length'),0);
 b.click({tool:'front'});b.drawerClick({frontFit:'inset'});b.drawerClick({frontCount:'1'});b.drawerClick({frontApply:''});
 assert.equal(b.run('getNode(selected).frontConfig.rows.length'),2);
 b.click({tool:'front'});
 assert.equal(b.node('#modalBody').innerHTML,editor);
 assert.equal(b.node('#frontRemove').hidden,false);
 assert.equal(b.node('#frontCount').value,2);
 assert.match(b.node('#frontFits').innerHTML,/data-front-fit="inset" aria-pressed="true"/);
 b.drawerClick({frontFit:'half'});b.drawerClick({frontCancel:''});
 assert.equal(b.run('getNode(selected).frontConfig.fit'),'inset');
 assert.equal(b.run('undoStack.length'),1);
});
test('UI-11 · wymiar na rysunku, formatki, 3D i zapis zachowują jeden korpus z wyposażeniem',()=>{
 const b=boot();
 b.click({tool:'front'});b.drawerClick({frontFit:'inset'});b.drawerClick({frontApply:''});
 const tree=b.run('JSON.stringify(C().tree)'),before=b.run('frontGroups(C())[0].l.panels[0].w');
 enterSize(b,'w','700,5');enterSize(b,'h',2222);
 assert.equal(b.run('C().w'),700.5);assert.equal(b.run('C().h'),2222);
 assert.equal(b.node('#sizeW').textContent,'700,5 mm');
 assert.equal(b.run('frontGroups(C())[0].l.panels[0].w'),before+100.5);
 assert.equal(b.run('lastScene.groups[0].items[0].geometry.openings[0].w'),664.5);
 assert.equal(b.run('parts().some(p=>p.w===664.5)'),true);
 assert.equal(b.run('JSON.stringify(C().tree)'),tree);
 const saved=b.run('JSON.stringify(project)');
 assert.equal(boot(b.storage).run('JSON.stringify(project)'),saved);
 b.click({view:'iso'});
 assert.equal(b.node('#sizeW').hidden,true);assert.equal(b.node('#sizeH').hidden,true);
 assert.equal(b.run('lastScene.groups[0].items[0].geometry.openings[0].h'),2186);
 b.click({view:'plan'});assert.equal(b.node('#sizeH').textContent,'2222 mm');
 b.click({view:'parts'});assert.equal(b.node('#sizeH').hidden,true);
 b.click({level:'room'});assert.equal(b.node('#sizeW').hidden,true);
 assert.equal(b.run('JSON.stringify(project)'),saved);
});
test('UI-11 · przeciąganie każdej krawędzi w skali widoku, w tym z frontem, cofa się w jednym kroku',()=>{
 for(const [key,sign] of [['w',1],['w',-1],['h',-1],['h',1]]){
  const b=boot();
  b.click({tool:'front'});b.drawerClick({frontApply:''});b.click({act:'zoomin'});
  const t=b.run('transform'),w=key==='w',v=t[key],history=b.run('undoStack.length');
  const x=t.x+(w?(sign>0?t.w:0):t.w/2)*t.s,y=t.y+(w?t.h/2:(sign>0?t.h:0))*t.s;
  const target=mm=>[x+(w?sign*mm*t.s:0),y+(w?0:sign*mm*t.s)];
  b.pointer('pointerdown',x,y);assert.equal(b.run('drag.type'),'size');
  b.pointer('pointermove',...target(60));b.pointer('pointermove',...target(106));
  assert.equal(b.run('transform.s'),t.s);
  const a=w?'x':'y',tr=b.run('transform');
  assert.equal(tr[key],v+106);
  assert.ok(Math.abs((tr[a]-t[a])+(sign<0?106*t.s:0))<.0001);
  assert.equal(b.run('undoStack.length'),history);
  assert.equal(boot(b.storage).run('C().'+key),v);
  b.pointer('pointerup',...target(106));
  assert.equal(b.run('C().'+key),v+106);
  assert.equal(b.run('undoStack.length'),history+1);
  b.click({act:'undo'});assert.equal(b.run('C().'+key),v);
  b.click({act:'redo'});assert.equal(b.run('C().'+key),v+106);
 }
});
test('UI-11 · anulowanie, drugi palec, klik bez ruchu i zły wymiar nie tworzą wpisu historii',()=>{
 const b=boot(),before=b.run('JSON.stringify(project)');
 b.node('#sizeW').onclick();b.node('#sizeValue').value='911';
 b.node('#sizeEntry').onkeydown({key:'Escape',preventDefault(){},stopPropagation(){}});
 assert.equal(b.node('#sizeEntry').hidden,true);
 for(const bad of ['','-1','abc','Infinity','20','4001','6e2'])enterSize(b,'h',bad);
 const t=b.run('transform'),x=t.x+t.w*t.s,y=t.y+t.h*t.s/2;
 b.pointer('pointerdown',x,y);b.pointer('pointermove',x+1,y);b.pointer('pointerup',x+1,y);
 b.pointer('pointerdown',x,y);b.pointer('pointermove',x+46,y);b.pointer('pointercancel',x+46,y);
 assert.equal(b.node('#sizeW').textContent,'600 mm');
 const touch=(type,pointerId,clientX)=>b.node('#canvas').handlers.get('pointer'+type)({pointerType:'touch',pointerId,clientX,clientY:y});
 touch('down',1,x);touch('move',1,x+20);
 touch('down',2,x+120);touch('move',2,x+220);touch('up',2,x+220);touch('up',1,x+20);
 assert.equal(b.run('zoom'),2);assert.equal(b.run('drag'),null);
 assert.equal(b.run('JSON.stringify(project)'),before);assert.equal(b.run('undoStack.length'),0);
});
test('UI-11 · wysokość pomija nóżki, narożnik pokazuje osobno wysokość i głębokość, ramiona 45° pozostają równe',()=>{
 const b=boot();kitchen(b);b.click({act:'editCabinet'});
 assert.equal(b.run('transform.foot'),100);
 enterSize(b,'h',750);assert.equal(b.run('C().h'),750);
 assert.equal(b.run('furnitureLayout(F()).items[0].top'),850);
 const k=kitchenKit('corner45','counter');k.click({act:'editCabinet'});
 assert.equal(k.run('transform.axis'),'plan');assert.match(k.node('#sizeH').textContent,/Wys. 720 mm/);
 enterSize(k,'h',830);assert.equal(k.run('transform.h'),900);
 enterSize(k,'w',980);assert.equal(k.run('[C().w,C().d,C().h].join()'),'980,980,830');
 const before=k.run('JSON.stringify(project)');
 enterSize(k,'w',520);enterSize(k,'w',1510);assert.equal(k.run('JSON.stringify(project)'),before);
 k.click({act:'undo'});assert.equal(k.run('[C().w,C().d,C().h].join()'),'900,900,830');
});
test('UI-11 · podział wewnętrzny i pozycja sąsiada chronione przy zmianie wymiaru',()=>{
 const b=boot();kitchen(b);addRow(b);
 b.run("ci=0;C().wallX=0;F().cabinets[1].wallX=600;navigate('cabinet')");
 const before=b.run('JSON.stringify(project)'),n=b.run('undoStack.length');
 enterSize(b,'w',730);assert.match(b.node('#status').textContent,/Brak miejsca/);
 assert.equal(b.run('JSON.stringify(project)'),before);assert.equal(b.run('undoStack.length'),n);
 b.run("C().tree=split('x',leaf(),leaf(),.03);render()");
 enterSize(b,'w',210);assert.equal(b.run('C().w'),600);
 enterSize(b,'w',550);assert.equal(b.run('C().w'),550);
 assert.equal(b.run('F().cabinets[1].wallX'),600);
});
test('UI-11 · uchwyt na ścianie zachowuje punkt odniesienia przy czterech obrotach',()=>{
 for(const [side,rot] of [['bottom',0],['left',90],['top',180],['right',270]]){
  const b=boot();kitchen(b);b.run('F().rotation='+rot+';F().x=1000;F().y=1000');
  b.click({level:'room'});b.click({act:'room-'+side});
  const h=b.run('hits[0]'),scale=b.run('transform.s'),sign=rot<180?1:-1;
  const x=h.x+(sign===1?h.w:0),y=h.y+h.h/2;
  b.pointer('pointerdown',x,y);b.pointer('pointermove',x+sign*65*scale,y);
  const preview=b.run('hits[0]');
  b.pointer('pointerup',x+sign*65*scale,y);
  const done=b.run('hits[0]');
  assert.equal(b.run('C().w'),665);assert.equal(preview.x,done.x);
  assert.ok(Math.abs(done.x-h.x+(sign===1?0:65*scale))<.0001);
  enterSize(b,'h',730);assert.equal(b.run('C().h'),730);
  assert.match(b.node('#properties').innerHTML,/data-field="cab.h" value="730"/);
 }
});
test('UI-11 · zmiana w widoku mebla sprawdza także automatycznie przesuwanego sąsiada',()=>{
 const b=boot();b.run("ci=0;F().x=2600;navigate('furniture')");
 const before=b.run('JSON.stringify(project)'),h=b.run('hits[0]');
 const x=h.x+h.w,y=h.y+h.h/2;
 b.pointer('pointerdown',x,y);b.pointer('pointermove',x+44,y);b.pointer('pointerup',x+44,y);
 assert.match(b.node('#status').textContent,/Brak miejsca/);
 assert.equal(b.run('JSON.stringify(project)'),before);
 b.pointer('pointerdown',x,y);b.pointer('pointermove',x-24,y);b.pointer('pointerup',x-24,y);
 assert.ok(b.run('C().w')<600);assert.equal(b.run('undoStack.length'),1);
 b.click({act:'undo'});assert.equal(b.run('JSON.stringify(project)'),before);
});
test('UI-11 · zbyt wąski front i zbyt niski słupek zachowują poprzedni wymiar',()=>{
 const b=boot();
 b.run("C().tree=split('x',leaf(),leaf(),.2);selected=C().tree.a.id;render()");
 b.click({tool:'front'});b.drawerClick({frontFit:'inset'});b.drawerClick({frontApply:''});
 const initial=b.run('JSON.stringify(project)');
 enterSize(b,'w',200);
 assert.equal(b.run('JSON.stringify(project)'),initial);assert.match(b.node('#status').textContent,/fronty/);
 const k=kitchenKit('stack');k.click({act:'editCabinet'});
 const before=k.run('JSON.stringify(project)');
 enterSize(k,'h',700);
 assert.equal(k.run('JSON.stringify(project)'),before);assert.match(k.node('#status').textContent,/słupka/);
});
test('UI-11 · można chwycić samą płytę przy zbliżeniu, a klik w pole nadal wybiera wnętrze',()=>{
 const b=boot();b.run("C().tree=leaf();C().w=400;C().h=400;render()");
 const t=b.run('transform'),x=t.x+9*t.s,y=t.y+80*t.s;
 assert.ok(9*t.s>8);
 b.pointer('pointerdown',x,y);assert.equal(b.run('drag.type'),'size');
 b.pointer('pointermove',x-25*t.s,y);b.pointer('pointerup',x-25*t.s,y);
 assert.equal(b.run('C().w'),425);
 b.pointer('pointerdown',450,350);assert.equal(b.run('drag'),null);assert.equal(b.run('selectionType'),'cell');
});

function manualFields(values){
 return Object.entries(values).map(([name,value])=>({name,value,type:typeof value==='number'?'number':'text'}));
}
function manualFurniture(keys=[]){
 const b=boot();b.click({act:'new'});b.choose('custom');
 b.choose('ok',manualFields({name:'Regał',w:600,h:720,d:510}));
 for(const key of keys)b.click({tool:'board-'+key});
 return b;
}
const rack=['left','right','bottom','top','shelf'];
function pickBoard(b,i){
 b.node('#boardPick').onchange({target:{value:i===null?'':b.run('C().panels['+i+'].id')}});
}
test('UI-12 · pusty obrys nie ma korpusu ani formatek, płyty i okucia pozostają niezależne',()=>{
 const b=manualFurniture();
 assert.equal(b.run('BoardUI.active()&&validProject(project)'),true);
 assert.equal(b.run('parts().length+resolveViewport().groups[0].items[0].boards.length'),0);
 assert.match(b.node('#tools').innerHTML,/Inna płyta/);
 for(const key of rack)b.click({tool:'board-'+key});
 const before=b.run('JSON.stringify(project)');
 b.click({tool:'board-back'});assert.match(b.node('#modalBody').innerHTML,/Bok lewy/);
 b.choose('cancel');assert.equal(b.run('JSON.stringify(project)'),before);
 b.click({tool:'board-back'});b.choose('ok');
 assert.deepEqual(JSON.parse(b.run('JSON.stringify(parts().map(p=>[p.w,p.h,p.n]))')),[[720,507,1],[720,507,1],[564,507,1],[564,507,1],[564,507,1],[600,720,1]]);
 assert.equal(b.run('hardware().length'),1);assert.match(b.run('mountingDoc()'),/Półka/);
 assert.equal(b.run('validProject(project)'),true);
 b.click({act:'undo'});assert.equal(b.run('JSON.stringify(project)'),before);
 b.click({act:'redo'});b.click({tool:'board-face'});b.choose('ok');
 assert.equal(b.run('C().panels.slice(0,5).every(p=>p.d===489&&p.y===18)'),true);
 assert.equal(b.run('C().panels[5].y'),507);
 assert.equal(b.run('validProject(project)&&parts().length'),7);
});
test('UI-12 · rzuty zmieniają właściwy wymiar, obrys utrzymuje styki płyt i stałą grubość',()=>{
 const b=manualFurniture(rack);
 b.click({tool:'board-back'});b.choose('ok');pickBoard(b,null);
 enterSize(b,'w','700,5');enterSize(b,'h',780);
 b.click({tool:'board-view-side'});enterSize(b,'w',480);
 assert.equal(b.run('validProject(project)'),true);
 assert.deepEqual(JSON.parse(b.run('JSON.stringify(C().panels.map(p=>[p.x,p.z,p.w,p.h,p.d]))')),
   [[0,0,18,780,477],[682.5,0,18,780,477],[18,0,664.5,18,477],[18,762,664.5,18,477],[18,351,664.5,18,477],[0,0,700.5,780,3]]);
 b.click({tool:'board-view-top'});pickBoard(b,4);
 enterSize(b,'h',400);enterSize(b,'w',550);
 assert.equal(b.run('BoardUI.current().d'),400);assert.equal(b.run('BoardUI.current().w'),550);
 assert.equal(b.run('BoardUI.current().h'),18);
 const prev=b.run('JSON.stringify(project)');
 enterSize(b,'w',699);assert.equal(b.run('JSON.stringify(project)'),prev);
 pickBoard(b,null);enterSize(b,'w',30);assert.equal(b.run('JSON.stringify(project)'),prev);
});
test('UI-12 · ruch półki, zatrzymanie na płycie, uchwyt, anulowanie, historia i autozapis',()=>{
 const b=manualFurniture(rack);
 function move(expr,dx,dy,cancel=false){
   const s=b.run('transform.s');
   const h=JSON.parse(b.run('JSON.stringify(hits.find(h=>h.id===selected&&'+expr+'))'));
   const x=h.x+h.w/2,y=h.y+h.h/2;
   b.pointer('pointerdown',x,y);
   b.pointer('pointermove',x+s*dx,y+s*dy);
   b.pointer(cancel?'pointercancel':'pointerup',x+s*dx,y+s*dy);
 }
 const body="h.type==='panel'",right="h.type==='boardHandle'&&h.key==='w'&&h.sign===1";
 move(body,5,-1000);assert.equal(b.run('BoardUI.current().z'),684);
 b.click({act:'undo'});assert.equal(b.run('BoardUI.current().z'),351);
 move(body,0,120,true);assert.equal(b.run('BoardUI.current().z'),351);
 move(right,-64,0);assert.equal(b.run('BoardUI.current().w'),500);
 move(body,42,0);assert.equal(b.run('BoardUI.current().x'),60);
 b.click({tool:'board-view-top'});enterSize(b,'h',400);
 move(body,0,40);
 assert.equal(b.run('BoardUI.current().name'),'Półka');
 assert.equal(b.run('BoardUI.current().y'),40);
 assert.equal(b.run('validProject(project)'),true);
 b.click({tool:'board-view-side'});b.click({tool:'board-copy'});
 const restored=boot(b.storage);
 assert.equal(restored.run('JSON.stringify(project)'),b.run('JSON.stringify(project)'));
 assert.equal(restored.run('BoardUI.view()'),'side');
 assert.equal(restored.run('BoardUI.current().id'),b.run('selected'));
 restored.click({tool:'board-delete'});assert.equal(restored.run('C().panels.length'),5);
 restored.click({act:'undo'});assert.equal(restored.run('C().panels.length'),6);
});
test('UI-12 · własna płyta, obrzeża, osie, materiał, kopiowanie i poprawki położenia',()=>{
 const b=manualFurniture();b.click({tool:'board-free'});
 const fields={name:'Poprzeczka',axis:'y',material:'Dąb naturalny',x:10,z:105,y:23,w:550,h:70,d:20};
 b.choose('ok',manualFields(fields));
 assert.equal(b.run('parts()[0].band'),1240);
 b.click({tool:'board-grain'});b.click({tool:'board-edge-0'});b.click({tool:'board-edge-2'});
 assert.equal(b.run('validProject(project)&&parts()[0].band'),620);
 assert.equal(b.run('parts()[0].grain'),'B');
 assert.match(b.run('parts()[0].material'),/20 mm/);
 b.click({tool:'board-edit'});b.choose('ok',manualFields({name:'Listwa',z:120}));
 assert.equal(b.run('BoardUI.current().z'),120);
 assert.equal(b.run('parts()[0].band'),620);
 b.click({tool:'board-copy'});assert.equal(b.run('BoardUI.current().y'),467);
 b.run("BoardUI.change('y',23)");assert.equal(b.run('BoardUI.current().y'),467);
 b.run("BoardUI.change('y',300)");assert.equal(b.run('BoardUI.current().y'),300);
 assert.equal(b.run('validProject(project)'),true);
});
test('UI-12 · osobny mebel w pomieszczeniu, przesunięcie na ścianę i kopia nie tworzą zabudowy',()=>{
 const b=boot();b.run("navigate('room')");const existing=b.run('project.furniture.length');
 assert.match(b.node('#tools').innerHTML,/Mebel własny/);
 b.click({tool:'custom'});b.choose('ok',manualFields({name:'Regał',w:700,d:350,h:1500}));
 b.click({tool:'board-shelf'});assert.equal(b.run('project.furniture.length'),existing+1);
 assert.equal(b.run('roomConflict(F(),furnitureLayout(F()),C().id)'),false);
 b.run("navigate('room')");
 assert.equal(b.run("relocateWall(F(),C().id,'right')"),true);
 assert.equal(b.run('validProject(project)&&!isKitchen(F())'),true);
 b.run("roomSide='right';selectWallEntry(wallEntries(roomSide).find(e=>BoardUI.has(e.a.c)));render()");
 b.click({tool:'copy'});assert.equal(b.run('project.furniture.length'),existing+2);
 assert.equal(b.run('validProject(project)&&!isKitchen(F())&&C().panels.length'),1);
 b.click({act:'editCabinet'});assert.equal(b.run('BoardUI.active()'),true);
});
test('UI-12 · walidacja importu odrzuca błędne płyty, kolizje i mieszanie z automatycznym korpusem',()=>{
 const b=manualFurniture(['left','right']);
 for(const bad of ['q.x=-1','q.d=0','q.h=721','q.z=NaN','q.axis="a"','q.x=582','q.id=c.panels[1].id',
    'q.grain="Z"','q.edges=[1,0,1,1]','q.material="test"','q.wrongKey=1','c.panels=null','c.cabinetConfig={}',
    'c.tree.front="Nakładany"','c.tree.kind="drawers"','f.layout={}','f.cabinets.push(newCab())']){
   assert.equal(b.run('(()=>{const p=clone(project),f=p.furniture[0],c=f.cabinets[0],q=c.panels[0];'+bad+';return validProject(p)})()'),false,bad);
 }
 assert.equal(b.run('validProject(JSON.parse(JSON.stringify(project)))'),true);
});
test('UI-12 · przykład z menu jest zwykłym edytowalnym projektem i można cofnąć jego otwarcie',()=>{
 const b=boot(),original=b.run('JSON.stringify(project)');
 b.click({act:'new'});assert.match(b.node('#modalBody').innerHTML,/Regał z płyt/);b.choose('boardDemo');
 assert.equal(b.run('BoardUI.active()&&validProject(project)&&parts().length'),8);
 assert.equal(b.run("partsCSV().split('\\r\\n').length"),9);
 pickBoard(b,7);assert.equal(b.run('BoardUI.current().name'),'Przegroda');
 b.click({tool:'board-delete'});assert.equal(b.run('parts().length'),7);
 b.click({act:'undo'});b.click({act:'undo'});assert.equal(b.run('JSON.stringify(project)'),original);
});

function selectOpening(b,index){
 const h=JSON.parse(b.run("JSON.stringify(hits.filter(a=>a.type==='opening')["+index+"])"));
 b.pointer('pointerdown',h.x+h.w/2,h.y+h.h/2);b.pointer('pointerup',h.x+h.w/2,h.y+h.h/2);
 assert.equal(b.run('BoardOpenings.current()?.id'),h.id);
 return h.id;
}
function fittedRack(){
 const b=manualFurniture(rack);
 b.click({tool:'board-back'});b.choose('ok');
 selectOpening(b,0);b.click({tool:'board-field-front'});b.drawerClick({frontFit:'inset'});b.drawerClick({frontApply:''});
 selectOpening(b,1);b.click({tool:'board-field-drawers'});b.drawerClick({fit:'inset'});b.drawerClick({drawerApply:''});
 return b;
}
test('UI-13 · półka na granicy wpuszczanego frontu lub szuflad jest zlicowana, półka za frontem pozostaje cofnięta',()=>{
 const b=boot();b.click({act:'new'});b.choose('cabinet');b.drawerClick({cabApply:'1'});b.click({tool:'shelf'});
 const result=()=>JSON.parse(b.run("JSON.stringify(CabinetUI.resolveConstruction(C(),18).interior.map(p=>[p.y,p.d]))"));
 b.click({tool:'front'});b.drawerClick({frontFit:'inset'});b.drawerClick({frontApply:''});
 assert.deepEqual(result(),[[0,505]]);
 assert.equal(b.run("parts().find(p=>p.name.includes('Półka')).h"),505);
 b.click({act:'undo'});assert.deepEqual(result(),[[20,485]]);
 b.click({tool:'drawers'});b.drawerClick({fit:'inset'});b.drawerClick({drawerApply:''});
 assert.deepEqual(result(),[[0,505]]);
 b.click({act:'undo'});b.run("C().tree.front='Wpuszczany';C().tree.shelfConfig.front=0");
 assert.deepEqual(result(),[[20,485]]);
 b.run("C().tree.shelfConfig.front=32");assert.deepEqual(result(),[[32,473]]);
});
test('UI-13 · tylko bezpośrednia krawędź przy froncie, również po zagnieżdżeniu podziału',()=>{
 const b=boot();
 b.run("C().tree=split('y',split('y',leaf(),leaf()),split('x',leaf(),leaf()));C().tree.a.a.front='Wpuszczany'");
 const ys=()=>JSON.parse(b.run("JSON.stringify(CabinetUI.resolveConstruction(C(),18).interior.map(p=>p.y))"));
 assert.deepEqual(ys(),[20,0,20]);
 b.run("C().tree.b.a.kind='drawers';C().tree.b.a.drawerConfig={fit:'inset',rows:[{}]}");
 assert.deepEqual(ys(),[0,0,0]);
 b.run("C().tree.b.a.drawerConfig.fit='internal';C().tree.b.front='Wpuszczany'");
 assert.deepEqual(ys(),[0,0,20]);
});
test('UI-13 · pola regału z przykładu wykrywane w 2D mimo pleców, bez zaznaczania ich jako płyty',()=>{
 const b=boot();b.click({act:'new'});b.choose('boardDemo');
 assert.deepEqual(JSON.parse(b.run('JSON.stringify(BoardOpenings.detect(C()).map(a=>[a.x,a.z,a.w,a.h,a.depth]))')),
  [[18,549,423,513,347],[459,549,423,513,347],[18,283.5,864,247.5,347],[18,18,864,247.5,347]]);
 const before=b.run('JSON.stringify(project)');
 selectOpening(b,1);
 assert.match(b.node('#tools').innerHTML,/board-field-drawers/);
 b.click({tool:'board-field-front'});b.drawerClick({frontFit:'inset'});b.drawerClick({frontCancel:''});
 assert.equal(b.run('JSON.stringify(project)'),before);
 b.click({tool:'board-field-drawers'});b.drawerClick({drawerCancel:''});
 assert.equal(b.run('JSON.stringify(project)'),before);
 b.click({tool:'board-field-panels'});b.click({tool:'board-view-top'});
 assert.equal(b.run("hits.filter(h=>h.type==='opening').length"),0);
});
test('UI-13 · oba edytory mebla własnego, wymiary, okucia, CSV, WebGL i Canvas korzystają z tych samych pól',()=>{
 const b=fittedRack();assert.equal(b.run('C().fittings.length'),2);
 assert.equal(b.run("C().fittings[0].frontConfig.fit"),'inset');
 assert.equal(b.run("C().fittings[1].drawerConfig.fit"),'inset');
 assert.equal(b.run('frontGroups(C())[0].l.panels[0].w'),558);
 assert.equal(b.run('frontGroups(C())[0].l.panels[0].h'),327);
 const d=b.run('C().fittings[1].drawerConfig.rows.length');
 assert.equal(b.run('parts().length'),7+3*d);assert.ok(b.run('hardware().length')>2);
 assert.match(b.run('partsCSV()'),/Front szuflady/);
 assert.equal(b.run("parts().filter(p=>p.name.includes('Front szuflady')).every(p=>p.w===558)"),true);
 const json=b.run('JSON.stringify(project)');
 for(const view of ['iso','plan']){
   b.click({view});
   assert.equal(b.run('resolveViewport().groups[0].items[0].faces.length'),1);
   assert.equal(b.run('resolveViewport().groups[0].items[0].drawers.size'),1);
   assert.equal(b.run('JSON.stringify(project)'),json);
 }
 const restored=boot(b.storage);assert.equal(restored.run('JSON.stringify(project)'),json);
 assert.equal(restored.run('validProject(project)'),true);
 assert.equal(restored.run('BoardOpenings.current().z'),18);
 restored.click({tool:'board-field-drawers'});assert.equal(restored.node('#modalTitle').textContent,'Edytuj szuflady');
});
test('UI-13 · przesunięcie półki przelicza front i szuflady, utrata pola jest blokowana, cofnięcie przywraca wymiary',()=>{
 const b=fittedRack(),before=b.run('JSON.stringify(project)');
 pickBoard(b,4);
 b.run("BoardUI.change('z',301)");
 assert.equal(b.run('frontGroups(C())[0].l.panels[0].h'),377);
 assert.equal(b.run('drawerContext(C(),C().fittings[1].id).h'),283);
 assert.equal(b.run('validProject(project)'),true);
 const updated=b.run('JSON.stringify(project)');
 b.click({tool:'board-delete'});assert.equal(b.run('JSON.stringify(project)'),updated);
 b.run("BoardUI.change('z',690)");assert.equal(b.run('JSON.stringify(project)'),updated);
 b.click({act:'undo'});assert.equal(b.run('JSON.stringify(project)'),before);
 pickBoard(b,null);enterSize(b,'w',680);
 assert.equal(b.run('frontGroups(C())[0].l.panels[0].w'),638);
 assert.equal(b.run('drawerGeometry(C(),C().fittings[1]).width'),638);
});
test('UI-13 · front nad szufladami korzysta z szuflad wewnętrznych, edycja i usuwanie pozostają w jednym polu',()=>{
 const b=fittedRack();selectOpening(b,1);b.click({tool:'board-field-front'});b.drawerClick({frontApply:''});
 assert.equal(b.run('getNode(selected).drawerConfig.fit'),'internal');
 assert.equal(b.run('frontGroups(C()).length'),2);
 b.click({tool:'board-field-front'});b.drawerClick({frontRemove:''});
 assert.equal(b.run('getNode(selected).kind'),'drawers');
 b.click({tool:'board-field-remove-drawers'});b.choose('ok');
 assert.equal(b.run('C().fittings.length'),1);assert.equal(b.run('BoardOpenings.current().z'),18);
 b.click({act:'undo'});assert.equal(b.run('C().fittings.length'),2);
});
test('UI-13 · import odrzuca utracone, powtórzone, niespójne lub niepoprawne wyposażenie',()=>{
 const b=fittedRack();
 for(const bad of ["c.panels.pop();c.panels.pop()", "n.id='field:bad'",'c.fittings.push(n)','n.frontConfig.rows=[]',
   'n.frontConfig.rows=[null]','n.w=500',"n.kind='drawers'",'delete c.panels','c.fittings=null']){
  assert.equal(b.run("(()=>{const p=clone(project),c=p.furniture[0].cabinets[0],n=c.fittings[0];"+bad+";return validProject(p)})()"),false,bad);
 }
});
test('UI-14 · strzałki obu wymiarów formatki zachowują drugą powierzchnię, grubość oraz jeden wpis historii',()=>{
 for(const thickness of ['x','y','z']){
 const b=manualFurniture();b.click({tool:'board-free'});
 b.choose('ok',manualFields({name:'Test',axis:thickness,w:250,h:90,d:200,x:100,y:100,z:100}));
 b.click({view:'iso'});
 for(const [axis,key] of [['x','w'],['y','d'],['z','h']])for(const sign of [-1,1]){
  const old=b.run('JSON.stringify(project)'),hist=b.run('undoStack.length'),value=b.run('BoardUI.current().'+key);
  if(axis===thickness){
   b.run("BoardUI.start(selected,{axis:'"+axis+"',sign:"+sign+"})");
   assert.equal(b.run('drag==null'),true);
   const title=b.node('#modalTitle').textContent;
   b.run("BoardUI.exact('"+axis+"',"+sign+")");
   assert.equal(b.node('#modalTitle').textContent,title);
   assert.equal(b.run('JSON.stringify(project)'),old);
   assert.equal(b.run('undoStack.length'),hist);
   continue;
  }
  b.run("BoardUI.start(selected,{axis:'"+axis+"',sign:"+sign+"});BoardUI.movement(drag,{"+axis+":"+sign*20+"});stopDrag()");
  assert.equal(b.run('BoardUI.current().'+key),value+20);
  assert.equal(b.run('BoardUI.current().'+axis),sign===1?100:80);
  assert.equal(b.run('undoStack.length'),hist+1);
  b.click({act:'undo'});assert.equal(b.run('JSON.stringify(project)'),old);
 }
 }
});
test('UI-13 · podział w konkretnym prawym polu zostawia sąsiednie pole i jego front bez zmian',()=>{
 const b=boot();b.click({act:'new'});b.choose('boardDemo');
 const left=selectOpening(b,0);
 b.click({tool:'board-field-front'});b.drawerClick({frontApply:''});
 selectOpening(b,1);assert.equal(b.node('#sizeW').hidden,true);
 const original=b.run('JSON.stringify(project)');
 for(const k of ['shelf','divider']){
  b.click({tool:'board-field-'+k});
  assert.equal(b.run('BoardOpenings.detect(C()).length'),5);
  assert.equal(b.run('BoardUI.current().x>=459&&BoardUI.current().z>=549&&BoardUI.current().d===347'),true);
  assert.equal(b.run('frontGroups(C())[0].n.id'),left);
  assert.equal(b.run('validProject(project)'),true);
  b.click({act:'undo'});assert.equal(b.run('JSON.stringify(project)'),original);
 }
});
test('UI-13 · import zwykłego JSON mebla własnego odtwarza widoczne fronty i szuflady, błędny import zachowuje pracę',async()=>{
 const b=boot(),file=fittedRack().run('JSON.stringify(project)');
 const open=text=>b.node('#file').onchange({target:{files:[{text:async()=>text}]}});
 await open(file);
 assert.equal(b.run('JSON.stringify(project)'),file);
 assert.equal(b.run('resolveViewport().groups[0].items[0].faces.length'),1);
 assert.equal(b.run('resolveViewport().groups[0].items[0].drawers.size'),1);
 const broken=JSON.parse(file);broken.furniture[0].cabinets[0].fittings[0].id='field:missing';
 await open(JSON.stringify(broken));assert.equal(b.run('JSON.stringify(project)'),file);
});
test('UI-14 · nowe płyty, plecy oraz podziały mają po cztery obrzeża, istniejące zachowują ustawienia',()=>{
 const b=boot();b.click({act:'new'});b.choose('boardDemo');
 assert.ok(b.run('C().panels.every(p=>p.edges.join()==="true,true,true,true")'));
 assert.ok(b.run('parts().every(p=>p.band===2*(p.w+p.h))'));
 pickBoard(b,5);
 assert.equal(b.node('#panelTitle').textContent,'Formatka');
 assert.match(b.node('#tools').innerHTML,/Oklejone 4\/4/);
 b.click({tool:'board-band-all'});
 assert.equal(b.run('parts()[5].band'),0);
 assert.match(b.node('#tools').innerHTML,/Oklej wszystkie/);
 b.click({tool:'board-edge-0'});b.click({tool:'board-grain'});
 const settings=b.run('JSON.stringify([C().panels[5].edges,C().panels[5].grain])');
 assert.equal(settings,'[[true,false,false,false],"B"]');
 const restored=boot(b.storage);
 assert.equal(restored.run('JSON.stringify([C().panels[5].edges,C().panels[5].grain])'),settings);
 pickBoard(restored,5);restored.click({tool:'board-band-all'});
 assert.equal(restored.run('BoardUI.current().edges.every(Boolean)'),true);
 restored.click({act:'undo'});
 assert.equal(restored.run('JSON.stringify([C().panels[5].edges,C().panels[5].grain])'),settings);
 selectOpening(restored,0);restored.click({tool:'board-field-divider'});
 assert.equal(restored.run('C().panels.at(-1).edges.every(Boolean)'),true);
 assert.equal(restored.run('JSON.stringify([C().panels[5].edges,C().panels[5].grain])'),settings);
});
test('UI-14 · krawędź wskazana na rysunku odpowiada fizycznej stronie, długości, 3D i montażowi',()=>{
 for(const [kind,ids,lengths,positions,labels] of [
  ['left',[4,5,2,3],[720,720,510,510],['left','right','top','bottom'],['Przód','Tył','Góra','Dół']],
  ['face',[2,3,1,0],[600,600,720,720],['top','bottom','left','right'],['Góra','Dół','Lewa','Prawa']],
  ['shelf',[4,5,1,0],[600,600,510,510],['top','bottom','left','right'],['Przód','Tył','Lewa','Prawa']]
 ]){
  const b=manualFurniture([kind]),all=lengths.reduce((x,y)=>x+y);
  for(const view of ['iso','plan']){
   b.click({view});
   for(const [i,face] of ids.entries()){
    const key='board-edge-'+i;
    assert.ok(b.node('#tools').innerHTML.includes('cut-edge '+positions[i]+'" data-tool="'+key+'" aria-pressed="true" aria-label="'+labels[i]+' · '+lengths[i]+' mm"'));
    const snapshot=b.run('JSON.stringify(project)');
    b.click({tool:key});
    assert.equal(b.run('parts()[0].band'),all-lengths[i]);
    assert.equal(b.run('resolveViewport().groups[0].items[0].boards[0].raw.join()'),String(face));
    assert.equal(b.run('CabinetUI.visibleRaw(BoardUI.geometry(C()).shell[0],C()).join()'),String(face));
    assert.ok(b.run('BoardUI.assembly(C())').includes('>'+labels.filter((_,j)=>i!==j).join(', ')+'</td>'));
    assert.equal(b.run('validProject(project)'),true);
    b.click({act:'undo'});assert.equal(b.run('JSON.stringify(project)'),snapshot);
   }
  }
 }
});
test('UI-14 · słoje obracają się w panelu, geometrii i formatkach bez zamiany obrzeży i wymiarów',()=>{
 for(const kind of ['left','face','shelf']){
  const b=manualFurniture([kind]);b.click({tool:'board-edge-0'});
  const before=b.run('JSON.stringify(project)'),vertical=kind==='left';
  assert.equal(b.run('BoardUI.finish(BoardUI.current()).vertical'),vertical);
  b.click({tool:'board-grain'});
  const expected=JSON.parse(before);expected.furniture[0].cabinets[0].panels[0].grain='B';
  assert.equal(b.run('JSON.stringify(project)'),JSON.stringify(expected));
  assert.equal(b.run('resolveViewport().groups[0].items[0].boards[0].vertical'),!vertical);
  assert.equal(b.run('parts()[0].grain'),'B');
  assert.match(b.node('#tools').innerHTML,vertical?/teraz poziomo/:/teraz pionowo/);
  b.click({act:'undo'});assert.equal(b.run('JSON.stringify(project)'),before);
  b.click({act:'redo'});assert.equal(b.run('JSON.stringify(project)'),JSON.stringify(expected));
 }
});
test('UI-14 · cztery uchwyty w 3D po zmianie orientacji zaznaczonej płyty',()=>{
 const b=boot();b.click({act:'new'});b.choose('boardDemo');b.click({view:'iso'});
 const grips=[],root=b.node('#boardArrows');
 root.replaceChildren=()=>{grips.length=0};
 root.append=el=>grips.push(el);
 b.run('document.createElement=()=>({dataset:{},style:{setProperty(){}},classList:{toggle(){}},setAttribute(){}})');
 for(const [index,thickness,visible] of [[5,'z','xxyy'],[1,'x','yyzz'],[0,'y','xxzz'],[7,'x','yyzz']]){
   pickBoard(b,index);
   b.run('BoardArrows.paint(([x,y,z])=>[x-y*.4,z+y*.3,1])');
   assert.equal(b.run('BoardUI.current().axis'),thickness);
   assert.equal(grips.length,4);
   assert.equal(grips.filter(el=>!el.hidden).map(el=>el.dataset.axis).join(''),visible);
   assert.equal(grips.map(el=>el.dataset.sign).join(),'-1,1,-1,1');
 }
});

test('UI-15 · dodanie korpusu bez ściany w 2D i 3D nie zmienia sąsiada',()=>{
 for(const view of ['plan','iso']){
  const b=boot();b.click({level:'room'});b.click({view});
  const old=b.run('JSON.stringify(project.furniture[0])');
  b.click({tool:'kitchenFurniture'});
  assert.equal(b.node('#modalTitle').textContent,'Dodaj korpus');
  b.drawerClick({cabApply:'1'});
  assert.equal(b.run('level'), 'room');assert.equal(b.run('view'),view);
  assert.equal(b.run('project.furniture.length'),2);
  assert.equal(b.run('roomSide'),null);
  assert.equal(b.run('roomConflict(F(),furnitureLayout(F()),C().id)'),false);
  assert.match(b.node('#properties').innerHTML,/data-tool="rotate"/);
  b.click({tool:'rotate'});assert.equal(b.run('F().rotation'),90);
  b.click({tool:'copy'});assert.equal(b.run('project.furniture.length'),3);
  assert.equal(b.run('roomConflict(F(),furnitureLayout(F()),C().id)'),false);
  b.click({tool:'delete'});assert.equal(b.run('project.furniture.length'),2);
  assert.equal(b.run('JSON.stringify(project.furniture[0])'),old);
  assert.ok(b.run('validProject(project)'));
 }
});
test('UI-15 · puste pomieszczenie, dodatek i blokada braku miejsca',()=>{
 const b=boot();b.click({level:'room'});b.run('project.furniture=[];render()');
 b.click({tool:'kitchenFurniture'});b.drawerClick({cabKey:'location',cabValue:'wall'});b.drawerClick({cabApply:'1'});
 assert.equal(b.run('furnitureLayout(F()).items[0].row'),'upper');
 b.click({tool:'addExtra'});b.choose('dishwasher');
 assert.equal(b.run('selectedExtra().type'),'dishwasher');assert.ok(b.run('validProject(project)'));
 b.run('project.furniture=[];project.room.w=project.room.h=200;render()');
 b.click({tool:'kitchenFurniture'});b.drawerClick({cabApply:'1'});
 assert.equal(b.run('project.furniture.length'),0);
});
test('UI-15 · obrót, kopia i usuwanie jednej szafki zachowują położenie sąsiada',()=>{
 const b=boot();kitchen(b);addRow(b);b.click({level:'room'});
 const orig=b.run('JSON.stringify(project)'),first=b.run('F().cabinets[0].id');
 b.run('ci=1;render()');
 const find=()=>b.run('project.furniture.flatMap(f=>furnitureLayout(f).items.filter(a=>a.id==='+JSON.stringify(first)+').map(a=>roomBox(f,a))).join()');
 const box=find();
 assert.match(b.node('#properties').innerHTML,/rotateUnit/);
 for(const key of ['rotateUnit','copy','delete']){
  b.click({tool:key});assert.equal(find(),box);
  assert.equal(b.run('activeCabs().length'),key==='copy'?3:key==='delete'?1:2);
  if(key==='rotateUnit')assert.equal(b.run('F().rotation'),90);
  assert.ok(b.run('validProject(project)'));
  b.click({act:'undo'});assert.equal(b.run('JSON.stringify(project)'),orig);
 }
});
test('UI-15 · rzut promienia 3D na płaszczyznę chwytu w obu kierunkach widoku',()=>{
 const c=vm.createContext({});vm.runInContext(fs.readFileSync(path.join(__dirname,'../app/three.min.js'),'utf8'),c);
 const T=c.ThreeView,v=(...a)=>new T.Vector3(...a),delta=boot().run('roomDragDelta');
 for(const sign of [-1,1]){
  const point=v(100,820,-sign*500),origin=v(2000,3100,3800);
  const direction=point.clone().add(v(260,0,sign*120)).sub(origin).normalize();
  assert.equal(delta(point,v(0,1,0),{origin,direction},sign).join(),'260,-120');
  assert.equal(delta(point,v(0,1,0),{origin,direction:v(1,0,0)},sign),null);
 }
});
test('UI-15 · ruch 3D na dwóch osiach, chwyt blatu, cofnięcie i anulowanie',()=>{
 const b=boot();kitchen(b);addRow(b);b.click({level:'room'});b.click({view:'iso'});
 const orig=b.run('JSON.stringify(project)');
 b.run('let a15=furnitureLayout(F()).items[1],b15=roomBox(F(),a15),item15=roomItemAt(F(),null,b15[0]+300,b15[1]+50,a15.top+38)');
 assert.equal(b.run('item15.id===a15.id'),true);
 b.run('let d15=startRoomDrag(fi,item15);moveInRoom(d15,[240,360]);endRoomDrag(d15)');
 assert.equal(b.run('roomBox(F(),furnitureLayout(F()).items[1]).map((v,i)=>v-b15[i]).join()'),'240,360,240,360');
 b.click({act:'undo'});assert.equal(b.run('JSON.stringify(project)'),orig);
 b.run('d15=startRoomDrag(fi,furnitureLayout(F()).items[0]);moveInRoom(d15,[-100,580]);endRoomDrag(d15,true)');
 assert.equal(b.run('JSON.stringify(project)'),orig);
});
test('UI-15 · uproszczone 3D przesuwa myszą mebel własny i zwykły',()=>{
 for(const b of [boot(),manualFurniture(rack)]){
  b.click({level:'room'});b.click({view:'iso'});
  const pt=b.run("(()=>{for(const h of hits.slice().reverse()){if(h.type!=='iso')continue;const x=h.polygon.reduce((s,p)=>s+p[0],0)/h.polygon.length,y=h.polygon.reduce((s,p)=>s+p[1],0)/h.polygon.length;if(hit({x,y}))return {x,y,s:h.s}}})()");
  assert.ok(pt);
  const before=b.run('[F().x,F().y].join()');
  b.pointer('pointerdown',pt.x,pt.y);b.pointer('pointermove',pt.x+100*pt.s,pt.y+110*pt.s);b.pointer('pointerup',pt.x+100*pt.s,pt.y+110*pt.s);
  assert.equal(b.run('[F().x-100,F().y-200].join()'),before);
  b.click({act:'undo'});assert.equal(b.run('[F().x,F().y].join()'),before);
 }
});
test('UI-15 · dwuklik krawędzi w 2D, na modelu i w panelu zmienia obrzeże dokładnie raz',()=>{
 const b=manualFurniture(rack),h=b.run("hits.find(h=>h.id===selected&&h.type==='panel')");
 const old=b.run('parts().at(-1).band');
 b.pointer('dblclick',h.x+h.w*.4,h.y+h.h/2);
 assert.equal(b.run('parts().at(-1).band'),old-564);
 assert.equal(b.run('BoardUI.current().edges.join()'),'false,true,true,true');
 b.click({view:'iso'});
 const face=b.run("hits.find(h=>h.panelId===selected&&h.face===4)");
 assert.ok(face);b.pointer('dblclick',face.x+face.w/2,face.y+face.h/2);
 assert.equal(b.run('parts().at(-1).band'),old);
 b.run("for(const timeStamp of [50,225])BoardUI.edgeClick('edge-0',{timeStamp,detail:1,clientX:80,clientY:45})");
 assert.equal(b.run('parts().at(-1).band'),old-564);
 b.click({act:'undo'});assert.equal(b.run('parts().at(-1).band'),old);
});
test('UI-15 · obrzeże standardowego boku zmienia formatkę, stan 3D i zapis projektu',()=>{
 const b=boot();kitchen(b);b.run('enterCabinet()');
 const old=b.run('JSON.stringify(project)');
 b.run("let e15=()=>CabinetUI.resolveConstruction(C(),project.board).shell.find(p=>p.name==='Bok lewy'), part15={fi,i:ci,panelId:e15().id}");
 const before=b.run('CabinetUI.edging(e15(),C()).mm');
 assert.equal(b.run('toggleModelEdge(part15,0)'),false);
 assert.ok(b.run('toggleModelEdge(part15,4)'));
 assert.equal(b.run('CabinetUI.edging(e15(),C()).mm'),b.run(before+'-e15().h'));
 assert.ok(b.run('CabinetUI.visibleRaw(e15(),C()).includes(4)'));
 const saved=boot(b.storage);assert.equal(saved.run('C().edgeFlips[0].join()'),'shell/left,4');
 b.run('toggleModelEdge(part15,4)');assert.equal(b.run('JSON.stringify(project)'),old);
 b.click({view:'iso'});b.click({act:'bandAll'});
 b.run('toggleModelEdge(part15,4)');b.click({act:'bandAll'});
 assert.ok(b.run('C().allEdges&&!C().edgeFlips&&!CabinetUI.visibleRaw(e15(),C()).includes(4)'));
 assert.equal(b.run('C().edgeFlips=[["shell/left",9]];validProject(project)'),false);
});
test('UI-15 · dwa stuknięcia i syntetyczny dwuklik nie odwracają ponownie zmiany',()=>{
 const b=manualFurniture(rack),h=b.run("hits.find(h=>h.id===selected&&h.type==='panel')");
 const input=(type,timeStamp)=>b.node('#canvas').handlers.get(type)({pointerType:'touch',clientX:h.x+h.w*.4,clientY:h.y+h.h/2,timeStamp});
 const n=b.run('undoStack.length');
 input('click',10);input('click',120);input('dblclick',125);
 assert.equal(b.run('BoardUI.current().edges[0]'),false);
 assert.equal(b.run('undoStack.length'),n+1);
});

function openSheet(b,role){
 b.click({view:'parts'});
 const i=b.run('PanelModel.list().all.findIndex(r=>r.sheet.role==='+JSON.stringify(role)+')');
 assert.ok(i>=0,role);
 assert.ok(b.node('#doc').innerHTML.includes('data-sheet="'+i+'"'));
 b.node('#doc').onclick({target:{dataset:{sheet:String(i)}}});
 assert.equal(b.node('#modal').hidden,false);
 return i;
}
test('UI-16 · jedna formatka w rzucie, 3D i rozkroju także po schowaniu frontów',()=>{
 for(const b of [boot(),fittedRack(),auditCabinet(),kitchenKit('stack'),kitchenKit('hood','wall'),kitchenKit('cornerFold','counter'),kitchenKit('corner45','counter'),null]){
   const ui=b||boot();
   if(!b){ui.click({act:'new'});ui.choose('kitchenLDemo')}
   ui.click({level:'room'});
   const project=ui.run('JSON.stringify(project)');
   ui.run(`const describe16=p=>[p.uid,p.role,p.axis,p.thickness,p.cut,p.edges,p.material,p.grain,p.band,p.cutLength,p.placement,p.holes,p.milling];
     const sheets16=()=>resolveViewport().groups.flatMap(g=>[...g.items.flatMap(i=>i.panels),...g.shared.map(a=>a.sheet)]).filter(p=>p.cutReady);
     const list16=()=>PanelModel.list().all.map(r=>r.sheet);`);
   const expected=ui.run('JSON.stringify(list16().map(describe16).sort())');
   assert.ok(ui.run('list16().length>0&&new Set(list16().map(p=>p.uid)).size===list16().length'));
   assert.ok(ui.run(`list16().every(p=>p.cut.every(v=>v>0)&&p.thickness>0&&p.edges.length>=4&&
      Object.values(p.placement).every(Number.isFinite)&&Math.abs(p.cut[0]*p.cut[1]*p.thickness-p.w*p.h*p.d)<.01&&
      p.mounts&&p.hardware&&p.connections&&p.holes&&p.milling)`));
   for(const v of ['iso','plan']){
     ui.click({view:v});
     assert.equal(ui.run('showFronts=false;JSON.stringify(sheets16().map(describe16).sort())'),expected);
     assert.equal(ui.run('showFronts=true;JSON.stringify(sheets16().map(describe16).sort())'),expected);
   }
   assert.equal(ui.run('JSON.stringify(project)'),project);
 }
});
test('UI-16 · wspólny edytor blendy zachowuje materiał, kierunek, obrzeża, otwory i frez w V2',()=>{
 const b=boot();kitchen(b);b.click({tool:'addFiller'});
 const before=b.run('JSON.stringify(project)');
 openSheet(b,'filler');b.choose('edge-0');b.choose('grain');b.choose('cancel');
 assert.equal(b.run('JSON.stringify(project)'),before);
 openSheet(b,'filler');b.choose('edge-0');b.choose('grain');
 b.choose('bore',manualFields({face:'Y-',u:8,v:30,diameter:4,depth:21}));
 assert.match(b.node('#sheetError').textContent,/głębokość/);
 b.choose('bore',manualFields({face:'Y-',u:8,v:30,diameter:4,depth:5}));
 b.choose('pocket',manualFields({face:'Y+',u:5,v:70,width:4,height:12,depth:3}));
 b.choose('ok',manualFields({panelMaterial:'Dąb naturalny'}));
 const expression='PanelModel.list().all.find(r=>r.sheet.role==="filler").sheet';
 const p=b.run(expression);
 assert.equal(p.material,'Dąb naturalny');assert.equal(p.grain,'A');
 assert.equal(p.holes.length,1);assert.equal(p.milling.length,1);
 assert.equal(p.band,p.cut[0]+2*p.cut[1]);assert.equal(p.raw.join(),'2');
 assert.equal(b.run('validProject(project)'),true);
 assert.match(b.run('partsCSV()'),/diameter/);
 const saved=boot(b.storage);saved.click({view:'iso'});
 assert.equal(saved.run('resolveViewport().groups[0].items.find(i=>i.panel).panel.grain'),'A');
 assert.equal(saved.run('JSON.stringify('+expression+')'),JSON.stringify(p));
 b.click({act:'undo'});assert.equal(b.run('JSON.stringify(project)'),before);
 b.click({act:'redo'});assert.equal(b.run(expression+'.holes[0].depth'),5);
});
test('UI-16 · ręczne i parametryczne formatki zachowują otwory, po zmniejszeniu płyty ostrzegają',()=>{
 for(const [b,role] of [[manualFurniture(['left']),'side'],[auditCabinet(),'side']]){
   const find='parts().find(r=>r.sheet.role==="'+role+'").sheet';
   openSheet(b,role);
   b.choose('bore',manualFields({face:'X+',u:430,v:50,depth:6,diameter:8}));b.choose('ok');
   assert.equal(b.run(find+'.holes.length'),1);assert.ok(b.run('validProject(project)'));
   assert.equal(boot(b.storage).run(find+'.holes[0].diameter'),8);
   b.run('if(C().panels)C().panels[0].d=320;else C().d=320');
   assert.ok(b.run('documentProblems().some(x=>x.includes("obróbki"))'));
   assert.equal(b.run('partsCSV()'),null);
   openSheet(b,role);b.choose('remove-holes-0');b.choose('ok');
   assert.equal(b.run(find+'.holes.length'),0);
 }
});
test('UI-16 · schematy mocowań są osobne od otworów, dane importu podlegają kontroli',()=>{
 const b=auditCabinet();
 assert.ok(b.run('parts().some(r=>r.sheet.mounts.length&&r.sheet.connections.length)'));
 assert.ok(b.run('parts().every(r=>!r.sheet.holes.length)'));
 for(const o of [{holes:[{face:'Y+',u:4,v:20,diameter:0,depth:5}]},{grain:'Z'},{edges:[1,1,1,1]},
   {holes:[{face:'x',u:9,v:20,diameter:5,depth:5}]},{milling:[{u:10,v:5}]},{extra:true}]){
   assert.equal(b.run('C().panelOptions=[{key:"shell/left",...'+JSON.stringify(o)+'}];validProject(project)'),false);
 }
 assert.equal(b.run('C().panelOptions=[{key:"shell/left"},{key:"shell/left"}];validProject(project)'),false);
});
test('UI-16 · front, front szuflady i półka mają osobne ustawienia po zmianie rozmiaru i skopiowaniu',()=>{
 const b=fittedRack();
 for(const role of ['front','drawerFront','shelf']){
   const p='parts().find(p=>p.sheet.role==="'+role+'").sheet';
   const before=b.run(p+'.band');
   openSheet(b,role);b.choose('edge-1');b.choose('grain');b.choose('ok',manualFields({panelMaterial:'Grafit'}));
   assert.ok(b.run(p+'.band')<before);
   assert.equal(b.run(p+'.color'),b.run('palette.Grafit'));
   assert.equal(b.run('validProject(project)'),true);
 }
 b.click({view:'iso'});
 assert.equal(b.run('lastScene.groups[0].items[0].faces[0].l.panels[0].sheet.material'),'Grafit');
 b.click({level:'room'});b.click({tool:'copy'});
 assert.equal(b.run('PanelModel.list().all.filter(r=>r.sheet.material==="Grafit").length'),6);
 const a=auditCabinet();a.click({tool:'shelf'});
 openSheet(a,'shelf');a.choose('grain');a.choose('edge-0');a.choose('ok');
 a.run('C().w+=50;let copy16=clone(C());copy16.id=uid();renewTreeIds(copy16);F().cabinets.push(copy16);level="furniture"');
 assert.equal(a.run('parts().filter(r=>r.sheet.role==="shelf"&&r.sheet.grain==="B"&&!r.sheet.edges[0]).length'),2);
 assert.ok(a.run('parts().filter(r=>r.sheet.role==="shelf").every(r=>r.w>600)'));
});
test('UI-16 · ciągły cokół i blat występują raz, można zmieniać ich krawędzie na modelu',()=>{
 const b=boot();kitchen(b);addRow(b);
 b.run('for(const c of F().cabinets)c.cabinetConfig.support="plinth";setLayout(F(),{worktop:true,continuousPlinth:true});view="iso";render()');
 assert.equal(b.run('PanelModel.list().all.filter(r=>r.sheet.role==="plinth").length'),1);
 for(const role of ['worktop','plinth']){
   const q='resolveViewport().groups[0].shared.find(a=>a.sheet.role==="'+role+'").sheet';
   assert.equal(b.run(q+'.holes.length'),0);
   const id=b.run(q+'.uid');
   assert.ok(b.run('toggleModelEdge({fi,run:"'+role+'",panelId:'+JSON.stringify(id)+'},'+(role==='plinth'?2:4)+')'));
   assert.equal(b.run(q+'.band'),1200);
   assert.equal(b.run('sharedParts().find(r=>r.sheet.role==="'+role+'").band'),1200);
   assert.equal(b.run('validProject(project)'),true);
 }
});
test('UI-16 · wycięcia okapu i narożniki mają własny obwód i edytowalne odcinki',()=>{
 for(const b of [kitchenKit('hood','wall'),kitchenKit('cornerL','counter')]){
   const get='parts().find(r=>r.sheet.role==="bottom").sheet',p=b.run(get);
   assert.ok(p.points.length>4);
   assert.equal(p.cutLength,p.edgeDetails.reduce((n,e)=>n+e.length,0));
   openSheet(b,'bottom');b.choose('band-all');b.choose('ok');
   assert.equal(b.run(get+'.band'),p.cutLength);
   assert.ok(b.run('validProject(project)'));
 }
});

test('UI-16 · edycja z zaznaczenia i dwuklik mają jedno ustawienie obrzeża, bez zmiany sąsiada',()=>{
 const b=auditCabinet();
 b.click({view:'iso'});
 b.run('pickedPanelId=lastScene.groups[0].items[0].boards.find(p=>p.role==="side").uid;render()');
 assert.equal(b.node('#pickedPanel').hidden,false);
 b.click({act:'editPanel'});assert.match(b.node('#modalTitle').textContent,/Bok lewy/);
 b.choose('edge-0');b.choose('ok');
 assert.equal(b.run('C().edgeFlips[0].join()'),'shell/left,4');
 assert.equal(b.run('C().panelOptions'),undefined);
 assert.ok(b.run('toggleModelEdge({fi,i:ci,panelId:pickedPanelId},4)'));
 assert.equal(b.run('C().edgeFlips'),undefined);
 assert.ok(b.run('parts().filter(r=>r.sheet.role==="side").every(r=>r.sheet.edges[0])'));
});
test('UI-16 · rozkrój, montaż i plik projektu rozróżniają obrys oraz strony obróbki',()=>{
 const b=kitchenKit('hood','wall');
 const get='parts().find(r=>r.sheet.role==="bottom").sheet';
 const p=b.run(get);
 assert.equal(b.run('PanelModel.fits('+get+',{face:"Z+",u:'+p.w/2+',v:'+ (p.d-10) +',diameter:6,depth:4})'),false);
 assert.equal(b.run('PanelModel.fits('+get+',{face:"Z+",u:30,v:30,diameter:6,depth:4})'),true);
 openSheet(b,'bottom');b.choose('bore',manualFields({face:'Z+',u:30,v:30,diameter:6,depth:4}));b.choose('ok');
 b.click({view:'assembly'});
 assert.match(b.node('#doc').innerHTML,/Rysunek obróbki/);
 assert.match(b.node('#doc').innerHTML,/Otwór Ø 6/);
 assert.match(b.run('partsCSV()'),/Obrys XY/);
 assert.equal(boot(b.storage).run(get+'.holes[0].face'),'Z+');
});

function selectPart(b,id){b.node('#boardPick').onchange({target:{value:id}})}
test('UI-17 · wejście w płyty i wyjście bez zmian zachowuje szafkę, szuflady i historię',()=>{
 const b=boot();b.click({view:'iso'});
 const before=b.run('JSON.stringify(project)'),n=b.run('undoStack.length');
 assert.match(b.node('#properties').innerHTML,/Edytuj płyty/);
 b.click({act:'editBoards'});
 assert.equal(b.run('BoardMode.active()&&!BoardUI.has(C())&&BoardUI.active()'),true);
 assert.equal(b.run('BoardMode.work().panels.filter(p=>p.role==="shelf").length'),2);
 assert.equal(b.run('lastScene.groups[0].items[0].drawers.size'),1);
 assert.equal(b.node('#finishBoards').hidden,false);
 b.click({act:'finishBoards'});
 assert.equal(b.run('JSON.stringify(project)'),before);
 assert.equal(b.run('undoStack.length'),n);
 assert.equal(b.run('view'), 'iso');
});
test('UI-17 · zmiana boku w gotowej szafce trafia do rysunku i rozkroju, pozostawia sąsiada i blat',()=>{
 const b=boot();kitchen(b);addRow(b);legacySurfaces(b);
 const keep=b.run('JSON.stringify(F().cabinets[0])'),id=b.run('C().id');
 b.click({act:'editBoards'});selectPart(b,'shell/left');
 b.click({tool:'board-grain'});b.click({tool:'board-edge-0'});
 b.run("BoardUI.applySize('h',625)");
 assert.equal(b.run('BoardUI.current().h'),625);
 b.click({act:'undo'});assert.notEqual(b.run('BoardUI.current().h'),625);
 b.click({act:'redo'});
 const r=boot(b.storage);
 assert.equal(r.run('BoardMode.active()&&BoardUI.current().h'),625);
 r.click({act:'finishBoards'});assert.equal(r.run('level'),'furniture');
 assert.equal(r.run('C().id'),id);assert.equal(r.run('JSON.stringify(F().cabinets[0])'),keep);
 assert.equal(r.run('furnitureLayout(F()).worktops[0].w'),1200);
 assert.equal(r.run('parts().some(p=>p.sheet.key==="shell/left"&&p.sheet.grain==="B"&&p.sheet.h===625&&p.sheet.cut.includes(625))'),true);
 r.click({view:'iso'});
 assert.equal(r.run('lastScene.groups[0].items[1].boards.find(p=>p.key==="shell/left").h'),625);
 assert.equal(r.run('validProject(project)'),true);
});
test('UI-17 · półka zmienia pola, można dodać front oraz przesunąć, powielić i usunąć dodatkową płytę',()=>{
 const b=auditCabinet();b.click({tool:'shelf'});b.click({act:'editBoards'});
 selectPart(b,b.run('"interior/"+C().tree.id'));
 b.run("BoardUI.change('z',395)");
 assert.equal(b.run('BoardMode.fields()[1].h'),377);
 const initial=b.run('C().tree.ratio');
 b.run("BoardUI.start(selected);BoardUI.movement(drag,{z:31});BoardUI.movement(drag,{z:0});stopDrag()");
 assert.equal(b.run('C().tree.ratio'),initial);
 selectPart(b,b.run('C().tree.a.id'));
 b.click({tool:'board-field-front'});b.drawerClick({frontApply:''});
 assert.equal(b.run('frontGroups(C()).length'),1);
 b.click({tool:'board-free'});
 b.choose('ok',manualFields({name:'Moja płyta',axis:'z',material:'Biały',x:30,y:100,z:100,w:400,d:300,h:18}));
 assert.equal(b.run('C().freePanels[0].name'),'Moja płyta');
 b.run("BoardUI.change('z',125)");
 b.click({tool:'board-copy'});assert.equal(b.run('C().freePanels.length'),2);
 b.click({tool:'board-delete'});assert.equal(b.run('C().freePanels[0].z'),125);
 b.click({act:'finishBoards'});assert.equal(b.run('parts().filter(p=>p.sheet.name==="Moja płyta").length'),1);
 assert.equal(boot(b.storage).run('C().freePanels.length'),1);
 assert.equal(b.run('validProject(project)'),true);
});
test('UI-17 · usuwanie i przywracanie płyty nie usuwa wyposażenia, import sprawdza poprawki',()=>{
 const b=auditCabinet();b.click({act:'editBoards'});selectPart(b,'shell/front-rail');
 b.click({tool:'board-delete'});
 assert.equal(b.run('parts().some(p=>p.sheet.key==="shell/front-rail")'),false);
 assert.equal(b.run('validProject(project)'),true);
 assert.equal(b.run('let corrupt17=clone(project);corrupt17.furniture[0].cabinets[0].boardEdits[0].w="bad";validProject(corrupt17)'),false);
 b.click({act:'resetBoards'});b.choose('ok');
 assert.equal(b.run('parts().some(p=>p.sheet.key==="shell/front-rail")'),true);
});
test('UI-18 · Wymiaruj mierzy luz między płytami i nie modyfikuje projektu',()=>{
 const b=auditCabinet();b.click({tool:'shelf'});
 const before=b.run('JSON.stringify(project)');
 b.click({act:'measure'});
 assert.ok(b.run('Guides.gaps(lastScene.groups[0].items[0].boards,"z","x",720,600).some(g=>g.end-g.start===333)'));
 assert.ok(b.run('Guides.gaps(lastScene.groups[0].items[0].boards,"x","z",600,720).some(g=>g.end-g.start===564)'));
 b.click({act:'measure'});b.click({act:'editBoards'});selectPart(b,'shell/left');b.click({view:'iso'});
 assert.equal(b.node('#measureTool').hidden,true);
 assert.match(b.node('#plateSize').textContent,/18 mm/);
 assert.equal(b.run('JSON.stringify(project)'),before);
 const old=b.node('#plateSize').textContent;
 b.run('BoardUI.start(selected,{axis:"z",sign:1});BoardUI.movement(drag,{z:-50});draw()');
 assert.notEqual(b.node('#plateSize').textContent,old);b.run('stopDrag()');
});
test('UI-19 · podnoszenie, odległości do przeszkód i ścian, ukrywanie pomocy, zapis oraz cofnięcie',()=>{
 const b=boot();kitchen(b);addRow(b);b.click({level:'room'});b.click({act:'lift'});
 const h=b.run('hits.find(h=>h.i===1)'),x=h.x+h.w/2,y=h.y+h.h/2;
 b.pointer('pointerdown',x,y);b.pointer('pointermove',x,y-50);
 assert.ok(b.run('C().lift>0'));assert.equal(b.node('#moveGaps').hidden,false);
 assert.equal(b.run('Guides.distances(drag)[0]'),0);
 assert.equal(b.run('Guides.distances(drag)[1]'),b.run('project.room.w-F().x-1200'));
 b.pointer('pointerup',x,y-50);assert.equal(b.node('#moveGaps').hidden,true);
 const lift=b.run('C().lift');
 assert.equal(b.run('F().cabinets[0].lift'),undefined);
 assert.equal(boot(b.storage).run('C().lift'),lift);
 b.click({view:'iso'});assert.equal(b.run('lastScene.groups[0].items[1].pose.z'),100+lift);
 b.click({act:'undo'});assert.equal(b.run('C().lift'),undefined);
});
test('UI-19 · obiekt z płyt na ścianie i w 3D korzysta z tej samej wysokości i współrzędnych',()=>{
 const b=manualFurniture();b.click({tool:'board-bottom'});b.click({level:'room'});
 b.run('F().y=0;F().x=170;render()');
 b.click({act:'room-top'});assert.equal(b.run('wallEntries(roomSide).length'),1);
 assert.equal(b.run('lastScene.groups[0].items[0].boards.length'),1);
 b.run('Guides.setHeight(477)');
 const box=b.run('lastScene.groups[0].items[0].bounds.join()');
 b.click({view:'iso'});assert.equal(b.run('lastScene.groups[0].items[0].pose.z'),477);
 assert.equal(b.run('lastScene.groups[0].items[0].bounds.join()'),box);
 assert.equal(b.run('validProject(project)'),true);
});
test('UI-20 · kafelki otwierają właściwy typ, nowe szafki powstają bez blatu i bez cokołu',()=>{
 for(const [key,location] of [['cabinet','counter'],['tall','built'],['floorCab','floor'],['upperCabinet','wall'],['cornerCab','counter']]){
  const b=boot();b.click({level:'room'});b.run('project.furniture=[];render()');
  assert.match(b.node('#tools').innerHTML,new RegExp('data-tool="'+key+'"'));
  b.click({tool:key});assert.doesNotMatch(b.node('#modalBody').innerHTML,/Gdzie będzie mebel/);
  b.drawerClick({cabApply:'1'});
  assert.equal(b.run('C().cabinetConfig.location'),location);
  if(key==='cornerCab')assert.equal(b.run('CornerUI.has(C())'),true);
  assert.equal(b.run('furnitureLayout(F()).worktops.length+furnitureLayout(F()).plinths.length'),0);
  assert.equal(b.run('PanelModel.list().all.some(p=>["worktop","plinth"].includes(p.sheet.role))'),false);
 }
});
test('UI-20 · dwa korpusy, jeden niezależny blat i cokół w czterech kierunkach',()=>{
 for(const side of ['top','right','bottom','left']){
  const b=boot();b.click({level:'room'});b.run('project.furniture=[];render()');
  b.click({act:'room-'+side});
  for(let i=0;i<2;i++){b.click({tool:'cabinet'});b.drawerClick({cabApply:'1'})}
  const keep=b.run('JSON.stringify(project.furniture[0])');
  for(const type of ['worktop','plinth']){
   b.run('fi=ci=0;render()');b.click({act:'surface-multi'});
   b.run('Surfaces.toggle(0,F().cabinets[1].id)');
   b.click({act:'surface-'+type});b.choose('ok');
   assert.equal(b.run('C().panels[0].role'),type);
   assert.equal(b.run('C().w'),1200);
   assert.equal(b.run('C().h'),type==='worktop'?38:97);
   assert.equal(b.run('C().lift'),type==='worktop'?820:0);
   assert.equal(b.run('JSON.stringify(project.furniture[0])'),keep);
   assert.equal(b.run('roomConflict(F(),furnitureLayout(F()),C().id)'),false);
   assert.equal(b.run('parts().filter(p=>p.sheet.role==="'+type+'").length'),1);
   assert.equal(b.run('validProject(project)'),true);
  }
  assert.equal(boot(b.storage).run('project.furniture.length'),3);
 }
});
test('UI-20 · osobny blat ma własny wymiar, dekor, położenie i historię',()=>{
 const b=boot();b.click({level:'room'});b.run('project.furniture=[];render()');
 b.click({tool:'worktop'});b.choose('ok',manualFields({w:1800,d:900,h:38,lift:800,material:'Grafit'}));
 assert.equal(b.run('C().panels[0].material'),'Grafit');
 b.click({act:'surface-edit'});b.choose('ok',manualFields({d:925,w:1620,h:40,lift:1080,material:'Biały'}));
 assert.equal(b.run('C().panels[0].d'),925);
 assert.equal(b.run('parts()[0].t'),40);
 assert.equal(b.run('validProject(project)'),true);
 b.click({act:'undo'});assert.equal(b.run('C().d'),900);
 b.click({act:'redo'});assert.equal(b.run('C().lift'),1080);
});

test('UI-17 · podziały w trybie płyt tworzą rzeczywiste pola i pozostają w korpusie',()=>{
 const b=auditCabinet();b.click({act:'editBoards'});
 b.click({tool:'board-shelf'});assert.equal(b.run('BoardUI.current().role'),'shelf');
 b.click({tool:'board-divider'});assert.equal(b.run('BoardUI.current().role'),'divider');
 assert.equal(b.run('BoardMode.fields().length'),3);
 b.click({act:'finishBoards'});
 assert.equal(b.run('C().tree.a.axis'),'x');
 assert.equal(b.run('validProject(project)'),true);
 assert.equal(b.run('const bad17=clone(project);bad17.furniture[0].cabinets[0].boardEdits=[{key:"shell/left",h:-9999}];validProject(bad17)'),false);
});
test('UI-19 · zbliżenie do ściany i wiszącej szafki ogranicza ruch, nie psuje pozycji pozostałych',()=>{
 const b=boot();kitchen(b);addRow(b,true);
 b.run('ci=0;level="room";project.room.walls.push({x1:1600,y1:0,x2:1600,y2:2100});render()');
 b.run('let drag19=startRoomDrag(fi,furnitureLayout(F()).items[0])');
 assert.equal(b.run('Guides.distances(drag19)[1]'),100);
 b.run('Guides.elevate(drag19,1200);endRoomDrag(drag19)');
 assert.equal(b.run('C().lift'),580);
 assert.equal(b.run('furnitureLayout(F()).items[0].top'),1400);
 assert.equal(b.run('furnitureLayout(F()).items[1].z'),1400);
 assert.equal(b.run('validProject(project)'),true);
});
test('UI-20 · edycja przy ścianie zachowuje tył blatu, warstwa odsłania meble, podgląd zlewu zależy od położenia blatu',()=>{
 const b=boot();b.click({level:'room'});b.run('project.furniture=[];render()');
 b.click({act:'room-bottom'});b.click({tool:'cabinet'});b.drawerClick({cabKey:'purpose',cabValue:'sink'});b.drawerClick({cabApply:'1'});
 b.click({act:'surface-worktop'});b.choose('ok');
 b.click({act:'surface-edit'});b.choose('ok',manualFields({d:905}));
 assert.equal(b.run('F().y+C().d'),b.run('project.room.h'));
 assert.equal(b.run('C().d'),905);
 b.click({view:'iso'});assert.equal(b.run('lastScene.groups[1].items[0].fixtures.length'),3);
 b.run('Guides.setHeight(950)');assert.equal(b.run('lastScene.groups[1].items[0].fixtures'),undefined);
 b.click({view:'plan'});b.click({act:'room-topview'});
 assert.match(b.node('#properties').innerHTML,/layer-surfaces/);
 b.click({act:'layer-lower'});assert.equal(b.run('hits.length'),1);assert.equal(b.run('fi'),0);
 b.click({act:'layer-surfaces'});assert.equal(b.run('hits.length'),1);assert.equal(b.run('fi'),1);
 assert.equal(b.run('validProject(project)'),true);
});
test('UI-20 · wspólny element wymaga sąsiedztwa, a standardowe głębokości zachowują własną grubość',()=>{
 const b=boot();kitchen(b);addRow(b);
 b.run('F().cabinets[1].wallX=700;render()');b.click({act:'surface-multi'});
 b.run('Surfaces.toggle(fi,F().cabinets[0].id)');
 for(const k of ['worktop','plinth'])assert.ok(b.run('Surfaces.plan("'+k+'").error'));
 b.click({act:'surface-cancel'});b.click({level:'room'});b.click({tool:'worktop'});
 for(const n of [600,900,1200])assert.match(b.node('#modalBody').innerHTML,new RegExp('depth-'+n));
 b.choose('cancel');assert.equal(b.run('project.furniture.length'),1);
});

function sceneHarness(b){
  // Use the application's Three.js meshes, matrices and raycaster in Node.
  // Only the GPU, controls and texture canvas are replaced.
  const orbit=b.node('#orbit'),events={};
  orbit.addEventListener=(name,fn,capture)=>(events[name]??=[])[capture?0:1]=fn;
  b.run(fs.readFileSync(path.join(__dirname,'../app/three.min.js'),'utf8'));
  b.run(`
    globalThis.WebGL2RenderingContext=class {};
    globalThis.console={warn:(msg,e)=>{throw e}};
    document.createElement=()=>({getContext:()=>new Proxy({createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]??(()=>{})})});
    const T3=ThreeView;
    ThreeView={...T3,WebGLRenderer:class {
      setSize(){}setPixelRatio(){}
      render(s,c){
        s.updateMatrixWorld(true);c.updateMatrixWorld(true);
        globalThis.camera3=c;globalThis.parts3=[];
        s.traverse(m=>{if(m.isMesh&&m.userData.part)parts3.push(m)});
      }
    },OrbitControls:class {
      constructor(c){this.c=c;this.target=new T3.Vector3()}
      addEventListener(){} getDistance(){return this.c.position.distanceTo(this.target)}
      update(){this.c.lookAt(this.target)}
    }};
    globalThis.center3=m=>{const p=m.getWorldPosition(new T3.Vector3()).project(camera3);return [(p.x+1)*W/2,(1-p.y)*H/2]};
    view='iso';render();
  `);
  return (pt,type='pointerdown',extra={})=>{
    const e={isPrimary:true,button:0,pointerId:1,clientX:pt[0],clientY:pt[1],stopImmediatePropagation(){this.done=true},...extra};
    for(const cb of events[type]||[])if(cb&&!e.done)cb(e);
  };
}

test('UI-21 · ukryta płyta przepuszcza wskazanie w rzucie i w scenie Three.js',()=>{
 const b=manualFurniture(rack);
 b.click({tool:'board-view-top'});pickBoard(b,3);
 const before=b.run('JSON.stringify(project)'),history=b.run('undoStack.length');
 const pt=b.run("globalThis.plate21=selected;[transform.x+250*transform.s,transform.y+250*transform.s]");
 assert.equal(b.node('#hideItem').hidden,false);
 b.click({act:'view-hide'});
 assert.equal(b.run("hits.some(q=>q.id===plate21)"),false);
 b.pointer('pointerdown',...pt);b.pointer('pointerup',...pt);
 assert.equal(b.run("BoardUI.current().name"),'Półka');
 const pick=sceneHarness(b);
 assert.equal(b.run("parts3.find(m=>m.userData.part.id===plate21).material.depthWrite"),false);
 b.click({act:'view-restore'});
 assert.equal(b.run("parts3.find(m=>m.userData.part.id===plate21).material.opacity"),1);
 const pos=b.run("center3(parts3.find(m=>m.userData.part.id===plate21))");
 pick(pos);pick(pos,'pointerup');
 assert.equal(b.run("selected===plate21"),true);
 b.click({act:'view-hide'});
 assert.equal(b.run("parts3.find(m=>m.userData.part.id===plate21).material.opacity<.25"),true);
 assert.equal(b.run("JSON.stringify(project)"),before);
 assert.equal(b.run("undoStack.length"),history);
 assert.equal(boot(b.storage).run("ViewTools.panel(selectedPanel(lastScene))"),false);
});

test('UI-21 · rzut pomieszczenia odsłania niższą szafkę i zachowuje obie w modelu',()=>{
 const b=boot();kitchen(b);addRow(b,true);
 b.run('ci=1;level="room";render()');
 const before=b.run('JSON.stringify(project)');
 assert.equal(b.run("hits.filter(q=>q.type==='module').length"),2);
 b.click({act:'view-hide'});
 assert.equal(b.run("hits.filter(q=>q.type==='module').length"),1);
 assert.equal(b.run("hits.some(q=>q.id===C().id)"),false);
 assert.equal(b.run("lastScene.groups[0].items.length"),2);
 b.click({act:'view-hide'});
 assert.equal(b.run("hits.filter(q=>q.type==='module').length"),2);
 assert.equal(b.run('JSON.stringify(project)'),before);
});

test('UI-21 · pomiar z dwóch punktów i przeciągnięcie, mm niezależne od zoomu i osobne rzuty',()=>{
 const b=manualFurniture(rack),before=b.run('JSON.stringify(project)');
 const at=(u,v)=>b.run('[transform.x+'+u+'*transform.s,transform.y+'+v+'*transform.s]');
 const click=(u,v)=>{for(const t of ['pointerdown','pointerup'])b.pointer(t,...at(u,v))};
 b.click({act:'view-ruler'});click(90,110);click(390,510);
 const dist=()=>b.run("ViewTools.lines().map(([a,b])=>Math.round(Math.hypot(a[0]-b[0],a[1]-b[1]))).join()");
 assert.equal(dist(),'500');
 b.run('zoom=1.2;pan.x=44;draw()');
 b.pointer('pointerdown',...at(2,90));b.pointer('pointermove',...at(598,90));b.pointer('pointerup',...at(598,90));
 assert.equal(dist(),'500,600');
 b.click({tool:'board-view-top'});assert.equal(dist(),'');
 b.click({act:'view-ruler'});click(100,50);click(100,450);
 assert.equal(dist(),'400');b.click({act:'view-clear'});assert.equal(dist(),'');
 b.click({tool:'board-view-front'});assert.equal(dist(),'500,600');
 b.click({level:'room'});b.click({act:'view-ruler'});click(0,0);click(0,1000);
 assert.equal(dist(),'1000');
 b.click({act:'room-bottom'});assert.equal(dist(),'');
 b.click({act:'view-ruler'});click(400,200);click(1000,200);
 assert.equal(dist(),'600');assert.equal(b.run('JSON.stringify(project)'),before);
});

test('UI-22 · przyciąganie 3D do boku i lica obróconego mebla, Alt i różne wysokości',()=>{
 const b=manualFurniture(rack);
 b.run(`level='room';view='iso';F().x=100;F().y=100;
 const other22=BoardUI.furniture('Drugi',450,720,510);Object.assign(other22,{x:1200,y:500,rotation:90});
 project.furniture.push(other22);render();
 globalThis.test22=(x,y,free=false)=>{
   const d=startRoomDrag(0,furnitureLayout(F()).items[0]);moveInRoom(d,[x,y],free);
   const v=[d.dx,d.dy].join();endRoomDrag(d,true);return v;
 };`);
 assert.equal(b.run('test22(480,390)'),'500,400');
 assert.equal(b.run('test22(480,390,true)'),'480,390');
 assert.equal(b.run('test22(480,1000)'),'480,1000');
 assert.equal(b.run('test22(1200,400,true)'),'500,400');
 assert.equal(b.run('project.furniture[1].cabinets[0].lift=800;test22(480,390)'),'480,390');
});

test('UI-22 · cokół zatrzymuje się na nogach na czterech ścianach, przy dodaniu, ruchu i zmianie grubości',()=>{
 for(const [side,x,y] of [['top',0,-1],['bottom',0,1],['left',-1,0],['right',1,0]]){
   const b=boot();b.click({level:'room'});b.run('project.furniture=[];render()');
   b.click({act:'room-'+side});b.click({tool:'cabinet'});b.drawerClick({cabApply:'1'});
   b.click({act:'surface-plinth'});b.choose('ok',manualFields({inset:50}));
   assert.equal(b.run('project.furniture.length'),1);
   b.click({act:'surface-plinth'});b.choose('ok');
   assert.equal(b.run('project.furniture.length'),2);
   b.click({view:'iso'});
   b.run('globalThis.drag22=startRoomDrag(fi,furnitureLayout(F()).items[0]);moveInRoom(drag22,['+x*200+','+y*200+'])');
   assert.equal(b.run('Math.hypot(drag22.dx,drag22.dy)'),4);
   assert.equal(b.run('drag22.blocked&&drag22.legStop'),true);
   assert.equal(b.run('roomConflict(F(),furnitureLayout(F()),C().id)'),false);
   b.run('endRoomDrag(drag22,true)');
   b.click({act:'surface-edit'});b.choose('ok',manualFields({d:40}));
   assert.equal(b.run('C().d'),18);
   assert.equal(b.run('validProject(project)'),true);
   b.run('drag22=startRoomDrag(0,furnitureLayout(project.furniture[0]).items[0]);moveInRoom(drag22,['+(-x*120)+','+(-y*120)+'])');
   assert.equal(b.run('Math.hypot(drag22.dx,drag22.dy)'),4);
   assert.equal(b.run('drag22.legStop'),true);
   b.run('endRoomDrag(drag22,true);project.furniture[1].x+='+x*25+';project.furniture[1].y+='+y*25+';project.furniture[0].cabinets[0].lift=300');
   b.run('drag22=startRoomDrag(0,furnitureLayout(project.furniture[0]).items[0]);Guides.elevate(drag22,-300)');
   assert.equal(b.run('drag22.legStop'),true);
   assert.equal(b.run('project.furniture[0].cabinets[0].lift'),97);
 }
});

test('UI-23 · niezależne wymiary zabudowy i lica AGD, ruch, cofanie, JSON i rozkrój',()=>{
 const b=kitchenKit('microwave','wall');b.click({level:'cabinet'});
 const count=b.run('parts().length');
 b.click({act:'device-builtin-microwave'});
 b.choose('ok',manualFields({w:480,h:300,d:210,faceW:590,faceH:355,faceD:25,x:60,y:8,z:120}));
 assert.equal(b.run(`globalThis.micro=()=>lastScene.groups[0].items[0].boards.find(p=>p.device);
   [micro().w,micro().h,micro().d,micro().fascia.w,micro().fascia.h,micro().fascia.d,micro().fascia.x].join()`),'480,300,210,590,355,25,5');
 const [x,y,s]=b.run("const box23=hits.find(q=>q.type==='device');[box23.x+box23.w/2,box23.y+box23.h/2,transform.s]");
 b.pointer('pointerdown',x,y);b.pointer('pointermove',x+20*s,y-120*s);b.pointer('pointerup',x+20*s,y-120*s);
 assert.equal(b.run('[micro().x,micro().z,micro().fascia.x,micro().fascia.z].join()'),'80,240,25,212.5');
 assert.equal(b.run('parts().length'),count);
 b.click({act:'undo'});assert.equal(b.run('micro().z'),120);
 b.click({act:'redo'});assert.equal(b.run('micro().z'),240);
 const again=boot(b.storage);assert.equal(again.run('C().appliances[0].z'),240);
 assert.equal(again.run('validProject(project)'),true);
 assert.equal(again.run('C().appliances[0].faceH=-1;validProject(project)'),false);
 b.click({act:'device-builtin-microwave'});b.choose('remove');
 assert.equal(b.run('C().appliances'),undefined);assert.equal(b.run('micro().h'),350);
});

test('UI-23 · własny mebel, sprzęt w rzucie górnym i bocznym, kontakt z półką i usuwanie',()=>{
 const b=manualFurniture(rack);b.click({act:'device-new'});
 b.choose('ok',manualFields({type:'oven',w:490,h:160,d:250,x:55,z:385,y:0,faceW:580,faceH:220,faceD:25}));
 const move=(dx,dy)=>{
   const [x,y,s]=b.run("(()=>{const q=hits.find(q=>q.type==='device');return [q.x+q.w/2,q.y+q.h/2,transform.s]})()");
   b.pointer('pointerdown',x,y);b.pointer('pointermove',x+dx*s,y+dy*s);b.pointer('pointerup',x+dx*s,y+dy*s);
 };
 move(0,300);assert.equal(b.run('C().appliances[0].z'),369);
 b.click({tool:'board-view-top'});move(0,80);assert.equal(b.run('C().appliances[0].y'),80);
 b.click({tool:'board-view-side'});move(60,-55);assert.equal(b.run('[C().appliances[0].y,C().appliances[0].z].join()'),'140,424');
 assert.equal(b.run('parts().length'),5);
 const id=b.run('C().appliances[0].id');b.click({act:'device-'+id});b.choose('remove');
 assert.equal(b.run('C().appliances'),undefined);assert.equal(b.run('validProject(project)'),true);
});

test('UI-23 · dwa odrębne urządzenia w słupku i edycja tylko jednego przy zachowaniu podpór',()=>{
 const b=kitchenKit('stack');b.click({level:'cabinet'});
 b.click({act:'device-builtin-microwave'});b.choose('ok',manualFields({h:460}));
 assert.match(b.node('#deviceError').textContent,/płyta/);
 assert.equal(b.run('C().appliances'),undefined);
 b.choose('ok',manualFields({h:330,w:500,d:430,faceH:370}));
 assert.equal(b.run("lastScene.groups[0].items[0].boards.filter(p=>p.device).map(p=>p.h).join()"),'600,330');
 const pick=sceneHarness(b);
 assert.equal(b.run("parts3.filter(m=>m.userData.part.deviceId==='builtin-microwave').length"),5);
 const pt=b.run("center3(parts3.find(m=>m.userData.part.deviceId==='builtin-microwave'))");
 pick(pt);pick(pt,'pointerup');
 assert.equal(b.run('ApplianceUI.active()'),'builtin-microwave');
 b.click({act:'view-hide'});
 assert.equal(b.run("parts3.filter(m=>m.userData.part.deviceId==='builtin-microwave').every(m=>m.material.transparent)"),true);
});

test('UI-24 · raycasting, pojedyncza szuflada, animacja Three.js i sterowanie wszystkimi',()=>{
 for(const b of [boot(),fittedRack()]){
   const pick=sceneHarness(b),before=b.run('JSON.stringify(project)');
   b.run(`globalThis.requestAnimationFrame=f=>{globalThis.tick24=f;return 24};globalThis.cancelAnimationFrame=()=>{};
     globalThis.front24=()=>parts3.find(m=>m.userData.part.component==='facade');
     globalThis.step24=t=>tick24(t)`);
   const pt=b.run('center3(front24())');pick(pt);pick(pt,'pointerup');
   assert.equal(b.run('PreviewMotion.extended()'),true);
   b.run('step24(0);step24(70)');
   const part=b.run('front24().parent.position.z');
   assert.ok(part>0);
   b.run('for(let t=140;t<=420;t+=70)step24(t)');
   assert.ok(b.run('front24().parent.position.z')>part);
   b.click({act:'view-drawers'});
   b.run('for(let t=490;t<=910;t+=70)step24(t)');
   assert.equal(b.run('front24().parent.position.z'),0);
   assert.equal(b.run('JSON.stringify(project)'),before);
 }
});

test('UI-24 · bez WebGL kliknięcie frontu, wsunięcie, otwarcie w pokoju i wewnętrzne za drzwiami',()=>{
 const b=boot();b.click({view:'iso'});
 const pos=b.run("(()=>{const q=hits.find(h=>h.motion==='drawer'&&h.face===4);return [q.x+q.w/2,q.y+q.h/2]})()");
 b.pointer('pointerdown',...pos);b.pointer('pointerup',...pos);
 assert.equal(b.run('PreviewMotion.extended()'),true);
 b.click({act:'view-drawers'});assert.equal(b.run('PreviewMotion.extended()'),false);
 b.click({level:'room'});b.click({view:'iso'});b.click({act:'view-drawers'});
 assert.equal(b.run('PreviewMotion.extended()'),true);
 const internal=motionBench();internal.click({act:'view-drawers'});
 assert.equal(internal.run('positions()'),'1,1,1,1');
 internal.click({act:'view-drawers'});assert.equal(internal.run('positions()'),'1,1,0,0');
});

test('UI-23 · własny panel zmywarki zachowuje geometrię urządzenia i trafia do zestawienia',()=>{
 const b=boot();kitchen(b);b.click({tool:'cabinet'});b.drawerClick({cabKey:'purpose',cabValue:'dishwasher'});
 b.drawerClick({cabKey:'space',cabValue:'450'});b.drawerClick({cabSpace:'1'});
 for(const [field,value] of [['panelWidth',420],['panelHeight',700],['panelDepth',22]]){
   b.listeners.get('change')({target:{dataset:{field:'extra.'+field},type:'number',value:String(value),min:1,max:1500}});
 }
 assert.equal(b.run('selectedExtra().w'),450);
 assert.equal(b.run("const fascia23=lastScene.groups[0].items.find(i=>i.part.extra).panel;[fascia23.x,fascia23.w,fascia23.h,fascia23.d].join()"),'15,420,700,22');
 assert.match(b.run("sharedParts().find(p=>p.name.includes('Front zmywarki')).material"),/22 mm/);
 assert.equal(boot(b.storage).run('validProject(project)'),true);
});

test('UI-23 · lodówka w zabudowie pozostaje za frontem i odzyskuje zaznaczenie po odsłonięciu',()=>{
 const b=kitchenKit('fridge');b.click({level:'cabinet'});
 assert.equal(b.run("hits.some(q=>q.type==='device')"),false);
 b.click({act:'toggleFront'});
 assert.equal(b.run("hits.some(q=>q.type==='device'&&q.id==='builtin-fridge')"),true);
 b.click({act:'device-builtin-fridge'});b.choose('ok',manualFields({w:520,d:460,faceW:540,faceD:14}));
 assert.equal(b.run('C().appliances[0].type'),'fridge');
 assert.equal(boot(b.storage).run('C().appliances[0].faceD'),14);
});

function drawerExample(row={},fit='overlay',depth=563){
 const b=auditCabinet();
 b.run('C().d='+depth+';C().tree=leaf("drawers");C().tree.drawerConfig='+JSON.stringify({version:1,fit,rows:[row]})+
   ';selected=C().tree.id;render();globalThis.plan25=()=>drawerGeometry(C(),C().tree);globalThis.sheet25=role=>parts().find(i=>i.sheet.role===role)?.sheet');
 return b;
}
test('UI-25 · AXIS A 16 mm, dwie osie prowadnic i cztery pilotaże Ø2×12 po wewnętrznej stronie frontu',()=>{
 const b=drawerExample({nl:500});
 assert.equal(b.run("plan25().fits"),true);
 assert.equal(b.run("sheet25('drawerBottom').cut.join()"),'489,476');
 assert.equal(b.run("sheet25('drawerBack').cut.join()"),'477,84');
 assert.equal(b.run("sheet25('drawerFront').autoHoles.map(o=>[o.face,o.u,o.v,o.diameter,o.depth].join()).join('|')"),
   'Y+,30.5,62.5,2,12|Y+,563.5,62.5,2,12|Y+,30.5,94.5,2,12|Y+,563.5,94.5,2,12');
 assert.equal(b.run("parts().filter(r=>r.sheet.role==='side').map(r=>r.sheet.axes.map(o=>[o.face,o.u,o.v].join()).join('|')).join('/')"),
   'X+,37,44|X+,261,44/X-,523,44|X-,299,44');
 assert.equal(b.run("sheet25('drawerBack').axes.map(o=>o.v).join()"),'65,65,33,33');
 assert.equal(b.run("sheet25('drawerBack').autoHoles.length"),0);
 assert.match(b.run('panelOperationsDoc(parts())'),/Oś mocowania/);
 assert.match(b.run('partsCSV()'),/AXIS PRO H86 · front/);
 assert.doesNotMatch(b.run('partsCSV()'),/uchwyt tyłu/);
 assert.doesNotMatch(b.run("JSON.stringify(project)"),/autoHoles|prowadnica|uchwyt tyłu/);
});
test('UI-25 · niesymetryczne nałożenie frontu na wspólną przegrodę, oba rzędy od właściwego boku wnęki',()=>{
 const b=drawerExample({nl:500});
 b.run("C().tree=split('x',C().tree,JSON.parse(JSON.stringify(C().tree)));C().tree.b.id='second'");
 assert.equal(b.run("documentProblems().join()"),'');
 assert.equal(b.run("parts().filter(q=>q.sheet.role==='drawerFront').map(q=>q.sheet.autoHoles.map(o=>o.u).join()).join('|')"),
   '23,265,23,265|30.5,272.5,30.5,272.5');
});
test('UI-25 · osie szuflad przesuwają się po zmianie osadzenia i kierunku zawiasów',()=>{
 const b=drawerExample({variant:'H200',nl:500},'inset');
 assert.equal(b.run("sheet25('drawerFront').autoHoles.map(q=>q.u).join()"),'12.5,545.5,12.5,545.5,12.5,545.5,12.5,545.5');
 assert.equal(b.run("sheet25('side').axes[0].u"),55);
 b.run('C().tree=leaf();selected=C().tree.id;render()');
 b.click({tool:'front'});b.drawerClick({frontApply:''});
 assert.equal(b.run("C().tree.frontConfig.rows[0].brand"),'GTV');
 assert.equal(b.run("sheet25('front').autoHoles.length"),0);
 b.run("C().tree.frontConfig=FrontUI.preset('left')");
 assert.equal(b.run("sheet25('front').autoHoles.map(o=>[o.face,o.u,o.v,o.diameter,o.depth].join()).join('|')"),'Y+,572.5,624,35,13|Y+,572.5,90,35,13');
 assert.equal(b.run("sheet25('side').axes.map(a=>[a.face,a.u,a.v].join()).join('|')"),'X+,37,593|X+,37,625|X+,37,59|X+,37,91');
 b.run("C().tree.frontConfig=FrontUI.preset('right')");
 assert.equal(b.run("sheet25('front').autoHoles[0].u"),21.5);
 assert.equal(b.run("sheet25('side').axes.length"),0);
 b.run("C().tree.frontConfig=FrontUI.preset('inset')");
 assert.equal(b.run("sheet25('side').axes[0].u"),56.5);
 b.run("C().tree.frontConfig=FrontUI.normalize({fit:'inset',rows:[{brand:'GTV',system:'hinge'}]})");
 assert.equal(b.run("sheet25('front').autoHoles[0].depth"),12);
 assert.equal(b.run("sheet25('side').axes.length"),8);
 b.run("C().tree.frontConfig=FrontUI.normalize({rows:[{brand:'GTV',system:'hinge'}]})");
 assert.equal(b.run("sheet25('front').autoHoles.length"),0);
});
test('UI-26 · zmiana systemu przelicza komplet bez podwojenia płyt, otworów i frezów',()=>{
 const b=drawerExample({variant:'H69',nl:450});
 const check=(row,bottom,back,frontCount)=>{
   b.run('C().tree.drawerConfig.rows=['+JSON.stringify({...row,nl:450})+']');
   assert.equal(b.run('documentProblems().join()'),'');
   assert.equal(b.run("sheet25('drawerBottom').cut.join()"),bottom);
   assert.equal(b.run("sheet25('drawerBack').cut.join()"),back);
   assert.equal(b.run("sheet25('drawerFront').autoHoles.length"),frontCount);
   assert.equal(b.run("parts().filter(p=>p.sheet.drawerBox&&p.t===16).length"),2);
   assert.equal(b.run("hardware().filter(r=>r[0]==='Szuflada').length"),1);
 };
 check({variant:'H69'},'489,426','477,69',4);
 check({system:'modern',variant:'H146'},'478,426','467,135',6);
 check({system:'modernPro',variant:'H199'},'489,426','477,199',6);
 check({system:'metal',variant:'H86'},'533,448','533,71',0);
 check({brand:'Blum',system:'tandem',variant:'K'},'489,426','477,116',6);
 check({brand:'Blum',system:'merivo',variant:'M'},'513,424','513,83',4);
 check({brand:'Blum',system:'legra',variant:'M'},'529,440','526,63',4);
 assert.equal(b.run("sheet25('drawerBottom').autoMilling.map(m=>[m.face,m.u,m.width,m.height,m.depth].join()).join('|')"),'Z-,0,38,440,8|Z-,491,38,440,8');
 assert.equal(b.run("sheet25('drawerFront').autoHoles.every(o=>o.diameter===10&&o.depth===12)"),true);
 check({variant:'H168'},'489,426','477,167',8);
 assert.equal(b.run("sheet25('drawerBottom').autoMilling.length"),0);
 assert.equal(b.run("sheet25('drawerFront').autoHoles.every(o=>o.diameter===2)"),true);
});
test('UI-26 · skrzynka płytowa TANDEM 560F ma pięć części, własny front i prowadnice w okuciach',()=>{
 const b=drawerExample({brand:'Blum',system:'wood',variant:'full18',boxHeight:130,nl:500});
 assert.equal(b.run("parts().filter(p=>p.sheet.drawerBox).map(p=>[p.sheet.role,p.w,p.h,p.t].join()).join('|')"),
  'drawerBottom,515,454,18|drawerBack,515,118,18|drawerInnerFront,515,118,18|drawerLeft,130,490,18|drawerRight,130,490,18');
 assert.equal(b.run("sheet25('drawerBack').autoHoles.map(o=>[o.u,o.v,o.diameter,o.depth].join()).join('|')"),'7,11,6,10|508,11,6,10');
 assert.equal(b.run("parts().filter(p=>p.sheet.role==='drawerFront').length"),1);
 assert.match(b.run('JSON.stringify(hardware())'),/prowadnice 500 mm/);
 assert.doesNotMatch(b.run('JSON.stringify(hardware())'),/boki i mocowania/);
 assert.equal(b.run("new Set(parts().map(p=>p.sheet.uid)).size===parts().length"),true);
 const key=b.run("sheet25('drawerBottom').uid");
 openSheet(b,'drawerBottom');b.choose('edge-1');b.choose('grain');b.choose('ok',manualFields({panelMaterial:'Grafit'}));
 assert.equal(b.run("sheet25('drawerBottom').material"),'Grafit');
 assert.equal(b.run("sheet25('drawerBottom').edges[1]"),false);
 assert.equal(b.run("sheet25('drawerBottom').grain"),'B');
 assert.equal(b.run("sheet25('drawerBottom').uid"),key);
 const re=boot(b.storage);
 assert.equal(re.run("parts().find(p=>p.sheet.role==='drawerBottom').sheet.material"),'Grafit');
 assert.equal(re.run("parts().filter(p=>p.sheet.role==='drawerBack').length"),1);
});
test('UI-26 · profil za drzwiami to okucie, front płytowy METABOX trafia do rozkroju',()=>{
 const b=drawerExample({},'internal');
 assert.equal(b.run("sheet25('drawerFront')"),undefined);
 assert.equal(b.run('parts().filter(p=>p.sheet.drawerBox).length'),2);
 assert.match(b.run('JSON.stringify(hardware())'),/profil wewnętrzny 484 mm/);
 b.run("C().tree.drawerConfig.rows=[{brand:'Blum',system:'meta',variant:'M',nl:450}]");
 assert.equal(b.run("sheet25('drawerFront').cut.join()"),'500,61');
 assert.equal(b.run("sheet25('drawerFront').thickness"),16);
 assert.equal(b.run("sheet25('drawerBottom').cut.join()"),'533,432');
});
test('UI-26 · Three.js przenosi dno z frontem, prowadnica zostaje na korpusie, zawias jest oddzielny',()=>{
 const b=drawerExample();sceneHarness(b);
 assert.equal(b.run("parts3.filter(m=>m.userData.part.component==='drawerBoard').length"),2);
 assert.equal(b.run("parts3.find(m=>m.userData.part.component==='drawerBoard').parent===parts3.find(m=>m.userData.part.component==='facade').parent"),true);
 assert.equal(b.run("parts3.find(m=>m.userData.part.component==='fixedRunner').parent===parts3.find(m=>m.userData.part.component==='facade').parent"),false);
 assert.equal(b.run("parts3.filter(m=>m.userData.part.fitting&&m.userData.part.panelId).length"),0);
 b.run("C().tree=leaf();C().tree.frontConfig=FrontUI.preset('left');showFronts=true;render()");
 assert.equal(b.run("parts3.some(m=>m.userData.part.component==='frontHardware')"),true);
});


test('UI-27 · progi AXIS H86 w świetle. 1 mm różnicy w głębokości lub wysokości blokuje zapis',()=>{
 for(const [w,h,d,error] of [[600,151,263,null],[600,150,263,/115.*114/],[600,151,262,/260.*259/],[120,300,510,/wąska/]]){
   const b=auditCabinet();
   b.run('Object.assign(C(),'+JSON.stringify({w,h,d})+')');
   const state=b.run('JSON.stringify(project)'),history=b.run('undoStack.length');
   b.click({tool:'drawers'});
   assert.equal(b.node('[data-drawer-apply]').disabled,!!error);
   b.drawerClick({drawerApply:''});
   if(error){
     assert.match(b.node('#drawerWarning').textContent,error);
     assert.equal(b.run('JSON.stringify(project)'),state);
     assert.equal(b.run('undoStack.length'),history);
   }else{
     assert.equal(b.run('C().tree.count'),1);
     assert.equal(b.run('drawerGeometry(C(),C().tree).rows[0].build.nl'),250);
   }
 }
});
test('UI-27 · ręczny wybór długości, grubość frontu, wariant, chwyt i oddzielny domyk przeliczają blokadę',()=>{
 const b=auditCabinet();b.run('C().d=513');
 b.click({tool:'drawers'});b.drawerClick({drawerAdvanced:''});
 assert.match(b.node('#drawerNotice').textContent,/500 mm/);
 b.drawerChange('drawerLength','500');b.drawerClick({fit:'inset'});
 assert.match(b.node('#drawerWarning').textContent,/510.*492/);
 assert.equal(b.node('[data-drawer-apply]').disabled,true);
 b.drawerChange('drawerLength','450');assert.equal(b.node('[data-drawer-apply]').disabled,false);
 b.drawerClick({variant:'H200'});assert.equal(b.node('[data-drawer-apply]').disabled,true);
 b.drawerClick({variant:'H86'});b.drawerChange('drawerLength','400');
 b.drawerClick({drawerApply:''});
 assert.equal(b.run('C().tree.drawerConfig.rows.every(r=>r.nl===400)'),true);
 assert.equal(boot(b.storage).run('parts().filter(r=>r.sheet.role==="drawerBottom").every(r=>r.h===376)'),true);
 const small=drawerExample({method:'grip',grip:60});
 small.run('C().h=151');
 assert.match(small.run('plan25().problems.join()'),/mocowanie wypada/);
 const tooLow=drawerExample({system:'ball',variant:'plain45',boxHeight:30});
 assert.match(tooLow.run('plan25().problems.join()'),/45 mm/);
});
test('UI-27 · tył, swobodna płyta, brak boku i wyposażenie naprzeciwko są sprawdzane na właściwej wysokości',()=>{
 const b=drawerExample({nl:450});
 b.run("C().freePanels=[{name:'Maskownica',axis:'y',x:200,y:315,z:50,w:120,h:40,d:18}]");
 assert.match(b.run('plan25().problems.join()'),/Maskownica.*460.*315/);
 assert.equal(b.run("delete C().tree.drawerConfig.rows[0].nl;plan25().rows[0].build.nl"),300);
 assert.equal(b.run("C().freePanels[0].z=510;plan25().rows[0].build.nl"),550);
 assert.equal(b.run("C().boardEdits=[{key:'shell/left',hidden:true}];plan25().fits"),false);
 assert.match(b.run("plan25().problems.join()"),/brak ciągłego boku/);
 b.run("delete C().boardEdits;delete C().freePanels;C().tree.drawerConfig.rows[0].nl=450;F().rotation=90;project.furniture.push({id:uid(),name:'Regał',x:1700,y:850,rotation:0,cabinets:[{...newCab(600,600,500),name:'Szafa'}]})");
 assert.match(b.run("plan25().problems.join()"),/wysuw 450.*Szafa/);
 assert.equal(b.run("partsCSV()"),null);
 assert.equal(b.run("parts().filter(p=>p.sheet.drawerBox).length"),2);
 assert.equal(b.run("project.furniture[1].cabinets[0].h=85;plan25().fits"),true);
});
test('UI-27 · obrys i ściana po przekątnej, styk bez kolizji, przesunięcie szafki odblokowuje zapis',()=>{
 const b=drawerExample({nl:450});
 assert.equal(b.run("F().y=468;plan25().fits"),true);
 assert.match(b.run("F().y=467;plan25().problems.join()"),/ściana/);
 b.run("F().y=850;project.room.walls.push({x1:780,y1:210,x2:1660,y2:747})");
 assert.match(b.run("plan25().problems.join()"),/ściana/);
 assert.equal(b.run("F().x=1670;plan25().fits"),true);
});
test('UI-27 · własny mebel, front wpuszczany i szuflady za drzwiami zużywają dwie grubości',()=>{
 const m=manualFurniture(rack);
 selectOpening(m,1);m.click({tool:'board-field-front'});m.drawerClick({frontFit:'inset'});m.drawerClick({frontApply:''});
 m.click({tool:'board-field-drawers'});
 assert.equal(m.node('#drawerCount').value,2);
 m.drawerClick({drawerAdvanced:''});m.drawerChange('drawerLength','500');
 assert.match(m.node('#drawerWarning').textContent,/510.*474/);
 const before=m.run('JSON.stringify(project)');
 m.drawerClick({drawerApply:''});assert.equal(m.run('JSON.stringify(project)'),before);
 m.drawerChange('drawerLength','450');m.drawerClick({drawerApply:''});
 assert.equal(m.run("C().fittings[0].drawerConfig.fit"),'internal');
 assert.equal(m.run("parts().filter(p=>p.sheet.drawerBox).length"),4);
 assert.equal(m.run("BoardOpenings.physical({...C(),panels:C().panels.map(p=>p.axis==='x'?{...p,d:445}:p)})"),false);
});
test('UI-27 · macierz systemów, każda dostępna odmiana, bez otworów poza płytą, bez ukrytej kopii modelu',()=>{
 const b=drawerExample({},'overlay',805);
 const count=b.run(`(()=>{
   F().y=1400;const c=C();let n=0;
   for(const [brand,items] of Object.entries(DrawerUI.catalogue))for(const [system,s] of Object.entries(items))
     for(const v of s.variants)for(const fit of ['overlay','inset','internal']){
       if(fit==='internal'&&!s.inner.includes(v.id))continue;
       c.tree.drawerConfig={rows:[{brand,system,variant:v.id,method:v.pushOnly?'push':'handle'}],fit};
       const state=JSON.stringify(project),rows=parts(),plan=plan25();
       const faults=documentProblems(rows);
       if(!plan.fits||faults.length||rows.some(r=>r.w<=0||r.h<=0||r.t<=0||FittingPlan.work(r.sheet).some(o=>!PanelModel.fits(r.sheet,o)))||
          !plan.rows[0].build.hardware.every(h=>[h.w,h.h,h.d].every(n=>Number.isFinite(n)&&n>0))||
          rows.filter(r=>r.sheet.drawerBox).length!==(s.kind==='wood'?5:2)||JSON.stringify(project)!==state)
          throw Error([brand,system,v.id,fit,...faults].join(' '));
       n++;
     }
   return n;
 })()`);
 assert.ok(count>=100);
});

function cadFile28(key,x,y,z){
 // Independent test fixture in millimetres. No manufacturer files in the repository.
 const obj=['v 0 0 0','v '+x+' 0 0','v 0 '+y+' 0','v 0 0 '+z,'f 1 3 2','f 1 2 4','f 1 4 3','f -3 -2 -1'].join('\n');
 return Object.assign(new Blob([obj]),{name:key+'.obj'});
}
test('UI-28 · lokalne CAD GTV, indeks zależy od rodziny, wariantu, ruchu i długości',()=>{
 const b=drawerExample({nl:500});
 for(const [system,variant,method,nl,key] of [
   ['axis','H69','push',450,'PB-AXISPRO-P2O-KPL69-450-10'],['axis','H86','handle',500,'PB-AXISPRO-KPL500A'],
   ['modern','H210','push',400,'PB-D-P2O400C'],['square','H146','handle',350,'PB-KW-KPL350B'],
   ['modernPro','H135','handle',300,'PB-MBPRO-KPL300B'],['metal','H86','handle',400,'MP-086400-10'],
   ['ball','soft45','handle',450,'PK-L-H45-450-B'],['wood','custom','push',300,'PB-3D0FPO18-300-PRO']
 ]){
   b.run('C().tree.drawerConfig.rows=['+JSON.stringify({system,variant,method,nl})+']');
   assert.equal(b.run('GtvCad.drawerKey(plan25().rows[0])'),key);
 }
 b.run("C().tree.drawerConfig.rows=[{brand:'Blum',system:'tandem',variant:'M',nl:450}]");
 assert.equal(b.run('GtvCad.drawerKey(plan25().rows[0])'),null);
});
test('UI-28 · szuflada używa lokalnej bryły 1:1 tylko w spoczynku, bez zmiany płyt i operacji',async()=>{
 const b=drawerExample({nl:500}),key='PB-AXISPRO-KPL500A',load=b.run('GtvCad.load');
 const snapshot=()=>b.run('JSON.stringify([project,hardware(),parts().map(p=>[p.sheet.cut,p.sheet.autoHoles,p.sheet.axes])])');
 sceneHarness(b);
 const before=snapshot();
 assert.match(await load([cadFile28(key+'1',554,500,86)],[key],()=>{}),/Brak zgodnych/);
 assert.match(await load([cadFile28(key+'_2',554,500,86)],[key],()=>{}),/Wczytano 1/);
 b.run("changeView('hardware')");
 assert.match(b.node('#doc').innerHTML,/1 \/ 1 wczytano/);
 b.run("changeView('iso');globalThis.cad28=()=>parts3.filter(m=>m.visible&&m.userData.part.cad)");
 assert.equal(b.run("cad28().length"),1);
 assert.equal(b.run("cad28()[0].scale.toArray().join()"),'1,1,1');
 assert.equal(b.run("parts3.some(m=>m.visible&&m.userData.part.component==='fixedRunner')"),false);
 b.run("PreviewMotion.toggle('drawer',C().tree.id,0);render()");
 assert.equal(b.run("cad28().length"),0);
 assert.equal(b.run("parts3.some(m=>m.visible&&m.userData.part.component==='fixedRunner')"),true);
 assert.equal(snapshot(),before);
 b.run("PreviewMotion.toggle('drawer',C().tree.id,0);C().tree.drawerConfig.rows[0].nl=450;render()");
 assert.equal(b.run('cad28().length'),0);
});
test('UI-28 · GTV BIDI na osiach zawiasów, brak podmiany Blum i błędnych plików',async()=>{
 const b=auditCabinet(),key='ZP-BIDI09-3DBEO',load=b.run('GtvCad.load');
 b.run("C().w=400;C().tree.frontConfig={type:'swing',fit:'overlay',rows:[{side:'left',brand:'GTV',system:'spring'}]};showFronts=true");
 assert.match(await load([cadFile28(key,25,65,52)],[key],()=>{}),/Wczytano 1/);
 const broken=Object.assign(new Blob(['v 0 0 0\nf 1 2 3']),{name:key+'.obj'});
 assert.match(await load([broken],[key],()=>{}),/Błąd geometrii/);
 sceneHarness(b);
 assert.equal(b.run("parts3.filter(m=>m.visible&&m.userData.part.cad).length"),2);
 b.run("PreviewMotion.toggle('front',C().tree.id,0);render()");
 assert.equal(b.run("parts3.filter(m=>m.visible&&m.userData.part.cad).length"),0);
 b.run("PreviewMotion.toggle('front',C().tree.id,0);C().tree.frontConfig=FrontUI.preset('left');render()");
 assert.equal(b.run("parts3.filter(m=>m.visible&&m.userData.part.cad).length"),0);
});
test('UI-28 · GTV gazowy, liczba mechanizmów zgodna z planem, brak montażu przy braku doboru',()=>{
 const b=auditCabinet();
 b.run("C().h=400;C().tree.frontConfig={type:'lift',rows:[{brand:'GTV',system:'gas',massKg:1}]};showFronts=true");
 sceneHarness(b);
 assert.equal(b.run('frontGroups(C())[0].l.plans[0].qty'),1);
 // Previously a box, a cover and a single link. Now one telescopic pair and its two plates.
 assert.equal(b.run("parts3.filter(m=>m.userData.part.component==='frontHardware'&&m.userData.part.gasPart).length"),4);
 assert.equal(b.run("parts3.filter(m=>m.userData.part.hingePart==='arm').length"),2);
 b.run("C().tree.frontConfig.rows[0].massKg=10;render()");
 assert.equal(b.run("parts3.filter(m=>m.userData.part.component==='frontHardware').length"),0);
});
function splitCad28(nl,bad=false){
 // Three pairs of simple solids in STEP coordinates. Wall planes at ±180 mm.
 const data=Buffer.alloc(8+6*104);
 data.write('GTV1');data.writeUInt32LE(6,4);
 let off=8;
 for(const side of [-1,1])for(const stage of [0,1,2]){
   data.writeUInt32LE(4,off);data.writeUInt32LE(4,off+4);off+=8;
   const x=side*(180-stage*8),h=[40,25,85][stage];
   for(const v of [x,0,0,x-side*4,0,0,x,h,0,x,0,11.5-nl]){
     data.writeFloatLE(v,off);off+=4;
   }
   for(const i of [0,1,2,0,2,3,0,3,1,1,2,3]){data.writeUInt32LE(i,off);off+=4}
 }
 if(bad)data.writeUInt32LE(4,off-4);
 return Object.assign(new Blob([data]),{name:'PB-AXISPRO-KPL'+nl+'A.gtv'});
}
test('UI-28 · paczka offline, osobne prowadnice i wysuw, ponowny dobór bez importu',async()=>{
 const b=drawerExample({nl:500});
 sceneHarness(b);
 const snapshot=()=>b.run('JSON.stringify([project,hardware(),parts().map(p=>[p.sheet.cut,p.sheet.autoHoles])])');
 const before=snapshot();
 assert.match(await b.run('GtvCad.attach')([splitCad28(500),splitCad28(450)]),/2 modeli.*Wczytano 1/);
 b.run(`render();globalThis.group28=()=>parts3.filter(m=>m.visible&&m.userData.part.cad);
 globalThis.positions28=()=>group28().map(m=>m.getWorldPosition(new T3.Vector3()).z)`);
 assert.equal(b.run('group28().length'),6);
 assert.ok(b.run("group28().every(m=>m.geometry.index.array.constructor.name==='Uint32Array'&&m.scale.toArray().join()==='1,1,1')"));
 const z=b.run('positions28()');
 b.run("PreviewMotion.toggle('drawer',C().tree.id,0);render()");
 const dz=b.run('positions28()'),travel=b.run('plan25().rows[0].build.travel');
 for(let i=0;i<6;i++)assert.ok(Math.abs(dz[i]-z[i]-travel*b.run('group28()['+i+'].userData.part.stage')/2)<1e-5);
 assert.equal(snapshot(),before);
 b.run("C().tree.drawerConfig.rows[0].nl=450;C().w=700");
 await b.run('GtvCad.sync()');
 assert.equal(b.run("group28().filter(m=>m.userData.part.cad==='PB-AXISPRO-KPL450A').length"),6);
 assert.equal(b.run("group28().filter(m=>m.userData.part.stage===0).map(m=>m.position.x).sort((a,b)=>a-b).join()"),'20,680');
});
test('UI-28 · nieprawidłowy indeks, ucięta siatka i niezgodna długość nie zastępują modelu',async()=>{
 const b=drawerExample({nl:500}),key='PB-AXISPRO-KPL500A',load=f=>b.run('GtvCad.load')([f],[key],()=>{});
 assert.match(await load(splitCad28(500)),/Wczytano 1/);
 assert.match(await load(splitCad28(500,true)),/Uszkodzony model/);
 assert.match(await load(Object.assign(splitCad28(500).slice(0,20),{name:key+'.gtv'})),/Uszkodzony model/);
 assert.match(await load(Object.assign(splitCad28(550),{name:key+'.gtv'})),/Niezgodna głębokość/);
 sceneHarness(b);
 assert.equal(b.run('parts3.filter(m=>m.visible&&m.userData.part.cad).length'),6);
});
test('UI-28 · H69 P2O ma opisany zamiennik tylko w podglądzie, dokładny indeks ma pierwszeństwo',async()=>{
 const b=drawerExample({system:'axis',variant:'H69',method:'push',nl:450});
 const key='PB-AXISPRO-P2O-KPL69-450-10',source='PB-AXISPRO-KPL69-450-10';
 const file=k=>Object.assign(splitCad28(450),{name:k+'.gtv'});
 const before=b.run('JSON.stringify([project,hardware()])');
 sceneHarness(b);
 await b.run('GtvCad.attach')([file(source)]);
 b.run("changeView('hardware')");
 assert.match(b.node('#doc').innerHTML,/Model poglądowy GTV PB-AXISPRO-KPL69-450-10/);
 b.run("changeView('iso')");
 assert.equal(b.run('parts3.find(m=>m.userData.part.cad).userData.part.cadSource'),source);
 assert.equal(b.run('GtvCad.drawerKey(plan25().rows[0])'),key);
 await b.run('GtvCad.attach')([file(source),file(key)]);
 b.run('render()');
 assert.equal(b.run('parts3.find(m=>m.userData.part.cad).userData.part.cadSource'),key);
 assert.equal(b.run('JSON.stringify([project,hardware()])'),before);
});

// Resolve the exact relative URLs that Pages serves, including the shipped binary files.
function online29(b,fail=false){
 const requests=[];
 b.run('fn=>{location.protocol="https:";globalThis.fetch=fn}')(async(url,options)=>{
   assert.equal(options.mode,'same-origin');requests.push(url);
   if(fail)return new Response('unavailable',{status:503});
   return new Response(fs.readFileSync(path.join(__dirname,'../app',url)));
 });
 return requests;
}
async function wait29(b,check){
 const end=Date.now()+15000;
 while(!b.run(check)){
   if(Date.now()>end)assert.fail('Timeout: '+check);
   await new Promise(resolve=>setTimeout(resolve,10));
 }
}
test('UI-29 · AXIS PRO z aplikacji bez importu, pojedynczy odczyt i zmiana długości',async()=>{
 const b=drawerExample({nl:500}),requests=online29(b);
 const snapshot=()=>b.run('JSON.stringify([project,hardware(),parts().map(p=>[p.sheet.cut,p.sheet.autoHoles])])');
 const before=snapshot();
 b.run("changeView('plan')");assert.equal(requests.length,0);
 sceneHarness(b);
 await wait29(b,"parts3.filter(m=>m.visible&&m.userData.part.cad==='PB-AXISPRO-KPL500A').length===6");
 assert.equal(requests.length,1);assert.match(requests[0],/^gtv\/PB-AXISPRO-KPL500A-[a-f0-9]+\.bin$/);
 b.run("PreviewMotion.toggle('drawer',C().tree.id,0);render()");
 assert.equal(b.run("parts3.filter(m=>m.visible&&m.userData.part.cad).length"),6);
 assert.equal(b.run("parts3.filter(m=>m.visible&&m.userData.part.fitting&&!m.userData.part.cad).length"),0);
 assert.equal(requests.length,1);assert.equal(snapshot(),before);
 b.run("C().tree.drawerConfig.rows[0].nl=450;render()");
 await wait29(b,"parts3.filter(m=>m.userData.part.cad==='PB-AXISPRO-KPL450A').length===6");
 assert.equal(requests.length,2);
 b.run("C().tree.drawerConfig.rows=[{brand:'Blum',system:'tandem',variant:'M',nl:450}];render()");
 assert.equal(b.run("parts3.filter(m=>m.userData.part.cad).length"),0);
 assert.equal(requests.length,2);
});
test('UI-29 · zintegrowany BIDI, puszka porusza się z frontem, ramię pozostaje na korpusie',async()=>{
 const b=auditCabinet();
 b.run("C().w=400;C().tree.frontConfig={type:'swing',fit:'overlay',rows:[{side:'left',brand:'GTV',system:'spring'}]};showFronts=true");
 const requests=online29(b);
 sceneHarness(b);
 await wait29(b,"parts3.filter(m=>m.userData.part.hingePart==='cup').length===2");
 b.run("globalThis.hinge29=part=>parts3.find(m=>m.visible&&m.userData.part.hingePart===part).getWorldPosition(new T3.Vector3())");
 for(const side of ['left','right']){
   b.run("C().tree.frontConfig.rows[0].side='"+side+"';render()");
   const arm=b.run("hinge29('arm')"),cup=b.run("hinge29('cup')");
   assert.ok(arm.distanceTo(cup)<.001);
   b.run("PreviewMotion.toggle('front',C().tree.id,0);render()");
   assert.ok(arm.distanceTo(b.run("hinge29('arm')"))<.001);
   assert.ok(cup.distanceTo(b.run("hinge29('cup')"))>10);
   assert.equal(b.run("parts3.filter(m=>m.visible&&m.userData.part.cad==='ZP-BIDI09-3DBEO').length"),4);
 }
 assert.equal(requests.length,1);
});
test('UI-29 · brak sieci pozostawia działający wysuw i nie wywołuje pętli pobierania',async()=>{
 const b=drawerExample({nl:500}),requests=online29(b,true);
 sceneHarness(b);
 await wait29(b,"GtvCad.panel().includes('Spróbuj ponownie')");
 b.run("PreviewMotion.toggle('drawer',C().tree.id,0);render();render()");
 assert.equal(requests.length,1);
 assert.ok(b.run("parts3.some(m=>m.visible&&m.userData.part.component==='fixedRunner')"));
});
test('UI-29 · bezpośredni przykład otwiera 3D i trzy zestawy GTV, zachowuje projekt właściciela',async()=>{
 const saved=auditCabinet();
 saved.run('saveDraft()');
 const main=saved.storage.get('gptmeble-v2-draft-1');
 const b=boot(saved.storage,'/GPTMEBLE-v2/','?demo=gtv'),requests=online29(b);
 assert.equal(b.run('view'),'iso');
 assert.equal(b.run('documentProblems(parts()).length'),0);
 assert.ok(b.run('PreviewMotion.extended()'));
 sceneHarness(b);
 await wait29(b,'parts3.filter(m=>m.visible&&m.userData.part.cad).length===18');
 assert.equal(requests.length,3);
 b.run('saveDraft()');
 assert.equal(saved.storage.get('gptmeble-v2-draft-1'),main);
 assert.ok(saved.storage.get('gptmeble-v2-draft-1-gtv'));
});
test('UI-30 · wybór Blum jest wyłączony, także przez zdarzenia i po zmianie typu',()=>{
 const b=boot();
 assert.match(html,/fitting-access\.js\?v=\d+/);
 b.click({tool:'front'});
 assert.match(b.node('#frontBrands').innerHTML,/data-front-brand="Blum"[^>]*disabled/);
 assert.doesNotMatch(b.node('#frontTypes').innerHTML,/data-front-type="(over|parallel)"/);
 assert.match(b.node('#frontTypes').innerHTML,/data-front-type="fold"/);
 assert.doesNotMatch(b.node('#frontSpecial').innerHTML,/Blum/);
 assert.match(b.node('#frontHingeKits').innerHTML,/INHC 2BAG/);
 b.drawerClick({frontMethod:'push'});
 for(const frontType of ['fold','lift','over','parallel'])b.drawerClick({frontType});
 b.drawerClick({frontBrand:'Blum'});b.drawerClick({frontMethod:'push'});
 assert.match(b.node('#frontMethods').innerHTML,/data-front-method="push"[^>]*disabled/);
 assert.doesNotMatch(b.node('#frontSystem').innerHTML,/AVENTOS/);
 b.drawerClick({frontApply:''});
 assert.equal(b.run('getNode(selected).frontConfig.type'),'lift');
 assert.equal(b.run('getNode(selected).frontConfig.rows[0].brand'),'GTV');
 assert.equal(b.run('getNode(selected).frontConfig.rows[0].system'),'gas');
 const d=drawerBench();d.click({tool:'drawers'});
 assert.match(d.node('#drawerBrands').innerHTML,/data-brand="Blum"[^>]*disabled/);
 d.drawerClick({brand:'Blum'});d.drawerChange('drawerSystem','legra');
 assert.doesNotMatch(d.node('#drawerSystem').innerHTML,/LEGRABOX|TANDEM|MOVENTO/);
 d.drawerClick({drawerApply:''});
 assert.ok(d.run("getNode(selected).drawerConfig.rows.every(r=>r.brand==='GTV')"));
});
test('UI-30 · istniejący Blum pozostaje w szkicu, zmiana na GTV tylko po zatwierdzeniu',()=>{
 for(const tool of ['front','drawers']){
   const b=boot();
   b.run(tool==='front'?"getNode(selected).frontConfig=FrontUI.preset('fold')":
     "Object.assign(getNode(selected),{kind:'drawers',drawerConfig:{fit:'overlay',rows:[{brand:'Blum',system:'tandem',variant:'M'}]}})");
   const snapshot=()=>b.run("JSON.stringify([project,hardware(),parts().map(p=>[p.sheet.cut,p.sheet.autoHoles])])");
   const before=snapshot();b.click({tool});
   assert.match(b.node('#modalBody').innerHTML,/Projekt z okuciami Blum/);
   b.drawerClick({archive:'replace'});assert.equal(snapshot(),before);
   b.drawerClick(tool==='front'?{frontCancel:''}:{drawerCancel:''});assert.equal(snapshot(),before);
   b.click({tool});b.drawerClick({archive:'replace'});
   b.drawerClick(tool==='front'?{frontApply:''}:{drawerApply:''});
   const key=tool==='front'?'frontConfig':'drawerConfig';
   assert.equal(b.run('getNode(selected).'+key+'.rows[0].brand'),'GTV');
   b.click({act:'undo'});assert.equal(snapshot(),before);
 }
});
test('UI-30 · tylko GTV, wszystkie osadzenia i rodzaje otwierania bez przejścia na Blum',()=>{
 const b=boot();b.click({tool:'front'});
 for(const type of ['slide','lift','fold','drop','swing']){
   b.drawerClick({frontType:type});
   for(const fit of ['half','overlay','inset']){
     b.drawerClick({frontFit:fit});
     for(const method of ['push','handle','grip']){
       b.drawerClick({frontMethod:method});
       assert.doesNotMatch(b.node('#frontBrands').innerHTML,/data-front-brand="Blum" aria-pressed="true"/);
       assert.doesNotMatch(b.node('#frontTechNote').textContent,/CLIP top|AVENTOS|BLUMOTION/);
     }
   }
 }
});

test('UI-31 · dno i plecy są liczone z LW i NL, boki i uchwyty schematu przylegają do płyt',()=>{
 for(const [system,variant,lw,back,up,backUp] of [
   ['axis','H86',75,87,22,23],['modern','H83',86,97,8.8,8.8],
   ['square','H210',86,97,8.8,8.8],['modernPro','H135',75,87,13.1,13.8],
   ['metal','H118',31,31,8,24]
 ]){
   const b=drawerExample({system,variant,nl:500});
   for(const width of [450,600,812]){
     b.run('C().w='+width);
     const {boards,hardware,z,ok}=b.run('plan25().rows[0].build');
     assert.ok(ok,system);
     const [floor,rear]=boards;
     assert.equal(floor.w,width-36-lw);assert.equal(rear.w,width-36-back);
     assert.equal(floor.d,system==='metal'?498:476);
     assert.ok(Math.abs(floor.z-z-up)<1e-5);assert.ok(Math.abs(rear.z-z-backUp)<1e-5);
     for(const [name,q] of [['Bok metalowy',floor],['Uchwyt tyłu',rear]]){
       const [a,b]=hardware.filter(h=>h.name===name);
       assert.equal(a.x+a.w,q.x);assert.equal(b.x,q.x+q.w);
     }
   }
 }
});
test('UI-31 · SKR ma szczelinę 2, osie 14/32 i wspólny sworzeń przy otwieraniu',async()=>{
 const b=auditCabinet();
 b.run("C().tree.frontConfig=FrontUI.normalize({type:'fold'});showFronts=true");
 const requests=online29(b);sceneHarness(b);
 await wait29(b,"parts3.filter(m=>m.userData.part.cad==='ZP-SKR-00-80').length===4");
 await wait29(b,"parts3.filter(m=>m.userData.part.cadSource==='ZM-INHC09BEO').length===4");
 assert.equal(requests.length,2);
 const sheets=b.run("parts().map(i=>i.sheet).filter(p=>p.role==='front').sort((a,b)=>b.z-a.z)");
 assert.equal(sheets.length,2);
 assert.equal(sheets[0].z-sheets[1].z-sheets[1].h,2);
 assert.equal(sheets[0].axes.length,6);assert.equal(sheets[1].axes.length,4);
 assert.ok(sheets.every(s=>!s.autoHoles.length));
 assert.equal(sheets[0].axes[0].v,14);
 assert.equal(Math.abs(sheets[0].axes[0].u-sheets[0].axes[1].u),32);
 assert.equal(sheets[1].axes[0].v,sheets[1].h-14);
 // Test actual openings through the two Lite wings, with solid metal as a control.
 const windows=b.run(`(()=>{
   const sheets=parts().map(i=>i.sheet).filter(p=>p?.role==='front');
   return sheets.flatMap(p=>p.axes.filter(a=>a.source==='ZP-SKR-00-80').map(a=>{
     const x=p.x+p.w-a.u,z=p.z+a.v;
     const wings=parts3.filter(m=>m.userData.part.cad==='ZP-SKR-00-80').map(q=>{
       const m=q.clone(false);m.updateMatrixWorld(true);return m;
     });
     const ray=dx=>new T3.Raycaster(new T3.Vector3(x+dx,z,1-p.y-p.d),
       new T3.Vector3(0,0,-1),0,6).intersectObjects(wings,false).length>0;
     return [ray(0),ray(-5)||ray(5)];
   }));
 })()`);
 assert.equal(windows.length,8);
 assert.ok(windows.every(([hole,plate])=>!hole&&plate),JSON.stringify(windows));
 for(const t of [0,.25,.5,.75,1]){
   const gap=b.run(`(()=>{const {cfg,l}=frontGroups(C())[0];
     const pins=l.panels.map(d=>{
       const a=movingFace(d,cfg,l,C(),${t}).map(p=>new T3.Vector3(...p));
       return a[d.panel?4:7].clone().addScaledVector(a[7].clone().sub(a[4]).normalize(),d.panel?-1:1)
         .addScaledVector(a[4].clone().sub(a[0]).normalize(),8.5);
     });return pins[0].distanceTo(pins[1])})()`);
   assert.ok(gap<1e-5);
 }
 b.run("PreviewMotion.toggle('front',C().tree.id,0);render()");
 assert.ok(b.run("(()=>{const a=parts3.filter(m=>m.userData.part.cad==='ZP-SKR-00-80').map(m=>m.getWorldPosition(new T3.Vector3()));return a[0].distanceTo(a[2])<.001&&a[1].distanceTo(a[3])<.001})()"));
});
test('UI-31 · HORIZON ma dwie strony i osiem osi, podpora do klapy w dół działa oddzielnie',async()=>{
 for(const [type,system,src] of [['lift','horizon','PD-H'],['drop','drop','PD-PD000-001']]){
   const b=auditCabinet();
   b.run("C().h=406;C().tree.frontConfig=FrontUI.normalize({type:'"+type+"',rows:[{system:'"+system+"',brand:'GTV',massKg:3}]});showFronts=true");
   const req=online29(b);sceneHarness(b);
   await wait29(b,"parts3.some(m=>m.userData.part.cadSource==='"+src+"')");
   assert.equal(req.length,1);
   const p=b.run("parts().find(i=>i.sheet.role==='front').sheet");
   if(type==='lift'){
     assert.equal(p.axes.length,8);
     assert.equal(p.axes.map(o=>o.v).join(),'341,309,277,245,341,309,277,245');
     assert.equal(b.run("parts3.filter(m=>m.userData.part.cadSource==='PD-H').length"),2);
     assert.equal(b.run('frontGroups(C())[0].l.plans[0].code'),'PD-H-LIGHT-10');
   }else assert.equal(b.run("parts().flatMap(i=>i.sheet.axes).filter(o=>o.source==='PD-PD000-001B').length"),2);
   assert.equal(p.autoHoles.length,0);
 }
});
test('UI-31 · VIM P1 i P2 zachowują nałożenie 2 mm, dobór i obie pozycje CAD',async()=>{
 for(const [h,arm] of [[319,'P1'],[389,'P2']]){
   const b=auditCabinet();
   b.run("C().h="+h+";C().tree.frontConfig=FrontUI.normalize({type:'drop',rows:[{system:'vim'}]});showFronts=true");
   assert.equal(b.run("frontGroups(C())[0].l.plans[0].code"),'PD-MDLIFT-'+arm+'-D');
   const requests=online29(b);sceneHarness(b);
   await wait29(b,"parts3.filter(m=>m.visible&&m.userData.part.cad?.endsWith('-PZ')).length===3");
   const sheet=b.run("parts().find(p=>p.sheet.role==='front').sheet");
   assert.equal(sheet.h,h-19);assert.equal(sheet.z,16);assert.equal(sheet.axes.length,4);
   assert.equal(sheet.autoHoles.length,0);
   assert.equal(requests.length,4);
   b.run("PreviewMotion.toggle('front',C().tree.id,0);render()");
   assert.equal(b.run("parts3.filter(m=>m.visible&&m.userData.part.cad?.endsWith('-PO')).length"),3);
   assert.equal(b.run("parts3.filter(m=>m.visible&&m.userData.part.cad?.endsWith('-PZ')).length"),0);
 }
 const b=auditCabinet();
 b.run("C().h=364;C().tree.frontConfig=FrontUI.normalize({type:'drop',rows:[{system:'vim'}]})");
 assert.match(b.run("frontGroups(C())[0].l.plans[0].reason"),/VIM/);
});
test('UI-31 · GTV PRO ERGO 18 mm, dwa tory, wypełnienia z karty i osie bez eksportu frezu',()=>{
 const b=auditCabinet();b.click({tool:'front'});b.drawerClick({frontType:'slide'});b.drawerClick({frontApply:''});
 const q=b.run("parts().map(i=>i.sheet).filter(p=>p.role==='front').sort((a,b)=>a.y-b.y)");
 assert.equal(q.length,2);
 for(const p of q){
   assert.equal(p.w,(564+28)/2-7);assert.equal(p.h,684-40);
   assert.equal(p.axes.map(o=>o.u).join(),'50,239');assert.equal(p.autoHoles.length,0);
 }
 assert.equal(q[1].y-q[0].y,45);
 assert.equal(b.run("frontGroups(C())[0].l.slide"),true);
 b.run('showFronts=true');sceneHarness(b);
 const count=role=>b.run("parts3.filter(m=>m.userData.part.fitting==='GTV PRO · szkic'&&m.userData.part.slidePart==='"+role+"').length");
 for(const role of ['A-WD-PRO','A-PG-18','wheel','hub','pin','adjuster','handle'])assert.equal(count(role),4);
 assert.equal(count('guide'),8);assert.equal(count('track'),7);
 const position=()=>b.run("parts3.find(m=>m.userData.part.motion==='front'&&m.userData.part.index===0&&m.userData.part.panelId).position.x");
 const start=position();b.click({act:'opening'});assert.equal(position()-start,268);
 assert.equal(b.run("FrontUI.normalize({type:'slide',rows:[{brand:null,system:null}]}).rows[0].system"),null);
});
test('UI-32 · gazowy GTV i dwa zawiasy Lite przy zamknięciu, w trakcie ruchu i po otwarciu',async()=>{
 const b=auditCabinet();
 b.run("C().h=406;C().tree.frontConfig=FrontUI.normalize({type:'lift',rows:[{brand:'GTV',system:'gas',massKg:1.8}]});showFronts=true");
 const requests=online29(b);sceneHarness(b);
 await wait29(b,"parts3.filter(m=>m.visible&&m.userData.part.cadSource==='PD-G0_-N02_full_extension').length===4&&parts3.filter(m=>m.visible&&m.userData.part.cadSource==='ZM-INHC09BEO').length===4");
 assert.equal(requests.length,2);
 assert.equal(b.run("frontGroups(C())[0].l.plans[0].code"),'PD-G0080-02-N02');
 const read=()=>b.run(`(()=>{
   const items=parts3.filter(m=>m.visible&&m.userData.part.cad);
   const one=name=>items.find(m=>m.userData.part.gasPart===name);
   const hinge=part=>items.filter(m=>m.userData.part.hingePart===part);
   const pos=m=>m.position.toArray().map(x=>Math.round(x*100)/100).join();
   return {side:pos(one('sidePlate')),lid:pos(one('lidPlate')),
     arm:hinge('arm').map(pos).join('|'),cup:hinge('cup').map(pos).join('|'),
     length:one('piston').position.distanceTo(one('cylinder').position),
     rigid:items.every(m=>m.scale.equals(new T3.Vector3(1,1,1))),
     contacts:pos(one('piston'))===pos(one('sidePlate'))&&pos(one('cylinder'))===pos(one('lidPlate')),
     count:items.length};
 })()`);
 const closed=read();assert.ok(closed.length>160&&closed.length<170);
 b.run("globalThis.requestAnimationFrame=fn=>{globalThis.stepGas=fn;return 1};PreviewMotion.toggle('front',C().tree.id,0);stepGas(0);stepGas(70);stepGas(140);stepGas(210);stepGas(260)");
 const middle=read();
 b.run("stepGas(330);stepGas(400);stepGas(470);stepGas(520)");
 const open=read();
 for(const a of [closed,middle,open]){
   assert.equal(a.count,8);assert.ok(a.contacts&&a.rigid);
   assert.equal(a.side,closed.side);assert.equal(a.arm,closed.arm);
 }
 assert.notEqual(open.cup,closed.cup);assert.notEqual(middle.lid,closed.lid);
 assert.ok(closed.length<middle.length&&middle.length<open.length);
 assert.ok(Math.abs(open.length-Math.hypot(248.8,9.9))<.001);
 assert.ok(b.run('frontGroups(C())[0].l.plans[0].gas.angle')<Math.PI/2);
});
test('UI-32 · wysoka klapa poza tabelą pokazuje szkic bez doboru i wierceń',async()=>{
 const b=auditCabinet();
 b.run("C().tree.frontConfig=FrontUI.normalize({type:'lift',rows:[{brand:'GTV',system:'gas'}]});showFronts=true");
 const req=online29(b);sceneHarness(b);
 await wait29(b,"parts3.filter(m=>m.visible&&m.userData.part.preview&&m.userData.part.cad).length===8");
 assert.equal(req.length,2);
 const plan=b.run('frontGroups(C())[0].l.plans[0]');
 assert.ok(plan.reason&&!plan.qty&&!plan.code);
 assert.equal(b.run("parts().find(p=>p.sheet.role==='front').sheet.autoHoles.length"),0);
 assert.doesNotMatch(b.run("JSON.stringify(hardware())"),/PD-G0|ZM-INHC/);
});
test('UI-32 · Pokaż wnętrze pozostawia gazowy i zawiasy bez płyty oraz bez klikalnego frontu',async()=>{
 const b=auditCabinet();
 b.run("C().h=406;C().tree.frontConfig=FrontUI.normalize({type:'lift',rows:[{brand:'GTV',system:'gas',massKg:1.8}]});showFronts=false");
 online29(b);sceneHarness(b);
 await wait29(b,"parts3.filter(m=>m.visible&&m.userData.part.cad).length===8");
 assert.equal(b.run("parts3.filter(m=>m.userData.part.type==='front').length"),0);
 assert.equal(b.run("parts3.filter(m=>m.userData.part.gasPart).length"),4);
 assert.equal(b.run("parts3.filter(m=>m.userData.part.hingePart).length"),4);
 b.run("showFronts=true;render()");
 assert.equal(b.run("parts3.filter(m=>m.userData.part.gasPart).length"),4);
 assert.equal(b.run("parts3.filter(m=>m.userData.part.type==='front'&&m.userData.part.panelId).length"),1);
});
test('UI-33 · osobny przykład klapy gazowej startuje otwarty i nie zmienia zapisów użytkownika',async()=>{
 const saved=auditCabinet();
 saved.run('saveDraft()');
 const main=saved.storage.get('gptmeble-v2-draft-1');
 const b=boot(saved.storage,'/GPTMEBLE-v2/','?demo=gas'),requests=online29(b);
 assert.equal(b.run('view'),'iso');
 assert.equal(b.run('validProject(project)&&showFronts&&PreviewMotion.opening()'),true);
 assert.equal(b.run('frontGroups(C())[0].l.plans[0].code'),'PD-G0100-02-N02');
 assert.equal(b.run('documentProblems(parts()).length'),0);
 sceneHarness(b);
 await wait29(b,"parts3.filter(m=>m.visible&&m.userData.part.cad).length===8");
 assert.equal(requests.length,2);
 assert.ok(b.run("PreviewMotion.at('front',C().tree.id,0)===1"));
 b.run("C().w=456;saveDraft()");
 assert.equal(saved.storage.get('gptmeble-v2-draft-1'),main);
 assert.ok(saved.storage.get('gptmeble-v2-draft-1-gas'));
 assert.equal(boot(saved.storage,'/GPTMEBLE-v2/','?demo=gas').run('C().w'),456);
});
test('UI-33 · VIM P1/P2 przy granicy głębokości GTV 80 mm',()=>{
 const b=auditCabinet();
 for(const h of [319,389]){
   b.run("C().h="+h+";C().tree.frontConfig=FrontUI.normalize({type:'drop',rows:[{system:'vim'}]})");
   const plan=depth=>b.run("FrontUI.layout(C().tree.frontConfig,{...frontContext(C(),C().tree.id),depth:"+depth+"}).plans[0]");
   assert.match(plan(79.9).reason,/80 mm/);
   assert.ok(!plan(79.9).code&&!plan(79.9).vim);
   assert.ok(plan(80).vim&&plan(81).code);
 }
});
test('UI-33 · import niedostępnego PUSH GTV nie przełącza na Blum, zachowuje wcześniejszy Blum',()=>{
 const b=boot();
 const row=brand=>b.run("FrontUI.normalize({type:'lift',rows:[{brand:'"+brand+"',method:'push'}]}).rows[0]");
 assert.equal(row('GTV').brand,'GTV');
 assert.equal(row('GTV').method,'handle');
 assert.equal(row('Blum').brand,'Blum');
 assert.equal(row('Blum').method,'push');
});
test('UI-33 · GTV 90° wszystkie 24 progi siły z tabeli, uchwyt i wysokości pośrednie',()=>{
 const b=auditCabinet();
 const table=[[50,1.5,1.1,.9,.7],[60,1.8,1.3,1.1,.9],[80,2.4,1.8,1.4,1.2],
   [100,3,2.2,1.8,1.5],[120,3.6,2.7,2.1,1.8],[150,4.1,3.2,2.3,2.1]];
 // For H=300, two 8 mm reveals leave exactly 280 mm clear below the top.
 const plan=(h,kg,g=0,gap=8)=>b.run(`project.gap=${gap};C().h=${h+2*gap};C().tree.frontConfig=FrontUI.normalize({type:'lift',rows:[{system:'gas',massKg:${kg},handleG:${g}}]});frontGroups(C())[0].l.plans[0]`);
 const sku=n=>'PD-G'+String(n).padStart(4,'0')+'-02-N02';
 assert.ok(plan(300,1,0,3).reason);
 for(const [j,h] of [300,400,500,600].entries()){
   for(const [i,row] of table.entries()){
     const kg=row[j+1];
     assert.equal(plan(h,kg).code,sku(row[0]),h+' / '+kg);
     assert.equal(plan(h,Math.round(kg*1000-100)/1000,100).code,sku(row[0]),h+' / '+kg+' z uchwytem');
     assert.equal(plan(h,kg,1).code,i===5?undefined:sku(table[i+1][0]));
     if(j>0)assert.equal(plan(h-50,kg).code,sku(row[0]));
   }
 }
 for(const h of [299,601]){
   const p=plan(h,1);
   assert.ok(p.reason&&!p.code&&!p.qty);
 }
});
test('UI-34 · osie z rysunku przechodzą przez otwory w siatkach obu uchwytów gazowych',async()=>{
 const b=auditCabinet();
 b.run("C().h=406;C().tree.frontConfig=FrontUI.normalize({type:'lift',rows:[{brand:'GTV',system:'gas',massKg:1.8}]});showFronts=true");
 online29(b);sceneHarness(b);
 await wait29(b,"parts3.filter(m=>m.userData.part.cadSource==='PD-G0_-N02_full_extension').length===4");
 const q=b.run(`(()=>{
   const sheets=parts().map(i=>i.sheet).filter(p=>p?.axes?.length);
   return sheets.flatMap(p=>p.axes.map(a=>{
     const side=a.face==='X+',m=parts3.find(m=>m.userData.part.gasPart===(side?'sidePlate':'lidPlate')).clone(false);
     m.updateMatrixWorld(true);
     const z=p.z+a.v,u=side?p.y+a.u:p.x+p.w-a.u;
     const hit=dx=>new T3.Raycaster(side?new T3.Vector3(p.x+p.w-1,z,-u-dx):new T3.Vector3(u+dx,z,1-p.y-p.d),
       side?new T3.Vector3(1,0,0):new T3.Vector3(0,0,-1),0,3.1).intersectObject(m,false).length>0;
     return [a.face,u,z,hit(-3),hit(0),hit(3),p.autoHoles.length];
   }));
 })()`);
 assert.deepEqual(JSON.parse(JSON.stringify(q)),[['X+',25,161,true,false,true,0],['Y+',30,328,true,false,true,0],['Y+',30,304,true,false,true,0]]);
});
test('UI-34 · dwa ramiona klapy mają stałe długości i wspólne przeguby podczas składania',()=>{
 const b=auditCabinet();
 b.run("C().tree.frontConfig=FrontUI.normalize({type:'fold'});showFronts=true");sceneHarness(b);
 b.run("globalThis.requestAnimationFrame=fn=>{globalThis.step34=fn;return 1};PreviewMotion.toggle('front',C().tree.id,0)");
 for(let t=0;t<=520;t+=40){
   b.run('step34('+t+')');
   const gap=b.run(`(()=>{
     const find=k=>parts3.filter(m=>m.userData.part.foldPart===k);
     const tip=(m,sign)=>new T3.Vector3(0,sign*m.scale.y/2,0).applyQuaternion(m.quaternion).add(m.position);
     return find('elbow').map((j,i)=>Math.max(tip(find('upper')[i],1).distanceTo(j.position),
       tip(find('fore')[i],-1).distanceTo(j.position),tip(find('fore')[i],1).distanceTo(find('shoe')[i].position)));
   })()`);
   assert.equal(gap.length,2);assert.ok(Math.max(...gap)<.001,JSON.stringify(gap));
 }
});
test('UI-34 · narożnik lewy i prawy, prowadniki stałe, ruchome puszki i połączenie KT135',async()=>{
 for(const hand of ['left','right']){
   const b=kitchenKit('cornerFold','counter');b.click({level:'cabinet'});
   b.run("C().cabinetConfig.hand='"+hand+"';showFronts=true");
   online29(b);sceneHarness(b);
   await wait29(b,"parts3.filter(m=>m.userData.part.cadSource==='ZM-HCKT165BE-S').length===4");
   const pos=k=>b.run("parts3.filter(m=>m.userData.part.cornerPart==='"+k+"').map(m=>m.getWorldPosition(new T3.Vector3()).toArray().join())");
   const arm=pos('arm').join(),cup=pos('cup').join(),joint=pos('KT135-cup').join();
   assert.equal(pos('KT135-link').length,2);assert.equal(pos('KT135-plate').length,2);
   b.run("PreviewMotion.toggle('kit',C().tree.id,0);render()");
   assert.equal(pos('arm').join(),arm);assert.notEqual(pos('cup').join(),cup);
   assert.notEqual(pos('KT135-cup').join(),joint);
 }
});
test('UI-34 · kolizja tylko w środku łuku, obrót mebla i rozdzielenie wysokości',()=>{
 const b=auditCabinet();
 b.run(`Object.assign(F(),{x:1000,y:1000});C().tree.frontConfig=FrontUI.normalize({type:'swing'});showFronts=true;view='iso';
 globalThis.requestAnimationFrame=()=>1;
 globalThis.check34=()=>{PreviewMotion.sync();PreviewMotion.toggle('front',C().tree.id,0);
 const hit=PreviewMotion.conflict();PreviewMotion.toggle('front',C().tree.id,0);return hit}`);
 assert.equal(b.run('check34()'),'');
 b.run('project.room.walls=[{x1:1280,y1:700,x2:1300,y2:700}]');
 assert.match(b.run('check34()'),/ściana wewnętrzna/);
 assert.match(b.node('#status').textContent,/kolizja/);
 b.run('F().rotation=90');assert.equal(b.run('check34()'),'');
 b.run('project.room.walls=[{x1:1810,y1:1280,x2:1810,y2:1300}]');
 assert.match(b.run('check34()'),/ściana wewnętrzna/);
 b.run(`F().rotation=0;project.room.walls=[];const other34=clone(F());Object.assign(other34,{id:uid(),x:1200,y:350});
 Object.assign(other34.cabinets[0],{id:uid(),w:180,d:390,name:'Przeszkoda',tree:leaf()});project.furniture.push(other34)`);
 assert.match(b.run('check34()'),/Przeszkoda/);
 b.run("Object.assign(other34.cabinets[0].cabinetConfig,{location:'wall'});setLayout(other34,{upperHeight:1500})");
 assert.equal(b.run('check34()'),'');
 b.run('F().y=200');assert.match(b.run('check34()'),/ściana pomieszczenia/);
});
test('UI-34 · wszystkie skrzydła PRO reagują i poruszają wózek na własnym torze',()=>{
 for(const n of [2,3,4]){
   const b=auditCabinet();
   b.run("C().w=1600;C().tree.frontConfig=FrontUI.normalize({type:'slide',rows:Array("+n+").fill({system:'pro18'})});showFronts=true");
   sceneHarness(b);
   for(let i=0;i<n;i++){
     const x=()=>b.run("parts3.find(m=>m.userData.part.slidePart==='wheel'&&m.userData.part.index==="+i+").position.x");
     const toggle=()=>b.run("PreviewMotion.toggle('front',C().tree.id,"+i+");render()");
     const start=x();toggle();assert.ok(Math.abs(x()-start-b.run("frontGroups(C())[0].l.rows["+i+"].step"))<1e-6);
     toggle();assert.equal(x(),start);
   }
 }
});
test('UI-34 · dwa skrzydła nie mogą zająć tego samego miejsca na jednym torze',()=>{
 const b=auditCabinet();
 b.run("C().w=1600;C().tree.frontConfig=FrontUI.normalize({type:'slide',rows:Array(3).fill({system:'pro18'})});showFronts=true;view='iso';render()");
 const snapshot=b.run('JSON.stringify(project)');
 b.run("PreviewMotion.toggle('front',C().tree.id,0);PreviewMotion.toggle('front',C().tree.id,2)");
 assert.match(b.node('#status').textContent,/Tor zajęty/);
 assert.equal(b.run("PreviewMotion.at('front',C().tree.id,2)"),0);
 b.run("PreviewMotion.toggle('front',C().tree.id,0);PreviewMotion.toggle('front',C().tree.id,2)");
 assert.equal(b.run("PreviewMotion.at('front',C().tree.id,2)"),1);
 assert.equal(b.run('JSON.stringify(project)'),snapshot);
});
test('UI-34 · szuflada za przesuwnym frontem zgłasza kolizję i pozwala się zamknąć',()=>{
 const b=motionBench();
 b.run("C().tree.frontConfig=FrontUI.normalize({type:'slide',rows:Array(2).fill({system:'pro18'})});render();preview('drawer',0)");
 assert.match(b.node('#status').textContent,/szuflada – drzwi przesuwne/);
 b.run("preview('drawer',0)");assert.equal(b.run("PreviewMotion.at('drawer',C().tree.id,0)"),0);
});

test('QA36-01 · strefa PRO poprzedza dobór prowadnicy, oba kreatory blokują pełny wysuw przez drzwi',()=>{
 const b=auditCabinet();
 b.run("C().tree.kind='drawers';C().tree.drawerConfig={fit:'internal',rows:[{}]};render()");
 b.click({tool:'front'});b.drawerClick({frontType:'slide'});
 assert.match(b.node('#frontWarning').textContent,/Brak prześwitu/);
 assert.equal(b.node('[data-front-apply]').disabled,true);
 b.drawerClick({frontApply:''});assert.equal(b.run('!!C().tree.frontConfig'),false);
 b.drawerClick({frontCancel:''});
 b.run("C().tree.frontConfig=FrontUI.normalize({type:'slide',rows:Array(2).fill({system:'pro18'})});showFronts=true;view='iso';render()");
 const plan=b.run('drawerGeometry(C(),C().tree)');
 assert.ok(plan.rows[0].build.front.y>=92);
 assert.ok(plan.rows[0].build.nl<=400);
 assert.equal(plan.fits,false);assert.equal(b.run('partsCSV()'),null);
 b.run("PreviewMotion.toggle('drawer',C().tree.id,0)");
 assert.equal(b.run('PreviewMotion.extended()'),false);
 b.run('drawerEditor()');assert.equal(b.node('[data-drawer-apply]').disabled,true);
});
test('QA36-01 · węższa szuflada wymaga odsłonięcia pola, zamknięcie chowa ją przed skrzydłem',()=>{
 const b=auditCabinet();
 b.run(`C().w=1200;C().tree=split('x',leaf('drawers'),leaf(),.35);
 C().tree.frontConfig=FrontUI.normalize({type:'slide',rows:Array(2).fill({system:'pro18'})});
 C().tree.a.drawerConfig={fit:'internal',rows:[{}]};showFronts=true;view='iso';render();
 const toggle36=()=>PreviewMotion.toggle('drawer',C().tree.a.id,0);toggle36()`);
 assert.equal(b.run('PreviewMotion.extended()'),false);
 assert.equal(b.run('drawerGeometry(C(),C().tree.a).fits'),true);
 b.run('PreviewMotion.all();toggle36()');assert.equal(b.run('PreviewMotion.extended()'),true);
 b.run("PreviewMotion.toggle('front',C().tree.id,0)");
 assert.equal(b.run("PreviewMotion.at('front',C().tree.id,0)"),1);
 b.run("PreviewMotion.all()");
 assert.equal(b.run("PreviewMotion.at('front',C().tree.id,0)+PreviewMotion.at('drawer',C().tree.a.id,0)"),0);
});
test('QA36-02 · nakładające się otwory, pogłębienie, obie strony i naprawa starszego pliku',()=>{
 const b=auditCabinet(),hole={face:'X+',diameter:8,depth:12,u:45,v:100};
 openSheet(b,'side');
 const bore=q=>b.choose('bore',manualFields({...hole,...q}));
 bore({});bore({u:46});assert.match(b.node('#sheetError').textContent,/nachodzą/);
 bore({diameter:12,depth:4});bore({face:'X-',depth:3});bore({u:55});b.choose('ok');
 const side="parts().find(p=>p.sheet.key==='shell/left').sheet";
 assert.equal(b.run(side+'.holes.length'),4);
 assert.ok(b.run('partsCSV()'));
 b.run("C().panelOptions.find(p=>p.key==='shell/left').holes.push("+JSON.stringify({...hole,u:46})+")");
 assert.equal(b.run('validProject(project)'),true);
 assert.equal(b.run(side+'.cutReady'),false);assert.equal(b.run('partsCSV()'),null);
 assert.match(b.run('documentProblems().join()'),/nachodzą/);
 openSheet(b,'side');b.choose('remove-holes-4');b.choose('ok');
 assert.equal(b.run(side+'.cutReady'),true);assert.ok(b.run('partsCSV()'));
});
test('QA36-03/04 · niezależny test osi rozdzielających przez cały cykl L, obie strony i trzy wysokości',()=>{
 function overlap(a,b){
   return [...a.axes,...b.axes].every(([x,y])=>{
     const radius=o=>o.axes.reduce((r,[u,v],k)=>r+Math.abs(u*x+v*y)*o.size[k]/2,0);
     return Math.abs(x*(a.x-b.x)+y*(a.y-b.y))<radius(a)+radius(b)-1e-6;
   });
 }
 for(const location of ['counter','built','wall'])for(const kind of ['cornerL','cornerFold'])for(const hand of ['left','right']){
   const b=kitchenKit(kind,location);b.click({level:'cabinet'});
   b.run("C().cabinetConfig.hand='"+hand+"';showFronts=true;view='iso';render()");
   const {frames,ends}=b.run(`(()=>{
     const m=cornerModel(C()),frames=[],ends=[];
     let tick;globalThis.requestAnimationFrame=f=>{tick=f;return 1};
     globalThis.cancelAnimationFrame=()=>{};
     const draw36=()=>m.faces.map(f=>{
       const u=PreviewMotion.at('kit',C().tree.id,f.index);
       const p=CornerUI.pose(m,f,u),x=Math.cos(p.angle),y=Math.sin(p.angle);
       return {...p,u,axes:[[x,y],[-y,x]],size:[f.w,f.d]};
     });
     for(let k=0;k<2;k++){
       if(m.fold||m.k.hand==='left'||k===1)PreviewMotion.all();
       else {PreviewMotion.toggle('kit',C().tree.id,1);PreviewMotion.toggle('kit',C().tree.id,0)}
       for(let i=0;tick&&i<250;i++){
         const fn=tick;tick=null;fn(i*5.2);frames.push(draw36());
       }
       ends.push(draw36().map(q=>q.u).join());
     }
     return {frames,ends};
   })()`);
   assert.equal(ends.join('|'),'1,1|0,0');
   assert.ok(frames.length>=200);
   for(const [i,pair] of frames.entries())assert.ok(!overlap(...pair),[location,kind,hand,i].join(' '));
 }
});
test('QA36-05 · skok PRO uwzględnia oba profile i nieruchomego sąsiada',()=>{
 const b=auditCabinet();
 for(const n of [2,3,4]){
   const rows=b.run("C().w=1200;C().tree.frontConfig=FrontUI.normalize({type:'slide',rows:Array("+n+").fill({system:'pro18'})});frontGroups(C())[0].l.rows");
   for(const d of rows)assert.ok(Math.abs(d.w-((1164+28*(n-1))/n-7))<1e-6);
   for(const mask of [1,2,4,8,n===4?5:1])for(let t=0;t<=100;t++){
     const x=rows.map(d=>d.x+(mask>>d.index&1)*d.step*t/100);
     for(let i=2;i<n;i++)assert.ok(x[i]-x[i-2]>=rows[i].w+7-1e-6);
   }
 }
});
test('QA36-06/07 · obie części kuchni L z blatami i cokołami po imporcie, bez starego błędu',async()=>{
 const b=boot();b.run("project=kitchenLDemo();level='room';fi=ci=0;render()");
 const check=()=>b.run(`resolveViewport().groups.every(g=>g.shared.some(o=>o.top)&&g.shared.some(o=>!o.top)&&
   [...g.items,...g.shared].every(({bounds:[x,y,u,v]})=>x>=0&&y>=0&&u<=project.room.w&&v<=project.room.h))`);
 assert.equal(check(),true);
 const load=text=>b.node('#file').onchange({target:{files:[{text:async()=>text}]}});
 const raw=b.run('JSON.stringify(project)');
 await load('{');assert.equal(b.node('#toast').hidden,false);
 await load(raw);assert.equal(b.node('#status').textContent,'');assert.equal(b.node('#toast').hidden,true);
 b.run("level='room';render()");assert.equal(check(),true);
 await load('{');await load(fs.readFileSync(path.join(__dirname,'../app/extensions/basic-cabinet.json'),'utf8'));
 assert.equal(b.node('#toast').hidden,true);
});
test('QA36-08/09 · kamera od strony siłownika i wnęki, bez zmiany rzutu',()=>{
 const gas=boot(new Map(),'/','?demo=gas');sceneHarness(gas);
 const dir="camera3.getWorldDirection(new T3.Vector3()).toArray()";
 assert.ok(gas.run(dir)[2]<-.999);
 for(const kind of ['cornerL','cornerFold','corner45']){
   const b=kitchenKit(kind,'counter');b.click({level:'cabinet'});
   const before=b.run('JSON.stringify(project)');sceneHarness(b);
   const [x,y,z]=b.run(dir);
   assert.ok(x<0&&y<0&&z>0,kind);
   assert.equal(b.run("view='plan';render();resolveViewport().axis"),'plan');
   assert.equal(b.run('JSON.stringify(project)'),before);
 }
});
test('QA36-10 · we wnętrzu pozostają tory PRO, zawiasy, VIM, SKR i HORIZON',async()=>{
 for(const [type,system,h] of [['slide','pro18',720],['swing','bidi',720],['drop','vim',319],['fold','skr',720],['lift','horizon',406]]){
   const b=auditCabinet();
   b.run(`C().h=${h};C().tree.frontConfig=FrontUI.normalize({type:'${type}',rows:Array(${type==='slide'?3:1}).fill({brand:'GTV',system:'${system}',massKg:3})});showFronts=false`);
   online29(b);sceneHarness(b);
   if(type!=='slide')await wait29(b,"parts3.some(m=>m.visible&&m.userData.part.cad)");
   assert.equal(b.run("parts3.some(m=>m.userData.part.type==='front')"),false);
   assert.equal(b.run("parts3.some(m=>m.visible&&m.userData.part.component==='frontHardware')"),true,system);
   if(type==='slide'){
     assert.equal(b.run("parts3.filter(m=>m.userData.part.slidePart==='track').length"),7);
     assert.equal(b.run("parts3.some(m=>m.userData.part.slidePart==='wheel')"),false);
   }
 }
});
test('QA36-11 · konflikt na środku ściany identyfikuje szafkę i zachowuje projekt',()=>{
 const b=auditCabinet();
 b.run(`level='room';Object.assign(F(),{x:1900,y:2890,rotation:0});
 const next36=clone(F());next36.id=uid();next36.y=700;next36.cabinets[0].id=uid();
 project.furniture.push(next36);fi=1;ci=0;render()`);
 const before=b.run('JSON.stringify(project)');
 b.click({act:'place-bottom'});
 assert.match(b.node('#status').textContent,/M1 · K1.*w bok/);
 assert.equal(b.run('JSON.stringify(project)'),before);
 b.run('F().x+=600');b.click({act:'place-bottom'});
 assert.equal(b.run('roomBox(F(),furnitureLayout(F()).items[0])[3]'),3400);
});
test('QA36-12 · rozróżnienie korpusu pod cargo od słupka z wysuwem',()=>{
 const b=boot();b.click({act:'new'});b.choose('cabinet');b.drawerClick({cabKey:'location',cabValue:'counter'});
 assert.match(b.node('#modalBody').innerHTML,/Korpus pod cargo/);
 b.drawerClick({cabKey:'purpose',cabValue:'cargo'});b.drawerClick({cabApply:'1'});
 assert.equal(b.run("kitFaces(C()).some(f=>f.action==='pull')"),false);
 assert.equal(kitchenKit('cargo').run("kitFaces(C()).some(f=>f.action==='pull')"),true);
});
test('QA36-05 · ponowne otwarcie czeka na wracające trzecie skrzydło',()=>{
 const b=auditCabinet();
 b.run(`C().w=1200;C().tree.frontConfig=FrontUI.normalize({type:'slide',rows:Array(3).fill({system:'pro18'})});
 showFronts=true;view='iso';render();const slide36=i=>PreviewMotion.at('front',C().tree.id,i);
 PreviewMotion.toggle('front',C().tree.id,2);
 globalThis.requestAnimationFrame=f=>{globalThis.tick36=f;return 1};PreviewMotion.all();tick36(0);tick36(70);PreviewMotion.all()`);
 assert.equal(b.run('slide36(0)'),0);
 assert.ok(b.run('slide36(2)>0&&slide36(2)<1'));
 assert.equal(b.run('PreviewMotion.opening()'),false);
 b.run('for(let t=140;t<=560;t+=70)tick36(t);PreviewMotion.all()');
 assert.equal(b.run('slide36(2)'),0);assert.equal(b.run('PreviewMotion.opening()'),true);
});
