import { SURAHS, sname, sshort, fmtDate, SHEIKHS, LEVELS, ORD_AR, THEMES } from './data.js';

export const esc = s => String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const nl = s => esc(s).replace(/\n/g,'<br>');
const lines = s => String(s||'').split('\n').map(x=>x.trim()).filter(Boolean);

export function getTheme(academy){
  if(THEMES[academy.theme]) return THEMES[academy.theme];
  // custom academy: AlHalaqa-style layout with its own accent colour
  const c = academy.color || '#2F5D50';
  const base = THEMES.alhalaqa;
  return { ...base, dark:c, ink:'#1B2B27', acc:c, accInk:c, accSoft:'#EEF2F0', gold:'#FFFFFF', cream:'#FFFFFF', onDarkSoft:'#E0E8E4', logoDark:academy.logo||'', logoLight:academy.logo||'', slogan:null, custom:true };
}

export function derive(report, student, academy, settings){
  const ar = report.lang === 'ar';
  const T = getTheme(academy);
  const t = (a, e) => ar ? a : e;
  const HEAD = ar ? "Amiri, serif" : T.hEn;
  const BODY = ar ? "Cairo, Arial, sans-serif" : T.bEn;
  const name = ar ? (student.nameAr || student.name) : (student.name || student.nameAr);
  const teacher = ar ? (settings.teacherAr || 'أ/ هيثم فؤاد') : (settings.teacherEn || 'Haitham Fouad');
  const acName = ar ? (academy.nameAr || academy.name) : academy.name;
  const dateLong = fmtDate(report.date, ar);
  const who = `${name} · ${dateLong}`;
  const P = report.progress || {};
  const logoDark = T.logoDark, logoLight = T.logoLight;
  const sn = n => sname(n, ar);
  const isFull = x => !!(x && x.surah && x.ayah && SURAHS[x.surah-1] && Number(x.ayah) >= SURAHS[x.surah-1][2]);
  const ayTxt = x => isFull(x) ? t(' (كاملة)',' (complete)') : (x.ayah ? t('، حتى الآية '+x.ayah, ', up to ayah '+x.ayah) : '');
  const ss = n => sshort(n, ar);

  // ---------- small helpers ----------
  const eyebrow = x => ar
    ? `<p style="font-size:28px;font-weight:700;color:${T.accInk}">${esc(x)}</p>`
    : `<p style="font-size:24px;font-weight:700;letter-spacing:4px;color:${T.accInk};text-transform:uppercase">${esc(x)}</p>`;
  const h2 = x => `<h2 style="font-family:${HEAD};font-size:${ar?76:72}px;font-weight:${ar?700:T.hw};line-height:${ar?1.3:1.1};color:${T.ink}">${esc(x)}</h2>`;
  const p = (x, size=28, extra='') => `<p style="font-size:${size}px;line-height:${ar?1.6:1.45};${extra}">${x}</p>`;
  const star = (fill, stroke, size) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24"><path d="M12 1 L14.6 9.4 L23 12 L14.6 14.6 L12 23 L9.4 14.6 L1 12 L9.4 9.4 Z" fill="${fill}" stroke="${stroke}" stroke-width="1.5" stroke-linejoin="round"/></svg>`;
  const rate = (n, size=34) => {
    let out = '';
    for(let i=1;i<=5;i++){
      const on = i<=n;
      if(T.rating==='stars') out += star(on?T.ink:'#fff', on?T.ink:T.line, size);
      else out += `<div style="width:${size-4}px;height:${size-4}px;border-radius:50%;background:${on?T.acc:'#fff'};border:3px solid ${on?T.acc:T.line}"></div>`;
    }
    return `<div style="display:flex;gap:${T.rating==='stars'?8:14}px">${out}</div>`;
  };
  const logoFooter = () => {
    const wide = academy.theme==='itqan';
    return `<img src="${logoLight}" alt="" style="${wide?'height:60px;width:auto;max-width:90px':'width:52px;height:52px'};object-fit:contain">`;
  };
  const footer = () => `<div style="position:absolute;left:128px;right:128px;bottom:56px;height:64px;display:flex;justify-content:space-between;align-items:center">
<div style="display:flex;align-items:center;gap:16px">${logoFooter()}<p style="font-size:24px;font-weight:700;color:${T.soft}">${esc(acName)}</p></div>
<p style="font-size:24px;color:${T.soft}">${esc(who)}</p></div>`;
  const sec = (id, eye, title, body, o={}) => `<section class="page" data-id="${id}" dir="${ar?'rtl':'ltr'}" style="background:${T.paper};color:${T.ink};font-family:${BODY};padding:${o.pad||'128px 128px 160px'};gap:${o.gap||52}px">
<div style="display:flex;flex-direction:column;gap:${ar?8:14}px">${eyebrow(eye)}${h2(title)}</div>${body}${footer()}</section>`;
  const card = (title, items, o={}) => `<div style="flex:1;display:flex;flex-direction:column;gap:18px;background:${o.bg||T.card};border:2px solid ${T.line};border-radius:${T.radius}px;padding:44px 48px">
<h3 style="font-family:${HEAD};font-size:${ar?46:40}px;font-weight:${ar?700:T.hw};color:${T.ink}">${esc(title)}</h3>${items.map((x,i)=>p((o.num?`${i+1}. `:'')+x, 30, `color:${T.ink}`)).join('')}</div>`;
  const dateShort = d => d ? fmtDate(d, ar, !ar) : '';
  const dot = '<span style="color:'+T.acc+'"> · </span>';

  const pages = [];

  // ---------- COVER ----------
  const cover = () => {
    const kind = academy.theme==='hafizoon' ? 'arch' : academy.theme==='itqan' ? 'itqan' : 'classic';
    const lbl = (a,b)=>`<div style="display:flex;flex-direction:column;gap:6px"><p style="font-size:26px;color:${kind==='arch'?T.soft:T.onDarkSoft}">${a}</p><p style="font-size:36px;font-weight:700;">${b}</p></div>`;
    const dir = ar?'rtl':'ltr';
    if(kind==='arch') return `<section class="page" data-id="cover" dir="${dir}" style="background:${T.accSoft};color:${T.ink};font-family:${BODY};padding:128px;flex-direction:row;align-items:center;gap:120px">
<div style="width:600px;height:780px;flex:none;border-radius:300px 300px 40px 40px;background:${T.acc};display:flex;flex-direction:column;align-items:center;justify-content:center;gap:32px">
<div style="width:340px;height:340px;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center"><img src="${logoDark}" alt="" style="width:260px;height:260px;object-fit:contain"></div>
<p style="font-family:${HEAD};font-size:48px;font-weight:600;color:#fff;text-align:center">${esc(acName)}</p></div>
<div style="flex:1;display:flex;flex-direction:column;gap:28px">
${ar?`<p style="font-size:34px;font-weight:700;color:${T.accInk}">تقرير الحصة</p>`:`<p style="font-size:28px;font-weight:700;letter-spacing:5px;color:${T.accInk}">CLASS REPORT</p>`}
<h1 style="font-family:${HEAD};font-size:${ar?150:140}px;font-weight:600;line-height:1.1;color:${T.ink}">${esc(name)}</h1>
<div style="display:flex;gap:72px">${lbl(t('المعلم','Teacher'),esc(teacher))}${lbl(t('التاريخ','Date'),esc(dateLong))}</div></div></section>`;
    if(kind==='itqan') return `<section class="page" data-id="cover" dir="${dir}" style="background:${T.dark};color:#fff;font-family:${BODY};padding:128px;flex-direction:row;align-items:center;gap:120px">
<div style="flex:1;display:flex;flex-direction:column;gap:28px">
<div style="display:flex;align-items:center;gap:14px">${star(T.gold,T.gold,32)}<p style="font-size:32px;font-weight:700;color:${T.gold}">${t('تقرير الحصة','Class report')}</p></div>
<h1 style="font-family:${HEAD};font-size:150px;font-weight:700;line-height:1.2;color:#fff">${esc(name)}</h1>
<div style="display:flex;gap:80px">${lbl(t('المعلم','Teacher'),esc(teacher))}${lbl(t('التاريخ','Date'),esc(dateLong))}</div></div>
<div style="width:580px;height:600px;flex:none;border-radius:40px;background:#fff;display:flex;align-items:center;justify-content:center"><img src="${logoDark}" alt="" style="width:460px;height:382px;object-fit:contain"></div></section>`;
    // classic (AlHalaqa + custom)
    const slogan = T.slogan ? `<p style="font-family:${HEAD};font-size:30px;line-height:1.4;color:${T.gold};text-align:center">${t(T.slogan[1], T.slogan[0]+'.')}</p>` : '';
    return `<section class="page" data-id="cover" dir="${dir}" style="background:${T.dark};color:${T.cream};font-family:${BODY};padding:128px;flex-direction:row;align-items:center;gap:120px">
<div style="width:560px;flex:none;display:flex;flex-direction:column;align-items:center;gap:24px">${(T.logoFull&&!ar)?`<img src="${T.logoFull}" alt="" style="width:560px;height:600px;object-fit:contain">`:`<img src="${logoDark}" alt="" style="width:480px;height:480px;object-fit:contain">${slogan}`}</div>
<div style="flex:1;display:flex;flex-direction:column;gap:28px">
${ar?`<p style="font-size:30px;font-weight:700;color:${T.gold}">${esc(acName)}</p>`:`<p style="font-size:26px;font-weight:600;letter-spacing:5px;color:${T.gold}">${esc(acName.toUpperCase())}</p>`}
<h1 style="font-family:${HEAD};font-size:${ar?130:120}px;font-weight:${ar?700:T.hw};line-height:1.1;color:${T.cream}">${t('تقرير الحصة','Class report')}</h1>
<p style="font-family:${HEAD};font-size:64px;line-height:1.2;color:${T.gold}">${esc(name)}</p>
<div style="display:flex;gap:64px">${lbl(t('المعلم','Teacher'),esc(teacher))}${lbl(t('التاريخ','Date'),esc(dateLong))}</div></div></section>`;
  };
  pages.push(['cover', cover()]);

  // ---------- LEVEL ----------
  (() => {
    const cur = Number(report.level) || 1;
    const cells = LEVELS.map((L, i) => {
      const k = i+1, now = k===cur, done = k<cur, lv = ar?L.ar:L.en;
      const shape = academy.theme==='hafizoon' ? `border-radius:130px 130px 24px 24px;padding:56px 22px 32px` : `border-radius:${T.radius}px;padding:32px 22px`;
      const bg = now ? T.dark : (done ? T.accSoft : '#fff');
      const col = now ? (academy.theme==='hafizoon'?'#fff':T.cream) : T.ink;
      const sub = now ? (academy.theme==='hafizoon'?'#fff':T.onDarkSoft) : T.soft;
      const circ = now ? (academy.theme==='hafizoon'?'#fff':T.gold) : (done?T.acc:'#fff');
      const numCol = now ? (academy.theme==='itqan'?T.dark:'#1A1205') : (done?'#1A1205':T.soft);
      return `<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:16px;background:${bg};border:2px solid ${now?T.dark:T.line};${shape}">
<div style="width:76px;height:76px;border-radius:50%;background:${circ};border:3px solid ${done||now?circ:T.line};display:flex;align-items:center;justify-content:center"><p style="font-family:${HEAD};font-size:38px;font-weight:700;color:${numCol}">${ar? ['١','٢','٣','٤','٥','٦'][i] : k}</p></div>
<h3 style="font-family:${HEAD};font-size:${ar?36:32}px;font-weight:700;color:${col};text-align:center">${esc(lv[0])}</h3>
<p style="font-size:24px;line-height:1.4;color:${sub};text-align:center">${esc(lv[1])}</p>
${now?`<p style="font-size:24px;font-weight:700;color:${academy.theme==='hafizoon'?'#fff':T.gold}">${esc(t(name+' هنا', name+' is here'))}</p>`:''}</div>`;
    }).join('');
    const lvName = (ar?LEVELS[cur-1].ar:LEVELS[cur-1].en)[0];
    const title = ar ? `${name} في المستوى ${ORD_AR[cur-1]}: ${lvName}` : `${name} is at Level ${cur}: ${lvName}`;
    const note = report.levelNote ? p(nl(report.levelNote), 28, `font-weight:700;color:${T.ink}`) : '';
    pages.push(['level', sec('level', t('المستوى الحالي','Current level'), title,
      `<div style="display:flex;gap:16px">${cells}</div>${note}`+p(t('ينتقل الطالب إلى المستوى التالي عندما يقرأ مادة مستواه قراءة صحيحة في حصتين متتاليتين.','Every student moves through six levels. A level is complete when the student reads its material correctly in two classes in a row.'),26,`color:${T.soft}`),{gap:40})]);
  })();

  // ---------- TODAY: memorization + revision ----------
  const D = report.did || {};
  if(D.memo || D.rev){
    const cs = [];
    const mEntries = [{surah:report.memo?.surah, ayah:report.memo?.ayah}, ...(report.memo?.extra||[])].filter(x=>x && x.surah);
    if(D.memo && mEntries.length){
      const m = report.memo; const its = mEntries.map(x=>`<b>${esc(sn(x.surah))}${esc(ayTxt(x))}</b>`);
      if(m.note) its.push(nl(m.note));
      cs.push(card(t('الحفظ','Memorization'), its));
    }
    if(D.rev && report.rev?.from){
      const r = report.rev; const to = r.to || r.from;
      const rangeTxt = (r.from===to) ? sn(r.from) : t(`من ${sn(r.from)} إلى ${sn(to)}`, `From ${sn(r.from)} to ${sn(to)}`);
      const its = [`<b>${esc(rangeTxt)}</b>`];
      if(r.from2){ const to2 = r.to2 || r.from2; its.push(`<b>${esc((r.from2===to2) ? sn(r.from2) : t(`من ${sn(r.from2)} إلى ${sn(to2)}`, `From ${sn(r.from2)} to ${sn(to2)}`))}</b>`); }
      if(r.note) its.push(nl(r.note));
      cs.push(card(t('المراجعة','Revision'), its, {bg:T.accSoft}));
    }
    if(cs.length) pages.push(['today', sec('today', t('ماذا فعلنا اليوم','What we did today'), t('الحفظ والمراجعة','Memorization and revision'), `<div style="display:flex;gap:40px">${cs.join('')}</div>`)]);
  }

  // ---------- READING ----------
  const rItems = (report.reading?.items||[]).filter(x=>x && (x.type==='surah' ? x.surah : x.text));
  const rPhotos = (report.reading?.photos && report.reading.photos.length) ? report.reading.photos.filter(Boolean) : (report.reading?.photo ? [report.reading.photo] : []);
  if(D.reading && (report.reading?.text || rPhotos.length || report.reading?.rule || rItems.length)){
    const r = report.reading;
    const itemTxt = rItems.map(x=> x.type==='surah' ? t(`سورة ${sn(x.surah).replace(/^سورة\s*/,'')}${x.ayahs?'، الآيات '+x.ayahs:''}`, `${sn(x.surah)}${x.ayahs?', ayat '+x.ayahs:''}`) : x.text);
    const phBox = 'background:#FFFBEA;border:2px solid '+T.line+';border-radius:20px;padding:16px;display:flex;align-items:center;justify-content:center';
    const img = rPhotos.length===1 ? `<div style="flex:none;width:900px;${phBox}"><img src="${rPhotos[0]}" alt="" style="max-width:868px;max-height:600px;object-fit:contain;border-radius:12px"></div>`
      : rPhotos.length>1 ? `<div style="flex:none;width:900px;display:grid;grid-template-columns:repeat(${rPhotos.length===3?3:2},1fr);gap:16px">${rPhotos.map(u=>`<div style="${phBox};padding:10px"><img src="${u}" alt="" style="max-width:100%;max-height:${rPhotos.length===4?290:(rPhotos.length===3?560:600)}px;object-fit:contain;border-radius:10px"></div>`).join('')}</div>` : '';
    const txt = `<div style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:24px">
${r.text?`<h3 style="font-family:${HEAD};font-size:${ar?52:44}px;font-weight:700;line-height:1.3;color:${T.accInk}">${nl(r.text)}</h3>`:''}
${itemTxt.map(x=>`<h3 style="font-family:${HEAD};font-size:${ar?46:38}px;font-weight:700;line-height:1.3;color:${T.accInk}">${nl(x)}</h3>`).join('')}
${r.rule?`<div style="background:${T.card};border:2px solid ${T.line};border-radius:${T.radius}px;padding:30px 36px"><p style="font-size:24px;font-weight:700;color:${T.soft};margin-bottom:10px">${t('القاعدة التي تدرّبنا عليها','The rule we practised')}</p>${p(nl(r.rule),30,`color:${T.ink}`)}</div>`:''}</div>`;
    pages.push(['reading', sec('reading', t('القراءة','Reading'), t('ماذا قرأنا اليوم؟','What we read today'), `<div style="display:flex;gap:56px;align-items:center">${img}${txt}</div>`, {gap:36})]);
  }

  // ---------- TAJWEED ----------
  if(D.tajweed && report.tajweed?.name){
    const j = report.tajweed;
    const letters = j.letters ? `<p style="font-size:24px;font-weight:700;color:${T.soft};margin-bottom:6px">${t('الحروف','Letters')}</p><div style="display:flex;gap:14px;flex-wrap:wrap">${[...j.letters.replace(/[\s,،]+/g,'')].map(c=>`<div style="width:92px;height:92px;border-radius:50%;background:${T.dark};display:flex;align-items:center;justify-content:center"><p style="font-family:Amiri, serif;font-size:50px;color:${T.cream==='#FFFFFF'?'#fff':T.cream}">${esc(c)}</p></div>`).join('')}</div>` : '';
    const ex = j.examples ? `<p style="font-size:24px;font-weight:700;color:${T.soft};margin:14px 0 6px">${t('أمثلة','Examples')}</p><p dir="rtl" style="font-family:Amiri, serif;font-size:46px;line-height:1.6;text-align:${ar?'right':'right'};color:${T.ink}">${esc(j.examples)}</p>` : '';
    const right = (letters||ex) ? `<div style="width:760px;flex:none;display:flex;flex-direction:column;gap:6px;background:${T.card};border:2px solid ${T.line};border-radius:${T.radius}px;padding:40px">${letters}${ex}</div>` : '';
    const left = `<div style="flex:1;display:flex;flex-direction:column;gap:26px">${p(nl(j.summary||''),32,`color:${T.ink}`)}${j.pdf!==false?p(t('الشرح الكامل للقاعدة في ملف الـPDF المرفق.','The full explanation of the rule is in the attached PDF.'),26,`color:${T.soft};background:${T.accSoft};border-radius:14px;padding:16px 24px`):''}</div>`;
    pages.push(['tajweed', sec('tajweed', t('قاعدة التجويد','Tajweed rule'), j.name, `<div style="display:flex;gap:48px;align-items:flex-start">${left}${right}</div>`)]);
  }

  // ---------- ISLAMIC ----------
  if(D.islamic && report.islamic?.title){
    const s = report.islamic;
    pages.push(['islamic', sec('islamic', t('الدراسات الإسلامية','Islamic Studies'), s.book || t('ماذا درسنا اليوم','What we studied today'),
      `<div style="display:flex;flex-direction:column;gap:22px;background:${T.card};border:2px solid ${T.line};border-radius:${T.radius+4}px;padding:52px 60px"><h3 style="font-family:${HEAD};font-size:${ar?54:48}px;font-weight:700;line-height:1.3">${esc(s.title)}</h3>${s.text?p(nl(s.text),32,`color:${T.ink}`):''}</div>`)]);
  }

  // ---------- SKILLS ----------
  const RL = [['reading',t('القراءة','Reading')],['tajweed',t('التجويد','Tajweed')],['memo',t('الحفظ','Memorization')],['rev',t('المراجعة','Revision')],['focus',t('التركيز والأدب','Focus and manners (adab)')]];
  const rated = RL.filter(([k]) => (report.ratings?.[k]||0) > 0);
  if(rated.length){
    const rows = rated.map(([k,lab]) => `<div style="display:flex;align-items:center;gap:48px;padding:22px 0;border-top:2px solid ${T.line}"><p style="width:380px;flex:none;font-size:32px;font-weight:700">${esc(lab)}</p><div style="width:290px;flex:none">${rate(report.ratings[k],36)}</div><p style="flex:1;font-size:26px;color:${T.soft}">${esc(report.rnotes?.[k]||'')}</p></div>`).join('');
    pages.push(['skills', sec('skills', t('التقييم','Ratings'), t(`تقييم حصة اليوم`,`How ${name} did today`), `<div style="display:flex;flex-direction:column">${rows}</div>${p(t('1 بداية · 2 في تحسّن · 3 جيد · 4 جيد جدًا · 5 ممتاز','1 Starting · 2 Developing · 3 Good · 4 Very good · 5 Excellent'),24,`color:${T.soft}`)}`)]);
  }

  // ---------- NOTES ----------
  const well = lines(report.well), work = lines(report.work);
  if(well.length || work.length){
    const cs = [];
    if(well.length) cs.push(card(t('ما أحسن فيه','What went well'), well.map(esc)));
    if(work.length) cs.push(card(t('ما يحتاج إلى العمل عليه','What to work on'), work.map(esc), {bg:T.accSoft, num:true}));
    pages.push(['notes', sec('notes', t('ملاحظات المعلم','Teacher’s notes'), t('ملاحظات على حصة اليوم','What we saw in class'), `<div style="display:flex;gap:40px">${cs.join('')}</div>`)]);
  }

  // ---------- HOMEWORK ----------
  const H = report.hw || {};
  const hcards = [];
  const hc = (lab, task, det) => `<div style="flex:1;min-width:380px;display:flex;flex-direction:column;gap:16px;background:${T.card};border:2px solid ${T.line};border-radius:${T.radius}px;padding:40px 44px"><p style="font-size:24px;font-weight:700;${ar?'':'letter-spacing:3px;'}color:${T.accInk}">${esc(lab)}</p><h3 style="font-family:${HEAD};font-size:${ar?46:40}px;font-weight:${ar?700:T.hw};line-height:1.3;color:${T.ink}">${Array.isArray(task)?task.map(esc).join('<br>'):esc(task)}</h3>${det?p(nl(det),26,`color:${T.soft}`):''}</div>`;
  const up = x => ar ? x : x.toUpperCase();
  { const ml = [{surah:H.memoSurah, ayah:H.memoAyah}, ...(H.memoExtra||[])].filter(x=>x && x.surah).map(x=>`${sn(x.surah)}${ayTxt(x)}`);
    if(ml.length) hcards.push(hc(up(t('حفظ جديد','New memorization')), ml, H.memoNote)); }
  { const rg = [{from:H.revSurah,to:H.revTo}, ...(H.revExtra||[])].filter(x=>x && x.from).map(x=>{ const to=x.to||x.from; return (x.from===to) ? t(`${sn(x.from)}`, `${sn(x.from)}`) : t(`من ${sn(x.from)} إلى ${sn(to)}`, `From ${sn(x.from)} to ${sn(to)}`); });
    if(rg.length){ if(rg.length===1 && !(H.revExtra||[]).length && H.revSurah && !(H.revTo&&H.revTo!==H.revSurah)) rg[0]=t(`من ${sn(H.revSurah)}`, `From ${sn(H.revSurah)}`); hcards.push(hc(up(t('مراجعة','Revision')), rg, H.revNote)); } }
  if(H.reading) hcards.push(hc(up(t('قراءة','Reading')), H.reading, ''));
  if(H.tajweed) hcards.push(hc(up(t('تجويد','Tajweed')), H.tajweed, ''));
  if(H.islamic) hcards.push(hc(up(t('دراسات إسلامية','Islamic studies')), H.islamic, ''));
  if(hcards.length){
    const tip = H.tip!==false ? `<div style="display:flex;align-items:center;gap:16px;background:${T.accSoft};border-radius:20px;padding:24px 32px">${star(academy.theme==='itqan'?T.ink:T.acc,academy.theme==='itqan'?T.ink:T.acc,28)}${p(t('<b>نصيحة:</b> استمع إلى السورة جيدًا قبل البدء في حفظها، لتتعرّف على النطق الصحيح ومخارج الحروف، فتحفظها حفظًا صحيحًا من المرة الأولى.','<b>Tip:</b> listen to the surah well before memorizing it, so you learn the right sounds and where each letter comes from, and memorize it correctly the first time.'),26,`color:${T.ink}`)}</div>` : '';
    pages.push(['homework', sec('homework', t('الواجب','Homework'), t('واجب الحصة القادمة','Before the next class'), `<div style="display:flex;gap:32px;flex-wrap:wrap">${hcards.join('')}</div>${tip}`, {gap:40})]);
  }

  // ---------- LISTEN ----------
  const sh = SHEIKHS[report.sheikh || student.sheikh || 'husary'];
  if(sh && (report.sheikh||student.sheikh||'husary')!=='none'){
    pages.push(['listen', sec('listen', t('روابط الاستماع','Listen and practise'), t('استمع قبل أن تقرأ','Listen before you recite'),
      `<div style="display:flex"><div style="width:820px;display:flex;flex-direction:column;gap:20px;background:${T.card};border:2px solid ${T.line};border-radius:${T.radius}px;padding:48px"><svg width="64" height="64" viewBox="0 0 24 24" fill="${T.acc}"><path d="M8 5v14l11-7z"/></svg><h3 style="font-family:${HEAD};font-size:${ar?52:44}px;font-weight:700">${esc(ar?sh.ar:sh.en)}</h3><p style="font-size:26px;line-height:1.5;color:${T.soft}">${esc(ar?sh.descAr:sh.descEn)}</p><p style="font-size:28px;font-weight:700"><a href="${sh.url}" style="color:${T.accInk}">${t('افتح على يوتيوب','Open on YouTube')}</a></p></div></div>`)]);
  }

  // ---------- PROGRESS ----------
  const tr = student.tracks || {};
  const prow = (l, main, sub, last, extra='') => `<div style="display:flex;align-items:center;gap:40px;padding:24px 0;border-top:2px solid ${T.line}">
<p style="width:290px;flex:none;font-size:30px;font-weight:700;color:${T.accInk}">${esc(l)}</p>
<div style="flex:1;display:flex;flex-direction:column;gap:10px"><p style="font-size:32px;font-weight:700;line-height:1.4">${main}</p>${sub?`<p style="font-size:24px;color:${T.soft}">${sub}</p>`:''}${extra}</div>
<p style="width:270px;flex:none;font-size:24px;color:${T.soft};text-align:${ar?'left':'right'}">${last?esc(t('آخر مرة: ','Last: ')+last):''}</p></div>`;
  const prows = [];
  if(tr.memo && P.memoSurah){
    prows.push(prow(t('الحفظ','Memorization'), esc(`${sn(P.memoSurah)}${ayTxt({surah:P.memoSurah, ayah:P.memoAyah})}`), esc(t(`من سورة الناس إلى ${sn(P.memoSurah)}`, `From An-Nas to ${sn(P.memoSurah)}`)), dateShort(P.memoDate)));
  }
  if(tr.rev && P.revDone){
    const ms = P.memoSurah || 78;
    const total = Math.max(1, 114 - ms), pct = Math.max(0, Math.min(1, (114 - P.revDone)/total));
    const px = Math.round(900*pct);
    const next = P.revDone-1 >= ms ? P.revDone-1 : 114;
    const bar = `<div style="width:900px;display:flex;flex-direction:column;gap:10px"><div style="width:900px;display:flex;align-items:center"><div style="width:${px}px;height:12px;background:${T.acc};border-radius:6px"></div><div style="width:36px;height:36px;flex:none;background:${T.acc};border:4px solid #fff;border-radius:18px"></div><div style="flex:1;height:12px;background:${T.line};border-radius:6px;opacity:.7"></div></div>
<div style="display:flex;justify-content:space-between"><p style="font-size:24px;color:${T.soft}">${esc(ss(114))}</p><p style="font-size:24px;font-weight:700">${esc(t(`الآن: ${ss(P.revDone)} · التالي: ${ss(next)}`, `Now: ${ss(P.revDone)} · next: ${ss(next)}`))}</p><p style="font-size:24px;color:${T.soft}">${esc(ss(ms))}</p></div></div>`;
    prows.push(prow(t('المراجعة','Revision'), esc(t(`الدورة ${P.revCycle||1}: وصلنا إلى ${sn(P.revDone)}`, `Cycle ${P.revCycle||1}: reached ${sn(P.revDone)}`)), '', dateShort(P.revDate), bar));
  }
  if(tr.reading && (P.reading || P.readingPhoto)){
    const readToday = D.reading && (report.reading?.photo || (report.reading?.photos||[]).length);
    const thumb = (!readToday && P.readingPhoto) ? `<img src="${P.readingPhoto}" alt="" style="height:170px;width:auto;max-width:480px;object-fit:contain;border-radius:12px;border:2px solid ${T.line};background:#FFFBEA;align-self:flex-start">` : '';
    prows.push(prow(t('القراءة','Reading'), nl(P.reading||t('صورة آخر قراءة','Photo of the last reading')), '', dateShort(P.readingDate), thumb));
  }
  if(tr.tajweed && (P.tajweedDone || P.tajweedNow)){
    const done = lines(P.tajweedDone).map(x=>'✓ '+x).join(' · ');
    prows.push(prow(t('التجويد','Tajweed'), esc(done||P.tajweedNow||''), P.tajweedNow && done ? esc(t('الحالي: ','Now: ')+P.tajweedNow) : '', dateShort(P.tajweedDate)));
  }
  if(prows.length) pages.push(['progress', sec('progress', t('التقدّم','Progress'), t(`أين وصل ${name}`,`Where ${name} stands`), `<div style="display:flex;flex-direction:column">${prows.join('')}</div>`, {gap:36})]);

  if(tr.islamic && (P.islamic||[]).length){
    const rows = P.islamic.map(b => prow(b.title, esc(b.where||''), '', dateShort(b.date))).join('');
    pages.push(['islamic-progress', sec('islamic-progress', t('التقدّم في الدراسات الإسلامية','Islamic Studies progress'), t(`أين وصل ${name} في الدراسات الإسلامية`,`Where ${name} stands in Islamic Studies`), `<div style="display:flex;flex-direction:column">${rows}</div>`, {gap:36})]);
  }

  // ---------- GRADING ----------
  (() => {
    const G=[[t('ممتاز','Excellent'),t('من غير أخطاء','No mistakes')],[t('جيد جدًا','Very good'),t('خطأ أو خطآن','1 to 2 mistakes')],[t('جيد','Good'),t('من 3 إلى 4 أخطاء','3 to 4 mistakes')],[t('يُعاد','Repeat'),t('5 أخطاء أو أكثر، ويُعاد التسميع','5 or more: we recite it again')]];
    const gr = G.map(([a,b])=>`<div style="display:flex;align-items:center;gap:32px;padding:18px 0;border-top:2px solid ${T.line}"><p style="width:240px;flex:none;font-family:${HEAD};font-size:38px;font-weight:700">${esc(a)}</p><p style="font-size:28px;color:${T.soft}">${esc(b)}</p></div>`).join('');
    const sc = [t('بداية','Starting'),t('في تحسّن','Developing'),t('جيد','Good'),t('جيد جدًا','Very good'),t('ممتاز','Excellent')].map((w,i)=>`<div style="display:flex;align-items:center;gap:28px">${rate(i+1,30)}<p style="font-size:28px;color:${T.soft}">${esc(w)}</p></div>`).join('');
    pages.push(['grading', sec('grading', t('طريقة التقييم','How we grade'), t('كيف نقيّم الحفظ والمهارات','How we check memorization and skills'),
      `<div style="display:flex;gap:80px"><div style="flex:1;display:flex;flex-direction:column"><h3 style="font-family:${HEAD};font-size:40px;font-weight:700;color:${T.accInk};padding-bottom:14px">${t('تسميع الحفظ','Memorization check')}</h3>${gr}</div><div style="flex:1;display:flex;flex-direction:column;gap:20px"><h3 style="font-family:${HEAD};font-size:40px;font-weight:700;color:${T.accInk};padding-bottom:14px">${t('نجوم المهارات','Skill points')}</h3>${sc}</div></div>`)]);
  })();

  // ---------- CLOSE ----------
  (() => {
    const hafiz = academy.theme==='hafizoon';
    const logoBox = academy.theme==='itqan'
      ? `<div style="width:380px;height:320px;border-radius:32px;background:#fff;display:flex;align-items:center;justify-content:center"><img src="${logoDark}" alt="" style="width:300px;height:250px;object-fit:contain"></div>`
      : hafiz ? `<div style="width:280px;height:280px;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center"><img src="${logoDark}" alt="" style="width:210px;height:210px;object-fit:contain"></div>`
      : (T.logoFull&&!ar) ? `<img src="${T.logoFull}" alt="" style="width:600px;height:650px;object-fit:contain">` : `<img src="${logoDark}" alt="" style="width:240px;height:240px;object-fit:contain">`;
    const slogan = (T.slogan && !(T.logoFull&&!ar)) ? `<p style="font-family:${HEAD};font-size:36px;color:${T.gold};text-align:center">${t(T.slogan[1], T.slogan[0]+'.')}</p>` : '';
    pages.push(['close', `<section class="page" data-id="close" dir="${ar?'rtl':'ltr'}" style="background:${T.dark};color:${T.cream};font-family:${BODY};padding:128px;align-items:center;justify-content:center;gap:16px">${logoBox}<h2 style="font-family:${HEAD};font-size:${ar?110:96}px;font-weight:${ar?700:T.hw};color:${hafiz?'#fff':T.cream};text-align:center">${t('جزاكم الله خيرًا','Jazakum Allahu khairan')}</h2>${slogan}</section>`]);
  })();

  return pages;
}

