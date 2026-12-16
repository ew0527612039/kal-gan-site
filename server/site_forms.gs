/* ---------- טפסים באתר הגנים: קורות חיים וחוות דעת של הורים – נשלחים למייל המשרד ----------
   התקנה: להוסיף את הפונקציה ל-code.gs, להוסיף siteMsg: 1 ל-RPC_OK ו-siteMsg: a => siteMsg(a) ל-RPC_FN, ולפרוס גרסה חדשה. */
function siteMsg(payload) {
  try {
    const p = JSON.parse(payload || '{}'), kind = p.kind === 'job' ? 'job' : p.kind === 'review' ? 'review' : '';
    if (!kind) return out_({ err: 'סוג פנייה לא מוכר' });
    const c = CacheService.getScriptCache(), hk = 'sm_' + Utilities.formatDate(new Date(), TZ, 'yyyyMMddHH'), hc = +(c.get(hk) || 0);
    if (hc > 40) return out_({ err: 'יותר מדי פניות כרגע. אפשר לנסות שוב בעוד שעה.' });
    c.put(hk, String(hc + 1), 3700);
    const t = (v, n) => String(v == null ? '' : v).replace(/[<>]/g, '').trim().slice(0, n || 200);
    const name = t(p.name, 80), phone = normPhone_(p.phone), email = lc_(t(p.email, 120));
    if (!name) return out_({ err: 'נא למלא שם' });
    if (kind === 'job' && !/^0\d{8,9}$/.test(phone)) return out_({ err: 'מספר הטלפון אינו תקין' });
    if (email && !validEmail_(email)) return out_({ err: 'כתובת המייל אינה תקינה' });
    const rows = [], att = [];
    if (kind === 'job') {
      [['שם', name], ['טלפון', phone], ['מייל', email], ['עיר מגורים', t(p.city, 80)], ['תפקיד מבוקש', t(p.role, 80)], ['אזור מועדף', t(p.area, 80)], ['ניסיון והשכלה', t(p.about, 2000)]].forEach(r => { if (r[1]) rows.push(r); });
      const f = p.file || {}, mime = String(f.mime || '');
      if (!f.b64) return out_({ err: 'נא לצרף קורות חיים' });
      if (!/^(application\/pdf|application\/msword|application\/vnd\.openxmlformats-officedocument\.wordprocessingml\.document|image\/(jpeg|png|webp|heic|heif))$/.test(mime)) return out_({ err: 'אפשר לצרף PDF, Word או תמונה' });
      if (String(f.b64).length > 8 * 1024 * 1024) return out_({ err: 'הקובץ גדול מדי (עד 5MB)' });
      const blob = Utilities.newBlob(Utilities.base64Decode(String(f.b64)), mime, ('קורות חיים – ' + name + ' – ' + t(f.name, 60)).replace(/[\\/:*?"<>|]/g, '_'));
      try { const it = rootFolder_().getFoldersByName('קורות חיים'), fol = it.hasNext() ? it.next() : rootFolder_().createFolder('קורות חיים'); fol.createFile(blob.copyBlob()); } catch (e) { console.error('cv save', e); }
      att.push(blob);
    } else {
      const text = t(p.text, 1500);
      if (text.length < 10) return out_({ err: 'נא לכתוב כמה מילים' });
      [['שם', name], ['גן / עיר', t(p.place, 120)], ['טלפון', phone], ['מייל', email], ['חוות הדעת', text], ['אישור פרסום באתר', p.consent ? 'כן' : 'לא']].forEach(r => { if (r[1]) rows.push(r); });
    }
    const subj = kind === 'job' ? 'קורות חיים מהאתר – ' + name + (p.role ? ' (' + t(p.role, 40) + ')' : '') : 'חוות דעת של הורים מהאתר – ' + name;
    const html = '<div dir="rtl" style="font-family:Arial,sans-serif;font-size:15px"><h2 style="margin:0 0 12px">' + esc_(subj) + '</h2><table style="border-collapse:collapse">' +
      rows.map(r => '<tr><td style="padding:6px 10px;color:#5b726d;vertical-align:top;white-space:nowrap">' + esc_(r[0]) + '</td><td style="padding:6px 10px;white-space:pre-wrap">' + esc_(r[1]) + '</td></tr>').join('') + '</table>' +
      (kind === 'review' ? '<p style="color:#5b726d;font-size:13px">לפרסום באתר: קל גן › הרשמה › גנים – אתר והגדרות › הורים מספרים.</p>' : '') + '</div>';
    const o = { htmlBody: html, name: 'אתר גני מלכות' };
    if (email) o.replyTo = email;
    if (att.length) o.attachments = att;
    GmailApp.sendEmail(owner_(), subj, rows.map(r => r[0] + ': ' + r[1]).join('\n'), o);
    return out_({ ok: true });
  } catch (e) { console.error('siteMsg', e); return out_({ err: 'לא ניתן לשלוח כרגע. אפשר לנסות שוב מאוחר יותר.' }); }
}
