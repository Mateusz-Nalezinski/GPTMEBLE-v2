'use strict';
// Strict, deliberately small data-only extension contract; no executable code.
const ExtensionUI = (() => {
  const format = 'gptmeble.extension/v1';
  const object = x => x !== null && typeof x === 'object' && !Array.isArray(x);
  const own = (o,k) => Object.hasOwn(o,k);
  function keys(x, allowed, required=allowed) {
    return object(x) && Object.keys(x).every(k=>allowed.includes(k)) && required.every(k=>own(x,k));
  }
  const text = x => typeof x==='string' && x.length>0 && x.length<=160 && !/[<>&"'\u0000-\u001f]/u.test(x);
  const id = x => typeof x==='string' && /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/.test(x);
  const num = (x,lo,hi) => Number.isFinite(x) && x>=lo && x<=hi;
  const list = (x,max) => Array.isArray(x) && x.length<=max;
  function validate(pack) {
    function check(ok, path) { if (!ok) throw new Error('Nieprawidłowe rozszerzenie: '+path); }
    check(keys(pack,['format','kind','id','title','source','project']), 'pakiet');
    check(pack.format===format && pack.kind==='project-template' && id(pack.id) && text(pack.title) && text(pack.source),'metadane');
    const p=pack.project;
    check(keys(p,['version','name','board','gap','room','furniture']) && p.version===2 && text(p.name) && num(p.board,12,30) && num(p.gap,0,10),'project');
    check(keys(p.room,['w','h','walls','openings']) && num(p.room.w,200,30000) && num(p.room.h,200,30000) && list(p.room.walls,0) && list(p.room.openings,0),'room');
    check(list(p.furniture,20)&&p.furniture.length>0,'furniture');
    const ids=new Set();
    function unique(v,path) { check(id(v)&&!ids.has(v),path); ids.add(v); }
    function tree(n,d,path) {
      check(d<=8&&object(n),path); unique(n.id,path+'.id');
      if(own(n,'axis')){
        check(keys(n,['id','axis','ratio','a','b'])&&['x','y'].includes(n.axis)&&num(n.ratio,.08,.92),path);
        tree(n.a,d+1,path+'.a');tree(n.b,d+1,path+'.b');
      }else check(keys(n,['id','kind','front','count'])&&['empty','rail','drawers'].includes(n.kind)&&n.front===null&&Number.isInteger(n.count)&&num(n.count,1,6),path);
    }
    for (const [i,f] of p.furniture.entries()) {
      const path='furniture['+i+']';
      check(keys(f,['id','name','x','y','rotation','cabinets'])&&text(f.name)&&num(f.x,0,p.room.w)&&num(f.y,0,p.room.h)&&[0,90,180,270].includes(f.rotation)&&list(f.cabinets,20)&&f.cabinets.length>0,path);
      unique(f.id,path+'.id');
      for(const [j,c] of f.cabinets.entries()){
        const cp=path+'.cabinets['+j+']';
        check(keys(c,['id','name','w','h','d','material','tree','plinth','filler'])&&text(c.name)&&num(c.w,200,3000)&&num(c.h,200,4000)&&num(c.d,150,1500)&&['Dąb naturalny','Biały','Krem','Grafit'].includes(c.material)&&num(c.plinth,0,250)&&num(c.filler,0,300),cp);
        unique(c.id,cp+'.id');tree(c.tree,0,cp+'.tree');
      }
    }
    return p;
  }
  return {format,validate};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=ExtensionUI;
