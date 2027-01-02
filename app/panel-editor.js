'use strict';
// A single draft and one undo step for any physical panel.
function panelEditor(sheet){
 if(!sheet?.editable)return;
 const draft={...sheet,edges:[...sheet.edges],holes:[...sheet.holes],milling:[...sheet.milling]};
 const materials=[...new Set([sheet.baseMaterial,...Object.keys(palette)])];
 const option=(value,text,selected)=>'<option value="'+esc(value)+'" '+(selected?'selected':'')+'>'+esc(text)+'</option>';
 const materialField='<label class="field">Materiał<select name="panelMaterial">'+
   materials.map(m=>option(m,m,m===sheet.material)).join('')+'</select></label>';
 const button=(key,title,style='ghost')=>'<button type="button" class="'+style+'" data-choice="'+key+'">'+title+'</button>';
 function finish(){
   if(!draft.points)return BoardUI.finishPanel(draft,'data-choice="');
   const {w,d,x,y,points,edges}=draft,scale=240/Math.max(w,d);
   const coords=points.map(([u,v])=>[(u-x)*scale+16,(v-y)*scale+16]);
   const graphic=coords.map(([a,b],i)=>{
     const [c,e]=coords[(i+1)%coords.length];
     return '<line x1="'+a+'" y1="'+b+'" x2="'+c+'" y2="'+e+'" stroke="'+(edges[i]?'#08786d':'#d54e44')+'" stroke-width="3"/>'+
       '<text x="'+(a+c)/2+'" y="'+(b+e)/2+'" text-anchor="middle" dy="4">'+(i+1)+'</text>';
   }).join('');
   return '<div class="sheet-shape"><svg viewBox="0 0 '+(w*scale+32)+' '+(d*scale+32)+'" role="img" aria-label="Numeracja krawędzi">'+
     '<polygon points="'+coords.map(a=>a.join(',')).join(' ')+'" fill="'+(palette[draft.material]||draft.color)+'"/>'+graphic+'</svg>'+
     '<div>'+draft.edgeDetails.map((e,i)=>'<button data-choice="edge-'+i+'" aria-pressed="'+edges[i]+'">'+(i+1)+' · '+docMM(e.length)+' mm</button>').join('')+'</div></div>'+
     '<div class="cut-summary">'+button('grain','Słoje '+(draft.vertical?'↕':'↔'))+
     button('band-all',edges.every(Boolean)?'Odznacz wszystkie':'Oklej wszystkie')+'</div>';
 }
 const faceName=face=>PanelModel.faceNames[PanelModel.faces.indexOf(face)];
 function operations(){
   const rows=(key,label)=>draft[key].map((o,i)=>{
     const size=o.diameter?'Ø '+docMM(o.diameter):docMM(o.width)+' × '+docMM(o.height);
     return '<div class="sheet-op"><span>'+label+' · '+faceName(o.face)+' · '+size+
       ' mm<br>U '+docMM(o.u)+' · V '+docMM(o.v)+' · gł. '+docMM(o.depth)+' mm</span>'+
       button('remove-'+key+'-'+i,'Usuń','danger')+'</div>';
   }).join('');
   return rows('holes','Otwór')+rows('milling','Frez');
 }
 const labels={u:'U od lewej',v:'V od dołu',depth:'Głębokość',diameter:'Średnica',width:'Szerokość',height:'Wysokość'};
 const field=k=>'<label class="field">'+labels[k]+'<input type="number" step="any" min="0" inputmode="decimal" name="'+k+'"></label>';
 const faceOptions=PanelModel.faces.filter(face=>!draft.points||face[0]==='Z').map(face=>option(face,faceName(face)+' · '+face,false)).join('');
 const details='<details id="sheetWork"><summary>Otwory i frezowanie · mm</summary>'+
   '<div id="sheetOps">'+operations()+'</div><p class="subtle">Patrz na wybraną stronę od zewnątrz. Podaj środek otworu lub lewy dolny narożnik frezu. Sprawdź wymiary przed wykonaniem.</p>'+
   '<div class="fields"><label class="field">Strona<select name="face">'+faceOptions+'</select></label>'+
   field('depth')+field('u')+field('v')+field('diameter')+button('bore','Dodaj otwór')+
   (draft.points?'':field('width')+field('height')+button('pocket','Dodaj frez prostokątny'))+'</div></details>';
 const body='<div class="cut-controls"><strong>'+[...sheet.cut,sheet.thickness].map(docMM).join(' × ')+' mm</strong>'+
    materialField+'<div id="sheetFinish">'+finish()+'</div></div>'+details+
    (sheet.autoHoles.length||sheet.autoMilling.length||sheet.axes.length?
      panelOperationsDoc([{sheet:{...sheet,holes:[],milling:[]},name:'Z okuć'}],true):'')+
    (sheet.mounts.length?'<p class="subtle">Punkty montażowe ('+sheet.mounts.length+') są osobno w instrukcji montażu.</p>':'')+
    '<p role="alert" id="sheetError" class="danger"></p><div class="actions">'+button('cancel','Anuluj')+button('ok','Zapisz','primary')+'</div>';
 modal(sheet.name,body,(action,v)=>{
   if(action==='cancel')return;
   const error=message=>{
     const alert=$('#sheetError');
     alert.textContent=message;
     alert.scrollIntoView?.({block:'nearest'});
     return false;
   };
   $('#sheetError').textContent='';
   if(materials.includes(v.panelMaterial))draft.material=v.panelMaterial;
   if(action==='ok'){
     if([...draft.holes,...draft.milling].some(o=>!PanelModel.fits(draft,o)))
       return error('Usuń lub popraw obróbkę poza płytą.');
     const conflict=PanelModel.boreProblem(draft.holes,draft.autoHoles);
     if(conflict)return error(conflict);
     const edits={};
     for(const k of ['material','grain','edges','holes','milling'])
       if(JSON.stringify(sheet[k])!==JSON.stringify(draft[k]))edits[k]=draft[k];
     if(sheet.edgesChanged)edits.edges=draft.edges;
     if(!Object.keys(edits).length)return;
     if(!commit(()=>PanelModel.set(sheet,edits)))return error('Sprawdź dane formatki.');
     return;
   }
   if(action==='grain'){
     draft.grain=draft.grain==='A'?'B':'A';draft.vertical=!draft.vertical;
   }else if(action==='band-all')draft.edges.fill(!draft.edges.every(Boolean));
   else if(action.startsWith('edge-')){
     const i=Number(action.slice(5));
     if(i>=0&&i<draft.edges.length)draft.edges[i]=!draft.edges[i];
   }else if(action==='bore'||action==='pocket'){
     const key=action==='bore'?'holes':'milling',keys=['u','v','depth',...(key==='holes'?['diameter']:['width','height'])];
     if(keys.some(k=>!Number.isFinite(v[k])||$('#modalBody').querySelector('[name="'+k+'"]')?.value===''))
       return error('Uzupełnij wszystkie wymiary obróbki w mm.');
     const o={face:v.face,...Object.fromEntries(keys.map(k=>[k,v[k]]))};
     if(!PanelModel.validOperations({[key]:[o]})||!PanelModel.fits(draft,o))return error('Sprawdź wymiary, głębokość i położenie względem krawędzi.');
     if(draft[key].some(a=>Object.keys(o).every(k=>o[k]===a[k])))return error('Ta obróbka jest już na liście.');
     if(key==='holes'){
       const conflict=PanelModel.boreProblem([...draft.holes,o],draft.autoHoles);
       if(conflict)return error(conflict);
     }
     draft[key].push(o);
   }else if(/^remove-(holes|milling)-\d+$/.test(action)){
     const [,key,i]=action.split('-');draft[key].splice(Number(i),1);
   }
   $('#sheetFinish').innerHTML=finish();
   $('#sheetOps').innerHTML=operations();
   return false;
 });
 $('#modalBody').onchange=e=>{
   if(e.target.name==='panelMaterial'&&materials.includes(e.target.value)){
     draft.material=e.target.value;
     $('#sheetFinish').innerHTML=finish();
   }
 };
}