// summary of what changed vs previous report
export function changes(report, prev, student){
  const out = [];
  const ar = false;
  if(!prev) return ['هذا أول تقرير للطالب.'];
  const P = report.progress||{}, Q = prev.progress||{};
  if(Number(report.level)!==Number(prev.level)) out.push(`المستوى: ${prev.level} ← ${report.level}`);
  if(P.memoSurah!==Q.memoSurah || P.memoAyah!==Q.memoAyah) out.push(`الحفظ: ${Q.memoSurah?SURAHS[Q.memoSurah-1][1]+' '+(Q.memoAyah||''):'—'} ← ${P.memoSurah?SURAHS[P.memoSurah-1][1]+' '+(P.memoAyah||''):'—'}`);
  if(P.revDone!==Q.revDone) out.push(`المراجعة وصلت: ${Q.revDone?SURAHS[Q.revDone-1][1]:'—'} ← ${P.revDone?SURAHS[P.revDone-1][1]:'—'}`);
  if((P.reading||'')!==(Q.reading||'')) out.push(`القراءة: ${Q.reading||'—'} ← ${P.reading||'—'}`);
  if((P.tajweedNow||'')!==(Q.tajweedNow||'')) out.push(`التجويد: ${Q.tajweedNow||'—'} ← ${P.tajweedNow||'—'}`);
  const names={reading:'القراءة',tajweed:'التجويد',memo:'الحفظ',rev:'المراجعة',focus:'التركيز والأدب'};
  for(const k in names){ const a=prev.ratings?.[k]||0,b=report.ratings?.[k]||0; if(a!==b) out.push(`تقييم ${names[k]}: ${a||'—'} ← ${b||'—'}`); }
  if(!out.length) out.push('لا تغييرات عن التقرير السابق.');
  return out;
}
export function missing(report, student){
  const out=[]; const D=report.did||{}; const R=report.ratings||{};
  if(!report.date) out.push('التاريخ');
  if(D.memo && !report.memo?.surah) out.push('سورة الحفظ اليوم');
  if(D.rev && !report.rev?.from) out.push('سورة المراجعة اليوم');
  if(D.memo && !R.memo) out.push('تقييم الحفظ');
  if(D.rev && !R.rev) out.push('تقييم المراجعة');
  if(D.reading && !R.reading) out.push('تقييم القراءة');
  if(D.tajweed && !R.tajweed) out.push('تقييم التجويد');
  if(D.reading && !(report.reading?.photo || (report.reading?.photos||[]).length)) out.push('صورة القراءة (اختياري)');
  if(!lines(report.well).length && !lines(report.work).length) out.push('الملاحظات');
  if(!(report.hw?.memoSurah || report.hw?.revSurah || report.hw?.reading)) out.push('الواجب');
  return out;
}
