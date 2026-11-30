(() => {
  'use strict';
  if(!window.CMLayout)return;
  const gallery=document.querySelector('.gallery'),team=document.querySelector('.team'),hero=document.querySelector('.hero-image');
  if(!gallery||!team||!hero)return;
  const galleryLabels=['Cocktails','Marques et rencontres'],galleryIds=['galerie-cocktails','galerie-marques'];
  const teamLabels=['Clément','Maxime','Tom','Victoire'],teamIds=['personne-clement','personne-maxime','personne-tom','personne-victoire'];
  [...gallery.children].forEach((element,i)=>{element.dataset.layoutId=galleryIds[i];element.classList.add('cm-home-frame');});
  [...team.children].forEach((element,i)=>{element.dataset.layoutId=teamIds[i];const img=element.querySelector('img');if(img){const frame=document.createElement('div');frame.className='cm-home-image-wrapper cm-home-frame';img.replaceWith(frame);frame.appendChild(img);}});
  hero.classList.add('cm-home-frame');
  const imageItems=[{id:'photo-accueil',label:'Photo de la page d’accueil',img:hero.querySelector('img')},
    ...[...gallery.children].map((element,i)=>({id:galleryIds[i],label:'Couverture : '+galleryLabels[i],img:element.querySelector('img')})),
    ...[...team.children].map((element,i)=>({id:teamIds[i],label:'Portrait : '+teamLabels[i],img:element.querySelector('img')}))].filter(item=>item.img);
  const section=document.createElement('section');section.className='cm-home-tools';section.id='organiser-images';
  section.innerHTML='<button type="button" class="cm-home-launch" aria-expanded="false">Organiser les images de l’accueil</button><div class="cm-home-panel" hidden><p>Recadre les photos et change l’ordre des éléments. Les réglages sont enregistrés sur le site.</p><div class="cm-home-crops"><h3>Recadrer une photo</h3></div><div class="cm-home-orders"></div><p class="cm-home-message" role="status" aria-live="polite"></p></div>';
  document.querySelector('main').appendChild(section);
  const launch=section.querySelector('.cm-home-launch'),panel=section.querySelector('.cm-home-panel'),crops=section.querySelector('.cm-home-crops'),orders=section.querySelector('.cm-home-orders'),message=section.querySelector('.cm-home-message');
  launch.addEventListener('click',()=>{panel.hidden=!panel.hidden;launch.setAttribute('aria-expanded',String(!panel.hidden));});
  const nav=document.querySelector('nav');if(nav){const link=document.createElement('a');link.href='#organiser-images';link.className='cm-home-nav';link.textContent='Organiser les images';link.addEventListener('click',()=>{panel.hidden=false;launch.setAttribute('aria-expanded','true');});nav.appendChild(link);}
  const add=(tag,parent,text)=>{const node=document.createElement(tag);if(text!=null)node.textContent=text;parent.appendChild(node);return node;};
  function reorder(container,list){const byId=new Map([...container.children].map(node=>[node.dataset.layoutId,node]));for(const id of list||[]){const node=byId.get(id);if(node){container.appendChild(node);byId.delete(id);}}for(const node of byId.values())container.appendChild(node);}
  function makeGroup(container,key,title,labels,ids){
    const group=add('div',orders),heading=add('h3',group,title);heading.textContent=title;
    let moving=false;
    function refresh(){
      [...group.querySelectorAll('.cm-home-row')].forEach(node=>node.remove());
      [...container.children].forEach((node,index,all)=>{
        const id=node.dataset.layoutId,row=add('div',group);row.className='cm-home-row';add('span',row,labels[ids.indexOf(id)]||id);
        for(const [label,delta] of [['Avant',-1],['Après',1]]){
          const button=add('button',row,label);button.type='button';button.disabled=moving||index+delta<0||index+delta>=all.length;button.setAttribute('aria-label',label+' : '+(labels[ids.indexOf(id)]||id));
          button.addEventListener('click',async()=>{
            if(moving)return;moving=true;
            const old=[...container.children].map(n=>n.dataset.layoutId),next=old.slice(),other=index+delta;
            [next[index],next[other]]=[next[other],next[index]];reorder(container,next);refresh();message.textContent='Enregistrement…';
            try{await CMLayout.save(key,next);message.textContent='Ordre enregistré.';}catch(error){reorder(container,old);message.textContent=error.message;}finally{moving=false;refresh();}
          });
        }
      });
    }
    refresh();return refresh;
  }
  imageItems.forEach(item=>{const row=add('div',crops);row.className='cm-home-row';add('span',row,item.label);const button=add('button',row,'Recadrer');button.type='button';button.setAttribute('aria-label','Recadrer '+item.label);button.addEventListener('click',()=>CMLayout.open('crop:accueil:'+item.id,item.img));});
  function showLayout(){
    if (!CMDepot.data) return;
    launch.disabled=false;
    imageItems.forEach(item=>CMLayout.apply(item.img,CMLayout.get('crop:accueil:'+item.id)));
    reorder(gallery,CMLayout.get('order:accueil-gallery') || galleryIds);
    reorder(team,CMLayout.get('order:accueil-team') || teamIds);
    orders.replaceChildren();
    makeGroup(gallery,'order:accueil-gallery','Ordre des dossiers',galleryLabels,galleryIds);
    makeGroup(team,'order:accueil-team','Ordre des personnes',teamLabels,teamIds);
  }
  document.addEventListener('cm:contenu',showLayout);
  CMLayout.ready.then(ok=>{
    if(ok) showLayout();
    else {message.textContent='Impossible de charger les réglages. Actualise la page.';launch.disabled=true;}
  });
})();
