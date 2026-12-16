/* נפרס בשרת בגרסה 39.
 ---------- הרשמה לגנים: מה חסר, תזכורות ושליחת נספח ד׳ ----------
   התקנה (code.gs בפרויקט קל גן):
   1. להדביק את כל הקובץ הזה בסוף code.gs.
   2. ב-regFormSubmit, בתוך files.forEach, לשנות את docs.push(...) כך שיכלול kind:
        docs.push({ id: file.getId(), name: name, mime: mime, size: bytes.length, at: new Date().toISOString(), kind: f.kind === 'appendix' ? 'appendix' : 'id' });
      ואת התנאי לצילום ת.ז. לבדוק רק קבצים שאינם נספח:
        if (!files.some(f => f.kind !== 'appendix') && !(r.docs || []).some(d => d.kind !== 'appendix')) return out_({ err: 'נא לצרף צילום תעודת זהות כולל ספח' });
   3. ב-regFormLoad להוסיף לתשובה: appendix: regAppendix_().url || ''
   4. לפרוס גרסה חדשה. */
function regAppendix_() {
  const id = P.getProperty('REG_APPENDIX'); if (!id) return {};
  try { const f = DRV_().getFileById(id); return { id: id, name: f.getName(), url: 'https://drive.google.com/uc?export=download&id=' + id, sent: +(P.getProperty('REG_APPENDIX_SENT') || 0) }; } catch (e) { return {}; }
}
function regMiss_(r) {
  if (!r || r.status === 'נדחתה' || r.status === 'בוטלה') return [];
  const D = Array.isArray(r.docs) ? r.docs : [], m = [];
  if (!r.form_done_at) m.push('טופס השלמת פרטים');
  if (!D.some(d => d.kind !== 'appendix')) m.push('צילום תעודת זהות של ההורים, כולל הספח');
  if (!r.appendix_ok && !D.some(d => d.kind === 'appendix')) m.push('נספח ד׳ חתום');
  if (!r.parent1_id || !r.parent2_id) m.push('מספרי זהות של שני ההורים');
  if (!r.street) m.push('כתובת מגורים');
  if (!r.emergency_phone) m.push('איש קשר לשעת חירום');
  return m;
}
API.regAppendixGet = (s) => { needArea_(s, 'kids'); return regAppendix_(); };
API.regAppendixSet = (s, a) => {
  needArea_(s, 'kids');
  const mime = String(a.mime || ''), name = String(a.name || 'נספח ד').replace(/[\\/:*?"<>|]/g, '_').slice(0, 80);
  if (!/^(application\/pdf|application\/msword|application\/vnd\.openxmlformats-officedocument\.wordprocessingml\.document|image\/(jpeg|png|webp))$/.test(mime)) throw new Error('אפשר להעלות PDF, Word או תמונה');
  const bytes = Utilities.base64Decode(String(a.b64 || '')); if (!bytes.length || bytes.length > 8 * 1024 * 1024) throw new Error('הקובץ ריק או גדול מדי (עד 8MB)');
  const old = P.getProperty('REG_APPENDIX'); if (old) { try { DRV_().getFileById(old).setTrashed(true); } catch (e) { } }
  const root = regFolder_({ year_start: 'כללי', ref: 'נספח ד' }), f = root.createFile(Utilities.newBlob(bytes, mime, name));
  const D = DRV_(); f.setSharing(D.Access.ANYONE_WITH_LINK, D.Permission.VIEW);
  P.setProperty('REG_APPENDIX', f.getId()); P.setProperty('REG_APPENDIX_SENT', '0');
  auditRow_(s, 'הרשמה: העלאת נספח ד׳', 'הרשמה', name, '');
  return regAppendix_();
};
API.regMark = (s, a) => {
  needArea_(s, 'kids');
  const r = readTable_('registrations').find(x => x._id === a.id); if (!r) throw new Error('הבקשה לא נמצאה');
  const by = s.name || s.email, ok = !!a.appendix_ok;
  withLock_(() => applyRaw_('registrations', [{ op: 'update', id: r._id, data: { appendix_ok: ok, history: regHist_(r, r.status, by, ok ? 'נספח ד׳ התקבל' : 'בוטל סימון נספח ד׳') } }], by));
  return { ok: true };
};
API.regBulk = (s, a) => {
  needArea_(s, 'kids');
  const kind = a.kind === 'appendix' ? 'appendix' : a.kind === 'missing' ? 'missing' : '';
  if (!kind) throw new Error('פעולה לא מוכרת');
  const ids = (Array.isArray(a.ids) ? a.ids : []).slice(0, 400), note = String(a.note || '').slice(0, 1000), by = s.name || s.email;
  const all = readTable_('registrations'), map = {}; all.forEach(r => map[r._id] = r);
  const ap = kind === 'appendix' ? regAppendix_() : null;
  if (kind === 'appendix' && !ap.url) throw new Error('יש להעלות קודם את קובץ נספח ד׳');
  const ops = []; let sent = 0, skipped = 0;
  ids.forEach(id => {
    const r = map[id]; if (!r || !validEmail_(lc_(r.email || '').trim()) || r.status === 'נדחתה' || r.status === 'בוטלה') { skipped++; return; }
    const hi = '<p>שלום ' + esc_(r.parent1_first_name || '') + ',</p>', nt = note ? '<p>' + esc_(note).replace(/\n/g, '<br>') + '</p>' : '';
    const up = {};
    let url = '';
    const formLink = () => { if (r.form_done_at || ['חדשה', 'נשלח טופס השלמה'].indexOf(r.status) < 0) return ''; if (r.status === 'נשלח טופס השלמה' && r.form_link_tok) return regLink_('f', r.form_link_tok); const t = randKey_(40); up.tok_form = sha_(t); up.form_link_tok = t; up.form_sent_at = new Date().toISOString(); up.status = 'נשלח טופס השלמה'; return regLink_('f', t); };
    let subj, body;
    if (kind === 'appendix') {
      url = formLink();
      subj = 'נספח ד׳ להרשמה – ' + (r.first_name || '') + ' ' + (r.last_name || '');
      body = hi + '<p>מצורף נספח ד׳ להרשמה של <b>' + esc_(r.first_name) + '</b>. יש להוריד, למלא, לחתום ולהחזיר.</p>' +
        '<p><a href="' + ap.url + '" style="background:#B83E68;color:#fff;padding:10px 18px;border-radius:999px;text-decoration:none;display:inline-block">להורדת נספח ד׳</a></p>' +
        (url ? '<p>את הנספח החתום אפשר לצרף בטופס השלמת הפרטים: <a href="' + url + '">לטופס</a></p>' : '<p>את הנספח החתום אפשר לשלוח בתשובה למייל הזה.</p>') + nt;
      up.appendix_sent_at = new Date().toISOString();
    } else {
      const miss = regMiss_(r); if (!miss.length) { skipped++; return; }
      url = formLink();
      subj = 'השלמת פרטים להרשמה – ' + (r.first_name || '') + ' ' + (r.last_name || '');
      body = hi + '<p>כדי להשלים את ההרשמה של <b>' + esc_(r.first_name) + '</b> חסרים עדיין:</p><ul>' + miss.map(x => '<li>' + esc_(x) + '</li>').join('') + '</ul>' +
        (url ? '<p><a href="' + url + '" style="background:#B83E68;color:#fff;padding:10px 18px;border-radius:999px;text-decoration:none;display:inline-block">להשלמת הפרטים</a></p>' : '<p>אפשר לשלוח את החסר בתשובה למייל הזה.</p>') +
        (miss.indexOf('נספח ד׳ חתום') >= 0 && regAppendix_().url ? '<p><a href="' + regAppendix_().url + '">להורדת נספח ד׳</a></p>' : '') + nt;
      up.remind_at = new Date().toISOString();
    }
    if (regMail_(r, subj, body)) { sent++; up.history = regHist_(r, up.status || r.status, by, kind === 'appendix' ? 'נשלח נספח ד׳' : 'נשלחה תזכורת על חוסרים'); ops.push({ op: 'update', id: r._id, data: up }); }
    else skipped++;
  });
  if (ops.length) withLock_(() => applyRaw_('registrations', ops, by));
  if (kind === 'appendix') P.setProperty('REG_APPENDIX_SENT', String(+(P.getProperty('REG_APPENDIX_SENT') || 0) + 1));
  auditRow_(s, 'הרשמה: ' + (kind === 'appendix' ? 'שליחת נספח ד׳' : 'תזכורת חוסרים'), 'הרשמה', sent + ' נשלחו', skipped + ' דולגו');
  return { sent: sent, skipped: skipped };
};
