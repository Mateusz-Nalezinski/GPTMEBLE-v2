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
    document.body.dataset.result='ok';
   }catch(err){document.body.dataset.result=String(err)}
  `;
  fs.writeFileSync(file,fs.readFileSync(file,'utf8').replace('</body>','<script src="three.min.js"></script><script>'+js+'</script></body>'));
  const r=spawnSync(chrome,['--headless','--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--window-size=1440,960','--user-data-dir='+path.join(dir,'profile'),'--dump-dom',pathToFileURL(file).href],{encoding:'utf8',timeout:45000,maxBuffer:6000000});
  assert.equal(r.status,0,r.stderr?.slice(-500));
  assert.equal(r.stdout.match(/<body[^>]*data-result="([^"]*)"/)?.[1],'ok');
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
});
