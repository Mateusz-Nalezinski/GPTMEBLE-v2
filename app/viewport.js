// One set of world-space placements in millimetres. A view can filter items,
// but never writes positions back to the project. X goes right, Y down the plan, Z up.
function resolveViewport(motion){
  // A move changes placement and neighbouring clearances only. Keep the board
  // calculation for this gesture, then discard it even if the drag is cancelled.
  const reuse=motion?.type==='single'||motion?.type==='furniture';
  const geometryByCabinet=reuse?(motion.geometryByCabinet??=new WeakMap()):null;
  const room=level==='room',single=level==='cabinet',locked=view==='plan';
  const side=room&&locked?roomSide:null;
  const plan=locked&&(room&&!side||single&&(BoardUI.active()?BoardUI.view()==='top':CornerUI.has(C())));
  const groups=[];
  for(const f of room?project.furniture:[F()]){
    if(!f)continue;
    const index=project.furniture.indexOf(f);
    const full=furnitureLayout(f);
    const layout=!room&&!single&&locked?full.arms[kitchenArm]:full;
    const origin=room?rotatePlan(f,0,0,full):[0,0];
    const visible=a=>{
      if(side)return Surfaces.visible(f,a,side,full);
      if(room&&locked&&planLayer!=='all')return Surfaces.inLayer(a,planLayer);
      return true;
    };
    const source=single?[{c:C(),id:C().id,x:0,y:0,z:0,top:C().h,i:ci}]:layout.items.filter(visible);
    const items=source.map(a=>{
      const c=a.c,part={fi:index,slot:c.id,i:a.i,extra:!!a.extra,arm:a.arm||0};
      const pose=itemPose(a);
      const bounds=room?roomBox(f,a,full):[a.x,a.y,a.x+c.w,a.y+c.d];
      if(a.extra)return {a,c,part,pose,bounds,...PanelModel.extra(f,a,full)};
      const geometry=geometryByCabinet?.get(c)||CabinetUI.resolveConstruction(c,project.board);
      geometryByCabinet?.set(c,geometry);
      const model=PanelModel.item(f,full,a,geometry,!single&&PanelModel.skipToe(a,layout));
      // A hidden front is not pickable. Keep its hardware in the closed pose.
      const insideHardware=!locked&&!showFronts?model.faces:[];
      return {a,c,part,pose,bounds,...model,insideHardware,faces:showFronts?model.faces:[]};
    });
    const shared=single?[]:[...layout.worktops,...layout.plinths].filter(visible).map(p=>{
      const top=layout.worktops.includes(p),sheet=PanelModel.shared(f,p,top,full);
      return {p,pose:itemPose(p),top,sheet,
        bounds:room?roomBox(f,{...p,c:p},full):[p.x,p.y,p.x+p.w,p.y+p.d]};
    });
    groups.push({f,index,layout,items,shared,x:room?origin[0]+f.x:0,y:room?origin[1]+f.y:0,angle:room?f.rotation:0});
  }
  if(room)attachFixtures(groups);
  const axis=room?(locked?side:lastSide)||'plan':single?
    (BoardUI.active()?({side:'left',top:'plan',front:'bottom'})[BoardUI.view()]:CornerUI.has(C())?'plan':'bottom'):
    kitchenArm?'left':'bottom';
  return {groups,room,single,locked,axis,side,plan,lines:room&&!side?roomLines(project.room):[]};
}
function itemPose(a){
  return {x:a.worldX??a.x,y:a.worldY??a.y,z:a.z,angle:a.angle||0};
}

// An independent top has no permanent owner. Show appliance previews only
// above a cabinet still touching it and fully covered by its footprint.
function attachFixtures(groups){
 const items=groups.flatMap(g=>g.items.map(item=>({item,side:facingWall(g.f,item.a)})));
 const bases=items.filter(({item})=>['sink','hob'].includes(item.c.cabinetConfig?.purpose));
 if(!bases.length)return;
 for(const {item,side} of items){
   if(Surfaces.piece(item.c)?.role!=='worktop')continue;
   const box=item.bounds,members=[];
   for(const {item:b,side:direction} of bases){
     const q=b.bounds;
     if(side!==direction||Math.abs(item.a.z-b.a.top)>.01||box[0]>q[0]||box[1]>q[1]||box[2]<q[2]||box[3]<q[3])continue;
     const x=({bottom:q[0]-box[0],left:q[1]-box[1],top:box[2]-q[2],right:box[3]-q[3]})[side];
     const y=({bottom:q[1]-box[1],left:box[2]-q[2],top:box[3]-q[3],right:q[0]-box[0]})[side];
     members.push({x,c:b.c,offset:y,depth:b.c.d});
   }
   if(members.length)item.fixtures=worktopFixtures({x:0,h:item.c.h,d:item.c.d,members});
 }
}
function worktopFixtures(p){
 const parts=[];
 const add=(pos,size,color,round=false)=>parts.push({pos,size,color,round});
 for(const a of p.members){
   const use=CabinetUI.config(a.c)?.purpose,w=a.c.w,z=p.h,dx=a.x-p.x,d=a.depth??p.d,y=a.offset||0;
   if(use==='hob')add([dx+w*.1,y+d*.15,z],[.8*w,d*.7,5],'#344446');
   if(use==='sink'){
     add([dx+w*.18,y+d*.22,z],[.64*w,d*.55,5],'#96aaa8');
     add([dx+w*.55,y+d*.75,z],[14,14,80],'#899d9a',true);
     add([dx+w*.55,y+d*.6,z+65],[14,d*.15,14],'#899d9a');
   }
 }
 return parts;
}
// Floor markings carry the real XY coordinates without assuming wall/door heights.
function roomLines(r){
 const {w,h}=r,lines=[];
 const add=(a,b,color='#405557',kind='wall')=>lines.push({a,b,color,kind});
 add([0,0],[w,0]);add([w,0],[w,h]);add([w,h],[0,h]);add([0,h],[0,0]);
 for(const wall of r.walls)add([wall.x1,wall.y1],[wall.x2,wall.y2]);
 for(const o of r.openings){
   const a=[o.x,o.y],horizontal=['top','bottom'].includes(o.side);
   const sign=['right','bottom'].includes(o.side)?-1:1;
   const point=(u,v)=>[o.x+(horizontal?u:v*sign),o.y+(horizontal?v*sign:u)];
   if(o.kind==='window')add(a,point(o.w,0),'#549aa7','window');
   else{
     add(a,point(o.w,0),'#e1e3e1','gap');
     add(a,point(0,o.w),'#7a948d','leaf');
     let prev=point(o.w,0);
     for(let i=1;i<=20;i++){
       const angle=i*Math.PI/40,next=point(o.w*Math.cos(angle),o.w*Math.sin(angle));
       add(prev,next,'#7a948d','arc');prev=next;
     }
   }
 }
 return lines;
}

// Map room plan and elevation axes once at the scene root. The camera, mesh
// picking, projected drag vectors and Canvas all use this convention.
function viewBasis(axis){
  const reverse=axis==='plan'||axis==='top'||axis==='right';
  const lateral=axis==='left'||axis==='right';
  return {reverse,lateral,project:([x,y,z])=>lateral?[y,reverse?x:-x,z]:[x,reverse?-y:y,z]};
}
function fixedCamera(camera,frame){
  const {x,y,s,top,axis}=frame,halfW=W/(2*s),halfH=H/(2*s);
  const u=(W/2-x)/s,v=(H/2-y)/s,z=top-v;
  const far=1000000,distance=far/2;
  Object.assign(camera,{left:-halfW,right:halfW,bottom:-halfH,top:halfH,near:1,far});
  camera.up.set(0,1,0);
  if(axis==='plan'){
    camera.up.set(0,0,-1);
    camera.position.set(u,distance,v);camera.lookAt(u,0,v);
  }else if(axis==='left'||axis==='right'){
    const sign=axis==='left'?1:-1;
    camera.position.set(sign*distance,z,-sign*u);camera.lookAt(0,z,-sign*u);
  }else{
    camera.position.set(u,z,distance);camera.lookAt(u,z,0);
  }
  camera.updateProjectionMatrix();camera.updateMatrixWorld();
}

// Coordinates in mm. Keep the model X, depth, height independent of Three.js.
function drawerPreview(c,op,d,context,fit){
  const {p,boards,hardware,travel,y,z}=d.build;
  const objects=[...boards,...hardware];
  return {x:context.x,y,z,w:context.w,h:Math.max(0,...objects.map(b=>b.z+b.h-z)),
    depth:Math.max(0,...objects.map(b=>b.y+b.d-y)),wood:!!p.wood,travel};
}

