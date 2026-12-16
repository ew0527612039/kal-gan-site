/* ---------- עיצוב מיילי ההרשמה לגנים + פנייה למשפחה ----------
   התקנה: להחליף את regMail_ הקיים בקוד שבקובץ הזה (ולהוסיף את שתי הפונקציות הנוספות), ולפרוס גרסה חדשה.
   כל מיילי ההרשמה (אישור הבקשה, טופס השלמה, שיבוץ, אישור, המתנה, דחייה, נספח ד׳, תזכורת חוסרים) עוברים דרך regMail_,
   ולכן כולם מקבלים את העיצוב ואת הפנייה "משפחת … שלום". */
const REG_LOGO_ = 'https://ganim.gmalchut.com/img/logo-mail.png';
function regFamily_(r) {
  const ln = String(r.last_name || r.parent1_last_name || r.parent2_last_name || '').trim();
  return ln ? 'משפחת ' + ln + ' שלום,' : 'הורים יקרים, שלום,';
}
function regMailHtml_(subject, inner) {
  const ink = '#0A1322', berry = '#B83E68', paper = '#F4F3EE', mute = '#5B6472';
  // כפתורים שנכתבו בתוכן מקבלים את סגנון הרשת
  inner = String(inner).replace(/<a href="([^"]+)" style="background:#[0-9a-fA-F]{6};[^"]*">([\s\S]*?)<\/a>/g,
    '<a href="$1" style="background:' + berry + ';color:#ffffff;padding:13px 26px;border-radius:999px;text-decoration:none;display:inline-block;font-weight:bold;font-size:16px">$2</a>');
  inner = inner.replace(/<a href="([^"]+)">/g, '<a href="$1" style="color:' + berry + ';font-weight:bold">');
  return '<!DOCTYPE html><html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + esc_(subject) + '</title></head>' +
    '<body style="margin:0;padding:0;background:' + paper + '">' +
    '<div style="display:none;max-height:0;overflow:hidden;opacity:0">' + esc_(subject) + '</div>' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:' + paper + '"><tr><td align="center" style="padding:28px 12px">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:20px;overflow:hidden;border:1px solid #E6E3DA">' +
    '<tr><td align="center" style="padding:28px 24px 18px"><img src="' + REG_LOGO_ + '" width="180" alt="גני מלכות" style="display:block;width:180px;max-width:60%;height:auto;border:0"></td></tr>' +
    '<tr><td style="padding:0 32px"><div style="height:3px;background:' + berry + ';border-radius:3px;width:56px;margin:0 auto"></div></td></tr>' +
    '<tr><td dir="rtl" style="padding:26px 32px 30px;font-family:Arial,Helvetica,sans-serif;font-size:17px;line-height:1.7;color:' + ink + ';text-align:right">' + inner + '</td></tr>' +
    '<tr><td dir="rtl" style="background:' + ink + ';padding:22px 32px;font-family:Arial,Helvetica,sans-serif;font-size:13px;line-height:1.7;color:#C9CED8;text-align:right">' +
    '<b style="color:#ffffff;font-size:15px">גני מלכות</b> · הבית לנסיכה שלך<br>' +
    'קהילה חינוכית קצות החושן (ע״ר) · רח׳ קצות החושן 7, מודיעין עילית<br>' +
    'טלפון <a href="tel:089799009" style="color:#ffffff;text-decoration:none">08-9799009</a> · <a href="mailto:rishumganim27@gmail.com" style="color:#ffffff;text-decoration:none">rishumganim27@gmail.com</a> · ' +
    '<a href="https://ganim.gmalchut.com/" style="color:#F2A7C3;text-decoration:none">ganim.gmalchut.com</a></td></tr>' +
    '</table><div style="font-family:Arial,Helvetica,sans-serif;font-size:12px;color:' + mute + ';padding:14px 8px">המייל נשלח אליכם בעקבות בקשת הרשמה לגני מלכות.</div></td></tr></table></body></html>';
}
function regMail_(r, subject, inner) {
  const to = lc_(r.email).trim(); if (!validEmail_(to)) return false;
  // פנייה למשפחה במקום לשם הפרטי של ההורה
  inner = String(inner).replace(/<p>שלום [^<]*?,<\/p>/, '<p style="font-size:19px;font-weight:bold;margin:0 0 14px">' + esc_(regFamily_(r)) + '</p>');
  try { queueMail_(to, subject, regMailHtml_(subject, inner), 'reg'); return true; } catch (e) { console.error('reg mail', e); return false; }
}
