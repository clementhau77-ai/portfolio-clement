(() => {
  'use strict';
  const main = document.querySelector('main[data-folder]');
  if (!main) return;
  const folder = main.dataset.folder;
  const cocktail = folder === 'cocktails';
  const grid = main.querySelector('.grid');
  const add = document.querySelector('#cm-add');
  const pageStatus = document.querySelector('#cm-page-status');
  const entries = new Map();
  let layoutOk = false;
  const dialog = document.createElement('dialog');
  dialog.className = 'cm-dialog';
  dialog.setAttribute('aria-labelledby', 'cm-dialog-title');
  dialog.innerHTML = `
    <div class="cm-dialog-inner"><div class="cm-dialog-head"><div><div class="eyebrow">C&M PARIS BARTENDING</div><h2 id="cm-dialog-title"></h2></div><button class="cm-close" type="button" aria-label="Fermer">×</button></div>
      <p class="cm-intro">Les modifications seront publiées sur le portfolio après l’enregistrement.</p>
      <form class="cm-form">
        <label><span class="cm-name-label"></span><input name="name" maxlength="120" required></label>
        <label class="cm-role-row"><span>Fonction ou rôle</span><input name="role" maxlength="160" placeholder="Ex. : photographe, ambassadeur"></label>
        <label><span class="cm-description-label"></span><textarea name="description" maxlength="3000"></textarea><small>Les retours à la ligne sont conservés.</small></label>
        <label class="cm-brand-row"><span>Marque associée</span><input name="brand" maxlength="160" placeholder="Facultatif"></label>
        <label><span class="cm-link-label"></span><input name="link1" type="url" maxlength="2000" placeholder="https://"><small>Facultatif.</small></label>
        <label><span>Deuxième lien</span><input name="link2" type="url" maxlength="2000" placeholder="https://"><small>Facultatif.</small></label>
        <label><span>Photo</span><input name="photo" type="file" accept="image/jpeg,image/png,image/webp,image/gif"><small>JPG, PNG, WebP ou GIF · 50 Mo maximum · facultatif.</small></label>
        <img class="cm-preview" alt="Aperçu de la photo" hidden>
        <div class="cm-dialog-actions"><button class="cm-primary" type="submit">Enregistrer la fiche</button><button class="cm-secondary cm-cancel" type="button">Annuler</button></div>
        <p class="cm-form-status" role="status" aria-live="polite"></p>
      </form>
    </div>`;
  document.body.appendChild(dialog);
  dialog.querySelector('.cm-role-row').hidden = cocktail;
  dialog.querySelector('.cm-brand-row').hidden = cocktail;
  dialog.querySelector('.cm-name-label').textContent = cocktail ? 'Nom du cocktail' : 'Nom du collaborateur';
  dialog.querySelector('.cm-description-label').textContent = cocktail ? 'Ingrédients et description' : 'Présentation';
  dialog.querySelector('[name=description]').placeholder = cocktail ? 'Indique les ingrédients et les dosages, un par ligne.' : 'Présente la personne et votre collaboration.';
  dialog.querySelector('.cm-link-label').textContent = cocktail ? 'Lien vers la vidéo ou le post' : 'Lien vers la personne ou la marque';
  const form = dialog.querySelector('form'), photo = form.elements.photo, preview = form.querySelector('.cm-preview');
  const status = form.querySelector('.cm-form-status'), saveButton = form.querySelector('[type=submit]');
  let current = null, draftId = '', previewUrl = '', busy = false;
  function statusText(target, message, type='') { target.textContent = message; target.className = target === status ? 'cm-form-status' : 'cm-page-status'; if (type) target.classList.add('cm-' + type); }
  function append(tag, parent, value, className) { const el = document.createElement(tag); if (className) el.className = className; if (value != null) el.textContent = value; parent.appendChild(el); return el; }
  function cardControls(card, id) {
    const image=card.querySelector('.cm-media-frame img');
    const item=entries.get(id);
    if(image && CMDepot.preview(item.image)) image.src=CMDepot.preview(item.image);
    const actions = append('div', card, null, 'cm-card-actions');
    const edit = append('button', actions, 'Modifier'); edit.type='button'; edit.setAttribute('aria-label','Modifier ' + (entries.get(id)?.name || 'la fiche')); edit.addEventListener('click',()=>openForm(entries.get(id)));
    if(image){const crop=append('button',actions,'Recadrer');crop.type='button';crop.disabled=!layoutOk;crop.setAttribute('aria-label','Recadrer '+(entries.get(id)?.name||'la photo'));crop.addEventListener('click',()=>CMLayout.open('crop:'+folder+':'+id,image));}
    for(const [label,delta] of [['Avant',-1],['Après',1]]){const move=append('button',actions,label,'cm-order');move.type='button';move.dataset.direction=String(delta);move.setAttribute('aria-label',label+' : '+(entries.get(id)?.name||'la fiche'));move.addEventListener('click',()=>moveCard(id,delta));}
    const remove = append('button', actions, 'Retirer'); remove.type='button'; remove.setAttribute('aria-label','Retirer ' + (entries.get(id)?.name || 'la fiche')); remove.addEventListener('click',()=>removeEntry(id));
  }
  function reorder(ids){const current=new Map([...grid.children].map(node=>[node.dataset.entryId,node]));for(const id of ids||[]){const node=current.get(id);if(node){grid.appendChild(node);current.delete(id);}}for(const node of current.values())grid.appendChild(node);refreshOrderButtons();}
  function refreshOrderButtons(){const cards=[...grid.children];cards.forEach((card,i)=>card.querySelectorAll('.cm-order').forEach(button=>{const position=i+Number(button.dataset.direction);button.disabled=!layoutOk||busy||position<0||position>=cards.length;}));}
  async function moveCard(id,delta){
    if(busy||!layoutOk)return;const previous=[...grid.children].map(card=>card.dataset.entryId),next=previous.slice(),index=next.indexOf(id),other=index+delta;
    if(index<0||other<0||other>=next.length)return;[next[index],next[other]]=[next[other],next[index]];busy=true;reorder(next);statusText(pageStatus,'Enregistrement de l’ordre…');
    try{await CMLayout.save('order:'+folder,next);statusText(pageStatus,'Ordre enregistré.','success');}catch(error){showFolder();statusText(pageStatus,error.message||'Impossible de modifier l’ordre.','error');}
    finally{busy=false;refreshOrderButtons();}
  }
  function showFolder() {
    if (!CMDepot.data) return;
    layoutOk = true;
    entries.clear();
    for(const entry of CMDepot.data[folder]) entries.set(entry.id,entry);
    grid.innerHTML=CMCartes.cardsHtml(CMDepot.data,folder);
    for(const card of grid.children) cardControls(card,card.dataset.entryId);
    add.disabled=false;
    refreshOrderButtons();
  }
  function clearPreview() { if (previewUrl) URL.revokeObjectURL(previewUrl); previewUrl=''; preview.hidden=true; preview.removeAttribute('src'); }
  function close() { if (busy) return; dialog.close();form.reset();clearPreview();current=null;add.focus(); }
  function openForm(entry=null) {
    current=entry; draftId=entry?.id || 'fiche-'+crypto.randomUUID(); form.reset(); clearPreview(); statusText(status,'');
    dialog.querySelector('#cm-dialog-title').textContent = entry ? 'Modifier la fiche' : (cocktail ? 'Ajouter un cocktail' : 'Ajouter un collaborateur');
    if (entry) {
      form.elements.name.value=entry.name||''; form.elements.role.value=entry.role||''; form.elements.description.value=entry.description||'';
      form.elements.brand.value=entry.brand||''; form.elements.link1.value=entry.links?.[0]?.url||''; form.elements.link2.value=entry.links?.[1]?.url||'';
      const src=CMDepot.preview(entry.image) || entry.preview || entry.image; if (src) { preview.src=src; preview.hidden=false; }
    }
    dialog.showModal(); form.elements.name.focus();
  }
  photo.addEventListener('change',()=>{
    clearPreview(); const file=photo.files?.[0]; if (!file) return;
    try { CMDepot.validPhoto(file); }
    catch(error) { photo.value='';statusText(status,error.message,'error');return; }
    statusText(status,''); previewUrl=URL.createObjectURL(file);preview.src=previewUrl;preview.hidden=false;
  });
  form.addEventListener('submit',async event=>{
    event.preventDefault();if(busy||!form.reportValidity())return;
    const links=[form.elements.link1.value.trim(),form.elements.link2.value.trim()].filter(Boolean).map((url,i)=>({url,label:current?.links?.[i]?.url===url ? current.links[i].label : (cocktail?'Voir la réalisation':'Découvrir')}));
    const entry={...current,id:draftId,folder,name:form.elements.name.value.trim(),description:form.elements.description.value.trim(),role:cocktail?'':form.elements.role.value.trim(),brand:cocktail?'':form.elements.brand.value.trim(),links,image:current?.image||'',removed:false};
    busy=true;saveButton.disabled=true;statusText(status,'Enregistrement…');
    try { await CMDepot.saveEntry(current,entry,photo.files?.[0],message=>statusText(status,message));busy=false;saveButton.disabled=false;refreshOrderButtons();close();statusText(pageStatus,'Fiche enregistrée sur GitHub. La page publique sera à jour dans quelques instants.','success'); }
    catch(error){statusText(status,error.message||'Impossible d’enregistrer la fiche.','error');busy=false;saveButton.disabled=false;refreshOrderButtons();}
  });
  async function removeEntry(id) {
    const entry=entries.get(id);if(!entry||busy||!confirm('Retirer « '+entry.name+' » de ce dossier ?'))return;
    busy=true;add.disabled=true;statusText(pageStatus,'Retrait en cours…');
    try{await CMDepot.saveEntry(entry,{...entry,removed:true},null);statusText(pageStatus,'Fiche retirée.','success');}
    catch(error){statusText(pageStatus,error.message||'Impossible de retirer la fiche.','error');}
    finally{busy=false;add.disabled=false;refreshOrderButtons();}
  }
  add.addEventListener('click',()=>openForm()); dialog.querySelector('.cm-close').addEventListener('click',close);dialog.querySelector('.cm-cancel').addEventListener('click',close);
  dialog.addEventListener('cancel',event=>{event.preventDefault();close();});
  document.addEventListener('cm:contenu',showFolder);
  CMDepot.ready.then(()=>{
    showFolder();statusText(pageStatus,'');
  }).catch(error=>{
    statusText(pageStatus,error.message || 'Impossible de charger les commandes de gestion. Actualise la page pour réessayer.','error');
  });
})();