// Intersect a pointer ray with the drag plane. Rendering uses (X,Z,-Y) in Three.js.
function roomDragDelta(point,normal,{origin,direction},sign){
  const denominator=direction.dot(normal);
  if(Math.abs(denominator)<1e-6)return null;
  const t=point.clone().sub(origin).dot(normal)/denominator;
  if(!Number.isFinite(t)||t<0)return null;
  const delta=origin.clone().addScaledVector(direction,t).sub(point);
  return [Math.round(delta.x),Math.round(-delta.z*sign)].map(v=>v||0);
}
const Studio3D=(()=>{
  let api=null,loading=false,failed=false,visible=false;
  function show(resolved,frame){
    if(failed||typeof WebGL2RenderingContext==='undefined')return false;
    if(typeof ThreeView==='undefined'){
      if(!loading){
        loading=true;
        const script=document.createElement('script');
        script.src='three.min.js';
        script.onload=()=>{loading=false;draw()};
        script.onerror=()=>{failed=true};
        document.head.append(script);
      }
      return false;
    }
    try{
      if(!api)api=create(ThreeView);
      api.refresh(resolved,frame);visible=true;return true;
    }catch(error){console.warn('3D',error);failed=true;hide();return false}
  }
  function hide(){
    visible=false;
    if(api)api.pause();
    $('#orbit').hidden=true;$('#angles').hidden=true;
  }
  function create(T){
    const el=$('#orbit'),gl=el.getContext('webgl2',{antialias:true,alpha:true});
    if(!gl)throw Error('WebGL 2');
    const renderer=new T.WebGLRenderer({canvas:el,context:gl,antialias:true});
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(38,1,1,100000);
    const ortho=new T.OrthographicCamera(-1,1,1,-1,1,1000000);
    let locked=false,topPreset=false,basis=viewBasis('bottom');
    const orbit=new T.OrbitControls(camera,el),ray=new T.Raycaster();
    const model=new T.Group(),cube=new T.BoxGeometry(),edges=new T.EdgesGeometry(cube);
    const rod=new T.CylinderGeometry(.5,.5,1,24),plane=new T.PlaneGeometry();
    const vec=(x,y,z)=>new T.Vector3(x,z,-y);
    const lines=new T.LineBasicMaterial({color:0x433520,transparent:true,opacity:.23});
    const highlight=new T.LineBasicMaterial({color:0x00766b});
    const clear=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false,side:T.DoubleSide});
    const sky=new T.Color(0xeff3f6);
    scene.add(model,new T.HemisphereLight(0xfffcf6,0xc3cbc9,1.95));
    const key=new T.DirectionalLight(0xfff5e1,2.1);
    key.position.set(-4,7,5);scene.add(key);
    const fill=new T.DirectionalLight(0xe3f2ff,.85);
    fill.position.set(6,3,-4);scene.add(fill);
    const cache=new Map();
    function texture(vertical){
      const paper=document.createElement('canvas');paper.width=paper.height=512;
      const pen=paper.getContext('2d',{willReadFrequently:true});pen.fillStyle='#dbb98d';pen.fillRect(0,0,512,512);
      if(vertical){pen.translate(512,0);pen.rotate(Math.PI/2)}
      let seed=5;
      const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
      for(let i=0;i<1650;i++){
        const y=rnd()*512;
        pen.strokeStyle=rnd()>.45?'#88552024':'#fff4dd30';pen.lineWidth=.2+rnd()*1.5;
        pen.beginPath();
        for(let x=0;x<=512;x+=8)pen.lineTo(x,y+3*Math.sin(x/79+y/41)+7*Math.sin(x/151+y/16)+rnd());
        pen.stroke();
      }
      const map=new T.CanvasTexture(paper);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map;
    }
    const grain=[texture(false),texture(true)];
    // Contact shade below the model. Kept outside the pick list and camera bounds.
    const paper=document.createElement('canvas');paper.width=paper.height=128;
    const pen=paper.getContext('2d',{willReadFrequently:true}),fade=pen.createRadialGradient(64,64,1,64,64,64);
    fade.addColorStop(0,'rgba(39,46,36,.4)');fade.addColorStop(1,'rgba(39,46,36,0)');
    pen.fillStyle=fade;pen.fillRect(0,0,128,128);
    const shade=new T.Mesh(plane,new T.MeshBasicMaterial({map:new T.CanvasTexture(paper),transparent:true,depthWrite:false}));
    shade.rotation.x=-Math.PI/2;scene.add(shade);
    function material(color,wood,active){
      const id=[locked,color,wood,active].join('/');
      if(!cache.has(id))cache.set(id,locked?new T.MeshBasicMaterial({
        color:wood==null?color:0xffffff,map:wood==null?null:grain[wood],
        polygonOffset:true,polygonOffsetUnits:1,polygonOffsetFactor:1
      }):new T.MeshStandardMaterial({
        color:wood==null?color:0xffffff,map:wood==null?null:grain[wood],roughness:.72,
        emissive:active?0x00312b:0,polygonOffset:true,polygonOffsetUnits:1,polygonOffsetFactor:1
      }));
      return cache.get(id);
    }
    let meshes=[],moving=[],extensions=[],scope='',base=1,bounds,setting=false;
    const paint=()=>{
      renderer.render(scene,locked?ortho:camera);
      if(!locked)BoardArrows.paint(point=>{
        const local=vec(...point).multiply(model.scale).applyMatrix4(camera.matrixWorldInverse);
        const distance=-local.z;
        const ndc=local.applyMatrix4(camera.projectionMatrix);
        return [(1+ndc.x)*W/2,(1-ndc.y)*H/2,distance];
      });
    };
    function position(preset){
      const center=bounds.getCenter(new T.Vector3());
      const side=basis.reverse?-1:1;
      const corner=level==='cabinet'&&CornerUI.has(C());
      const gas=level==='cabinet'&&gasDemo&&frontGroups(C()).some(g=>g.l.plans.some(p=>p.gas));
      const iso=corner?[1,.48,side]:gas?[0,0,1]:basis.lateral?[side,.55,0]:basis.reverse||level==='room'?[0,1.15,1]:[.62,.45,1];
      const dir=({front:[0,0,1],side:[side,0,0],top:[0,1,.0001],iso})[preset];
      const forward=dir?new T.Vector3(...dir).normalize():camera.position.clone().sub(orbit.target).normalize();
      const right=new T.Vector3().crossVectors(camera.up,forward).normalize();
      const up=new T.Vector3().crossVectors(forward,right);
      const half=bounds.getSize(new T.Vector3()).multiplyScalar(.5);
      const tan=Math.tan(camera.fov*Math.PI/360);
      base=1;
      for(const x of [-half.x,half.x])for(const y of [-half.y,half.y])for(const z of [-half.z,half.z]){
        const v=new T.Vector3(x,y,z);
        base=Math.max(base,v.dot(forward)+1.2*Math.max(Math.abs(v.dot(right))/camera.aspect,Math.abs(v.dot(up)))/tan);
      }
      // Frame the reachable front corners at the initial angle without moving the camera on click.
      if(preset)for(const point of extensions){
        const v=point.clone().multiply(model.scale).sub(center);
        base=Math.max(base,v.dot(forward)+1.12*Math.max(Math.abs(v.dot(right))/camera.aspect,Math.abs(v.dot(up)))/tan);
      }
      setting=true;orbit.target.copy(center);camera.position.copy(center).addScaledVector(forward,base);
      orbit.minDistance=base*.12;orbit.maxDistance=base*4;
      camera.far=Math.max(100000,base*7);camera.updateProjectionMatrix();orbit.update();
      setting=false;percent();paint();
    }
    function percent(){$('#zoomLevel').textContent=Math.round(100*base/orbit.getDistance())+'%'}
    orbit.addEventListener('change',()=>{if(!setting&&visible&&!locked){percent();paint()}});
    function adjust(a){
      if(a==='fit'){if(meshes.length)bounds.setFromObject(model);return position()}
      if(a.startsWith('cam-')){
        if(topPreset!==(a==='cam-top')){topPreset=a==='cam-top';refresh()}
        return position(a.slice(4));
      }
      camera.position.sub(orbit.target).multiplyScalar(a==='zoomin'?.83:1.2).add(orbit.target);
      orbit.update();
    }
    function place(parent,pos,size,color,data,wood,shape=cube){
      if(size.some(v=>!Number.isFinite(v)||v<=0))return;
      const [x,y,z]=pos,[w,d,h]=size;
      const active=data&&(Surfaces.active()?Surfaces.selected(data.fi,data.slot):level==='room'?data.fi===fi&&(!isKitchen(F())||data.slot===selectedSlot()):level==='furniture'?
        data.slot===selectedSlot():data.id===selected&&data.type===selectionType&&PreviewMotion.matches(data));
      const mesh=new T.Mesh(shape,material(color,wood,!!active));
      mesh.position.copy(vec(x+w/2,y+d/2,z+h/2));mesh.scale.set(w,h,d);
      if(shape===cube)mesh.add(new T.LineSegments(edges,active?highlight:lines));
      parent.add(mesh);mesh.userData.part=data;meshes.push(mesh);return mesh;
    }
    // CAD is a rigid visual layer. Never infer board dimensions, movement or drilling from a mesh.
    const cadMetal=new T.MeshStandardMaterial({color:0xb0bcc4,roughness:.36,metalness:.22,side:T.DoubleSide});
    function modelAt(parent,asset,key,center,data,angle=0,axis=new T.Vector3(0,1,0)){
      const m=new T.Mesh(asset.shape,cadMetal);
      m.setRotationFromMatrix(asset.rotation);
      const turn=new T.Quaternion().setFromAxisAngle(axis,angle);
      m.quaternion.premultiply(turn);
      m.position.copy(vec(...center)).add(vec(...asset.shift).applyQuaternion(turn));
      m.userData.part={...data,cad:key,cadSource:asset.source};parent.add(m);meshes.push(m);
      return m;
    }
    function drawerCad(parent,group,d,cell,data){
      if(locked)return;
      const key=GtvCad.drawerKey(d),asset=GtvCad.mesh(T,key);
      if(!asset)return;
      const {nl,y,z,p}=d.build,[width,depth,h]=asset.size;
      if(Math.abs(depth-nl)>15||h>p.required+2)return;
      const floor=p.ball?z+(d.row.boxHeight-h)/2:z;
      if(asset.groups){
        const mid=new T.Group();parent.add(mid);
        const stages=[parent,mid,group],[sx,sy,sz]=asset.shift;
        for(const q of asset.groups){
          const [dx,dy,dz]=q.offset;
          modelAt(stages[q.motion],q.asset,key,[cell.x+q.side*cell.w+dx+sx,y+dy+sy,floor+dz+sz],
            {...data,component:q.motion===0?'fixedRunner':'drawerHardware',fitting:key,stage:q.motion});
        }
        return {mid};
      }
      // A single rigid kit can only represent a matching cabinet in the closed pose.
      if(width>cell.w+1||width<cell.w-2*(p.bottomLoss||p.loss||40))return;
      return modelAt(parent,asset,key,[cell.x+cell.w/2,y+depth/2,floor+h/2],
        {...data,component:'drawerHardware',fitting:key});
    }
    function drawer(parent,c,n,op,d,cell,context,fit){
      const group=new T.Group();parent.add(group);
      const data={...cell,motion:'drawer',index:d.index};
      const {y,travel,hardware}=d.build;
      if(!locked&&level==='cabinet')for(const edge of [d.x,d.x+d.w])for(const offset of [d.y,d.y+d.h])
        extensions.push(vec(edge,y-context.board-travel,c.h-offset));
      const facade={...data,component:'facade'};
      if(d.profile){
        const q=d.profile;
        place(group,[q.x,q.y,q.z],[q.w,q.d,q.h],q.color,facade);
      }else placePanel(group,d.sheet,facade);
      for(const p of d.sheets)placePanel(group,p,{...cell,component:'drawerBoard'});
      const cad=drawerCad(parent,group,d,context,data),schematic=[];
      if(!cad?.mid)for(const q of hardware)schematic.push(place(q.fixed?parent:group,[q.x,q.y,q.z],[q.w,q.d,q.h],q.color,
        {...data,component:q.fixed?'fixedRunner':'drawerHardware',fitting:q.name}));
      const switchModel=u=>{
        if(!cad)return;
        if(cad.mid){cad.mid.position.z=travel*u*u*(3-2*u)/2;return}
        cad.visible=u===0;
        for(const m of schematic)if(m)m.visible=!cad.visible;
      };
      switchModel(0);
      if(!locked&&c===C())moving.push(()=>{
        const u=PreviewMotion.at('drawer',n.id,d.index);
        switchModel(u);group.position.z=travel*u*u*(3-2*u);
      });
    }
    const rawEdge=new T.MeshBasicMaterial({color:0xe32a35});
    function markEdges(mesh,p,c){
      if(locked||!showRaw||!mesh)return;
      const raw=p.markRaw===false?[]:c?CabinetUI.visibleRaw(p,c):p.raw;
      if(!raw.length)return;
      const base=mesh.material;
      mesh.material=Array.from({length:6},(_,i)=>raw.includes(i)?rawEdge:base);
    }
    // U-shaped boards need explicit triangles. Other contours fan from point zero.
    const temporary=[];
    function contour(parent,p,color,data,wood){
      const shape=cube.clone(),xyz=[],uv=[],points=p.points;
      const Attr=cube.attributes.position.constructor;
      shape.setIndex(null);shape.clearGroups();
      function tri(a,b,c,red=false){
        const slot=red&&!locked&&showRaw?1:0,last=shape.groups.at(-1);
        if(last?.materialIndex===slot)last.count+=3;
        else shape.addGroup(xyz.length/3,3,slot);
        for(const [x,y,z] of [a,b,c]){
          xyz.push(x,z,-y);uv.push(x/900,(y+z)/900);
        }
      }
      const floor=points.map(pt=>[...pt,p.z]),cap=points.map(pt=>[...pt,p.z+p.h]);
      if(p.triangles)for(const [a,b,c] of p.triangles){
        tri(cap[a],cap[b],cap[c]);tri(floor[a],floor[c],floor[b]);
      }else for(let i=1;i<points.length-1;i++){
        tri(cap[0],cap[i],cap[i+1]);tri(floor[0],floor[i+1],floor[i]);
      }
      for(let i=0;i<points.length;i++){
        const j=(i+1)%points.length,red=p.markRaw!==false&&p.raw.includes(i);
        tri(floor[i],floor[j],cap[j],red);tri(floor[i],cap[j],cap[i],red);
      }
      shape.setAttribute('position',new Attr(new Float32Array(xyz),3));
      shape.setAttribute('uv',new Attr(new Float32Array(uv),2));
      shape.deleteAttribute('normal');shape.computeVertexNormals();shape.computeBoundingSphere();
      const mesh=new T.Mesh(shape,[material(color,wood,false),rawEdge]);
      const wire=new T.EdgesGeometry(shape);temporary.push(shape,wire);
      mesh.add(new T.LineSegments(wire,lines));parent.add(mesh);
      mesh.userData.part=data;meshes.push(mesh);return mesh;
    }
    // Markers are children of the unit cube. They follow rotation, door motion and drawer travel.
    function onFace(mesh,p,face,u,v,width,height,color,round=false){
      const x=face[0]==='X',sign=face[1]==='+'?1:-1;
      const m=new T.Mesh(round?rod:cube,material(color,null,false));
      const n=.5+height/2/(x?p.w:p.d);
      if(x){
        m.position.set(sign*n,v/p.h-.5,sign*(.5-u/p.d));
        if(round)m.rotation.z=Math.PI/2;
        m.scale.set((round?width/p.h:height/p.w),round?height/p.w:width/p.h,width/p.d);
      }else{
        m.position.set(sign*(.5-u/p.w),v/p.h-.5,-sign*n);
        if(round)m.rotation.x=Math.PI/2;
        m.scale.set(width/p.w,round?height/p.d:width/p.h,round?width/p.h:height/p.d);
      }
      mesh.add(m);return m;
    }
    function placePanel(parent,p,data,c=null,position=[p.x,p.y,p.z]){
      const pick={...data,panelId:p.uid,edgeFaces:PanelModel.edgeFaces[p.axis]},wood=p.material==='Dąb naturalny'?Number(p.vertical):null;
      if(BoardMode.active()&&BoardMode.linked(BoardMode.panelId(p))){pick.type='panel';pick.id=BoardMode.panelId(p)}
      if(p.points){
        // Two triangles per segment follow the two caps.
        pick.capTriangles=2*(p.points.length-2);
        const shape=p.notch?{...p,triangles:[[0,1,4],[0,4,5],[1,2,3],[1,3,4],[0,5,6],[0,6,7]]}:p;
        return contour(parent,shape,p.color,pick,wood);
      }
      const mesh=place(parent,position,[p.w,p.d,p.h],p.color,pick,wood);
      markEdges(mesh,p,c);
      if(mesh&&!locked&&showMounts&&level==='cabinet'){
        for(const o of [...p.autoHoles,...p.axes])
          onFace(mesh,p,o.face,o.u,o.v,o.diameter||5,1,o.diameter?'#08625b':'#b65b12',true);
      }
      return mesh;
    }
    function cornerFittings(parent,m,f,pick){
      const leaf=new T.Group(),wall=new T.Group();
      parent.add(leaf,wall);
      const position=(group,p)=>{group.rotation.y=p.angle;group.position.set(p.x,0,-p.y)};
      position(wall,CornerUI.pose(m,f,0));
      const key='ZM-HCKT165-3DBEO-S',cad=!m.diag&&GtvCad.mesh(T,key);
      const main=!m.fold||f===m.faces[m.k.hand==='left'?0:1];
      const info=cornerPart=>({...pick,component:'frontHardware',cornerPart,preview:true});
      const edge=f.w/2,rear=m.diag&&m.k.hand==='right'?-1:1;
      const inset=Math.min(f.h/4,100),levels=[f.z+inset,f.z+f.h-inset];
      const joints=[];
      function cup(x,z,sign,role){
        const y=rear*f.d/2,meta=info(role);
        const disk=(u,v,r,h,color)=>{
          const plate=place(leaf,[u-r/2,y+rear*h/2-h/2,v-r/2],[r,h,r],color,meta,null,rod);
          plate.rotation.x=Math.PI/2;plate.scale.set(r,h,r);
        };
        disk(x,z,35,3,'#a8b7c1');disk(x,z,22,6,'#687d89');
        place(leaf,[x+sign*9-6,y+(rear<0?-2:0),z-27],[12,2,54],'#b4bec6',meta);
        for(const v of [-22.5,22.5])disk(x+sign*9,z+v,6,4,'#74828b');
      }
      for(const z of levels){
        if(main){
          if(cad?.cup){
            const center=[-edge+f.d-project.gap+cad.wallOffset,f.d/2+cad.size[1]/2-12,z];
            modelAt(wall,cad,key,center,info('arm'));
            modelAt(leaf,cad.cup,key,center,info('cup'));
          }else{
            cup(-edge+22,z,1,'cup');
            place(wall,[-edge+10,rear>0?f.d/2:-f.d/2-55,z-10],[14,55,20],'#87969e',info('arm'));
          }
          joints.push({bar:place(parent,[0,0,0],[12,10,1],'#97a5ae',info('link')),z,main:true});
        }
        if(m.fold){
          if(main){
            place(leaf,[edge-50,f.d/2,z-16],[50,5,32],'#8a9ba5',info('KT135-plate'));
            joints.push({bar:place(parent,[0,0,0],[15,11,1],'#b0bfc9',info('KT135-link')),z});
          }else cup(edge-22,z,-1,'KT135-cup');
        }
      }
      const at=(p,x,y,z)=>vec(p.x+x*Math.cos(p.angle)-y*Math.sin(p.angle),p.y+x*Math.sin(p.angle)+y*Math.cos(p.angle),z);
      return (p,u)=>{
        position(leaf,p);
        for(const j of joints){
          const other=m.faces.find(q=>q!==f);
          const A=j.main?at(CornerUI.pose(m,f,0),-edge+18,rear*(f.d/2+16),j.z):at(p,edge-25,f.d/2+4,j.z);
          const B=j.main?at(p,-edge+22,rear*(f.d/2+4),j.z):at(CornerUI.pose(m,other,u),other.w/2-22,other.d/2+4,j.z);
          j.bar.position.copy(A).lerp(B,.5);j.bar.scale.z=Math.max(.001,A.distanceTo(B));
          j.bar.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),B.sub(A).normalize());
        }
      };
    }
    function corner(parent,c,data,m){
      for(const p of m.pieces){
        if(!p.uid){
          if(p.points)contour(parent,p,'#8a999b',data);
          else place(parent,[p.x,p.y,p.z],[p.w,p.d,p.h],'#8a999b',data,null,rod);
          continue;
        }
        const pos=p.angle?[p.x-p.w/2,p.y-p.d/2,p.z]:[p.x,p.y,p.z];
        const mesh=placePanel(parent,p,data,null,pos);
        if(p.angle)mesh.rotation.y=p.angle;
      }
      if(!showFronts&&locked)return;
      for(const f of m.faces){
        const pick={...data,type:'cell',id:c.tree.id,index:f.index,motion:'kit'};
        const mesh=showFronts&&placePanel(parent,f,pick,null,[0,0,f.z]);
        const fittings=!locked&&cornerFittings(parent,m,f,showFronts?pick:{...data,type:'cell',id:c.tree.id});
        const set=u=>{
          const p=CornerUI.pose(m,f,u);
          if(fittings)fittings(p,u);
          if(mesh){mesh.rotation.y=p.angle;mesh.position.set(p.x,f.z+f.h/2,-p.y)}
        };
        set(0);
        if(mesh&&!locked&&level==='cabinet'){
          for(const u of [.5,1]){
            const p=CornerUI.pose(m,f,u);
            for(const sign of [-1,1])for(const z of [f.z,f.z+f.h])
              extensions.push(vec(p.x+sign*f.w*Math.cos(p.angle)/2,p.y+sign*f.w*Math.sin(p.angle)/2,z));
          }
          moving.push(()=>set(PreviewMotion.at('kit',c.tree.id,f.index)));
        }
      }
    }
    function baskets(parent,c,data,t){
      const k=c.cabinetConfig,side=k.hand==='left'?1:-1;
      const opening=c.w-k.blind,w=Math.min(opening-65,(c.w-3*t-75)/2),d=c.d-85;
      if(w<70||d<60)return;
      const source=side===1?c.w-w-38:38;
      for(const z of [t+16,c.h/2]){
        const count=k.baskets==='slide'?2:1;
        for(let i=0;i<count;i++){
          const group=new T.Group();parent.add(group);
          const x=source-i*side*(w+15);
          if(count===1){
            const points=[[x+w/2,25+d/2]];
            for(let j=0;j<=48;j++){
              const a=j*Math.PI/24,r=.49-.25*Math.max(0,Math.sin(a+side*.4))**12;
              points.push([x+w*(.5+r*Math.cos(a)),25+d*(.5+r*Math.sin(a))]);
            }
            contour(group,{points,z,h:30,raw:[]},'#b8c2bf',data);
          }else{
            place(group,[x,25,z],[w,d,10],'#b8c2bf',data);
            for(const y of [25,d+17])place(group,[x,y,z+10],[w,8,66],'#9da9ac',data);
            for(const xx of [x,x+w-8])place(group,[xx,25,z+10],[8,d,66],'#9da9ac',data);
          }
          if(!locked&&level==='cabinet')moving.push(()=>{
            const a=showFronts?PreviewMotion.at('kit',c.tree.id,1):0;
            const u=Math.max(0,(a-.52)/.48);
            group.position.z=i?0:u*(d+30);
            group.position.x=i?side*(w+15)*Math.max(0,(u-.9)*10):0;
          });
        }
      }
    }
    // Simplified links join the real carcass and front anchors. No dimension is taken from a mesh.
    function faceHardware(parent,mesh,group,d,data){
      const {l,cfg,cell}=group,plan=l.plans[d.index],p=d.sheet;
      const links=[];
      const key=GtvCad.frontKey(cfg,d,plan),asset=GtvCad.mesh(T,key);
      const cad=[],first=meshes.length,child=mesh?.children.length??0;
      const link=(x,y,z,point,color,meta=data)=>{
        const start=vec(x,y,z),arm=place(parent,[0,0,0],[12,10,1],color,meta);
        links.push(pts=>{
          const end=point(pts);
          arm.position.copy(start).lerp(end,.5);
          arm.scale.z=Math.max(.001,start.distanceTo(end));
          arm.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),end.sub(start).normalize());
        });
      };
      const side=(right,z,offset)=>{
        const x=cell.x+(right?cell.w:0),sign=right?-1:1;
        place(parent,[right?x-4:x,offset-10,z-21],[4,24,42],'#aab4bb',data);
        place(parent,[right?x-13:x+4,offset-7,z-7],[9,16,14],'#778991',data);
        return x+sign*11;
      };
      if(plan?.gas||plan?.foldLift&&!d.panel){
        const {hinge,inset}=plan.gas||plan.foldLift;
        const top=p.z+p.h-(cell.y-d.y),back=p.y+p.d;
        const preview=!plan.code;
        const info={...data,preview,component:preview?'frontPreview':'frontHardware'};
        const fitting=GtvCad.mesh(T,hinge);
        const origin=vec(p.x,back,p.z+p.h);
        const turn=new T.Quaternion(),across=new T.Vector3(1,0,0);
        const normal=new T.Vector3(0,0,1);
        // Rotate a left-hand mounting plate onto the underside of the top board.
        // The cups move with the rear surface, independently of the gas spring.
        for(const x of [p.x+inset,p.x+p.w-inset]){
          const arm={...info,hingePart:'arm'},cup={...info,hingePart:'cup'};
          const level=top-(fitting?.wallOffset??5);
          let cap;
          if(fitting?.cup){
            const centre=[x,back+fitting.size[1]/2-12,level];
            modelAt(parent,fitting,hinge,centre,arm,-Math.PI/2,normal);
            cap=modelAt(parent,fitting.cup,hinge,centre,cup,-Math.PI/2,normal);
          }else{
            place(parent,[x-12,back+4,top-12],[24,56,12],'#8b989e',arm);
            cap=place(parent,[x-25,back,p.z+p.h-36],[50,4,30],'#b0bdc4',cup);
            if(mesh)onFace(mesh,p,'Y+',p.x+p.w-x,p.h-22,35,6,'#768690',true);
          }
          const initial=cap.quaternion.clone(),rel=cap.position.clone().sub(origin);
          links.push(pts=>{
            const down=pts[7].clone().sub(pts[4]).normalize();
            turn.setFromAxisAngle(across,Math.atan2(-down.z,-down.y));
            cap.position.copy(rel).applyQuaternion(turn).add(pts[4]);
            cap.quaternion.copy(initial).premultiply(turn);
          });
          link(x,back+6,level,pts=>pts[4].clone().lerp(pts[5],(x-p.x)/p.w)
            .addScaledVector(pts[7].clone().sub(pts[4]).normalize(),21),'#9aa9ae',info);
        }
        if(plan.gas){
          // GTV 2025, p. 117, 90°: H=237, L=60, C=12. Ball seats are
          // offsets in the supplied model, not pilot holes in the boards.
          const {side:offsetY,H,L,pitch}=plan.gas.mount;
          const x=cell.x+18.05;
          const fixed=vec(x,offsetY,top-H);
          const lid=vec(x,back+16.1,top-L-pitch/2).sub(origin);
          const parts=['sidePlate','piston','cylinder','lidPlate'];
          const tag=i=>({...info,gasPart:parts[i]});
          const spring=asset?.gas;
          if(spring){
            const bodies=spring.map((piece,i)=>modelAt(parent,piece,key,[0,0,0],tag(i)));
            const initial=bodies.map(m=>m.quaternion.clone());
            const reference=new T.Vector3(0,-9.9,248.8).normalize();
            const offset=vec(...asset.shift);
            bodies[0].position.copy(fixed).add(offset);
            bodies[1].position.copy(bodies[0].position);
            const bracket=new T.Quaternion().setFromAxisAngle(across,-Math.PI/2);
            links.push(pts=>{
              const end=lid.clone().applyQuaternion(turn).add(pts[4]);
              const align=new T.Quaternion().setFromUnitVectors(reference,end.clone().sub(fixed).normalize());
              for(const i of [1,2])bodies[i].quaternion.copy(initial[i]).premultiply(align);
              bodies[2].position.copy(end).add(offset);
              bodies[3].position.copy(bodies[2].position);
              bodies[3].quaternion.copy(initial[3]).premultiply(bracket).premultiply(turn);
            });
          }else{
            // Offline and draft previews use the same two anchor points.
            place(parent,[cell.x,offsetY-12,top-H-12],[18.05,24,24],'#85949c',tag(0));
            const piston=place(parent,[0,0,0],[6,6,1],'#adbbc5',tag(1),null,rod);
            const tube=place(parent,[0,0,0],[15,15,1],'#697d88',tag(2),null,rod);
            const plate=place(parent,[0,0,0],[16,16,46],'#87969e',tag(3));
            const up=new T.Vector3(0,1,0);
            links.push(pts=>{
              const end=lid.clone().applyQuaternion(turn).add(pts[4]);
              const direction=end.clone().sub(fixed),length=direction.length();
              direction.normalize();
              const tubeLength=Math.min(138,length*.94),shaft=length-tubeLength;
              piston.position.copy(fixed).addScaledVector(direction,shaft/2);
              tube.position.copy(end).addScaledVector(direction,-tubeLength/2);
              piston.scale.y=shaft;tube.scale.y=tubeLength;
              piston.quaternion.setFromUnitVectors(up,direction);tube.quaternion.copy(piston.quaternion);
              plate.position.copy(end).add(new T.Vector3(-6,0,8).applyQuaternion(turn));
              plate.quaternion.copy(turn);
            });
          }
          return pts=>{for(const move of links)move(pts)};
        }
      }
      if(plan?.vim){
        // Keep both supplied poses rigid. Only the connecting links interpolate.
        const endPoses=[[],[]],level=p.z+2;
        for(const right of plan.qty===1?[false]:[false,true]){
          const x=cell.x+(right?cell.w-11:11);
          link(x,45,level+plan.vim.H+10,pts=>pts[4].clone().lerp(pts[5],(x-p.x)/p.w)
            .lerp(pts[7].clone().lerp(pts[6],(x-p.x)/p.w),1-plan.vim.L/p.h),'#8f999f');
        }
        for(const phase of [0,1]){
          const stayKey=plan.visuals[phase],hingeKey=plan.visuals[phase+2];
          const stay=GtvCad.mesh(T,stayKey),hinge=GtvCad.mesh(T,hingeKey);
          if(stay){
            const [a,b,c]=stay.centre;
            for(const right of plan.qty===1?[false]:[false,true]){
              const x=cell.x+(right?cell.w-11-c:11+c);
              const body=modelAt(parent,stay,stayKey,[x,45-a,level+plan.vim.H+10+b],data);
              if(!right)body.scale.z=-1;
              endPoses[phase].push(body);
            }
          }
          if(hinge){
            const [a,b,c]=hinge.centre;
            for(const x of plan.vim.centres)
              endPoses[phase].push(modelAt(parent,hinge,hingeKey,[p.x+x-a,8.5-c,level-b],data));
          }
        }
        const arms=meshes.slice(first,first+links.length);
        return (pts,u=0)=>{
          links.forEach(move=>move(pts));
          const phase=u===0?0:u===1?1:-1;
          endPoses.forEach((items,i)=>items.forEach(m=>m.visible=i===phase));
          for(const m of arms)m.visible=!endPoses[phase]?.some(a=>a.userData.part.cad.startsWith('PD-MDLIFT-'));
        };
      }else if(plan?.preview==='ZP-SKR-00-80'){
        const lower=!!d.panel,wing=asset?.wings?.[lower?1:0];
        const pinZ=lower?p.z+p.h+1:p.z-1;
        const axis=new T.Vector3(1,0,0);
        for(const x of plan.centres){
          const pos=[p.x+x,p.y+p.d+8.5,pinZ];
          const piece=wing?modelAt(parent,wing,key,pos,{...data,hingePart:lower?'lower':'upper'}):
            place(parent,[pos[0]-22.5,pos[1]-8.5,pos[2]-(lower?30:0)],[45,3,30],'#aab4bb',data);
          const initial=piece.quaternion.clone();
          links.push(pts=>{
            const edge=lower?4:7;
            const down=pts[7].clone().sub(pts[4]).normalize();
            const inside=pts[4].clone().sub(pts[0]).normalize();
            const pin=pts[edge].clone().lerp(pts[lower?5:6],x/p.w).addScaledVector(down,lower?-1:1).addScaledVector(inside,8.5);
            piece.position.copy(pin);
            if(!wing)piece.position.addScaledVector(down,lower?15:-15).addScaledVector(inside,-7);
            piece.quaternion.copy(initial).premultiply(new T.Quaternion().setFromAxisAngle(axis,Math.atan2(-down.z,-down.y)));
          });
        }
        // Concept only. Two rigid links per side meet at the intersection
        // of equal-radius circles in the cabinet's YZ plane.
        if(lower&&plan.foldLift)for(const right of [false,true]){
          const meta=part=>({...data,preview:true,foldPart:part});
          const x=cell.x+(right?cell.w-14:14),y=Math.min(75,cell.depth/2);
          const z=p.z+1.6*p.h,base=vec(x,y,z),len=(1.15*p.h+y+42)/2;
          place(parent,[right?x-2:x-14,y-25,z-20],[16,50,40],'#788892',meta('base'));
          const joint=place(parent,[0,0,0],[12,16,16],'#465762',meta('elbow'),null,rod);
          joint.rotation.z=Math.PI/2;joint.scale.set(16,12,16);
          const shoe=place(parent,[0,0,0],[14,12,36],'#7b8990',meta('shoe'));
          const bar=part=>place(parent,[0,0,0],[8,12,len],'#bac6cc',meta(part));
          const upper=bar('upper'),fore=bar('fore'),along=new T.Vector3(0,1,0);
          const aim=(body,A,B)=>{
            body.position.copy(A).lerp(B,.5);
            body.quaternion.setFromUnitVectors(along,B.clone().sub(A).normalize());
          };
          links.push(pts=>{
            const down=pts[7].clone().sub(pts[4]).normalize(),normal=pts[4].clone().sub(pts[0]).normalize();
            const end=pts[4].clone().lerp(pts[5],(x-p.x)/p.w).addScaledVector(down,p.h*.42).addScaledVector(normal,6);
            const delta=end.clone().sub(base),reach=delta.length();
            const perp=new T.Vector3(0,-delta.z,delta.y).normalize();
            const elbow=base.clone().lerp(end,.5).addScaledVector(perp,Math.sqrt(Math.max(0,len*len-reach*reach/4)));
            joint.position.copy(elbow);shoe.position.copy(end);shoe.quaternion.setFromUnitVectors(along,down.negate());
            aim(upper,base,elbow);aim(fore,elbow,end);
          });
        }
      }else if(cfg.type==='swing'&&plan?.axes){
        const right=d.row.side==='right',cup=p.autoHoles.find(o=>o.diameter===35);
        const u=cup?.u??(right?22:p.w-22);
        const y=plan.bore?.plate??(cfg.fit==='inset'?p.d+2:0)+37;
        for(const top of plan.axes){
          const v=p.h-top;
          if(asset?.cup){
            const x=cell.x+(right?cell.w-asset.wallOffset:asset.wallOffset),z=p.z+v;
            const center=[x,p.y+p.d+asset.size[1]/2-12,z],axis=new T.Vector3(0,0,1);
            const angle=right?Math.PI:0;
            modelAt(parent,asset,key,center,{...data,hingePart:'arm'},angle,axis);
            const cupMesh=modelAt(parent,asset.cup,key,center,{...data,hingePart:'cup'},angle,axis);
            // Rigid cup follows the inner face of the door, using the same pose as the board.
            const origin=vec(p.x,p.y+p.d,p.z+p.h),rel=cupMesh.position.clone().sub(origin);
            const initial=cupMesh.quaternion.clone(),turn=new T.Quaternion(),across=new T.Vector3(1,0,0);
            const pin=vec(x,p.y+p.d+4,z),pinRel=pin.clone().sub(origin);
            links.push(pts=>{
              turn.setFromUnitVectors(across,pts[5].clone().sub(pts[4]).normalize());
              cupMesh.position.copy(rel).applyQuaternion(turn).add(pts[4]);
              cupMesh.quaternion.copy(initial).premultiply(turn);
            });
            // The connector illustrates the change in span. It is not a drilling reference.
            link(x,p.y+p.d+4,z,pts=>pinRel.clone().applyQuaternion(turn).add(pts[4]),'#adb9c2');
            continue;
          }
          const anchor=side(right,p.z+v,y);
          if(asset&&Math.max(...asset.size)<=200){
            const [w,depth]=asset.size;
            const inset=asset.wallOffset??w/2;
            const x=cell.x+(right?cell.w-inset:inset);
            cad.push(modelAt(parent,asset,key,[x,p.y+p.d+depth/2-(asset.wallOffset==null?0:12),p.z+v],
              data,right?Math.PI:0,new T.Vector3(0,0,1)));
          }
          if(mesh){
            onFace(mesh,p,'Y+',u,v,35,3,'#9babb4',true);
            onFace(mesh,p,'Y+',u,v,21,6,'#697c86',true);
            for(const dv of [-22.5,22.5])onFace(mesh,p,'Y+',u+(right?9.5:-9.5),v+dv,6,2,'#90a0a9',true);
          }
          link(anchor,y,p.z+v,pts=>pts[4].clone().lerp(pts[5],1-u/p.w).lerp(
            pts[7].clone().lerp(pts[6],1-u/p.w),top/p.h),'#c9d1d4');
        }
      }else if(plan?.code&&['lift','drop','fold','over','parallel'].includes(cfg.type)&&!d.panel){
        const drop=cfg.type==='drop',horizon=d.row.system==='horizon';
        const gtv=d.row.brand==='GTV'&&!horizon;
        for(const right of gtv&&plan.qty===1?[false]:[false,true]){
          if(asset&&asset.size[0]<cell.w/2&&asset.size[1]<=cell.depth&&asset.size[2]<=p.h){
            const [w,depth,h]=asset.size;
            if(horizon){
              // A single STEP assembly represents one side. Reflect only the handedness.
              const body=modelAt(parent,asset,key,[cell.x+(right?cell.w-12:12),p.y+p.d+depth/2,p.z+p.h-(cell.y-d.y)-h/2],data);
              if(right)body.scale.z=-1;
              cad.push(body);
            }else if(drop){
              const body=modelAt(parent,asset,key,[cell.x+(right?cell.w-w/2:w/2),p.y+p.d+depth/2,p.z+d.y+d.h-cell.y-cell.h+h/2],data);
              body.scale.y=-1;
              if(right)body.scale.z=-1;
              cad.push(body);
            }else if(asset.extended){
              // GTV supplies this stay fully extended. Centre the end plate below the open flap.
              cad.push(modelAt(parent,asset,key,[cell.x+w/2,p.y-28,p.z+p.h-p.d-98],data,-Math.PI/4,new T.Vector3(1,0,0)));
            }else cad.push(modelAt(parent,asset,key,[cell.x+(right?cell.w-w/2:w/2),p.y+p.d+depth/2,p.z+p.h-h/2],data));
            if(!drop&&!horizon&&!asset.extended&&right)cad.at(-1).scale.z=-1;
          }
          const x=cell.x+(right?cell.w-20:0),z=drop?p.z+Math.min(108,p.h*.6)-77:p.z+p.h-Math.min(108,p.h*.6);
          place(parent,[x,p.d,z],[20,Math.min(149,cell.depth-p.d),77],'#98a5ac',data);
          place(parent,[x+2,p.d+8,z+7],[16,88,60],'#c4cbd0',data);
          link(x+10,p.d+70,z+36,pts=>pts[right?5:4].clone().lerp(pts[right?6:7],.55),'#70848d');
        }
      }
      if(!cad.length)return pts=>{for(const move of links)move(pts)};
      const schematic=[...meshes.slice(first).filter(m=>!m.userData.part.cad),...(mesh?.children.slice(child)||[])];
      return (pts,u=0)=>{
        for(const move of links)move(pts);
        const shown=asset.extended?u===1:u===0;
        for(const m of cad)m.visible=shown;
        for(const m of schematic)m.visible=!shown;
      };
    }
    function cabinet(parent,item){
      const {c,part:data,geometry:g}=item;
      if(item.corner)return corner(parent,c,data,item.corner);
      for(const {pos,size,color,round} of item.fixtures||[])place(parent,pos,size,color,data,null,round?rod:cube);
      if(hasBaskets(c))baskets(parent,c,data,cabBoard(c));
      const t=cabBoard(c);
      const part=(type,id)=>({...data,type,id});
      const box=(...args)=>place(parent,...args);
      if(!locked&&g.reference)for(const m of g.mounts){
        const key=g.kit.find(k=>k.type===m.type)?.sku?.replace(/^GTV /,'');
        const asset=GtvCad.mesh(T,key);
        if(!asset||Math.max(...asset.size)>65)continue;
        // CAD axis +Z follows the connector axis. The pin straddles the contact face.
        const axis=vec(...m.axis),dir=new T.Vector3(0,1,0);
        const fix=modelAt(parent,asset,key,m.point,{...data,component:'connector'});
        const rot=new T.Quaternion().setFromUnitVectors(dir,axis);
        fix.quaternion.premultiply(rot);
        fix.position.copy(vec(...m.point)).add(vec(...asset.shift).applyQuaternion(rot));
        if(m.type==='confirmat')fix.position.addScaledVector(axis,asset.size[2]/2);
      }
      for(const p of item.boards){
        if(!locked&&g.reference&&p.kind==='support'){
          const key=g.kit.find(k=>k.type==='foot').sku.replace(/^GTV /,''),asset=GtvCad.mesh(T,key);
          if(asset&&Math.abs(asset.size[2]-p.h)<=1&&asset.size[0]<=p.w+1&&asset.size[1]<=p.d+1){
            modelAt(parent,asset,key,[p.x+p.w/2,p.y+p.d/2,p.z+p.h/2],{...data,component:'foot'});continue;
          }
        }
        if(p.uid){
          const pick=p.kind==='manual'?part('panel',p.id):p.nodeId?part('partition',p.nodeId):data;
          placePanel(parent,p,pick,c);
          continue;
        }
        const device=p.device?{...data,deviceId:p.device.id}:data;
        box([p.x,p.y,p.z],[p.w,p.d,p.h],p.color,device,null,p.kind==='support'?rod:cube);
        if(p.device){
          const {x,y,z,w,d,h}=p.fascia;
          box([x,y,z],[w,d,h],'#242d31',device);
          if(p.device.type==='fridge')continue;
          box([x+w*.05,y-1,z+.12*h],[w*.9,1,h*.61],'#526168',device);
          box([x+w*.15,y-2,z+.76*h],[w*.7,2,h*.04],'#b4bfc1',device);
          box([x+w*.41,y-1,z+.89*h],[w*.18,1,h*.05],'#879c9c',device);
        }
      }
      for(const op of g.openings){
        const n=item.nodes.get(op.id);if(!n||n.axis)continue;
        const cell=part('cell',n.id);
        if(n.kind==='drawers'){
          const stack=item.drawers.get(n.id);
          if(stack)for(const d of stack.rows)drawer(parent,c,n,op,d,cell,stack.cell,stack.cfg.fit);
        }else if(n.kind==='rail'){
          const bar=box([op.x,c.d*.45,op.z+op.h*.8],[op.w,24,24],'#95a6aa',cell,null,rod);
          if(bar){bar.rotation.z=Math.PI/2;bar.scale.set(24,op.w,24)}
        }
        if(!locked&&level==='cabinet'){
          const rear=op.depth??g.shell.find(p=>p.name.startsWith('Plecy'))?.y??c.d-t;
          const active=selected===n.id&&selectionType==='cell';
          const field=new T.Mesh(plane,active?fieldTint:clear);
          field.position.copy(vec(op.x+op.w/2,rear-1,op.z+op.h/2));field.scale.set(op.w,op.h,1);
          field.userData.part=cell;parent.add(field);meshes.push(field);
        }
      }
      item.kit.forEach((q,index)=>{
        const id=c.tree.id,pick={...part('cell',id),index,motion:q.action==='fixed'?null:'kit'};
        const m=showFronts?placePanel(parent,q,pick):null;
        if(q.action==='pull'){
          const cage=new T.Group();parent.add(cage);
          const w=c.w-2*t-24,d=c.d-60,run=.83*d;
          const rail=(x,y,z,a,b,h)=>place(cage,[x,y,z],[a,b,h],'#939fa2',pick);
          for(const x of [t+12,c.w-t-24])rail(x,d-15,t+12,12,16,c.h-2*t-24);
          for(let i=0;i<5;i++){
            const z=t+20+(c.h-2*t-150)*i/4;
            rail(t+12,4,z,w,d,12);
            for(const x of [t+12,c.w-t-19]){
              for(const y of [5,d-10])rail(x,y,z,7,7,87);
              rail(x,4,z+80,7,d,7);
            }
            rail(t+12,4,z+80,w,7,7);
          }
          if(!locked&&level==='cabinet'){
            extensions.push(vec(q.x,-run-t,q.z),vec(q.x+q.w,-run-t,q.z+q.h));
            moving.push(()=>{
              const a=PreviewMotion.at('kit',id,index);
              cage.position.z=run*a*a*(3-2*a);
              if(m)m.position.z=t/2+cage.position.z;
            });
          }
        }else if(!locked&&m&&level==='cabinet'&&q.action==='swing'){
          const d={x:q.x,y:c.h-q.z-q.h,h:q.h,w:q.w,row:{side:q.hand}},cfg={type:'swing',fit:'overlay'};
          const pose=a=>movingFace(d,cfg,null,c,a).map(p=>vec(...p));
          extensions.push(...pose(1));
          moving.push(()=>posePanel(m,pose(PreviewMotion.at('kit',id,index))));
        }
      });
      function posePanel(m,pts){
        const axis=i=>pts[i].clone().sub(pts[0]);
        m.matrixAutoUpdate=false;
        m.matrix.makeBasis(axis(1),axis(3).negate(),axis(4).negate());
        m.matrix.setPosition(pts[0].clone().lerp(pts[6],.5));m.matrixWorldNeedsUpdate=true;
      }
      for(const group of [...item.faces,...item.insideHardware])for(const d of group.l.panels){
        const {n,cfg,l}=group;
        const pick=showFronts?{...part('front',n.id),index:d.index,motion:cfg.type==='slide'&&!l.slide?null:'front'}:
          {...part('cell',n.id),index:d.index};
        const m=showFronts?placePanel(parent,d.sheet,pick):null;
        if(locked||showFronts&&!m)continue;
        if(cfg.type==='slide'){
          // Layout preview only. Do not publish provisional track positions as drilling.
          const p=d.sheet,info={...pick,component:'frontHardware',fitting:'GTV PRO · szkic'};
          if(!l.slide)continue;
          if(!d.index){
            const rail=(y,z,w,h)=>place(parent,[group.cell.x,y,z],[group.cell.w,w,h],'#91a1ac',{...info,slidePart:'track'});
            rail(19,p.z-20,55,2);rail(FrontUI.pro.start,p.z+p.h+18,FrontUI.pro.depth,2);
            for(const y of [2,46,90])rail(y,p.z+p.h,2,18);
            for(const y of [19,64])rail(y+3,p.z-18,4,5);
          }
          if(!m)continue;
          const parts=[m];
          const add=(role,pos,size,color,shape)=>{
            const q=place(parent,pos,size,color,{...info,slidePart:role},null,shape);
            parts.push(q);return q;
          };
          if(p.w>=140&&p.h>=70)for(const x of [p.x+50,p.x+p.w-50]){
            const back=p.y+p.d,top=p.z+p.h;
            add('A-WD-PRO',[x-18,back,p.z],[36,3,44],'#95a4ae');
            add('adjuster',[x-2,back+3,p.z+34],[4,4,20],'#576974',rod);
            const disk=(role,diam,depth,color)=>{
              const q=add(role,[x-diam/2,back-4-depth/2,p.z+1-diam/2],[diam,depth,diam],color,rod);
              q.rotation.x=Math.PI/2;q.scale.set(diam,depth,diam);
            };
            disk('wheel',28,8,'#465762');disk('hub',17,12,'#bec9d0');disk('pin',7,16,'#637784');
            add('A-PG-18',[x-13,back,top-23],[26,4,32],'#8a949e');
            add('carrier',[x-15,p.y-2,top+3],[30,28,3],'#b3bfc9');
            for(const sign of [-1,1])add('guide',[x+sign*8-7,p.y+5+sign*8,top+6],[14,14,9],'#53636e',rod);
          }
          for(const x of [p.x-FrontUI.pro.edge,p.x+p.w])
            parts.push(place(parent,[x,p.y-2,p.z],[FrontUI.pro.edge,p.d+4,p.h],'#b4bdc4',{...info,slidePart:'handle'}));
          if(c===C()){
            const starts=parts.map(part=>part.position.x);
            moving.push(()=>{
              const a=PreviewMotion.at('front',n.id,d.index);
              parts.forEach((part,i)=>part.position.x=starts[i]+d.step*a*a*(3-2*a));
            });
          }
          continue;
        }
        const links=faceHardware(parent,m,group,d,{...pick,component:'frontHardware'});
        const points=u=>movingFace(d,cfg,l,c,u).map(p=>vec(...p));
        links(points(0));
        if(!m||c!==C())continue;
        if(level==='cabinet')for(const t of [.5,1])extensions.push(...points(t));
        moving.push(()=>{
          const u=PreviewMotion.at('front',n.id,d.index),pts=points(u);
          posePanel(m,pts);links(pts,u);
        });
      }
      if(!locked&&level==='cabinet'&&showMounts){
        for(const m of [...g.mounts,...g.supportSites]){
          const [x,y,z]=m.point;
          box([x-6,y-6,z-6],[12,12,12],m.axis?'#036c64':'#c48b37',data);
          if(m.axis){
            const a=m.insertion?.host??0,b=m.insertion?.target??m.length??10;
            box(m.point.map((v,i)=>v-Math.max(a*m.axis[i],-b*m.axis[i])-2),
              m.axis.map(v=>4+Math.abs(v)*(a+b)),'#036c64',data);
          }
        }
      }
    }
    const ghost=new T.MeshBasicMaterial({color:0x538881,transparent:true,opacity:.14,depthWrite:false});
    const fieldTint=new T.MeshBasicMaterial({color:0x28b79f,transparent:true,opacity:.18,depthWrite:false});
    const groupAt=(parent,{x,y,z=0,angle=0})=>{
      const group=new T.Group();
      group.position.copy(vec(x,y,z));group.rotation.y=angle*Math.PI/180;
      parent.add(group);
      return group;
    };
    let lastSize='',lastResolved=null;
    function refresh(resolved=resolveViewport(sliding),frame){
      const entering=locked&&!resolved.locked;
      locked=resolved.locked;
      if(locked)topPreset=false;
      const axis=locked?frame.axis:resolved.axis;
      basis=viewBasis(topPreset?'plan':axis);
      model.scale.z=basis.reverse?-1:1;
      orbit.enabled=!locked&&!sliding;
      el.hidden=false;$('#angles').hidden=locked;
      el.style.pointerEvents=locked?'none':'auto';
      el.style.transform='';
      scene.background=locked?null:sky;
      if(locked)fixedCamera(ortho,frame);
      const ratio=Math.min(1.75,devicePixelRatio||1),size=[W,H,ratio].join('/');
      if(lastSize!==size){
        renderer.setPixelRatio(ratio);renderer.setSize(W,H,false);
        camera.aspect=W/H;camera.updateProjectionMatrix();lastSize=size;
      }
      if(locked&&lastResolved===resolved){paint();return}
      lastResolved=resolved;
      for(const shape of temporary.splice(0))shape.dispose();
      model.clear();meshes=[];moving=[];extensions=[];
      if(resolved.room&&!resolved.side){
        place(model,[0,0,-12],[project.room.w,project.room.h,12],locked?'#fbfaf7':'#e1e3e1');
        if(!locked)for(const {a,b,color,kind} of resolved.lines){
          const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);
          const width=kind==='wall'?28:kind==='arc'?6:kind==='leaf'?14:36;
          if(!length)continue;
          const stripe=new T.Mesh(cube,material(color,null,false));
          stripe.position.copy(vec((a[0]+b[0])/2,(a[1]+b[1])/2,kind==='wall'?1:kind==='gap'?2:3));
          stripe.rotation.y=Math.atan2(dy,dx);stripe.scale.set(length,1,width);
          model.add(stripe);
        }
      }
      for(const entry of resolved.groups){
        const {index,items,shared}=entry;
        const root=groupAt(model,entry);
        for(const item of items){
          const {c,part,pose,panel:q}=item,group=groupAt(root,pose);
          if(part.extra){
            if(!['gap','filler'].includes(c.type))place(group,[0,0,0],[c.w,c.d,c.h],'#8d9c9b',part);
            if(q&&(showFronts||c.type==='filler'))placePanel(group,q,part);
          }else cabinet(group,item);
        }
        for(const {p,pose,top,sheet} of shared){
          const base=groupAt(root,pose);
          placePanel(base,sheet,{fi:index,run:sheet.role});
          if(p.contour)continue;
          if(top)for(const {pos,size,color,round} of worktopFixtures(p))
            place(base,pos,size,color,{fi:index},null,round?rod:cube);
        }
      }
      meshes=meshes.filter(mesh=>{
        if(!ViewTools.faded(mesh.userData.part))return true;
        mesh.material=ghost;
        for(const child of mesh.children)child.visible=false;
        return false;
      });
      if(locked){shade.visible=false;paint();return}
      bounds=new T.Box3().setFromObject(model);
      if(BoardUI.active())bounds.set(vec(0,C().d,0),vec(C().w,0,C().h)).applyMatrix4(model.matrixWorld);
      if(bounds.isEmpty())bounds.set(vec(-300,300,0),vec(300,-300,720));
      const center=bounds.getCenter(new T.Vector3()),dimensions=bounds.getSize(new T.Vector3());
      shade.visible=level!=='room'&&meshes.length>0;
      shade.position.set(center.x,bounds.min.y-2,center.z);
      shade.scale.set(dimensions.x*1.65,dimensions.z*1.85,1);
      const id=[level,axis,level==='room'?'':F()?.id,level==='cabinet'?C()?.id:'',W,H,
        BoardUI.active()?[C().w,C().d,C().h].join('/'):''].join('/');
      if(scope!==id||entering){scope=id;position('iso')}
      animate();percent();
    }
    function animate(){for(const move of moving)move();paint()}
    // Room moves use the plane through the grabbed point. Elevations inside furniture use one axis.
    let sliding=null;
    function finishSlide(cancel){
      const d=sliding;if(!d)return;
      sliding=null;orbit.enabled=true;press=null;
      if(d.boxes)endRoomDrag(d,cancel);else endSingle(d,cancel);
    }
    // Drag a manual panel on the principal plane most directly facing the camera.
    // The camera is left to OrbitControls on empty space.
    let panelDrag=null;
    function projectPointer(e){
      const r=el.getBoundingClientRect();
      ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},camera);
    }
    function finishPanel(cancel){
      panelDrag=null;orbit.enabled=true;press=null;
      if(drag?.type!=='panel')return;
      if(cancel)restore(drag.before);else stopDrag();
    }
    el.addEventListener('pointerdown',e=>{
      if(locked)return;
      if(panelDrag){finishPanel(true);return}
      ApplianceUI.clear();
      if(BoardUI.active()&&e.isPrimary&&e.button===0){
        projectPointer(e);
        const hit=ray.intersectObjects(meshes,false).find(h=>h.object.visible),p=hit?.object.userData.part;
        if(p?.type==='panel'){
          const direction=ray.ray.direction;
          const normal=['x','y','z'].sort((a,b)=>Math.abs(direction[b])-Math.abs(direction[a]))[0];
          BoardUI.start(p.id);
          panelDrag={id:e.pointerId,normal,point:hit.point.clone(),x:e.clientX,y:e.clientY};
          orbit.enabled=false;el.setPointerCapture(e.pointerId);e.stopImmediatePropagation();
          render();orbit.enabled=false;return;
        }
      }
      if(sliding){finishSlide(true);return}
      if(!e.isPrimary||e.button!==0||level==='cabinet')return;
      const r=el.getBoundingClientRect();
      ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},camera);
      const hit=ray.intersectObjects(meshes,false).find(h=>h.object.visible),part=hit?.object.userData.part;
      if(part?.fi==null)return;
      if(Surfaces.active()){
        e.stopImmediatePropagation();Surfaces.toggle(part.fi,part.slot);return;
      }
      pickedPanelId=part.panelId||null;
      if(level==='room'){
        const {point}=hit,f=project.furniture[part.fi];
        const item=roomItemAt(f,part.slot,point.x,-point.z*model.scale.z,point.y);
        const d=startRoomDrag(part.fi,item);
        if(!d)return;
        // A level camera sees the floor edge-on. In this case allow lateral travel.
        const normal=camera.getWorldDirection(new T.Vector3());
        if(Math.abs(normal.y)>.08&&Math.abs(ray.ray.direction.y)>.05)normal.set(0,1,0);
        const step=point.clone().add(new T.Vector3(0,100,0)).project(camera);
        const scale=Math.max(.04,Math.abs(step.y-point.clone().project(camera).y)*r.height/200);
        sliding={...d,lifting:d.lifting||e.shiftKey,scale,pointer:e.pointerId,x:e.clientX,y:e.clientY,point,normal};
        orbit.enabled=false;el.setPointerCapture(e.pointerId);e.stopImmediatePropagation();
        return;
      }
      if(!part.slot||!isKitchen(project.furniture[part.fi]))return;
      const f=project.furniture[part.fi],angle=part.arm*Math.PI/2;
      const origin=hit.point.clone().project(camera);
      const vector=vec(100*Math.cos(angle),100*Math.sin(angle),0).multiply(model.scale);
      const end=hit.point.clone().add(vector).project(camera);
      const dx=(end.x-origin.x)*r.width/2,dy=(origin.y-end.y)*r.height/2,n=dx*dx+dy*dy;
      if(n<1)return;
      fi=part.fi;kitchenArm=part.arm;extraSelected=part.extra?part.i:null;
      if(!part.extra)ci=part.i;
      selected=null;selectionType='cell';
      const d=startSingle(f,part.slot);if(!d)return;
      sliding={...d,pointer:e.pointerId,x:e.clientX,y:e.clientY,screenAxis:[dx,dy],n};
      orbit.enabled=false;el.setPointerCapture(e.pointerId);e.stopImmediatePropagation();
    },true);
    el.addEventListener('pointermove',e=>{
      if(panelDrag&&panelDrag.id===e.pointerId){
        if(drag?.type!=='panel'){finishPanel(true);return}
        const {point,normal,x,y}=panelDrag;
        if(!drag.moved&&Math.hypot(e.clientX-x,e.clientY-y)<4)return;
        projectPointer(e);
        const {origin,direction}=ray.ray;
        if(Math.abs(direction[normal])<.00001)return;
        const diff=origin.clone().addScaledVector(direction,(point[normal]-origin[normal])/direction[normal]).sub(point);
        diff[normal]=0;
        BoardUI.movement(drag,{x:diff.x,y:-diff.z*model.scale.z,z:diff.y},e.altKey?0:5);
        refresh();orbit.enabled=false;return;
      }
      const d=sliding;if(!d||d.pointer!==e.pointerId)return;
      const x=e.clientX-d.x,y=e.clientY-d.y;
      if(!d.moved&&Math.hypot(x,y)<5)return;
      if(d.boxes&&d.lifting){
        Guides.elevate(d,Math.round(-y/d.scale));
      }else if(d.boxes){
        projectPointer(e);
        const delta=roomDragDelta(d.point,d.normal,ray.ray,model.scale.z);
        if(!delta)return;
        moveInRoom(d,delta,e.altKey);
      }else slideSingle(d,100*(x*d.screenAxis[0]+y*d.screenAxis[1])/d.n);
      Guides.feedback(d);refresh();
    },true);
    for(const type of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(type,e=>{
      if(panelDrag?.id===e.pointerId){e.stopImmediatePropagation();finishPanel(type!=='pointerup');return}
      if(sliding?.pointer===e.pointerId){e.stopImmediatePropagation();finishSlide(type!=='pointerup')}
    },true);
    function edgeAt(h,part){
      if(part.capTriangles!=null){
        const side=h.faceIndex-part.capTriangles;
        return side>=0?Math.floor(side/2):null;
      }
      // BoxGeometry uses two triangles per face, even with one material.
      const face=Math.floor(h.faceIndex/2);
      if(part.edgeFaces.includes(face))return face;
      // Also accept the outline seen on the wide face of a board.
      const local=h.object.worldToLocal(h.point.clone()),start=h.point.clone().project(camera);
      const candidates=[0,1,2,3,4,5].filter(i=>Math.floor(i/2)!==Math.floor(face/2));
      const nearest=candidates.map(i=>{
        const q=local.clone().setComponent(Math.floor(i/2),i%2?-.5:.5);
        const v=h.object.localToWorld(q).project(camera);
        return {i,dist:Math.hypot((v.x-start.x)*W/2,(v.y-start.y)*H/2)};
      }).sort((a,b)=>a.dist-b.dist)[0];
      return nearest.dist<=7?nearest.i:null;
    }
    doublePick(el,e=>{
      if(locked||drag||sliding)return;
      projectPointer(e);
      const h=ray.intersectObjects(meshes,false).find(h=>h.object.visible),part=h?.object.userData.part;
      if(part?.deviceId&&level==='cabinet')return ApplianceUI.edit(part.deviceId);
      if(!part?.panelId)return;
      const face=edgeAt(h,part);
      if(face!=null)toggleModelEdge(part,face);
    });
    let press=null;
    el.addEventListener('pointerdown',e=>{press=e.isPrimary&&e.button===0?[e.clientX,e.clientY]:null});
    el.addEventListener('pointermove',e=>{if(press&&Math.hypot(e.clientX-press[0],e.clientY-press[1])>5)press=null});
    el.addEventListener('pointercancel',()=>press=null);
    el.addEventListener('pointerup',e=>{
      if(!press)return;
      const moved=Math.hypot(e.clientX-press[0],e.clientY-press[1]);
      press=null;if(moved>5)return;
      const r=el.getBoundingClientRect();
      ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},camera);
      const intersection=ray.intersectObjects(meshes,false).find(h=>h.object.visible),hit=intersection?.object.userData.part;
      pickedPanelId=hit?.panelId||null;
      if(!hit)return;
      if(level==='room'){
        if(hit.fi==null)return;
        fi=hit.fi;ci=hit.extra?0:hit.i??0;extraSelected=hit.extra?hit.i:null;
        kitchenArm=hit.arm||0;selected=null;selectionType='cell';
      }
      else if(level==='furniture'){
        if(hit.i==null)return render();
        extraSelected=hit.extra?hit.i:null;if(!hit.extra)ci=hit.i;kitchenArm=hit.arm||0;
        selected=null;selectionType='cell';
      }else{
        if(hit.deviceId){ApplianceUI.select(hit.deviceId);return render()}
        if(!hit.id)return render();
        if(mode==='copyEquipment'){if(hit.type==='cell')copyEquipmentTo(hit.id);return}
        selected=hit.id;selectionType=hit.type;
        // A first click on an edge must not move the door away from a second click.
        if(hit.motion&&(!hit.panelId||edgeAt(intersection,hit)==null))
          return PreviewMotion.toggle(hit.motion,hit.id,hit.index);
      }
      render();
    });
    el.addEventListener('webglcontextlost',e=>{e.preventDefault();failed=true;hide();render()});
    el.addEventListener('webglcontextrestored',()=>{failed=false;render()});
    return {adjust,refresh,animate,pause:()=>{orbit.enabled=false}};
  }
  return {show,hide,adjust:a=>visible&&api.adjust(a),active:()=>visible&&view==='iso',animate:()=>api.animate()};
})();

