/* GitHub writes are made only after the visitor submits the form.
   The token is passed as an argument, kept in memory, and never saved. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.CMAdditions = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const REPO = 'clementhau77-ai/portfolio-clement';
  const DIR = 'cmbartending';
  const BASE = 'https://api.github.com/repos/' + REPO;
  const MAX_PHOTO = 5 * 1024 * 1024;
  const imageTypes = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' };

  function base64Utf8(value) {
    const bytes = new TextEncoder().encode(value);
    let binary = '';
    for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(binary);
  }
  function decodeUtf8(encoded) {
    const binary = atob(encoded.replace(/\s/g, ''));
    const bytes = Uint8Array.from(binary, char => char.charCodeAt(0));
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  }
  function safeUrl(raw) {
    if (!raw || !raw.trim()) return '';
    let url;
    try { url = new URL(raw.trim()); } catch (_) { throw new Error('Le lien doit être une adresse complète commençant par https://.'); }
    if (url.protocol !== 'https:' && url.protocol !== 'http:') throw new Error('Le lien doit commencer par https:// ou http://.');
    return url.href;
  }
  function parseData(raw) {
    let data;
    try { data = JSON.parse(raw); } catch (_) { throw new Error('Le fichier des fiches est illisible. Aucune modification n’a été publiée.'); }
    if (!data || !Array.isArray(data.cocktails) || !Array.isArray(data.collaborateurs)) throw new Error('Le fichier des fiches est incomplet. Aucune modification n’a été publiée.');
    return data;
  }
  function validate(folder, fields, photo) {
    if (!['cocktails', 'collaborateurs'].includes(folder)) throw new Error('Dossier inconnu.');
    const name = String(fields.name || '').trim();
    if (!name || name.length > 120) throw new Error('Indique un nom de 120 caractères maximum.');
    const description = String(fields.description || '').trim();
    if (description.length > 3000) throw new Error('La description est trop longue (3 000 caractères maximum).');
    const role = String(fields.role || '').trim();
    if (role.length > 160) throw new Error('La fonction est trop longue (160 caractères maximum).');
    const brand = String(fields.brand || '').trim();
    if (brand.length > 160) throw new Error('Le nom de la marque est trop long.');
    const link = safeUrl(String(fields.link || ''));
    if (photo && (!imageTypes[photo.type] || photo.size > MAX_PHOTO || photo.size === 0)) throw new Error('Choisis une image JPG, PNG, WebP ou GIF de 5 Mo maximum.');
    return { name, description, role, brand, link };
  }
  async function github(fetchImpl, token, path, options = {}) {
    let response;
    try {
      response = await fetchImpl(BASE + path, {
        method: options.method || 'GET', cache: 'no-store',
        headers: { 'Accept': 'application/vnd.github+json', 'Authorization': 'Bearer ' + token,
          'X-GitHub-Api-Version': '2022-11-28', ...(options.body ? { 'Content-Type': 'application/json' } : {}) },
        ...(options.body ? { body: JSON.stringify(options.body) } : {})
      });
    } catch (_) { throw new Error('Impossible de joindre GitHub. Vérifie ta connexion puis réessaie.'); }
    if (!response.ok) {
      if (response.status === 401) throw new Error('La clé GitHub est incorrecte ou expirée. Vérifie-la et réessaie.');
      if (response.status === 403 || response.status === 404) throw new Error('GitHub refuse l’accès. Vérifie que la clé donne accès en lecture et écriture au contenu du dépôt portfolio-clement.');
      if (response.status === 409 || response.status === 422) throw new Error('Le dépôt a changé pendant l’enregistrement. Réessaie pour reprendre la dernière version.');
      throw new Error('GitHub n’a pas pu enregistrer la fiche (erreur ' + response.status + '). Réessaie.');
    }
    try { return await response.json(); } catch (_) { throw new Error('Réponse GitHub illisible. Vérifie le dépôt avant de réessayer.'); }
  }
  async function fileBase64(file) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    let binary = '';
    for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(binary);
  }
  async function publish({ token, folder, fields, photo, fetchImpl = fetch, id, onProgress = () => {} }) {
    token = String(token || '').trim();
    if (!token) throw new Error('Ajoute ta clé GitHub pour publier la fiche.');
    const values = validate(folder, fields, photo);
    if (!/^[a-zA-Z0-9-]{8,80}$/.test(id || '')) throw new Error('Identifiant de fiche invalide. Réessaie.');
    onProgress('Connexion au dépôt…');
    const ref = await github(fetchImpl, token, '/git/ref/heads/main');
    const parent = ref.object && ref.object.sha;
    if (!parent) throw new Error('Impossible de lire la branche principale sur GitHub.');
    const commit = await github(fetchImpl, token, '/git/commits/' + encodeURIComponent(parent));
    const treeSha = commit.tree && commit.tree.sha;
    if (!treeSha) throw new Error('Impossible de lire la version actuelle du dépôt.');
    const file = await github(fetchImpl, token, '/contents/' + DIR + '/contenu.json?ref=' + encodeURIComponent(parent));
    if (file.encoding !== 'base64' || typeof file.content !== 'string') throw new Error('Le fichier des fiches ne peut pas être lu sur GitHub.');
    const data = parseData(decodeUtf8(file.content));
    if (data[folder].some(item => item.id === id)) throw new Error('Cette fiche est déjà enregistrée. Actualise la page pour la voir.');
    const entry = { id, ...values, image: '' };
    const tree = [];
    if (photo) {
      onProgress('Envoi de la photo…');
      const imageName = id + '.' + imageTypes[photo.type];
      const imageBlob = await github(fetchImpl, token, '/git/blobs', { method: 'POST', body: { content: await fileBase64(photo), encoding: 'base64' } });
      if (!imageBlob.sha) throw new Error('La photo n’a pas pu être enregistrée.');
      entry.image = 'uploads/' + imageName;
      tree.push({ path: DIR + '/' + entry.image, mode: '100644', type: 'blob', sha: imageBlob.sha });
    }
    data[folder].push(entry);
    onProgress('Enregistrement de la fiche…');
    const contentBlob = await github(fetchImpl, token, '/git/blobs', { method: 'POST', body: { content: JSON.stringify(data, null, 2) + '\n', encoding: 'utf-8' } });
    if (!contentBlob.sha) throw new Error('La fiche n’a pas pu être enregistrée.');
    tree.push({ path: DIR + '/contenu.json', mode: '100644', type: 'blob', sha: contentBlob.sha });
    const newTree = await github(fetchImpl, token, '/git/trees', { method: 'POST', body: { base_tree: treeSha, tree } });
    if (!newTree.sha) throw new Error('La fiche n’a pas pu être enregistrée.');
    const newCommit = await github(fetchImpl, token, '/git/commits', { method: 'POST', body: {
      message: folder === 'cocktails' ? 'Ajouter un cocktail C&M' : 'Ajouter un collaborateur C&M',
      tree: newTree.sha, parents: [parent]
    } });
    if (!newCommit.sha) throw new Error('La fiche n’a pas pu être enregistrée.');
    onProgress('Publication sur GitHub…');
    await github(fetchImpl, token, '/git/refs/heads/main', { method: 'PATCH', body: { sha: newCommit.sha, force: false } });
    return entry;
  }
  return { publish, validate, parseData, safeUrl, base64Utf8, decodeUtf8, MAX_PHOTO };
});
