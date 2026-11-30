(function (root) {
  'use strict';
  const folders = ['cocktails', 'collaborateurs'];
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
  function publicLink(raw) {
    try {
      const url = new URL(raw);
      return ['http:', 'https:'].includes(url.protocol) ? url.href : '';
    } catch { return ''; }
  }
  function imagePath(raw) {
    return typeof raw === 'string' && /^(?:uploads\/|\.\.\/assets\/)[\w-]+\.(?:jpe?g|png|webp|gif)$/i.test(raw) ? raw : '';
  }
  function record(item, folder) {
    const links = Array.isArray(item.links) ? item.links : item.link ? [{url:item.link}] : [];
    return {
      id: item.id, folder, name: String(item.name || ''), description: String(item.description || ''),
      role: String(item.role || ''), brand: String(item.brand || ''),
      links: links.map(link => ({url:publicLink(link.url), label:String(link.label || (folder === 'cocktails' ? 'Voir la réalisation' : 'Découvrir'))})).filter(link => link.url),
      image: imagePath(item.image), ...(imagePath(item.preview) ? {preview:imagePath(item.preview)} : {})
    };
  }
  function parse(raw) {
    const data = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (data?.version !== 2 || !folders.every(folder => Array.isArray(data[folder])) || !data.disposition || typeof data.disposition !== 'object') {
      throw Error('Impossible de lire les dossiers. Actualise la page dans un instant.');
    }
    for (const folder of folders) {
      const ids = new Set();
      data[folder] = data[folder].map(item => {
        if (typeof item?.id !== 'string' || !/^[\w-]{1,100}$/.test(item.id) || ids.has(item.id)) throw Error('Une fiche du dossier est illisible.');
        ids.add(item.id);
        return record(item, folder);
      });
    }
    return data;
  }
  function ordered(data, folder) {
    const byId = new Map(data[folder].map(item => [item.id, item]));
    const result = [];
    for (const id of data.disposition['order:' + folder] || []) {
      if (byId.has(id)) result.push(byId.get(id));
      byId.delete(id);
    }
    return result.concat([...byId.values()]);
  }
  function cropStyle(crop) {
    if (!crop || ![crop.x,crop.y,crop.zoom].every(Number.isFinite)) return '';
    const percent = value => Math.min(100, Math.max(0, value)) + '%';
    const position = percent(crop.x) + ' ' + percent(crop.y);
    return ' style="object-position:' + position + ';transform-origin:' + position + ';transform:scale(' + Math.min(250, Math.max(100, crop.zoom))/100 + ')"';
  }
  function cardsHtml(data, folder) {
    return ordered(data, folder).map((item, index) => {
      const image = imagePath(item.preview) || imagePath(item.image);
      const crop = cropStyle(data.disposition['crop:' + folder + ':' + item.id]);
      const picture = image
        ? '<div class="cm-media-frame"><img src="' + escape(image) + '" alt="Photo de ' + escape(item.name) + '" loading="' + (index < 2 ? 'eager' : 'lazy') + '"' + crop + '></div>'
        : '<div class="cm-placeholder">Photo à venir</div>';
      const description = [item.role,item.description,item.brand && 'Marque associée : ' + item.brand].filter(Boolean).join('\n');
      const links = item.links.map(link => '<a href="' + escape(link.url) + '" target="_blank" rel="noopener noreferrer">' + escape(link.label) + '</a>').join('');
      return '<article class="item" data-entry-id="' + escape(item.id) + '">' + picture + '<div class="content"><div class="eyebrow">' +
        (folder === 'cocktails' ? 'FICHE COCKTAIL' : 'RENCONTRE &amp; COLLABORATION') + '</div><h2>' + escape(item.name) +
        '</h2>' + (description ? '<p>' + escape(description) + '</p>' : '') + links + '</div></article>';
    }).join('\n');
  }
  function updatePage(page, data, folder) {
    const start = '<!--cm-cards-start-->', end = '<!--cm-cards-end-->';
    const a = page.indexOf(start), b = page.indexOf(end);
    if (a < 0 || b < a) throw Error('Le modèle du dossier a changé. Actualise la page avant de publier.');
    return page.slice(0, a + start.length) + '\n' + cardsHtml(data, folder) + '\n' + page.slice(b);
  }
  root.CMCartes = {record,parse,ordered,cardsHtml,updatePage,publicLink,imagePath,folders};
  if (typeof module === 'object' && module.exports) module.exports = root.CMCartes;
})(globalThis);
