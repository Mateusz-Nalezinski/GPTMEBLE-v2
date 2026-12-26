const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {spawnSync}=require('node:child_process');
const {pathToFileURL}=require('node:url');
const chrome=process.env.CHROME_BIN||'google-chrome';
const available=spawnSync(chrome,['--version']).status===0;
test('UI-04 · Chrome WebGL2 · przeciąganie szafki, zachowanie sąsiada i blokada kolizji',
 {skip:!available&&!process.env.GITHUB_ACTIONS?'Brak Chrome':false},()=>{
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
    document.body.dataset.result='ok';
   }catch(err){document.body.dataset.result=String(err)}
  `;
  fs.writeFileSync(file,fs.readFileSync(file,'utf8').replace('</body>','<script src="three.min.js"></script><script>'+js+'</script></body>'));
  const r=spawnSync(chrome,['--headless','--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--window-size=1440,960','--user-data-dir='+path.join(dir,'profile'),'--dump-dom',pathToFileURL(file).href],{encoding:'utf8',timeout:45000,maxBuffer:6000000});
  assert.equal(r.status,0,r.stderr?.slice(-500));
  assert.equal(r.stdout.match(/<body[^>]*data-result="([^"]*)"/)?.[1],'ok');
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
});
