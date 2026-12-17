/* ---------- תוכן אתרי הרשת: הודעה באתר, עדכונים מהגנים, פינת הבנות וההורים, פניות מהאתר ----------
 * הנתונים נשמרים בקובצי JSON בתיקיית המערכת ב-Drive. האתרים קוראים אותם דרך sitePub (ציבורי, בלי פרטים אישיים).
 * התקנה: להוסיף sitePub ל-RPC_OK ול-RPC_FN (sitePub: a => sitePub(a)). siteMsg שומר כל פנייה גם בקובץ הפניות.
 */
const SITE_CORNER_DEF_ = { sections: [
  { id: 'songs', title: 'שירי הגן', for: 'girls', items: [] },
  { id: 'color', title: 'דפי צביעה ויצירה', for: 'girls', items: [] },
  { id: 'parents-files', title: 'קבצים ומידע להורים', for: 'parents', items: [] }] };
function siteJson_(prop, name) {
  const id = P.getProperty(prop);
  if (id) { try { return DRV_().getFileById(id); } catch (e) { } }
  const f = rootFolder_().createFile(name, '{}', 'application/json'); P.setProperty(prop, f.getId()); return f;
}
function siteData_() {
  const c = CacheService.getScriptCache(), h = c.get('site_data');
  if (h) { try { return JSON.parse(h); } catch (e) { } }
  let d = {}; try { d = JSON.parse(siteJson_('SITE_CONTENT', 'אתרי הרשת – תוכן.json').getBlob().getDataAsString() || '{}'); } catch (e) { d = {}; }
  d.notice = d.notice || {}; d.updates = Array.isArray(d.updates) ? d.updates : []; d.corner = d.corner && Array.isArray(d.corner.sections) ? d.corner : JSON.parse(JSON.stringify(SITE_CORNER_DEF_));
  try { c.put('site_data', JSON.stringify(d), 900); } catch (e) { }
  return d;
}
function siteSave_(d) {
  siteJson_('SITE_CONTENT', 'אתרי הרשת – תוכן.json').setContent(JSON.stringify(d));
  const c = CacheService.getScriptCache(); c.remove('site_data'); c.remove('site_pub_ganim'); c.remove('site_pub_maon');
}
const siteT_ = (v, n) => String(v == null ? '' : v).replace(/[<>]/g, '').trim().slice(0, n || 200);
const siteLnk_ = v => { const u = String(v || '').trim().slice(0, 500); return /^(https:\/\/|\/)/.test(u) ? u : ''; };
const siteDate_ = v => /^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? String(v) : '';
function siteClean_(part, v) {
  if (part === 'notice') {
    v = v || {};
    return { on: !!v.on, title: siteT_(v.title, 120), text: siteT_(v.text, 600), link: siteLnk_(v.link), link_text: siteT_(v.link_text, 40),
      tone: ['info', 'warn', 'happy'].indexOf(v.tone) >= 0 ? v.tone : 'info', from: siteDate_(v.from), until: siteDate_(v.until),
      sites: (Array.isArray(v.sites) ? v.sites : ['ganim']).filter(s => s === 'ganim' || s === 'maon') };
  }
  if (part === 'updates') {
    return (Array.isArray(v) ? v : []).slice(0, 400).map(u => ({ id: siteT_(u.id, 20) || randKey_(8), date: siteDate_(u.date), title: siteT_(u.title, 120), text: siteT_(u.text, 2000),
      city: siteT_(u.city, 60), garden: siteT_(u.garden, 80), image: siteLnk_(u.image), link: siteLnk_(u.link), hidden: !!u.hidden })).filter(u => u.title || u.text);
  }
  if (part === 'corner') {
    const S = (v && Array.isArray(v.sections) ? v.sections : []).slice(0, 30);
    return { sections: S.map(s => ({ id: siteT_(s.id, 30).replace(/[^\w-]/g, '') || randKey_(6), title: siteT_(s.title, 80) || 'מדור', for: s.for === 'parents' ? 'parents' : 'girls',
      items: (Array.isArray(s.items) ? s.items : []).slice(0, 200).map(i => ({ id: siteT_(i.id, 20) || randKey_(8), title: siteT_(i.title, 120),
        type: ['audio', 'pdf', 'video', 'image', 'link', 'file'].indexOf(i.type) >= 0 ? i.type : 'link', url: siteLnk_(i.url), note: siteT_(i.note, 400), hidden: !!i.hidden })).filter(i => i.title && i.url) })) };
  }
  throw new Error('חלק לא מוכר');
}
/* ציבורי: מה שהאתר מציג */
function sitePub(site) {
  try {
    const s = site === 'maon' ? 'maon' : 'ganim', c = CacheService.getScriptCache(), k = 'site_pub_' + s, hit = c.get(k);
    if (hit) return out_({ ok: JSON.parse(hit) });
    const d = siteData_(), today = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'), n = d.notice || {};
    const notice = n.on && (n.sites || ['ganim']).indexOf(s) >= 0 && (!n.from || n.from <= today) && (!n.until || n.until >= today) && (n.text || n.title)
      ? { title: n.title || '', text: n.text || '', link: n.link || '', link_text: n.link_text || '', tone: n.tone || 'info' } : null;
    const o = { notice: notice };
    if (s === 'ganim') {
      o.updates = d.updates.filter(u => !u.hidden).sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 200).map(u => { const x = Object.assign({}, u); delete x.hidden; return x; });
      o.corner = { sections: d.corner.sections.map(sc => ({ id: sc.id, title: sc.title, for: sc.for, items: sc.items.filter(i => !i.hidden).map(i => ({ title: i.title, type: i.type, url: i.url, note: i.note })) })) };
    }
    try { c.put(k, JSON.stringify(o), 300); } catch (e) { }
    return out_({ ok: o });
  } catch (e) { console.error('sitePub', e); return out_({ err: 'לא ניתן לטעון כרגע' }); }
}
API.siteGet = (s) => { needArea_(s, 'kids'); const d = siteData_(); return { notice: d.notice, updates: d.updates, corner: d.corner, msgs: siteMsgs_().slice(-300).reverse() }; };
API.siteSet = (s, a) => {
  needArea_(s, 'kids');
  const part = String(a.part || ''), v = siteClean_(part, a.data);
  return withLock_(() => { const d = siteData_(); d[part] = v; siteSave_(d); auditRow_(s, 'אתר: עדכון ' + ({ notice: 'הודעה באתר', updates: 'עדכונים מהגנים', corner: 'פינת הבנות וההורים' }[part]), 'אתרים', '', ''); return { notice: d.notice, updates: d.updates, corner: d.corner }; });
};
/* העלאת תמונה / קובץ לאתר: נשמר בתיקייה ציבורית לצפייה בלבד */
API.siteUpload = (s, a) => {
  needArea_(s, 'kids');
  const mime = String(a.mime || ''), name = siteT_(a.name, 100).replace(/[\\/:*?"|]/g, '_') || 'קובץ';
  if (!/^(image\/(jpeg|png|webp)|application\/pdf|audio\/(mpeg|mp3|mp4|x-m4a|m4a|wav|ogg|aac)|video\/mp4|application\/vnd\.openxmlformats-officedocument\.wordprocessingml\.document|application\/msword)$/.test(mime)) throw new Error('סוג קובץ לא נתמך. אפשר תמונה, PDF, שמע, וידאו MP4 או Word');
  const bytes = Utilities.base64Decode(String(a.b64 || '')); if (!bytes.length || bytes.length > 20 * 1024 * 1024) throw new Error('הקובץ ריק או גדול מדי (עד 20MB)');
  const it = rootFolder_().getFoldersByName('אתרי הרשת – קבצים'), fol = it.hasNext() ? it.next() : rootFolder_().createFolder('אתרי הרשת – קבצים');
  const f = fol.createFile(Utilities.newBlob(bytes, mime, name)), D = DRV_();
  f.setSharing(D.Access.ANYONE_WITH_LINK, D.Permission.VIEW);
  const id = f.getId(), img = /^image\//.test(mime);
  auditRow_(s, 'אתר: העלאת קובץ', 'אתרים', name, '');
  return { id: id, name: name, mime: mime, url: img ? 'https://lh3.googleusercontent.com/d/' + id : 'https://drive.google.com/uc?export=download&id=' + id,
    type: img ? 'image' : /pdf/.test(mime) ? 'pdf' : /^audio/.test(mime) ? 'audio' : /^video/.test(mime) ? 'video' : 'file' };
};
/* פניות מהאתר (מחפשות עבודה, חוות דעת) – נשמרות גם לרשימה בקל גן */
function siteMsgs_() { try { const d = JSON.parse(siteJson_('SITE_MSGS', 'אתרי הרשת – פניות.json').getBlob().getDataAsString() || '{}'); return Array.isArray(d.list) ? d.list : []; } catch (e) { return []; } }
function siteMsgAdd_(m) {
  withLock_(() => { const L = siteMsgs_(); L.push(m); siteJson_('SITE_MSGS', 'אתרי הרשת – פניות.json').setContent(JSON.stringify({ list: L.slice(-1500) })); });
}
API.siteMsgSet = (s, a) => {
  needArea_(s, 'kids');
  return withLock_(() => {
    const L = siteMsgs_(), m = L.find(x => x.id === a.id); if (!m) throw new Error('הפנייה לא נמצאה');
    if (a.status != null) m.status = ['חדשה', 'בטיפול', 'טופלה', 'פורסמה'].indexOf(a.status) >= 0 ? a.status : m.status;
    if (a.note != null) m.note = siteT_(a.note, 1000);
    m.by = s.name || s.email; m.at_upd = new Date().toISOString();
    siteJson_('SITE_MSGS', 'אתרי הרשת – פניות.json').setContent(JSON.stringify({ list: L }));
    return m;
  });
};
