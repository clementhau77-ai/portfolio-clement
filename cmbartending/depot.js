(() => {
  'use strict';
  const repo = 'https://api.github.com/repos/clementhau77-ai/portfolio-clement';
  const dir = 'cmbartending/';
  const pages = {cocktails:'cocktails.html', collaborateurs:'marques.html'};
  const types = {'image/jpeg':'jpg', 'image/png':'png', 'image/webp':'webp', 'image/gif':'gif'};
  const limit = 50 * 1024 * 1024;
  const previews = new Map();
  let key = '', state, writes = 0;
  function display(data) {
    state = data;
    document.dispatchEvent(new Event('cm:contenu'));
    return state;
  }
  const ready = fetch('contenu.json', {cache:'no-store'}).then(async response => {
    if (!response.ok) throw Error('Impossible de charger les dossiers.');
    const data = CMCartes.parse(await response.json());
    return state || display(data);
  });
  ready.catch(() => {});
  function validPhoto(file) {
    if (file && (!Object.hasOwn(types,file.type) || file.size <= 0 || file.size > limit)) {
      throw Error('Choisis une photo JPG, PNG, WebP ou GIF de 50 Mo maximum.');
    }
  }
  function photoBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result.slice(reader.result.indexOf(',') + 1));
      reader.onerror = () => reject(Error('Impossible de lire cette photo.'));
      reader.readAsDataURL(file);
    });
  }
  async function api(token, path, {method='GET', body, raw=false}={}) {
    const options = {
      method, cache:'no-store', redirect:'error', referrerPolicy:'no-referrer',
      headers:{Accept:raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json',
        Authorization:'Bearer ' + token, 'X-GitHub-Api-Version':'2022-11-28'}
    };
    if (body) {
      options.headers['Content-Type'] = 'application/json';
      options.body = JSON.stringify(body);
    }
    let response;
    try { response = await fetch(repo + path, options); }
    catch { throw Error('Connexion à GitHub interrompue. Réessaie pour vérifier et enregistrer la modification.'); }
    if (!response.ok) {
      const messages = {
        401:'Clé GitHub invalide ou expirée. Reconnecte-toi avec une clé valide.',
        403:'GitHub refuse cette opération. Vérifie le droit « Contents: Read and write » sur portfolio-clement.',
        404:'GitHub ne trouve pas ce contenu. Vérifie l’accès de la clé au dépôt portfolio-clement.',
        409:'Le dépôt a changé pendant l’enregistrement. Réessaie.',
        422:'GitHub a refusé la modification. Vérifie la version du dossier et les droits de la branche.'
      };
      const error = Error(messages[response.status] || 'GitHub a répondu avec l’erreur ' + response.status + '.');
      error.status = response.status;
      throw error;
    }
    return raw ? response.text() : response.json();
  }
  const fileAt = (token, name, head) => api(token, '/contents/' + dir + name + '?ref=' + encodeURIComponent(head), {raw:true});
  async function latest(token) {
    const ref = await api(token, '/git/ref/heads/main');
    const head = ref.object.sha;
    const data = CMCartes.parse(await fileAt(token, 'contenu.json', head));
    return {head, data};
  }
  const same = (a,b) => JSON.stringify(a) === JSON.stringify(b);
  const conflict = () => Error('Cet élément a été modifié depuis l’ouverture. Ferme puis rouvre l’éditeur pour repartir de la dernière version.');
  async function commitChange({token, message, folder, photoEntry, edit, progress}) {
    for (let attempt=0; attempt < 3; attempt++) {
      const {head, data} = await latest(token);
      let change;
      try { change = edit(data); }
      catch (error) { display(data); throw error; }
      if (!change) { display(data); return; }
      const tree = [{path:dir + 'contenu.json', mode:'100644', type:'blob', content:JSON.stringify(data,null,2) + '\n'}];
      if (photoEntry) tree.push(photoEntry);
      const [commit, page] = await Promise.all([
        api(token, '/git/commits/' + head),
        folder ? fileAt(token, pages[folder], head) : null
      ]);
      if (folder) tree.push({path:dir + pages[folder], mode:'100644', type:'blob', content:CMCartes.updatePage(page,data,folder)});
      progress('Publication sur GitHub…');
      const nextTree = await api(token, '/git/trees', {method:'POST', body:{base_tree:commit.tree.sha,tree}});
      const next = await api(token, '/git/commits', {method:'POST', body:{message, tree:nextTree.sha, parents:[head]}});
      try { await api(token, '/git/refs/heads/main', {method:'PATCH', body:{sha:next.sha,force:false}}); }
      catch (error) {
        if ((error.status !== 409 && error.status !== 422) || attempt === 2) throw error;
        continue;
      }
      display(data);
      return;
    }
  }
  async function whileEditing(action) {
    if (!key) throw Error('Ouvre le mode de gestion pour enregistrer.');
    writes++;
    try { return await action(key); } finally { writes--; }
  }
  async function saveEntry(before, item, photo, progress=()=>{}) {
    const folder = item.folder;
    if (!Object.hasOwn(pages,folder)) throw Error('Dossier inconnu.');
    if (!item.name.trim()) throw Error('Indique un nom pour la fiche.');
    if (item.links.some(link => !CMCartes.publicLink(link.url))) throw Error('Indique un lien complet commençant par https:// ou http://.');
    validPhoto(photo);
    const entry = CMCartes.record(item,folder);
    return whileEditing(async token => {
      let photoEntry;
      if (photo) {
        progress('Envoi de la photo…');
        const blob = await api(token, '/git/blobs', {method:'POST', body:{content:await photoBase64(photo),encoding:'base64'}});
        if (!/^[a-f0-9]{40}$/.test(blob.sha)) throw Error('GitHub n’a pas confirmé la réception de la photo.');
        entry.image = 'uploads/' + blob.sha + '.' + types[photo.type];
        delete entry.preview;
        photoEntry = {path:dir + entry.image,mode:'100644',type:'blob',sha:blob.sha};
        if (!previews.has(entry.image)) previews.set(entry.image,URL.createObjectURL(photo));
      }
      progress('Enregistrement de la fiche…');
      await commitChange({
        token, folder, photoEntry, progress,
        message:(item.removed ? 'Retirer' : before ? 'Modifier' : 'Ajouter') + ' la fiche « ' + item.name + ' »',
        edit(data) {
          const index = data[folder].findIndex(other => other.id === entry.id);
          const current = data[folder][index] || null;
          if (item.removed ? !current : same(current,entry)) return false;
          if (!same(before,current)) throw conflict();
          if (item.removed) {
            data[folder].splice(index,1);
            delete data.disposition['crop:' + folder + ':' + entry.id];
            const order = data.disposition['order:' + folder];
            if (order) data.disposition['order:' + folder] = order.filter(id => id !== entry.id);
          } else if (current) data[folder][index] = entry;
          else data[folder].push(entry);
          return true;
        }
      });
    });
  }
  async function saveLayout(name, value, expected) {
    const folder = name.split(':')[1];
    await whileEditing(token => commitChange({
      token, folder:Object.hasOwn(pages,folder) ? folder : null,
      message:name.startsWith('crop:') ? 'Recadrer une photo C&M' : 'Réorganiser le portfolio C&M',
      progress:()=>{},
      edit(data) {
        if (same(data.disposition[name],value)) return false;
        if (!same(data.disposition[name],expected)) throw conflict();
        if (Object.hasOwn(pages,folder) && name.startsWith('crop:') && !data[folder].some(item => item.id === name.split(':')[2])) throw conflict();
        data.disposition[name] = value;
        return true;
      }
    }));
  }

  const button = document.querySelector('[data-cm-access]');
  const initialLabel = button.textContent;
  const login = document.createElement('dialog');
  login.className = 'cm-access-dialog';
  login.setAttribute('aria-labelledby','cm-access-title');
  login.innerHTML = '<form><h2 id="cm-access-title">Gérer le portfolio</h2><p>Utilise une clé GitHub personnelle limitée au dépôt <strong>portfolio-clement</strong>, avec le droit <strong>Contents: Read and write</strong>.</p><label>Clé GitHub<input type="password" name="cle" autocomplete="off" autocapitalize="none" spellcheck="false" required></label><p class="cm-access-note">La clé reste en mémoire jusqu’à la fermeture du mode de gestion ou de cette page.</p><div><button type="submit">Ouvrir la gestion</button><button type="button">Annuler</button></div><p role="status" aria-live="polite"></p></form>';
  document.body.appendChild(login);
  const form = login.querySelector('form'), input = form.elements.cle, submit = form.querySelector('[type=submit]');
  const status = form.querySelector('[role=status]');
  button.addEventListener('click', () => {
    if (writes) return;
    if (key) {
      key=''; document.body.classList.remove('cm-owner'); button.textContent=initialLabel; return;
    }
    status.textContent=''; form.reset(); login.showModal(); input.focus();
  });
  login.addEventListener('close',()=>form.reset());
  form.querySelector('[type=button]').addEventListener('click',()=>login.close());
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit.disabled || !form.reportValidity()) return;
    const token = input.value.trim();
    if (!token) return;
    submit.disabled=true; status.textContent='Vérification du dépôt…';
    try {
      const repository = await api(token,'');
      if (repository.permissions?.push === false) throw Error('Ce compte ne peut pas modifier le dépôt portfolio-clement.');
      const {data} = await latest(token);
      if (!login.open) return;
      key=token; display(data); document.body.classList.add('cm-owner');
      button.textContent='Quitter la gestion'; login.close(); button.focus();
    } catch (error) { status.textContent=error.message; }
    finally { input.value=''; submit.disabled=false; }
  });
  window.addEventListener('pagehide', () => {
    key=''; form.reset(); button.textContent=initialLabel; document.body.classList.remove('cm-owner');
  });
  window.CMDepot = {ready, get data(){return state;}, validPhoto, saveEntry, saveLayout, preview:path=>previews.get(path)};
})();
