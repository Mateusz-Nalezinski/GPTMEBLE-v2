'use strict';
// The editable dimensions use the same projected bounds and millimetres as the drawing.
// The editor and the hit areas are transient. No new fields in saved projects.
const CabinetSize=(()=>{
  const names={w:'Szerokość',h:'Wysokość'};
  let labels,form,input,editing=null,edges=[];
  function init(){
    labels={w:$('#sizeW'),h:$('#sizeH')};
    form=$('#sizeEntry');input=$('#sizeValue');
    for(const key of ['w','h'])labels[key].onclick=()=>open(key);
    form.onsubmit=e=>{e.preventDefault();finish(true)};
    form.onkeydown=e=>{
      if(e.key==='Escape'){e.preventDefault();e.stopPropagation();finish(false)}
    };
    form.onpointerdown=e=>{if(e.target.closest('button'))e.preventDefault()};
    form.onfocusout=e=>{if(editing&&!form.contains(e.relatedTarget))finish(true,false)};
    $('#sizeCancel').onclick=()=>finish(false);
    clear();
  }
  function clear(){
    editing=null;form.hidden=true;
    labels.w.style.visibility=labels.h.style.visibility='';
    labels.w.hidden=labels.h.hidden=true;edges=[];
  }
  function target(key){
    if(!BoardUI.active())return {obj:C(),name:t(names[key])+' korpusu',value:C()[key]};
    const {obj,keys,caption}=BoardUI.dimensionsOnScreen();
    return {obj,name:caption[keys[key]]+(obj===BoardMode.work()?' obrysu':' płyty'),value:obj[keys[key]]};
  }
  function open(key){
    if(drag||labels[key].hidden||!C())return;
    const {obj,name,value}=target(key);
    dismiss();editing={key,c:C(),obj};
    input.value=String(value).replace('.',',');
    input.setAttribute?.('aria-label',name+' [mm]');
    form.hidden=false;labels[key].style.visibility='hidden';
    placeInput(labels[key]);
    input.focus({preventScroll:true});input.select();
  }
  function placeInput(label){
    const x=parseFloat(label.style.left),y=parseFloat(label.style.top);
    form.style.left=clamp(x,96,W-96)+'px';
    form.style.top=clamp(y,26,H-26)+'px';
  }
  function finish(save,focus=true){
    if(!editing)return;
    const {key,c,obj}=editing;
    editing=null;form.hidden=true;
    labels[key].style.visibility='';
    const raw=input.value.trim().replace(',','.');
    if(save&&c===C()&&obj===target(key).obj&&raw)apply(key,/^\d+(\.\d+)?$/.test(raw)?Number(raw):NaN);
    if(focus&&!labels[key].hidden)labels[key].focus({preventScroll:true});
  }
  function candidate(c,key,value){
    const next={...c,[key]:value};
    if(c.cabinetConfig?.purpose==='corner45'&&key!=='h')next.w=next.d=value;
    return next;
  }
  function problem(c){
    const t=cabBoard(c);
    if(c.w<=2*t+20||c.h<=2*t+20||c.d<=t+30)return 'Brak miejsca na płyty korpusu.';
    return CabinetUI.kitError(c,t,project.gap);
  }
  function contentsError(c){
    if(!ApplianceUI.valid(c))return 'Sprzęt nie mieści się w zabudowie.';
    const edited=BoardMode.problem(c);if(edited)return edited;
    const geometry=CabinetUI.resolveConstruction(c,project.board);
    const source={geometry,f:F(),full:furnitureLayout(F())};
    const panels=new Set(geometry.interior.map(p=>p.nodeId));
    let error='';
    visit(c.tree,n=>{
      if(error)return;
      if(n.axis&&!panels.has(n.id))error='Brak miejsca na półkę lub przegrodę. Zmień podział.';
      if(n.kind==='drawers'){
        const cell=drawerContext(c,n.id,source);
        if(!cell||!DrawerUI.layout(DrawerUI.config(n),cell).fits)error='Brak miejsca na szuflady.';
      }
    });
    if(error)return error;
    if(frontGroups(c,source).some(({l})=>!l.ok))return 'Brak miejsca na fronty. Zmień ich podział.';
    return '';
  }
  function apply(key,value){
    if(BoardUI.active())return BoardUI.applySize(key,value);
    const c=C();
    if(!c||extraSelected||value===c[key])return;
    const [min,max]=CabinetUI.sizeRange(c.cabinetConfig,key);
    const next=candidate(c,key,value);
    const error=!Number.isFinite(value)||value<min||value>max?
      'Wpisz wymiar od '+min+' do '+max+' mm.':problem(next);
    if(error){render();notify(error);return}
    // A cabinet opened from a wall must keep its room anchor and collision checks.
    return commit(()=>Object.assign(c,{w:next.w,h:next.h,d:next.d}),{resize:true});
  }

  function label(key,x,y,vertical=false,prefix=''){
    const el=labels[key],info=target(key),value=String(docMM(info.value)).replace('.',',')+' mm';
    el.hidden=false;el.textContent=prefix+value;
    el.title='Zmień wymiar · '+info.name.toLowerCase();
    el.setAttribute?.('aria-label',info.name+', '+value);
    const moving=drag?.type==='size'&&drag.key===key;
    el.className='size-label'+(vertical?' vertical':'')+(moving?' moving':'');
    const mx=vertical?18:43,my=vertical?43:18;
    el.style.left=clamp(x,mx,W-mx)+'px';el.style.top=clamp(y,my,H-my)+'px';
    if(editing?.key===key)placeInput(el);
  }
  function grip(key,sign,x,y,span,extent,single){
    const horizontal=key==='w',length=Math.min(24,span*.42);
    if(span<14)return;
    const dx=horizontal?0:length/2,dy=horizontal?length/2:0;
    const active=drag?.type==='size'&&drag.key===key&&drag.sign===sign;
    ctx.save();ctx.lineCap='round';
    line(x-dx,y-dy,x+dx,y+dy,'#fff',8);
    line(x-dx,y-dy,x+dx,y+dy,active?'#004f49':'#078679',5);
    ctx.restore();
    const board=single?cabBoard(C())*transform.s:0;
    edges.push({key,sign,x,y,board,extent,reach:single?span/2:Math.min(span/2,17)});
  }
  function paint(scene){
    const single=scene.single,frame=transform;
    if(!scene.locked||mode||!C()||extraSelected||scene.room&&!scene.side)return clear();
    if(BoardUI.has(C())||BoardMode.active()){
      if(!single||selectionType==='opening')return clear();
      const {x,y,w,h,obj}=BoardUI.dimensionsOnScreen();
      if(editing&&editing.obj!==obj)clear();
      edges=[];
      const top=frame.y-27,left=frame.x-27;
      dim(x,top,x+w,top,'');dim(left,y,left,y+h,'');
      label('w',x+w/2,top);label('h',left,y+h/2,true);
      return;
    }
    const box=single?{x:frame.x,y:frame.y,w:frame.w*frame.s,h:frame.h*frame.s}:
      hits.find(h=>h.fi===fi&&h.id===selectedSlot());
    if(!box)return clear();
    if(editing&&editing.c!==C())clear();
    const {x,y,w,h}=box,midX=x+w/2,midY=y+h/2;
    const left=single?x:frame.x+(frame.left||0)*frame.s;
    const twoRows=!single&&!scene.side&&scene.groups[0].items.some(item=>item.a.row==='upper');
    // Keep the dimension next to the chosen row when the space above it is free.
    const gap=single?Infinity:Math.min(Infinity,...hits.filter(other=>other!==box&&
      other.x<x+w-.01&&other.x+other.w>x+.01&&other.y<y).map(other=>y-other.y-other.h));
    const top=gap<38?frame.y:y;
    const dimY=top-(gap>=38?Math.min(26,gap/2):26);
    const reversed=scene.side==='top'||scene.side==='right';
    edges=[];
    dim(x,dimY,x+w,dimY,'');
    let labelX=midX;
    if(top<39&&top>=0)labelX+=midX<W/2?65:-65;
    if(dimY<71){
      const toggle=$('#frontVisibility'),lo=toggle.hidden?43:(toggle.offsetWidth||0)+60;
      labelX=Math.max(lo,labelX);
      const back=scene.side&&$('#roomNav .backPlan');
      if(back?.offsetWidth){
        const edge=back.getBoundingClientRect().left-canvas.getBoundingClientRect().left;
        const before=edge-45,after=edge+back.offsetWidth+45;
        if(labelX>before&&labelX<after){
          const useLeft=before>=lo&&labelX<edge+back.offsetWidth/2;
          labelX=useLeft||after>W-43?before:after;
        }
      }
    }
    label('w',labelX,dimY);
    if(single||reversed)grip('w',-1,x,midY,h,w,single);
    if(single||!reversed){
      const sideHeight=scene.plan?scene.groups[0].items[0].corner.k.arm*frame.s:h;
      grip('w',1,x+w,y+h-sideHeight/2,sideHeight,w,single);
    }
    if(scene.plan){
      // A corner is drawn from above. Its second plan axis is depth, never height.
      dim(x-20,y,x-20,y+h,C().d+' mm');
      const maxX=y+h+25>H-76?W-($('.canvas-actions').offsetWidth||0)-72:W-58;
      label('h',clamp(midX,58,maxX),y+h+25,false,'Wys. ');
    }else{
      const dimX=twoRows?left+frame.w*frame.s+25:left-25;
      dim(dimX,y,dimX,y+h,'');
      const nearEdge=x<38&&x>=0;
      const labelY=nearEdge?midY+(midY<H/2?72:-72):midY;
      label('h',dimX,twoRows?Math.min(labelY,H-105):labelY,true);
      grip('h',-1,midX,y,w,h,single);
      if(single)grip('h',1,midX,y+h,w,h,true);
    }
  }
  function edgeAt(p,e){
    if(mode||view!=='plan'||e.button>0)return;
    const tolerance=e.pointerType==='touch'?13:8;
    let closest,distance=Infinity;
    for(const edge of edges){
      const w=edge.key==='w',dx=Math.abs(p.x-edge.x),dy=Math.abs(p.y-edge.y);
      const across=w?dx:dy,along=w?dy:dx;
      const inside=edge.sign*(w?p.x-edge.x:p.y-edge.y)<0;
      const limit=Math.min(edge.extent*.35,inside?Math.max(tolerance,edge.board):tolerance);
      if(across<=limit&&along<=edge.reach&&across<distance){
        closest=edge;distance=across;
      }
    }
    return closest;
  }
  function start(edge,p,e){
    dismiss();
    const f=F(),c=C(),axis=edge.key==='w'?'x':'y';
    drag={...edge,type:'size',before:capture(),axis,start:p[axis],frame:transform,c,
      initial:c[edge.key],value:c[edge.key],anchor:rotatePlan(f,0,0).map((v,i)=>v+(i?f.y:f.x))};
    canvas.setPointerCapture(e.pointerId);
    canvas.style.cursor=axis==='x'?'ew-resize':'ns-resize';
  }
  function move(d,p){
    const delta=p[d.axis]-d.start,c=C(),f=F();
    if(c!==d.c||view!=='plan')return;
    const value=Math.abs(delta)<3?d.initial:clamp(Math.round(d.initial+d.sign*delta/d.frame.s),...CabinetUI.sizeRange(c.cabinetConfig,d.key));
    if(value===d.value)return;
    d.value=value;
    const next=candidate(c,d.key,value);
    if(problem(next))return;
    // The preview is scoped to one draw. Neither autosave nor undo sees a partial drag.
    const x=f.x,y=f.y;
    try{
      f.cabinets[ci]=next;
      if(wallEditing()){
        const a=rotatePlan(f,0,0);
        f.x=d.anchor[0]-a[0];f.y=d.anchor[1]-a[1];
      }
      draw();
    }finally{
      f.cabinets[ci]=c;f.x=x;f.y=y;
    }
  }
  function frame(d,single,plan){
    const tr={...d.frame};
    if(single){
      const c=C(),h=plan?c.d:c.h;
      if(d.sign<0)tr[d.axis]+=(d.initial-c[d.key])*tr.s;
      tr.w=c.w;tr.h=tr.top=h;
    }
    return tr;
  }
  function stop(d){
    drag=null;canvas.style.cursor='default';
    if(d.value===d.initial||d.c!==C()||view!=='plan')draw();
    else apply(d.key,d.value);
  }
  return {init,clear,paint,edgeAt,start,move,frame,stop,apply,contentsError};
})();