// Technical detail, shown only for sheets with user-entered machining.
function panelOperationsDoc(rows,automatic=false){
 const result=[];
 for(const {sheet:p,name} of rows){
   const work=FittingPlan.work(p);
   for(const face of new Set(work.map(o=>o.face))){
     const ops=work.filter(o=>o.face===face);
     const axis='XYZ'.indexOf(face[0]);
     const [w,h]=[p.w,p.d,p.h].filter((_,i)=>i!==axis);
     const title=PanelModel.faceNames[PanelModel.faces.indexOf(face)]+' · '+face;
     const outline=p.points&&axis===2?
       '<polygon points="'+p.points.map(([x,y])=>[face==='Z-'?w-x+p.x:x-p.x,h-y+p.y].join(',')).join(' ')+'"/>':
       '<rect width="'+w+'" height="'+h+'"/>';
     const svg=ops.filter(o=>PanelModel.fits(p,o)).map(o=>!o.depth?
       '<path fill="none" stroke="#af6015" stroke-width="1.5" d="M'+(o.u-4)+' '+(h-o.v)+'h8M'+o.u+' '+(h-o.v-4)+'v8"/>':o.diameter?
       '<circle cx="'+o.u+'" cy="'+(h-o.v)+'" r="'+o.diameter/2+'"/>':
       '<rect x="'+o.u+'" y="'+(h-o.v-o.height)+'" width="'+o.width+'" height="'+o.height+'"/>').join('');
     const details=ops.map(o=>'<tr><td>'+(o.source?esc(o.source)+' · ':'')+(!o.depth?'Oś mocowania':o.diameter?'Otwór Ø '+docMM(o.diameter):'Frez '+docMM(o.width)+' × '+docMM(o.height))+
       (PanelModel.fits(p,o)?'':' · sprawdź')+'</td><td>'+docMM(o.u)+'</td><td>'+docMM(o.v)+'</td><td>'+(o.depth?docMM(o.depth):'—')+'</td></tr>').join('');
     result.push('<section class="sheet-work"><h3>'+esc(name)+' · '+title+'</h3>'+
       '<svg role="img" aria-label="Rysunek obróbki" viewBox="0 0 '+w+' '+h+'"><g fill="#f3eddf" stroke="#997e55">'+outline+
       '</g><g stroke="#065b50" fill="#1e9882">'+svg+'</g></svg>'+
       '<table><thead><tr><th>Obróbka</th><th>U</th><th>V</th><th>Głębokość</th></tr></thead><tbody>'+details+'</tbody></table></section>');
   }
 }
 return result.length?'<details><summary>'+(automatic?'Mocowania z okuć':'Otwory i frezowanie')+' · mm</summary><p>Krzyżyk oznacza oś mocowania. Dobierz wiertło według karty okucia. Widok od zewnątrz. U od lewej, V od dołu. Pozycja oznacza środek otworu lub lewy dolny narożnik frezu. Wymiary wpisane ręcznie wymagają sprawdzenia.</p>'+result.join('')+'</details>':'';
}
