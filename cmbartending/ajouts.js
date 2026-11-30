(() => {
  'use strict';
  const main = document.querySelector('main[data-folder]');
  if (!main || !window.CMAdditions) return;
  const folder = main.dataset.folder;
  const isCocktail = folder === 'cocktails';
  const title = isCocktail ? 'Ajouter un cocktail' : 'Ajouter un collaborateur';
  const button = document.getElementById('add-open');
  const section = document.getElementById('additions');
  const grid = document.getElementById('new-cards');
  const pageStatus = document.getElementById('add-page-status');
  const rendered = new Set();
  const temporaryUrls = [];
  const dialog = document.createElement('dialog');
  dialog.className = 'cm-modal';
  dialog.setAttribute('aria-labelledby', 'cm-add-title');
  // Only static interface copy is inserted with innerHTML. Published entries use textContent below.
  dialog.innerHTML = `
    <div class="cm-dialog-inner">
      <div class="cm-dialog-header"><div><div class="eyebrow">C&M PARIS BARTENDING</div><h2 id="cm-add-title"></h2></div>
        <button type="button" class="cm-close" aria-label="Fermer">×</button></div>
      <p class="cm-intro">La fiche sera ajoutée au site et visible par tous après la mise à jour de GitHub Pages.</p>
      <form class="cm-form" autocomplete="off">
        <label><span class="cm-name-label"></span><input name="name" maxlength="120" required autocomplete="off" placeholder=""></label>
        <label class="cm-role-row"><span>Fonction ou rôle</span><input name="role" maxlength="160" placeholder="Ex. : photographe, ambassadeur"></label>
        <label><span class="cm-description-label"></span><textarea name="description" maxlength="3000" placeholder=""></textarea><small>Les retours à la ligne sont conservés.</small></label>
        <label class="cm-brand-row"><span>Marque associée</span><input name="brand" maxlength="160" placeholder="Facultatif"></label>
        <label><span class="cm-link-label"></span><input name="link" type="url" placeholder="https://" maxlength="2000"><small>Facultatif.</small></label>
        <label><span>Photo</span><input name="photo" type="file" accept="image/jpeg,image/png,image/webp,image/gif"><small>JPG, PNG, WebP ou GIF · 5 Mo maximum · facultatif.</small></label>
        <img class="cm-preview" alt="Aperçu de la photo choisie" hidden>
        <details class="cm-access"><summary>Première utilisation : créer ta clé GitHub</summary>
          <ol>
            <li>Ouvre <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener noreferrer">la création d’une clé GitHub</a> et connecte-toi à ton compte.</li>
            <li>Choisis une clé « Fine-grained », donne-lui un nom et une date d’expiration.</li>
            <li>Sous « Repository access », choisis uniquement <strong>portfolio-clement</strong>.</li>
            <li>Dans « Repository permissions », règle <strong>Contents</strong> sur <strong>Read and write</strong>, puis crée la clé.</li>
            <li>Copie-la dans le champ ci-dessous. Garde-la privée et ne l’envoie jamais par message.</li>
          </ol><p class="cm-hint">Cette clé permet de modifier le contenu du dépôt choisi, qui comprend aussi ton portfolio personnel. Tu peux la révoquer dans les réglages GitHub.</p>
        </details>
        <label><span>Clé GitHub pour publier</span><input name="token" type="password" required autocomplete="off" spellcheck="false" placeholder="github_pat_…"><small>Elle sert uniquement à envoyer cette fiche à GitHub. Elle n’est pas enregistrée par le site ; tu devras la saisir à nouveau à la prochaine publication.</small></label>
        <div class="cm-actions"><button class="cm-btn" type="submit">Publier la fiche</button><button type="button" class="secondary-button cm-cancel">Annuler</button></div>
        <p class="cm-status" role="status" aria-live="polite"></p>
      </form>
    </div>`;
  document.body.appendChild(dialog);
  dialog.querySelector('#cm-add-title').textContent = title;
  dialog.querySelector('.cm-name-label').textContent = isCocktail ? 'Nom du cocktail' : 'Nom du collaborateur';
  dialog.querySelector('[name=name]').placeholder = isCocktail ? 'Ex. : Ronce d’Armagnac' : 'Ex. : prénom et nom';
  dialog.querySelector('.cm-description-label').textContent = isCocktail ? 'Ingrédients et description' : 'Présentation';
  dialog.querySelector('[name=description]').placeholder = isCocktail ? 'Indique les ingrédients et les dosages, un par ligne.' : 'Présente la personne et votre collaboration.';
  dialog.querySelector('.cm-link-label').textContent = isCocktail ? 'Lien vers la vidéo ou le post' : 'Lien vers le site ou la marque';
  dialog.querySelector('.cm-role-row').hidden = isCocktail;
  dialog.querySelector('.cm-brand-row').hidden = isCocktail;

  const form = dialog.querySelector('form');
  const status = form.querySelector('.cm-status');
  const submit = form.querySelector('[type=submit]');
  const photoField = form.elements.photo;
  const preview = form.querySelector('.cm-preview');
  let previewUrl = '';
  let busy = false;
  let entryId = '';
  function setStatus(node, message, kind = '') { node.textContent = message; node.dataset.kind = kind; }
  function clearPreview() { if (previewUrl) URL.revokeObjectURL(previewUrl); previewUrl = ''; preview.hidden = true; preview.removeAttribute('src'); }
  function resetForm() { form.reset(); form.elements.token.value = ''; clearPreview(); setStatus(status, ''); entryId = ''; }
  function closeDialog() { if (busy) return; dialog.close(); resetForm(); button.focus(); }
  button.addEventListener('click', () => { setStatus(pageStatus, ''); dialog.showModal(); form.elements.name.focus(); });
  dialog.querySelector('.cm-close').addEventListener('click', closeDialog);
  dialog.querySelector('.cm-cancel').addEventListener('click', closeDialog);
  dialog.addEventListener('cancel', (event) => { event.preventDefault(); closeDialog(); });
  photoField.addEventListener('change', () => {
    clearPreview();
    const file = photoField.files && photoField.files[0];
    if (!file) return;
    if (!['image/jpeg','image/png','image/webp','image/gif'].includes(file.type) || file.size > CMAdditions.MAX_PHOTO) {
      photoField.value = ''; setStatus(status, 'Choisis une image JPG, PNG, WebP ou GIF de 5 Mo maximum.', 'error'); return;
    }
    setStatus(status, ''); previewUrl = URL.createObjectURL(file); preview.src = previewUrl; preview.hidden = false;
  });

  function append(tag, parent, text, className) {
    const e = document.createElement(tag); if (className) e.className = className;
    if (text != null) e.textContent = text; parent.appendChild(e); return e;
  }
  function renderEntry(entry, temporaryImage) {
    if (!entry || typeof entry.id !== 'string' || rendered.has(entry.id)) return;
    rendered.add(entry.id);
    const card = append('article', grid, null, 'item');
    const relativeImage = typeof entry.image === 'string' && /^uploads\/[a-zA-Z0-9-]+\.(jpg|png|webp|gif)$/.test(entry.image) ? entry.image : '';
    if (temporaryImage || relativeImage) { const image = append('img', card); image.src = temporaryImage || relativeImage; image.alt = entry.name ? 'Photo de ' + entry.name : ''; image.loading = 'lazy'; }
    else append('div', card, 'Photo à venir', 'cm-empty-photo');
    const content = append('div', card, null, 'content');
    append('div', content, isCocktail ? 'FICHE COCKTAIL' : 'RENCONTRE & COLLABORATION', 'eyebrow');
    append('h2', content, String(entry.name || ''));
    const details = [];
    if (!isCocktail && entry.role) details.push(String(entry.role));
    if (entry.description) details.push(String(entry.description));
    if (!isCocktail && entry.brand) details.push('Marque associée : ' + String(entry.brand));
    if (details.length) append('p', content, details.join('\n'));
    try {
      const link = CMAdditions.safeUrl(String(entry.link || ''));
      if (link) { const a = append('a', content, isCocktail ? 'Voir la réalisation' : 'Découvrir'); a.href = link; a.target = '_blank'; a.rel = 'noopener noreferrer'; }
    } catch (_) { /* Ignore invalid public links instead of inserting unsafe URLs. */ }
    section.hidden = false;
  }
  async function loadEntries() {
    try {
      const response = await fetch('contenu.json', { cache: 'no-store' });
      if (!response.ok) throw new Error('fetch');
      const data = CMAdditions.parseData(await response.text());
      data[folder].forEach(entry => renderEntry(entry));
    } catch (_) { setStatus(pageStatus, 'Impossible de charger les fiches ajoutées. Actualise la page dans quelques instants.', 'error'); }
  }
  function makeId() { return window.crypto && typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : 'fiche-' + Date.now() + '-' + Math.random().toString(36).slice(2, 12); }
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (busy || !form.reportValidity()) return;
    const photo = photoField.files && photoField.files[0] || null;
    const fields = { name: form.elements.name.value, role: isCocktail ? '' : form.elements.role.value,
      description: form.elements.description.value, brand: isCocktail ? '' : form.elements.brand.value, link: form.elements.link.value };
    if (!entryId) entryId = makeId();
    busy = true; submit.disabled = true;
    try {
      const entry = await CMAdditions.publish({ token: form.elements.token.value, folder, fields, photo, id: entryId,
        onProgress: (message) => setStatus(status, message) });
      // Keep an object URL temporarily so the freshly published photo is visible before GitHub Pages finishes deploying.
      let temporary = '';
      if (photo) { temporary = URL.createObjectURL(photo); temporaryUrls.push(temporary); }
      renderEntry(entry, temporary);
      busy = false; submit.disabled = false; closeDialog();
      setStatus(pageStatus, 'Fiche envoyée sur GitHub. Elle s’affichera pour tous après la mise à jour du site, généralement en quelques minutes.', 'success');
    } catch (error) {
      setStatus(status, error && error.message ? error.message : 'La fiche n’a pas pu être publiée. Réessaie.', 'error');
      busy = false; submit.disabled = false;
    } finally {
      // Do not retain the GitHub key after an attempt, whether it succeeds or fails.
      form.elements.token.value = '';
    }
  });
  window.addEventListener('pagehide', () => temporaryUrls.forEach(url => URL.revokeObjectURL(url)));
  loadEntries();
})();
