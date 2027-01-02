// Plan coordinates in millimetres. Origin at the outer front left of the bounding rectangle.
const CornerUI=(()=>{
  const names={cornerL:'L · osobne drzwi',cornerFold:'L · drzwi łamane',corner45:'Skośna 45°'};
  const is=purpose=>Object.hasOwn(names,purpose);
  const has=c=>is(c?.cabinetConfig?.purpose);
  const armFor=loc=>loc==='wall'?320:510;
  function settings(raw){
    const wall=raw.location==='wall';
    return {arm:raw.arm??armFor(raw.location),hand:raw.hand==='right'?'right':'left',
      shelves:raw.shelves??(wall?2:raw.location==='built'?4:1),carousel:raw.carousel===true};
  }
  function problem(c,t,gap=3){
    const k=settings(c.cabinetConfig),{w,h,d}=c;
    if(!Number.isFinite(k.arm)||k.arm<150||k.arm<4*t)return 'Sprawdź głębokość boków.';
    if(c.cabinetConfig.purpose==='corner45'&&w!==d)return 'Przy 45° oba ramiona muszą być równe.';
    if(Math.min(w,d)-k.arm<t+2*gap+80)return 'Wydłuż ramiona lub zmniejsz głębokość boków.';
    if(!Number.isInteger(k.shelves)||k.shelves<0||k.shelves>8||h<(k.carousel?4:k.shelves+2)*t+(k.carousel?3:k.shelves+1)*45)
      return 'Sprawdź wysokość i liczbę półek.';
    return '';
  }
  const length=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const perimeter=p=>p.reduce((s,v,i)=>s+length(v,p[(i+1)%p.length]),0);
  function slab(name,points,z,h,finished,all){
    const xs=points.map(v=>v[0]),ys=points.map(v=>v[1]),x=Math.min(...xs),y=Math.min(...ys);
    const w=Math.max(...xs)-x,d=Math.max(...ys)-y;
    const raw=[],cutLength=perimeter(points);
    let band=0;
    points.forEach((v,i)=>{
      if(all||finished.includes(i))band+=length(v,points[(i+1)%points.length]);
      else raw.push(i);
    });
    const area=Math.abs(points.reduce((sum,[x,y],i)=>{
      const b=points[(i+1)%points.length];return sum+x*b[1]-y*b[0];
    },0))/2;
    return {name,points,x,y,w,d,z,h,band,raw,cut:[w,d],cutLength,area,kind:'contour'};
  }
  function model(c,t,gap=3){
    const cfg=c.cabinetConfig,k=settings(cfg),{w,h,d}=c,diag=cfg.purpose==='corner45',fold=cfg.purpose==='cornerFold';
    const a=k.arm,b=d-a,all=!!c.allEdges,wall=cfg.location==='wall';
    const error=problem(c,t,gap),pieces=[],faces=[];
    const out={error,pieces,faces,diag,fold,k};
    if(error)return out;
    // The full-size perimeter, shelf and worktop share the same notch.
    const outline=(inset=0,over=0)=>{
      const u=a+over,v=b-over;
      return [[inset,d-inset],[inset,inset],[u,inset],...(diag?[]:[[u,v]]),[w-inset,v],[w-inset,d-inset]];
    };
    out.outline=outline();out.top=over=>outline(0,Math.min(over,Math.min(w-a,b)-1));
    const edges=diag?[2]:[2,3],title=diag?'skos':'wycięcie L';
    const board=(label,inset,z)=>{
      const p=outline(inset);
      const note=title+' '+(w-inset-a)+' × '+(b-inset);
      pieces.push(slab(label+' · '+note,p,z,t,inset?edges:[1,...edges,p.length-2],all));
    };
    board('Dno',0,0);board('Góra',t,h-t);
    // Two perpendicular structural backs, neither occupies the same corner twice.
    const side=(name,x,y,width,depth,edge)=>{
      const raw=[0,1,2,3,4,5].filter(i=>!(width===t?[0,1]:[4,5]).includes(i)&&i!==edge);
      const sideH=h-t,edgeLen=Math.max(width,depth),finished=wall?raw.filter(i=>i!==2):raw;
      pieces.push({name,x,y,w:width,d:depth,h:sideH,z:t,kind:'wall',raw:all?[]:finished,
        cut:[sideH,edgeLen],band:all?2*(sideH+edgeLen):(edge==null?0:sideH)+(wall?edgeLen:0)});
    };
    side('Plecy A',0,0,t,d,4);side('Plecy B',t,d-t,w-t,t,0);
    side('Bok A',t,0,a-t,t,0);side('Bok B',w-t,b,t,a-t,4);
    if(k.carousel){
      const r=Math.min(a-t-16,w-a-t-10,b-t-10);
      const center=[a,b];
      pieces.push({name:'Oś karuzeli',x:a-9,y:b-9,z:t,w:18,d:18,h:h-2*t,kind:'metal'});
      for(const z of [t+16,h/2]){
        const points=[center];
        for(let i=0;i<=36;i++){
          const angle=i*Math.PI/24;
          points.push([a+r*Math.cos(angle),b+r*Math.sin(angle)]);
        }
        pieces.push({name:'Karuzela ¾',points,z,h:18,raw:[],kind:'metal'});
      }
    }else for(let i=1;i<=k.shelves;i++)board('Półka '+i,t,i*(h-t)/(k.shelves+1));
    if(!wall){
      const leg=cfg.leg||100;
      for(const [x,y] of [[48,48],[a-48,48],[48,d-48],[w-48,d-48],[w-48,b+48],[a-48,b+48]])
        pieces.push({name:'Nóżka',x:x-16,y:y-16,z:-leg,w:32,d:32,h:leg,kind:'support'});
      if(cfg.support==='plinth'){
        const toe=(x,y,w,d)=>pieces.push({name:'Cokół',x,y,w,d,z:-leg,h:leg-3,kind:'toe',cut:[Math.max(w,d),leg-3],band:2*(Math.max(w,d)+leg-3)});
        if(diag){
          const n=Math.hypot(w-a,b);
          pieces.push({name:'Cokół skośny',x:(a+w)/2-25,y:b/2+25,z:-leg,w:n,d:t,h:leg-3,angle:Math.PI/4,kind:'toe',cut:[n,leg-3],band:2*(n+leg-3)});
        }else{toe(a-40-t,0,t,b+40);toe(a-40-t,b+40,w-a+40+t,t)}
      }
    }
    const door=(name,x,y,angle,width,index)=>faces.push({name,x,y,angle,w:width,d:t,h:h-2*gap,z:gap,index,action:'swing'});
    if(diag){
      const len=Math.hypot(w-a,b)-2*gap;
      const sign=k.hand==='left'?1:-1;
      door('Front skośny', (a+w)/2+t/Math.sqrt(8)-sign*len/Math.sqrt(8),
        b/2-t/Math.sqrt(8)-sign*len/Math.sqrt(8),sign===1?Math.PI/4:5*Math.PI/4,len,0);
    }else{
      door('Front A',a+t/2,gap,Math.PI/2,b-t-1.5*gap,0);
      door('Front B',w-gap,b-t/2,Math.PI,w-a-t-1.5*gap,fold?0:1);
    }
    return out;
  }
  function pose(m,f,u){
    // Illustrate the wide HCKT hinge on independent leaves. At 90° the
    // two leaves would form a second closed corner in front of the opening.
    const limit=m.fold||m.diag?90:165;
    const theta=u*u*(3-2*u)*Math.PI*limit/180;
    const pivot=m.fold?m.faces[m.k.hand==='left'?0:1]:f;
    const sign=Math.sin(pivot.angle)>.01?-1:1;
    const turn=sign*theta,dx=f.x-pivot.x,dy=f.y-pivot.y;
    let x=pivot.x+dx*Math.cos(turn)-dy*Math.sin(turn),y=pivot.y+dx*Math.sin(turn)+dy*Math.cos(turn);
    let angle=f.angle+turn;
    if(f!==pivot){
      // Share a pivot halfway between the two inner edge corners in plan.
      // Rotate it with the primary leaf before folding the second leaf.
      const offset=sign*f.d/2;
      const tip=(q,k)=>[q.x+q.w*Math.cos(q.angle)-k*Math.sin(q.angle),
                        q.y+q.w*Math.sin(q.angle)+k*Math.cos(q.angle)];
      const a=tip(pivot,offset),b=tip(f,-offset);
      const u=(a[0]+b[0])/2-pivot.x,v=(a[1]+b[1])/2-pivot.y;
      const jx=pivot.x+u*Math.cos(turn)-v*Math.sin(turn);
      const jy=pivot.y+u*Math.sin(turn)+v*Math.cos(turn);
      const fold=turn*.94,rx=x-jx,ry=y-jy;
      x=jx+rx*Math.cos(fold)-ry*Math.sin(fold);
      y=jy+rx*Math.sin(fold)+ry*Math.cos(fold);
      angle+=fold;
    }
    return {x:x+f.w*Math.cos(angle)/2,y:y+f.w*Math.sin(angle)/2,angle};
  }
  function planSVG(c,t,gap=3){
    const m=model(c,t,gap);if(m.error)return '';
    const s=Math.min(270/c.w,235/c.d),x=(360-c.w*s)/2,y=(320-c.d*s)/2;
    const pts=p=>p.map(([u,v])=>(x+u*s)+','+(y+v*s)).join(' ');
    const doors=m.faces.map(f=>{
      const q=pose(m,f,0),dx=f.w*Math.cos(q.angle)/2,dy=f.w*Math.sin(q.angle)/2;
      return '<polyline points="'+pts([[q.x-dx,q.y-dy],[q.x+dx,q.y+dy]])+'" stroke="#08796c" stroke-width="6"/>';
    }).join('');
    return '<polygon points="'+pts(m.outline)+'" fill="#ead8bd" stroke="#836a50" stroke-width="2"/>'+
      (m.k.carousel?'<polygon points="'+pts(m.pieces.find(p=>p.kind==='metal'&&p.points).points)+'" fill="#abbcb9"/>':'')+doors+
      '<g text-anchor="middle" fill="#234941" font-size="13"><text x="180" y="24">'+c.w+' mm</text><text transform="translate(22 160) rotate(-90)">'+c.d+' mm</text><text x="180" y="306">Fronty · '+m.faces.map(f=>Math.round(f.w*10)/10).join(' / ')+' mm</text></g>';
  }
  return {names,is,has,settings,problem,model,pose,planSVG,slab};
})();

