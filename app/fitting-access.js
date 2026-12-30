'use strict';
// Availability is a build setting. Imported projects never change the catalogue.
const FittingAccess=Object.freeze({
  blum:false,
  accepts(brand){return brand==='GTV'||(this.blum&&brand==='Blum')},
  // Do not feed archived rows back into a new GTV selection automatically.
  archived(root,cfg,cancel,replace,remove){
    if(this.blum||!cfg.rows.some(r=>r.brand==='Blum'))return false;
    root.innerHTML='<section class="section"><h3>Projekt z okuciami Blum</h3>'+
      '<p>Blum jest tymczasowo wyłączony. Zachowaliśmy zapisane okucia i wymiary. Możesz przygotować zmianę na GTV i sprawdzić nowe formatki oraz wiercenia przed zatwierdzeniem.</p>'+
      '<div class="actions"><button data-archive="close">Zamknij</button>'+
      (remove?'<button data-archive="remove">Usuń front</button>':'')+
      '<button data-archive="replace" class="primary">Przygotuj wariant GTV</button></div></section>';
    root.onchange=root.onkeydown=null;
    root.onclick=e=>{
      const action=e.target.closest('button')?.dataset.archive;
      if(action==='close')cancel();
      if(action==='replace')replace();
      if(action==='remove'&&remove)remove();
    };
    return true;
  }
});
