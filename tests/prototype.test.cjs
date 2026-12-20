const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../app/app.js'),'utf8');
const html=fs.readFileSync(path.join(__dirname,'../app/index.html'),'utf8');

function boot(){
  const nodes=new Map(), listeners=new Map();
  const context2d=new Proxy({}, {get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
  function node(selector){
    if(!nodes.has(selector))nodes.set(selector,{innerHTML:'',textContent:'',hidden:false,style:{},handlers:new Map(),fields:[],
      addEventListener(type,fn){this.handlers.set(type,fn)},getContext:()=>context2d,
      getBoundingClientRect:()=>({left:0,top:0,width:900,height:700}),
      querySelectorAll(){return this.fields},setPointerCapture(){},click(){}});
    return nodes.get(selector);
  }
  const doc={querySelector:node,addEventListener:(k,v)=>listeners.set(k,v),createElement:()=>({click(){}})};
  const ctx=vm.createContext({document:doc,devicePixelRatio:1,ResizeObserver:class{observe(){}},setTimeout:()=>0,clearTimeout(){},Blob,URL});
  vm.runInContext(src,ctx,{filename:'app.js'});
  const run=expr=>vm.runInContext(expr,ctx);
  const click=(dataset)=>listeners.get('click')({target:{closest:()=>({dataset})}});
  const choose=(choice,fields=[])=>{node('#modalBody').fields=fields;node('#modalBody').onclick({target:{closest:()=>({dataset:{choice}})}})};
  const pointer=(type,x,y)=>node('#canvas').handlers.get(type)({clientX:x,clientY:y,pointerId:1});
  return {run,node,click,choose,pointer,listeners};
}
test('Start: oryginalny HTML, model demo 18/3 i kafelki korpusu',()=>{
  const b=boot();assert.match(html,/PROTOTYP/);assert.match(html,/src="app.js"/);assert.match(html,/href="style.css"/);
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
test('Szuflady i front: formularze i zestawienie okuć',()=>{
  const b=boot();b.click({tool:'drawers'});assert.equal(b.node('#modal').hidden,false);
  b.choose('ok',[{name:'count',type:'number',value:'4'},{name:'system',type:'select',value:'Blum LEGRABOX'}]);
  assert.equal(b.run('getNode(selected).count'),4);assert.equal(b.run('getNode(selected).system'),'Blum LEGRABOX');
  b.click({tool:'front'});b.choose('Wpuszczany');assert.equal(b.run('getNode(selected).front'),'Wpuszczany');
  b.click({view:'hardware'});assert.match(b.node('#doc').innerHTML,/Blum LEGRABOX/);assert.match(b.node('#doc').innerHTML,/Dane demonstracyjne/);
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
