(() => {
  'use strict';
  const ready = CMDepot.ready.then(() => true, () => false);
  const get = key => CMDepot.data?.disposition[key];
  function save(key, value, ...previous) {
    return CMDepot.saveLayout(key, value, previous.length ? previous[0] : get(key));
  }
  function apply(img,crop){
    if(!crop)return;
    img.style.objectPosition=crop.x+'% '+crop.y+'%';
    img.style.transformOrigin=crop.x+'% '+crop.y+'%';
    img.style.transform='scale('+(crop.zoom/100)+')';
  }
  function defaultCrop(img){
    const m=getComputedStyle(img).objectPosition.match(/([\d.]+)%\s+([\d.]+)%/);
    return {x:m?+m[1]:50,y:m?+m[2]:50,zoom:100};
  }
  const dialog=document.createElement('dialog');dialog.className='cm-crop-dialog';dialog.setAttribute('aria-labelledby','cm-crop-title');
  dialog.innerHTML=`<div class="cm-crop-inner"><div class="cm-crop-heading"><div><div class="cm-crop-eyebrow">C&M PARIS BARTENDING</div><h2 id="cm-crop-title">Recadrer la photo</h2></div><button type="button" class="cm-crop-close" aria-label="Fermer">×</button></div><p>Glisse la photo dans l’aperçu ou ajuste les réglages.</p><div class="cm-crop-preview"><img alt="Aperçu du recadrage"></div><div class="cm-crop-sliders"><label>Horizontal <input name="x" type="range" min="0" max="100" step="1"></label><label>Vertical <input name="y" type="range" min="0" max="100" step="1"></label><label>Zoom <input name="zoom" type="range" min="100" max="250" step="5"></label></div><div class="cm-crop-actions"><button class="cm-crop-save" type="button">Enregistrer</button><button class="cm-crop-cancel" type="button">Annuler</button></div><p class="cm-crop-status" aria-live="polite" role="status"></p></div>`;
  document.body.appendChild(dialog);
  const preview=dialog.querySelector('.cm-crop-preview'), previewImg=preview.querySelector('img');
  const x=dialog.querySelector('[name=x]'),y=dialog.querySelector('[name=y]'),zoom=dialog.querySelector('[name=zoom]');
  const status=dialog.querySelector('.cm-crop-status'),button=dialog.querySelector('.cm-crop-save');
  let target=null,key='',working=false,previous;
  const current=()=>({x:+x.value,y:+y.value,zoom:+zoom.value});
  const update=()=>apply(previewImg,current());
  [x,y,zoom].forEach(el=>el.addEventListener('input',update));
  function close(){if(!working)dialog.close();}
  dialog.querySelector('.cm-crop-close').addEventListener('click',close);dialog.querySelector('.cm-crop-cancel').addEventListener('click',close);
  dialog.addEventListener('cancel',event=>{event.preventDefault();close();});
  button.addEventListener('click',async()=>{
    if(!target||working)return;working=true;button.disabled=true;status.textContent='Enregistrement…';
    try{const c=current();await save(key,c,previous);apply(target,c);working=false;button.disabled=false;dialog.close();}
    catch(error){status.textContent=error.message||'Impossible d’enregistrer le recadrage.';working=false;button.disabled=false;}
  });
  let drag=null;
  preview.addEventListener('pointerdown',e=>{drag={px:e.clientX,py:e.clientY,x:+x.value,y:+y.value};preview.setPointerCapture(e.pointerId);});
  preview.addEventListener('pointermove',e=>{if(!drag)return;const rect=preview.getBoundingClientRect();x.value=Math.max(0,Math.min(100,drag.x-(e.clientX-drag.px)/rect.width*100));y.value=Math.max(0,Math.min(100,drag.y-(e.clientY-drag.py)/rect.height*100));update();});
  preview.addEventListener('pointerup',()=>{drag=null;});preview.addEventListener('pointercancel',()=>{drag=null;});
  function open(keyValue,img){
    if(!CMDepot.data)return alert('La disposition ne peut pas être chargée. Actualise la page.');
    target=img;key=keyValue;previous=get(key);const c=previous||defaultCrop(img);x.value=c.x;y.value=c.y;zoom.value=c.zoom;
    const rect=img.getBoundingClientRect(),ratio=rect.width&&rect.height?rect.width/rect.height:1;
    preview.style.aspectRatio=ratio.toString();preview.style.width=`min(100%, ${Math.round(350*ratio)}px)`;
    previewImg.src=img.currentSrc||img.src;previewImg.style.objectFit=getComputedStyle(img).objectFit||'cover';status.textContent='';update();dialog.showModal();
  }
  window.CMLayout={ready,get,save,apply,open};
})();
