'use strict';
// Measurements are derived from the same world boxes and panels as the renderer.
// The two tool switches and temporary labels never enter the project JSON.
const Guides=(()=>{
 let enabled=false,lifting=false;
 const lower=a=>a.z-(a.extra?0:supportHeight(a.c));
 const overlap=(a,b,c,d)=>a<d-.001&&b>c+.001;
 function initDrag(d){
   d.rise=0;d.lifting=lifting;
   for(const e of d.boxes){
     e.src=slotEntries(d.f).find(a=>a.id===e.a.id).c;
     e.base=lower(e.a);
     e.initial=e.src.lift;
   }
   return d;
 }
 function elevate(d,rise){
   if(!Number.isFinite(rise))return;
   let lo=-Infinity,hi=Infinity,lowLeg=false,highLeg=false;
   for(const {base} of d.boxes){
     lo=Math.max(lo,-base);hi=Math.min(hi,20000-base);
   }
   for(const [{a,box:b,leg:left},{a:q,box:v,leg:right}] of d.contacts){
     if(!overlap(b[0]+d.dx,b[2]+d.dx,v[0],v[2])||!overlap(b[1]+d.dy,b[3]+d.dy,v[1],v[3]))continue;
     if(q.z>=a.top&&q.z-a.top<hi){hi=q.z-a.top;highLeg=left||right}
     if(q.top<=a.z&&q.top-a.z>lo){lo=q.top-a.z;lowLeg=left||right}
   }
   const z=clamp(rise,lo,hi);
   if(rise<lo&&lowLeg||rise>hi&&highLeg)d.legStop=true;
   for(const {src,base,initial} of d.boxes){
     if(!z&&initial==null)delete src.lift;else src.lift=z?base+z:initial;
   }
   d.rise=z;d.moved=!!(d.dx||d.dy||z);d.blocked||=z!==rise;
 }
 function setHeight(value){
   const e=Surfaces.focus();
   if(!e||!Number.isFinite(value)||value<0||value>20000)return;
   const d=beginPlanDrag({f:e.f,a:isKitchen(e.f)||wallEditing()?e.a:null,before:capture(),moved:false});
   elevate(d,value-lower(e.a));
   endSingle(d);
 }
 function heightField(){
   const e=level==='room'&&!mode&&!Surfaces.active()&&Surfaces.focus();
   return e?'<div class="height-field">'+field('Od podłogi [mm]','lift',lower(e.a),0,20000)+'</div>':'';
 }
 function controls(doc){
   const tools=$('#measureTools'),lift=$('#liftTool'),measure=$('#measureTool');
   if(level!=='room'||mode||Surfaces.active())lifting=false;
   lift.hidden=doc||level!=='room'||!!mode||Surfaces.active();
   measure.hidden=view!=='plan';
   tools.hidden=doc||lift.hidden&&measure.hidden;
   lift.setAttribute?.('aria-pressed',String(lifting));
   measure.setAttribute?.('aria-pressed',String(enabled));
   if(!drag)feedback(null);
   if(doc)$('#plateSize').hidden=true;
 }
 function toggle(key){
   if(key==='measure')enabled=!enabled;else lifting=!lifting;
   render();
 }
 function distances(d){
   const r=project.room,g=[Infinity,Infinity,Infinity,Infinity,Infinity,Infinity],z=d.rise||0;
   const limit=(i,value)=>{if(value>=-.001)g[i]=Math.min(g[i],Math.max(0,value))};
   for(const [{a,box:b},{a:n,box:c}] of d.contacts){
     const x=b[0]+d.dx,y=b[1]+d.dy,u=b[2]+d.dx,v=b[3]+d.dy;
     const side=overlap(a.z+z,a.top+z,n.z,n.top);
     const alongX=overlap(x,u,c[0],c[2]),alongY=overlap(y,v,c[1],c[3]);
     if(side&&alongY){limit(0,x-c[2]);limit(1,c[0]-u)}
     if(side&&alongX){limit(2,y-c[3]);limit(3,c[1]-v)}
     if(alongX&&alongY){limit(4,a.z+z-n.top);limit(5,n.z-a.top-z)}
   }
   for(const {box:b,base} of d.boxes){
     const x=b[0]+d.dx,y=b[1]+d.dy,u=b[2]+d.dx,v=b[3]+d.dy;
     limit(0,x);limit(1,r.w-u);limit(2,y);limit(3,r.h-v);limit(4,base+z);
     for(const w of r.walls){
       // Clip an oblique partition to the current footprint on each axis.
       for(const axis of [0,1]){
         const [a,b,c,e]=axis?[w.y1,w.x1,w.y2,w.x2]:[w.x1,w.y1,w.x2,w.y2];
         const [min,max]=axis?[x,u]:[y,v];
         if(Math.max(b,e)<min||Math.min(b,e)>max)continue;
         const t1=b===e?0:clamp((min-b)/(e-b),0,1),t2=b===e?1:clamp((max-b)/(e-b),0,1);
         const p=a+(c-a)*t1,q=a+(c-a)*t2;
         limit(axis*2,(axis?y:x)-Math.max(p,q));limit(axis*2+1,Math.min(p,q)-(axis?v:u));
       }
     }
   }
   return g;
 }
 function feedback(d){
   const el=$('#moveGaps');
   el.hidden=!d?.boxes||!d.moved&&!d.blocked;
   if(el.hidden)return;
   const g=distances(d),floor=Math.min(...d.boxes.map(e=>e.base))+d.rise;
   el.innerHTML='<b>Od podłogi '+docMM(floor)+'</b>'+g.map((v,i)=>!Number.isFinite(v)||i===4&&v===floor?'':'<span>'+['←','→','↑','↓','Pod','Nad'][i]+' '+docMM(v)+'</span>').join('')+' mm';
 }
 function plate(p=BoardUI.current()){
   const el=$('#plateSize');
   el.hidden=view!=='iso'||!p||ViewTools.panel(selectedPanel(lastScene));
   if(!el.hidden)el.textContent=PanelModel.cut(p).concat(p[{x:'w',y:'d',z:'h'}[p.axis]]).map(docMM).join(' × ')+' mm';
 }
 // A cross-section through actual panel edges works for both generated and free boards.
 function gaps(boards,axis,other,limit,span){
   const size={x:'w',y:'d',z:'h'},len=size[axis],cross=size[other];
   const p=boards.filter(q=>q.axis===axis&&q[axis]>=0&&q[axis]+q[len]<=limit+.01);
   const lines=[0,span,...p.flatMap(q=>[q[other],q[other]+q[cross]])].sort((a,b)=>a-b);
   const unique=new Map();
   for(let j=1;j<lines.length;j++){
     const at=(lines[j-1]+lines[j])/2,room=lines[j]-lines[j-1];
     if(room<Math.min(24,span/4))continue;
     const row=p.filter(q=>q[other]<=at&&q[other]+q[cross]>=at).sort((a,b)=>a[axis]-b[axis]);
     let start=0;
     for(const q of [...row,null]){
       const end=q?q[axis]:limit;
       if(end-start>=1&&end-start<limit&&room>(unique.get(start+'/'+end)?.room||0))
         unique.set(start+'/'+end,{start,end,at,room});
       if(q)start=Math.max(start,end+q[len]);
     }
   }
   return [...unique.values()].sort((a,b)=>b.room-a.room).slice(0,30);
 }
 function paint(scene){
   plate(BoardUI.current()||(scene.single?selectedPanel(scene):null));
   feedback(drag);
   if(!scene.locked||!enabled||mode||drag?.boxes||Surfaces.active())return;
   const tr=transform,s=tr.s,placed=[];
   const measure=(x,y,n,vertical=false)=>{
     const label=String(docMM(n)),width=label.length*7+12,half=n*s/2;
     if(half<width/2+5||x<15||x>W-15||y<15||y>H-15)return;
     const w=vertical?10:width/2,h=vertical?width/2:10;
     if(x-w<2||y-h<2||x+w>W-2||y+h>H-2)return;
     if(placed.some(b=>Math.abs(x-b.x)<w+b.w+4&&Math.abs(y-b.y)<h+b.h+4))return;
     placed.push({x,y,w,h});
     ctx.save();ctx.translate(x,y);if(vertical)ctx.rotate(-Math.PI/2);
     line(-half,0,half,0,'#176e68',1);
     for(const dx of [-half,half])line(dx,-4,dx,4,'#176e68',1.5);
     rect(-width/2,-9,width,18,'#f8fffe','#9dcac4',.8);
     text(label,0,0,12,'#075b54');ctx.restore();
   };
   for(const g of scene.groups)for(const item of g.items){
     const c=item.c;
     if(!scene.single){
       const b=hits.find(b=>b.fi===g.index&&b.id===item.a.id||b.type==='furniture'&&b.i===g.index);
       if(!b)continue;
       if(scene.plan||g.index!==fi||item.a.id!==selectedSlot()||item.a.extra||BoardUI.has(c)){
         measure(b.x+b.w/2,b.y+b.h*.4,b.w/s);
         measure(b.x+b.w*.27,b.y+b.h/2,b.h/s,true);
       }
       if(scene.plan||b.w<130||b.h<100||item.a.extra)continue;
     }
     const b=scene.single?tr:hits.find(b=>b.fi===g.index&&b.id===item.a.id);
     if(!b)continue;
     const [u,v]=scene.single&&BoardUI.active()?({side:['y','z'],top:['x','y'],front:['x','z']})[BoardUI.view()]:scene.plan?['x','y']:['x','z'];
     const dims={x:c.w,y:c.d,z:c.h},w=dims[u],h=dims[v],panels=BoardMode.active()?BoardMode.work().panels:item.boards;
     if(scene.single&&(BoardUI.current()||selectionType==='opening')){
       measure(b.x+w*s/2,b.y+h*s+21,w);measure(b.x+w*s+23,b.y+h*s/2,h,true);
     }
     const flip=scene.side==='right'||scene.side==='top';
     const at=(i,n)=>i===u?b.x+(flip?w-n:n)*s:b.y+(i==='z'?h-n:n)*s;
     for(const [a,other] of [[u,v],[v,u]])for(const {start,end,at:pos,room} of gaps(panels,a,other,dims[a],dims[other])){
       const mid=(start+end)/2,offset=pos-room*(a===u?.13:.16);
       measure(at(u,a===u?mid:offset),at(v,a===v?mid:offset),end-start,a===v);
     }
   }
 }
 return {lower,initDrag,elevate,setHeight,heightField,controls,toggle,distances,feedback,plate,gaps,paint};
})();
