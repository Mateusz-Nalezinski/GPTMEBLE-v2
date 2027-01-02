const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {spawnSync}=require('node:child_process');
const {pathToFileURL}=require('node:url');
const chrome=process.env.CHROME_BIN||'google-chrome';
const enabled=process.env.GPTMEBLE_BROWSER_TESTS==='1';
test('UI-04/10/11/12/13/14 · WebGL2 · przeciąganie, wymiary, kolizje i zgodność rzutów z bryłami 3D',
 {skip:enabled?false:'Próba przeglądarkowa na życzenie właściciela'},()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'kitchen-ui-'));
 try{
  fs.cpSync(path.join(__dirname,'../app'),dir,{recursive:true});
  const file=path.join(dir,'index.html');
  const js=`
   try{
    project=sample();fi=ci=0;level='furniture';view='iso';
    F().cabinets=[newCab(600,720,510),newCab(600,720,510)];
    for(const c of F().cabinets)c.cabinetConfig=CabinetUI.defaults('counter');
    setLayout(F(),{worktop:true});showFronts=true;
    for(const c of F().cabinets)c.tree.front='Nakładany';
    render();resize();act('cam-front');
    const el=document.querySelector('#orbit');
    if(el.hidden)throw Error('WebGL2 unavailable');
    const r=el.getBoundingClientRect();
    el.setPointerCapture=()=>{}; // synthetic events have no native pointer capture
    const x=r.left+r.width*.6,y=r.top+r.height*.5;
    const event=(type,dx)=>el.dispatchEvent(new PointerEvent(type,{clientX:x+dx,clientY:y,isPrimary:true,pointerId:42,button:0,bubbles:true}));
    event('pointerdown',0);event('pointermove',44);event('pointerup',44);
    const [a,b]=F().cabinets;
    if(a.wallX!==0||!(b.wallX>600))throw Error('drag '+a.wallX+' '+b.wallX);
    event('pointerdown',44);event('pointermove',-300);event('pointerup',-300);
    if(F().cabinets[1].wallX!==600||furnitureLayout(F()).collision)throw Error('collision');
    navigate('room');resize();
    const nav=document.querySelector('#roomNav'),plan=canvas.getBoundingClientRect();
    if(nav.hidden||nav.children.length!==4)throw Error('wall count');
    for(const button of [...nav.children]){
     const box=button.getBoundingClientRect(),tx=plan.left+transform.x,ty=plan.top+transform.y;
     if(box.left<plan.left||box.top<plan.top||box.right>plan.right||box.bottom>plan.bottom||
      (box.left<tx+project.room.w*transform.s&&box.right>tx&&box.top<ty+project.room.h*transform.s&&box.bottom>ty))throw Error('position '+button.className);
    }
    for(const side of Object.keys(roomSides)){
     nav.querySelector('.'+side).click();
     if(roomSide!==side)throw Error('wall '+side);
     nav.querySelector('.backPlan').click();
    }
    canvas.setPointerCapture=()=>{};
    const h=hits.find(v=>v.type==='module'&&v.i===0);
    const planEvent=(type,dy)=>canvas.dispatchEvent(new PointerEvent(type,{clientX:plan.left+h.x+h.w/2,clientY:plan.top+h.y+h.h/2+dy,isPrimary:true,pointerId:49,button:0,bubbles:true}));
    planEvent('pointerdown',0);planEvent('pointermove',60);planEvent('pointerup',60);
    if(!(F().cabinets[0].planDepth>0)||F().cabinets[1].planDepth)throw Error('plan drag');
    // Real wall buttons, real pointer events, and direct edit panel for independent opposing runs.
    project=sample();fi=ci=0;level='room';view='plan';roomSide=null;
    F().cabinets=[newCab(600,720,510),newCab(600,720,320)];
    F().cabinets[0].cabinetConfig=CabinetUI.defaults('counter');F().cabinets[1].cabinetConfig=CabinetUI.defaults('wall');setLayout(F(),{worktop:true});
    const lower=F().cabinets[0].id,upper=F().cabinets[1].id;
    act('place-bottom');act('layer-upper');
    const uh=hits.find(v=>v.id===upper),px=plan.left+uh.x+uh.w/2,py=plan.top+uh.y+uh.h/2;
    const move=(type,y)=>canvas.dispatchEvent(new PointerEvent(type,{clientX:px,clientY:y,isPrimary:true,pointerId:51,button:0,bubbles:true}));
    move('pointerdown',py);move('pointermove',py-2000);move('pointerup',py-2000);
    nav.querySelector('.top').click();
    if(hits.length!==1||hits[0].id!==upper||F().rotation!==180||!document.querySelector('[data-field="cab.w"]'))throw Error('direct north wall');
    nav.querySelector('.backPlan').click();nav.querySelector('.bottom').click();
    if(hits.length!==1||hits[0].id!==lower)throw Error('independent south wall');
    // Project the actual GPU scene through the camera, including the CSS axis
    // of the WebGL canvas. The reference is the interactive drawing in pixels.
    function screen(point){
      const ndc=point.project(last.camera),css=new DOMMatrix(getComputedStyle(el).transform);
      return [(1+ndc.x*css.a)*W/2,(1-ndc.y*css.d)*H/2];
    }
    function meshFor(id){
      let result;
      last.scene.traverse(node=>{
        const part=node.userData.part;
        if(!result&&node.isMesh&&part&&part.slot===id&&!part.type)result=node;
      });
      if(!result)throw Error('Missing cabinet '+id);
      return result;
    }
    function aligned(point,expected,label){
      const got=screen(point);
      if(!last.camera.isOrthographicCamera||el.style.pointerEvents!=='none'||
        !(Math.hypot(got[0]-expected[0],got[1]-expected[1])<.1))
        throw Error(label+' '+got+' != '+expected);
    }
    function compareCabinet(c){
      const h=hits.find(x=>x.id===c.id);
      if(!h)throw Error('Missing target '+c.id);
      const group=meshFor(c.id).parent;
      aligned(group.localToWorld(new ThreeView.Vector3(c.w/2,c.h/2,-c.d/2)),
        [h.x+h.w/2,h.y+h.h/2],transform.axis+' '+c.id);
    }
    project=sample();fi=ci=0;level='room';view='plan';planLayer='all';showFronts=false;
    F().cabinets=[newCab(420,755,510),newCab(690,630,510)];
    for(const c of F().cabinets)c.cabinetConfig=CabinetUI.defaults('counter');
    setLayout(F(),{worktop:true});F().x=470;F().y=340;
    for(const [side,rot] of Object.entries(wallRotation)){
      F().rotation=rot;act('room-topview');
      F().cabinets.forEach(compareCabinet);
      act('room-'+side);F().cabinets.forEach(compareCabinet);
    }
    changeView('iso');
    if(!last.camera.isPerspectiveCamera||el.style.pointerEvents!=='auto')throw Error('orbit camera');
    changeView('plan');
    if(roomSide!==Object.keys(wallRotation).at(-1))throw Error('return to wall');
    F().cabinets.forEach(compareCabinet);
    // The projected drag delta must be bounded by the room in world space.
    // Moving the second cabinet must never move its neighbour on reversed axes.
    changeView('iso');
    for(const [side,rot] of Object.entries(wallRotation)){
      F().rotation=rot;render();act(rot%180?'cam-side':'cam-front');
      const [left,right]=F().cabinets,group=meshFor(right.id).parent;
      const rect=el.getBoundingClientRect();
      const at=dx=>screen(group.localToWorld(new ThreeView.Vector3(right.w/2+dx,right.h/2,-right.d/2)));
      const start=at(0),to=at(6000);
      const send=(type,p)=>el.dispatchEvent(new PointerEvent(type,{clientX:rect.left+p[0],clientY:rect.top+p[1],
        isPrimary:true,pointerId:66,button:0,bubbles:true}));
      const box=i=>{
        const id=[left,right][i].id;
        const owner=project.furniture.find(f=>f.cabinets.some(c=>c.id===id));
        if(!owner)throw Error('missing cabinet '+id);
        const layout=furnitureLayout(owner);
        return roomBox(owner,layout.items.find(a=>a.id===id),layout);
      };
      const first=box(0).join(),before=JSON.stringify(project);
      send('pointerdown',start);send('pointermove',to);send('pointerup',to);
      const [x0,y0,x1,y1]=box(1);
      const gap={bottom:project.room.w-x1,left:project.room.h-y1,top:x0,right:y0}[side];
      if(gap!==0||first!==box(0).join())throw Error('3D wall limit '+side+' '+gap+' neighbour '+first+' / '+box(0));
      undo();
      if(JSON.stringify(project)!==before)throw Error('3D room undo '+side);
    }
    changeView('plan');
    project=kitchenLDemo();fi=ci=0;act('room-topview');
    for(const c of F().cabinets.filter(c=>c.arm))compareCabinet(c);
    project=sample();fi=ci=0;level='cabinet';roomSide=null;showFronts=false;
    C().tree=split('y',split('x',leaf(),leaf(),.37),leaf(),.41);
    render();act('zoomin');
    if(segments.length!==2)throw Error('missing dividers');
    for(const s of segments){
      let board;
      last.scene.traverse(n=>{if(n.userData.part?.id===s.model.id)board=n});
      aligned(board.getWorldPosition(new ThreeView.Vector3()),[s.x+s.w/2,s.y+s.h/2],'partition '+s.axis);
    }
    // Real editor, input, and resize grips. Verify board extents, not just model fields.
    act('fit');
    const click=selector=>document.querySelector(selector).click();
    click('[data-tool="front"]');
    if(document.querySelector('[data-instant],#frontCustom')||!document.querySelector('#frontTypes').offsetWidth)
      throw Error('duplicate or hidden editor');
    click('[data-front-fit="inset"]');
    if(frontGroups(C()).length)throw Error('premature save');
    click('[data-front-apply]');
    click('[data-tool="front"]');
    if(!document.querySelector('[data-front-fit="inset"][aria-pressed="true"]'))throw Error('lost fit');
    click('[data-front-cancel]');
    click('#sizeW');
    const input=document.querySelector('#sizeValue');
    if(document.activeElement!==input)throw Error('no keyboard focus');
    input.value='680,5';document.querySelector('#sizeEntry').requestSubmit();
    const beforeDrag=JSON.stringify(project),initial=transform;
    const rect2d=canvas.getBoundingClientRect(),atX=rect2d.left+initial.x+initial.w*initial.s/2;
    const sizeEvent=(type,delta)=>canvas.dispatchEvent(new PointerEvent(type,{
      clientX:atX,clientY:rect2d.top+initial.y-delta*initial.s,pointerId:59,isPrimary:true,button:0,bubbles:true
    }));
    function checkBoards(width,height,projected){
      const group=meshFor(C().id).parent;
      const shell=group.children.filter(n=>n.isMesh&&n.userData.part?.slot===C().id&&!n.userData.part.type);
      const right=Math.max(...shell.map(n=>n.position.x+n.scale.x/2));
      const top=Math.max(...shell.map(n=>n.position.y+n.scale.y/2));
      if(right!==width||top!==height)throw Error('actual bounds '+right+' x '+top);
      if(projected){
        const {x,y,s}=transform;
        aligned(group.localToWorld(new ThreeView.Vector3(right,top,0)),[x+width*s,y],'resized top');
        aligned(group.localToWorld(new ThreeView.Vector3(0,0,0)),[x,y+height*s],'resized bottom');
      }
    }
    checkBoards(680.5,2100,true);
    sizeEvent('pointerdown',0);sizeEvent('pointermove',90);
    checkBoards(680.5,2190,true);
    sizeEvent('pointerup',90);checkBoards(680.5,2190,true);
    click('[data-view="iso"]');
    if(!document.querySelector('#sizeW').hidden||!last.camera.isPerspectiveCamera)throw Error('size controls in 3D');
    checkBoards(680.5,2190,false);
    click('[data-view="plan"]');checkBoards(680.5,2190,true);
    click('[data-act="undo"]');
    if(JSON.stringify(project)!==beforeDrag)throw Error('resize undo');
    {
      act('new');click('[data-choice="custom"]');click('[data-choice="ok"]');
      if(!BoardUI.active()||parts().length)throw Error('manual start');
      const tool=k=>click('[data-tool="board-'+k+'"]');
      for(const k of ['left','right','bottom','top','shelf','back'])tool(k);
      click('[data-choice="ok"]');
      const picker=document.querySelector('#boardPick');
      picker.selectedIndex=5;picker.dispatchEvent(new Event('change',{bubbles:true}));
      if(BoardUI.current().name!=='Półka')throw Error('board picker');
      if(parts()[4].band!==2142)throw Error('default edge bands');
      tool('edge-1');tool('edge-2');
      if(parts()[4].band!==1071)throw Error('edge bands');
      const manualMesh=id=>{
       let result;
       last.scene.traverse(n=>{if(n.isMesh&&n.userData.part?.type==='panel'&&n.userData.part.id===id)result=n});
       if(!result)throw Error('missing panel '+id);
       return result;
      };
      for(const projection of ['side','top','front']){
        tool('view-'+projection);
        const panels=hits.filter(h=>h.type==='panel');
        if(panels.length!==6)throw Error('missing targets');
        for(const h of panels)aligned(manualMesh(h.id).getWorldPosition(new ThreeView.Vector3()),[h.x+h.w/2,h.y+h.h/2],projection+' '+h.id);
      }
      click('[data-view="iso"]');act('cam-front');
      const q=BoardUI.current(),base=q.z;
      const [mx,my]=screen(manualMesh(q.id).getWorldPosition(new ThreeView.Vector3()));
      const bounds=el.getBoundingClientRect();
      const push=(type,delta)=>el.dispatchEvent(new PointerEvent(type,{
        clientX:bounds.left+mx,clientY:bounds.top+my+delta,pointerId:66,isPrimary:true,button:0,bubbles:true
      }));
      push('pointerdown',0);push('pointermove',-45);push('pointerup',-45);
      if(!(BoardUI.current().z>base)||!validProject(project))throw Error('3D board drag '+BoardUI.current().z);
      if(manualMesh(q.id).position.y!==q.z+q.h/2)throw Error('3D board position');
      click('[data-view="plan"]');click('[data-act="undo"]');
      if(BoardUI.current().z!==base)throw Error('3D board undo');
    }
    {
      // Preserve actual screen order, including north/east and after changing a preset.
      project=sample();fi=ci=0;level='room';view='plan';roomSide=lastSide=null;
      F().cabinets=[newCab(360,720,490),newCab(740,720,490)];
      F().x=410;F().y=460;
      const centers=()=>F().cabinets.map(c=>{
        const group=meshFor(c.id).parent;
        return screen(group.localToWorld(new ThreeView.Vector3(c.w/2,c.h/2,-c.d/2)));
      });
      const sign=(points,axis)=>Math.sign(points[1][axis]-points[0][axis]);
      for(const [side,rot] of Object.entries(wallRotation)){
        F().rotation=rot;act('room-topview');
        const source=JSON.stringify(project),axis=rot%180?1:0,expected=sign(centers(),axis);
        changeView('iso');
        if(!expected||sign(centers(),axis)!==expected)throw Error('plan vs 3D '+side);
        act('cam-top');
        if(!last.camera.isPerspectiveCamera||sign(centers(),axis)!==expected)throw Error('plan vs top '+side);
        changeView('plan');act('room-'+side);
        const order=sign(centers(),0);
        changeView('iso');
        if(!order||sign(centers(),0)!==order)throw Error('wall vs 3D '+side);
        if(JSON.stringify(project)!==source)throw Error('camera mutated the plan');
        changeView('plan');if(roomSide!==side)throw Error('lost wall '+side);
      }
    }
    {
      act('new');click('[data-choice="boardDemo"]');
      function pickField(i){
        const h=hits.filter(a=>a.type==='opening')[i],bounds=canvas.getBoundingClientRect();
        for(const type of ['pointerdown','pointerup'])canvas.dispatchEvent(new PointerEvent(type,{
          clientX:bounds.left+h.x+h.w/2,clientY:bounds.top+h.y+h.h/2,pointerId:73,isPrimary:true,button:0,bubbles:true
        }));
      }
      pickField(0);click('[data-tool="board-field-front"]');click('[data-front-fit="inset"]');click('[data-front-apply]');
      pickField(3);click('[data-tool="board-field-drawers"]');click('[data-drawer-apply]');
      let fronts=[],drawers=[];
      last.scene.traverse(n=>{
        const part=n.userData.part;
        if(!n.isMesh)return;
        if(part?.motion==='front')fronts.push(n);
        if(part?.motion==='drawer'&&part.component==='facade')drawers.push(n);
      });
      if(fronts.length!==1||!drawers.length||!validProject(project))throw Error('manual equipment');
      const panel=frontGroups(C())[0].l.panels[0];
      aligned(fronts[0].getWorldPosition(new ThreeView.Vector3()),
        [transform.x+(panel.x+panel.w/2)*transform.s,transform.y+(panel.y+panel.h/2)*transform.s],'manual door');
      const sheets=parts().map(p=>p.sheet);
      const count=role=>sheets.filter(s=>s.role===role).length;
      if(drawers.length!==2||count('front')!==1||sheets.length!==15)throw Error('manual parts');
      for(const role of ['drawerFront','drawerBottom','drawerBack']){
        if(count(role)!==drawers.length)throw Error('missing '+role);
      }
      act('new');click('[data-choice="boardDemo"]');
      const picker=document.querySelector('#boardPick');
      picker.selectedIndex=6;picker.dispatchEvent(new Event('change',{bubbles:true}));
      changeView('iso');
      const arrow=document.querySelector('#boardArrows button[data-axis="x"][data-sign="1"]');
      if(!arrow.offsetWidth||arrow.hidden||document.querySelectorAll('#boardArrows button:not([hidden])').length!==4||
        document.querySelector('#boardArrows button[data-axis="'+BoardUI.current().axis+'"]'))
        throw Error('missing arrows');
      const bb=arrow.getBoundingClientRect(),at=delta=>({clientX:bb.left+bb.width/2+delta,clientY:bb.top+bb.height/2});
      const moveArrow=(type,delta)=>arrow.dispatchEvent(new PointerEvent(type,{...at(delta),isPrimary:true,button:0,pointerId:83,bubbles:true}));
      arrow.setPointerCapture=()=>{};
      const width=BoardUI.current().w;
      moveArrow('pointerdown',0);moveArrow('pointermove',-45);moveArrow('pointercancel',-45);
      if(BoardUI.current().w!==width||drag)throw Error('arrow cancel');
      moveArrow('pointerdown',0);moveArrow('pointermove',-45);moveArrow('pointerup',-45);
      if(BoardUI.current().w>=width||drag)throw Error('arrow drag');
      let adjusted;
      last.scene.traverse(n=>{if(n.isMesh&&n.userData.part?.id===selected)adjusted=n});
      if(!adjusted||adjusted.scale.x!==BoardUI.current().w)throw Error('resized mesh');
      click('[data-act="undo"]');
      if(BoardUI.current().w!==width)throw Error('arrow undo');
      arrow.click();document.querySelector('#modalBody [name="w"]').value='623.5';click('[data-choice="ok"]');
      changeView('plan');
      if(!document.querySelector('#boardArrows').hidden||BoardUI.current().w!==623.5||parts()[5].w!==623.5)
        throw Error('exact panel size');
    }
    document.body.dataset.result='ok';
   }catch(err){document.body.dataset.result=String(err)}
  `;
  const probe='<script src="three.min.js"></script><script>let last;ThreeView.Scene.prototype.onBeforeRender=(renderer,scene,camera)=>{last={scene,camera}};</script>';
  fs.writeFileSync(file,fs.readFileSync(file,'utf8')
    .replace(/<script src="app\.js(?:\?v=[\w.-]+)?">/,tag=>probe+tag)
    .replace('</body>','<script>'+js+'</script></body>'));
  const r=spawnSync(chrome,['--headless','--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--window-size=1440,960','--user-data-dir='+path.join(dir,'profile'),'--dump-dom',pathToFileURL(file).href],{encoding:'utf8',timeout:45000,maxBuffer:6000000});
  assert.equal(r.status,0,r.stderr?.slice(-500));
  assert.equal(r.stdout.match(/<body[^>]*data-result="([^"]*)"/)?.[1],'ok');
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
});
