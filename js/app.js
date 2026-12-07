import * as store from './store.js';
import { SURAHS, BUILTIN_ACADEMIES, LEVELS, SHEIKHS, fmtDate, fileDate } from './data.js';
import { derive, changes, missing, esc, getTheme } from './render.js';

const $ = (s, r=document) => r.querySelector(s);
const $$ = (s, r=document) => [...r.querySelectorAll(s)];
const app = $('#app');
let S = { user:null, academies:[], students:[], reports:[], settings:{} };

// ---------- helpers ----------
// اليوم عند المعلم بيبدأ 12 الظهر (مواعيد البلد التانية)، فأي حاجة بعد نص الليل ولحد الظهر تبع اليوم اللي قبله
const DAY_START_HOUR = 12;
const today = () => { const d = new Date(Date.now() - DAY_START_HOUR*36e5); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
const toast = (m, ms=2600) => { const t=$('#toast'); t.textContent=m; t.style.display='block'; clearTimeout(toast._t); toast._t=setTimeout(()=>t.style.display='none',ms); };
const getPath = (o,p) => p.split('.').reduce((a,k)=>a==null?a:a[k], o);
const setPath = (o,p,v) => { const ks=p.split('.'); let a=o; ks.slice(0,-1).forEach(k=>{ if(a[k]==null||typeof a[k]!=='object') a[k]={}; a=a[k]; }); a[ks.at(-1)]=v; };
const surahOpts = sel => '<option value="">—</option>' + SURAHS.map((s,i)=>`<option value="${i+1}" ${Number(sel)===i+1?'selected':''}>${i+1} · ${s[0]} — ${s[1]}</option>`).join('');
const academyById = id => S.academies.find(a=>a.id===id);
const studentById = id => S.students.find(s=>s.id===id);
const sortDesc = (a,b) => (b.date||'').localeCompare(a.date||'') || (b.updatedAt||0)-(a.updatedAt||0);
const totAy = n => (SURAHS[n-1] ? SURAHS[n-1][2] : 0);
// لو الحفظ وصل آخر آية في السورة، المقترح للواجب هو السورة اللي بعدها (النزول ناحية الفاتحة)
const nextMemo = (surah, ayah) => (surah && ayah && Number(ayah) >= totAy(surah) && surah > 1) ? { surah: surah-1, ayah: '' } : { surah: surah||'', ayah: ayah||'' };
const nextRev = (done, memo) => { if(!done) return 114; const n = done-1; return (memo && n < memo) ? 114 : n; };

async function loadAll(){
  const [custom, students, reports, settings] = await Promise.all([store.list('academies'), store.list('students'), store.list('reports'), store.getSettings()]);
  S.academies = [...BUILTIN_ACADEMIES, ...custom];
  S.students = students; S.reports = reports; S.settings = settings;
}
function shell(title, body, back){
  app.innerHTML = `<div class="top">${back?`<a href="${back}">‹ رجوع</a>`:''}<h1>${esc(title)}</h1><a href="#/today">اليوم</a><a href="#/">الرئيسية</a><a href="#/settings">⚙</a>${store.MODE==='firebase'?'<button data-act="out">خروج</button>':''}</div><div class="wrap">${body}</div>`;
}

// ---------- router ----------
async function route(){
  if(!S.user){ return loginScreen(); }
  const h = location.hash.replace(/^#\/?/,'').split('/');
  const [a,b,c] = h;
  window.scrollTo(0,0);
  if(a==='academy') return academyPage(b);
  if(a==='student') return studentPage(b);
  if(a==='report') return reportPage(b);
  if(a==='new') return newReport(b, c);
  if(a==='today') return todayPage();
  if(a==='schedule') return schedulePage();
  if(a==='settings') return settingsPage();
  return home();
}
window.addEventListener('hashchange', route);

function loginScreen(){
  app.innerHTML = `<div class="login card"><img src="assets/alhalaqa-light.png" alt=""><h2>تقارير الحصص</h2><p>سجّل الدخول بحساب Google عشان تفتح تقاريرك من أي جهاز.</p><button class="btn" data-act="login">دخول بحساب Google</button></div>`;
}

// ---------- home ----------
function home(){
  const tiles = S.academies.map(a=>{
    const T = getTheme(a);
    const n = S.students.filter(s=>s.academyId===a.id).length, r = S.reports.filter(x=>x.academyId===a.id).length;
    return `<a class="tile" href="#/academy/${a.id}"><div class="logo"><img src="${esc(T.logoLight)}" alt=""></div><b>${esc(a.nameAr||a.name)}</b><small>${n} طالب · ${r} تقرير</small></a>`;
  }).join('');
  const recent = [...S.reports].sort(sortDesc).slice(0,12).map(r=>{
    const st = studentById(r.studentId), ac = academyById(r.academyId);
    return `<div class="item"><div class="grow"><b>${esc(st?.name||'—')}</b> <span class="pill">${esc(ac?.short||ac?.name||'')}</span><small>${fmtDate(r.date,false)} · ${r.lang==='ar'?'عربي':'English'}</small></div><a class="btn alt sm" href="#/report/${r.id}">فتح</a><button class="btn sm" data-act="pdf" data-id="${r.id}">PDF</button></div>`;
  }).join('') || '<p style="color:var(--soft)">لسه مفيش تقارير.</p>';
  shell('تقارير الحصص', `<div class="row" style="margin-bottom:8px"><a class="btn" href="#/today">تقارير اليوم</a><a class="btn alt" href="#/schedule">جدول الطلاب</a></div><h2>الأكاديميات</h2><div class="grid">${tiles}<a class="tile add" href="#/academy/new">＋ أكاديمية جديدة</a></div><h2>آخر التقارير</h2><div class="card list">${recent}</div>${store.MODE==='local'?'<div class="box warn">أنت في <b>وضع التجربة</b>: كل شيء بيتحفظ على الجهاز ده فقط. لتفعيل Firebase اتبع ملف README-AR.md.</div>':''}`);
}

// ---------- academy ----------
const norm = x => String(x||'').toLowerCase().replace(/[ً-ْـ]/g,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/[ىئ]/g,'ي').replace(/ؤ/g,'و').trim();
function academyPage(id){
  if(id==='new') return academyForm();
  const a = academyById(id); if(!a) return home();
  const studs = S.students.filter(s=>s.academyId===id).sort((x,y)=>x.name.localeCompare(y.name));
  const stuRows = q => {
    const n = norm(q);
    const list = n ? studs.filter(s => norm(s.name).includes(n) || norm(s.nameAr).includes(n)) : studs;
    return list.map(s=>{
      const last = S.reports.filter(r=>r.studentId===s.id).sort(sortDesc)[0];
      return `<div class="item"><div class="grow"><a href="#/student/${s.id}"><b>${esc(s.name)}</b></a>${s.nameAr?` <span style="color:var(--soft)">${esc(s.nameAr)}</span>`:''}<small>${last?'آخر تقرير: '+fmtDate(last.date,false):'لا تقارير بعد'}</small></div><a class="btn sm" href="#/new/${s.id}">تقرير جديد</a></div>`;
    }).join('') || (n ? '<p style="color:var(--soft)">مفيش طالب بالاسم ده.</p>' : '<p style="color:var(--soft)">لسه مفيش طلاب. أضف أول طالب.</p>');
  };
  const allReps = S.reports.filter(r=>r.academyId===id).sort(sortDesc);
  const repRows = q => {
    const n = norm(q);
    const list = n ? allReps.filter(r => { const s = studentById(r.studentId); return s && (norm(s.name).includes(n) || norm(s.nameAr).includes(n)); }) : allReps.slice(0,30);
    return list.map(r=>`<div class="item"><div class="grow"><b>${esc(studentById(r.studentId)?.name||'—')}</b><small>${fmtDate(r.date,false)} · ${r.lang==='ar'?'عربي':'English'}</small></div><a class="btn alt sm" href="#/report/${r.id}">فتح</a><button class="btn sm" data-act="pdf" data-id="${r.id}">PDF</button></div>`).join('') || '<p style="color:var(--soft)">لا يوجد سجل.</p>';
  };
  shell(a.nameAr||a.name, `<div class="row" style="margin-bottom:8px"><button class="btn" data-act="addStudent" data-ac="${id}">＋ طالب جديد</button>${a.builtin?'':`<button class="btn alt" data-act="editAcademy" data-id="${id}">تعديل الأكاديمية</button>`}</div>
<input id="stuSearch" type="search" placeholder="🔍 ابحث باسم الطالب أو الطالبة" autocomplete="off" style="width:100%;margin:6px 0 4px">
<h2>الطلاب</h2><div class="card list" id="stuList">${stuRows('')}</div><h2>سجل التقارير</h2><div class="card list" id="repList">${repRows('')}</div>`, '#/');
  $('#stuSearch').oninput = e => { $('#stuList').innerHTML = stuRows(e.target.value); $('#repList').innerHTML = repRows(e.target.value); };
}
function academyForm(a){
  a = a || { id:'', name:'', nameAr:'', lang:'en', color:'#2F5D50' };
  const m = document.createElement('div'); m.className='modal';
  m.innerHTML = `<div class="card"><h3>${a.id?'تعديل':'إضافة'} أكاديمية</h3>
<label>الاسم بالإنجليزي<input id="f_n" value="${esc(a.name)}"></label>
<label>الاسم بالعربي<input id="f_nar" value="${esc(a.nameAr)}"></label>
<div class="row"><label>اللغة الافتراضية للتقارير<select id="f_l"><option value="en" ${a.lang==='en'?'selected':''}>English</option><option value="ar" ${a.lang==='ar'?'selected':''}>عربي</option></select></label><label>اللون الأساسي<input id="f_c" type="color" value="${a.color}" style="height:46px"></label></div>
<label>اللوجو (صورة)<input id="f_logo" type="file" accept="image/*"></label>
<div class="row"><button class="btn" id="f_ok">حفظ</button><button class="btn alt" id="f_x">إلغاء</button></div></div>`;
  document.body.appendChild(m);
  $('#f_x',m).onclick = () => m.remove();
  $('#f_ok',m).onclick = async () => {
    const o = { ...a, name:$('#f_n',m).value.trim(), nameAr:$('#f_nar',m).value.trim(), lang:$('#f_l',m).value, color:$('#f_c',m).value, theme:'custom' };
    if(!o.name) return toast('اكتب اسم الأكاديمية');
    o.short = o.name.split(' ')[0];
    const f = $('#f_logo',m).files[0]; if(f) o.logo = await fileToDataURL(f, 500, 'image/png');
    const saved = await store.put('academies', o);
    await loadAll(); m.remove(); location.hash = '#/academy/'+saved.id; route();
  };
}

// ---------- students ----------
function studentForm(st, academyId){
  st = st || { id:'', academyId, name:'', nameAr:'', lang:'en', level:4, sheikh:'husary', tracks:{memo:true,rev:true,reading:true,tajweed:false,islamic:false}, progress:{} };
  const ac = academyById(st.academyId);
  const m = document.createElement('div'); m.className='modal';
  const tk = k => st.tracks?.[k] ? 'checked' : '';
  m.innerHTML = `<div class="card"><h3>${st.id?'ملف الطالب':'طالب جديد'} — ${esc(ac?.nameAr||ac?.name||'')}</h3>
<div class="row"><label>الاسم بالإنجليزي<input id="s_n" value="${esc(st.name)}"></label><label>الاسم بالعربي<input id="s_nar" value="${esc(st.nameAr||'')}"></label></div>
<div class="row"><label>لغة التقرير<select id="s_l"><option value="en" ${st.lang==='en'?'selected':''}>English</option><option value="ar" ${st.lang==='ar'?'selected':''}>عربي</option><option value="both" ${st.lang==='both'?'selected':''}>الاتنين (نسختين)</option></select></label>
<label>المستوى الحالي<select id="s_lv">${LEVELS.map((L,i)=>`<option value="${i+1}" ${Number(st.level)===i+1?'selected':''}>${i+1} · ${L.en[0]} / ${L.ar[0]}</option>`).join('')}</select></label>
<label>الشيخ<select id="s_sh"><option value="husary" ${st.sheikh==='husary'?'selected':''}>الحصري</option><option value="mishary" ${st.sheikh==='mishary'?'selected':''}>مشاري العفاسي</option><option value="none" ${st.sheikh==='none'?'selected':''}>بدون صفحة استماع</option></select></label></div>
<label style="margin-bottom:4px">بيدرس إيه؟ (يظهر في التقدّم هذه المسارات فقط)</label>
<div><label class="chk"><input type="checkbox" id="t_memo" ${tk('memo')}>حفظ</label><label class="chk"><input type="checkbox" id="t_rev" ${tk('rev')}>مراجعة</label><label class="chk"><input type="checkbox" id="t_reading" ${tk('reading')}>قراءة</label><label class="chk"><input type="checkbox" id="t_tajweed" ${tk('tajweed')}>تجويد</label><label class="chk"><input type="checkbox" id="t_islamic" ${tk('islamic')}>دراسات إسلامية</label></div>
<div class="row" style="margin-top:10px"><button class="btn" id="s_ok">حفظ</button><button class="btn alt" id="s_x">إلغاء</button>${st.id?'<button class="btn red" id="s_del" style="margin-inline-start:auto">حذف الطالب</button>':''}</div></div>`;
  document.body.appendChild(m);
  $('#s_x',m).onclick = () => m.remove();
  if(st.id) $('#s_del',m).onclick = async () => {
    if(!confirm('حذف الطالب وكل تقاريره؟ لا يمكن التراجع.')) return;
    for(const r of S.reports.filter(r=>r.studentId===st.id)) await store.del('reports', r.id);
    await store.del('students', st.id); await loadAll(); m.remove(); location.hash = '#/academy/'+st.academyId; route();
  };
  $('#s_ok',m).onclick = async () => {
    const o = { ...st, name:$('#s_n',m).value.trim(), nameAr:$('#s_nar',m).value.trim(), lang:$('#s_l',m).value, level:Number($('#s_lv',m).value), sheikh:$('#s_sh',m).value,
      tracks:{ memo:$('#t_memo',m).checked, rev:$('#t_rev',m).checked, reading:$('#t_reading',m).checked, tajweed:$('#t_tajweed',m).checked, islamic:$('#t_islamic',m).checked } };
    if(!o.name && !o.nameAr) return toast('اكتب اسم الطالب');
    if(!o.name) o.name = o.nameAr;
    await store.put('students', o); await loadAll(); m.remove(); route();
  };
}
function studentPage(id){
  const st = studentById(id); if(!st) return home();
  const ac = academyById(st.academyId);
  const reps = S.reports.filter(r=>r.studentId===id).sort(sortDesc).map(r=>`<div class="item"><div class="grow"><b>${fmtDate(r.date,false)}</b> <span class="pill">${r.lang==='ar'?'عربي':'English'}</span></div><a class="btn alt sm" href="#/report/${r.id}">فتح / تعديل</a><button class="btn sm" data-act="pdf" data-id="${r.id}">PDF</button><button class="btn red sm" data-act="delrep" data-id="${r.id}">حذف</button></div>`).join('') || '<p style="color:var(--soft)">لا تقارير بعد.</p>';
  const P = st.progress||{};
  const lines = [];
  if(P.memoSurah) lines.push(`الحفظ: ${SURAHS[P.memoSurah-1][1]}${P.memoAyah?(Number(P.memoAyah)>=totAy(P.memoSurah)?' (كاملة)':' آية '+P.memoAyah):''}`);
  if(P.revDone) lines.push(`المراجعة وصلت: ${SURAHS[P.revDone-1][1]}`);
  if(P.reading) lines.push(`القراءة: ${P.reading}`);
  if(P.tajweedNow) lines.push(`التجويد: ${P.tajweedNow}`);
  shell(st.name, `<div class="crumbs">${esc(ac?.nameAr||ac?.name||'')} · المستوى ${st.level}</div>
<div class="row" style="margin-bottom:10px"><a class="btn" href="#/new/${id}">＋ تقرير جديد</a><button class="btn alt" data-act="editStudent" data-id="${id}">تعديل الملف</button></div>
<div class="card"><h3>آخر حالة</h3>${lines.length?'<ul style="margin:0;padding:0 18px">'+lines.map(l=>`<li>${esc(l)}</li>`).join('')+'</ul>':'<span style="color:var(--soft)">هتتملي تلقائيًا بعد أول تقرير.</span>'}</div>
<h2>السجل</h2><div class="card list">${reps}</div>`, '#/academy/'+st.academyId);
}

// ---------- جدول الطلاب + تقارير اليوم ----------
const DAY_NAMES = ['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت']; // نفس ترقيم getDay
const WEEK = [6,0,1,2,3,4,5]; // الأسبوع بيبدأ من السبت
const STATUS = { active:'مستمر', vacation:'في إجازة', stopped:'متوقف' };
const daysOf = st => Array.isArray(st.days) ? st.days : [];
const statusOf = st => STATUS[st.status] ? st.status : 'active';
const byName = (a,b) => String(a.name||'').localeCompare(String(b.name||''));
const soft = t => `<p style="color:var(--soft)">${t}</p>`;
async function patchStudent(st, patch, repaint){
  const before = { ...st };
  Object.assign(st, patch); repaint();
  try { await store.put('students', st); }
  catch(e){ Object.assign(st, before); repaint(); throw e; }
}
function schedulePage(){
  const groups = S.academies.map(a=>{
    const studs = S.students.filter(s=>s.academyId===a.id).sort(byName);
    if(!studs.length) return '';
    return `<h2>${esc(a.nameAr||a.name)}</h2><div class="card list">${studs.map(s=>`<div class="item" style="flex-wrap:wrap"><div class="grow"><b>${esc(s.name)}</b></div>
<select data-status="${s.id}" style="width:auto">${Object.entries(STATUS).map(([k,l])=>`<option value="${k}" ${statusOf(s)===k?'selected':''}>${l}</option>`).join('')}</select>
<div style="display:flex;gap:6px;flex-wrap:wrap;width:100%">${WEEK.map(d=>`<button type="button" class="btn sm${daysOf(s).includes(d)?'':' alt'}" aria-pressed="${daysOf(s).includes(d)}" data-act="day" data-id="${s.id}" data-day="${d}">${DAY_NAMES[d]}</button>`).join('')}</div></div>`).join('')}</div>`;
  }).join('') || soft('لسه مفيش طلاب.');
  shell('جدول الطلاب', soft('دوس على أيام حصص كل طالب (الملوّن = عنده حصة). بيتحفظ لوحده.') + groups, '#/');
  $$('[data-status]').forEach(el => el.onchange = async () => {
    try { await patchStudent(studentById(el.dataset.status), { status: el.value }, schedulePage); toast('اتحفظ'); }
    catch(e){ console.error(e); toast('حصلت مشكلة: '+(e.message||e)); }
  });
}
let dayPick = ''; // فاضي = النهارده
function todayPage(){
  const date = dayPick || today(), day = new Date(date+'T00:00:00').getDay();
  const done = new Map(S.reports.filter(r=>r.date===date).map(r=>[r.studentId, r]));
  const due = S.students.filter(s => done.has(s.id) || (statusOf(s)==='active' && daysOf(s).includes(day))).sort(byName);
  const skipped = s => (s.skips||[]).includes(date);
  const row = (s, buttons) => { const a = academyById(s.academyId); return `<div class="item"><div class="grow"><a href="#/student/${s.id}"><b>${esc(s.name)}</b></a> <span class="pill">${esc(a?.short||a?.name||'')}</span></div>${buttons}</div>`; };
  const section = (title, list, buttons, empty) => `<h2>${title} (${list.length})</h2><div class="card list">${list.map(s=>row(s, buttons(s))).join('') || soft(empty)}</div>`;
  const pending = due.filter(s=>!done.has(s.id) && !skipped(s));
  const finished = due.filter(s=>done.has(s.id));
  const none = due.filter(s=>!done.has(s.id) && skipped(s));
  const noDays = S.students.filter(s=>statusOf(s)==='active' && !daysOf(s).length).length;
  shell('تقارير اليوم', `<div class="card"><label>التاريخ (${DAY_NAMES[day]||''})<input type="date" id="tdDate" value="${date}"></label></div>
${noDays?`<div class="box warn">فيه ${noDays} طالب لسه ملهمش أيام. <a href="#/schedule">حدّد أيامهم من الجدول</a></div>`:''}
${section('لسه من غير تقرير', pending, s=>`<a class="btn sm" href="#/new/${s.id}/${date}">تقرير جديد</a><button class="btn alt sm" data-act="skip" data-id="${s.id}" data-date="${date}">ملوش تقرير</button>`, 'مفيش حد ناقص.')}
${section('اتعمل لهم تقرير', finished, s=>`<a class="btn alt sm" href="#/report/${done.get(s.id).id}">فتح</a><button class="btn sm" data-act="pdf" data-id="${done.get(s.id).id}">PDF</button>`, 'لسه مفيش.')}
${none.length?section('ملوش تقرير', none, s=>`<button class="btn alt sm" data-act="unskip" data-id="${s.id}" data-date="${date}">رجّعه</button>`, ''):''}`, '#/');
  $('#tdDate').onchange = e => { dayPick = e.target.value === today() ? '' : e.target.value; todayPage(); };
}

// ---------- settings ----------
function settingsPage(){
  shell('الإعدادات', `<div class="card"><h3>اسم المعلم في التقارير</h3><label>بالإنجليزي<input id="se_en" value="${esc(S.settings.teacherEn||'Haitham Fouad')}"></label><label>بالعربي<input id="se_ar" value="${esc(S.settings.teacherAr||'أ/ هيثم فؤاد')}"></label><button class="btn" data-act="saveSettings">حفظ</button></div>
<div class="card"><h3>نسخة احتياطية</h3><p style="color:var(--soft);font-size:14px">تنزيل كل الطلاب والتقارير في ملف واحد.</p><button class="btn alt" data-act="backup">تنزيل نسخة احتياطية</button></div>
<div class="card"><h3>استيراد طلاب</h3><p style="color:var(--soft);font-size:14px">لو بعتلك ملف طلاب (JSON) اختاره هنا.</p><input type="file" id="impIn" accept=".json"></div>
<div class="card"><h3>الحساب</h3><p>${esc(S.user.email||'')}</p><p style="color:var(--soft);font-size:14px">الوضع: ${store.MODE==='firebase'?'Firebase (متزامن بين الأجهزة)':'تجربة (على هذا الجهاز فقط)'}</p></div>`, '#/');
}

// ---------- report: create / edit ----------
function blankReport(st, prevReport){
  const P = JSON.parse(JSON.stringify(st.progress || {}));
  if(!P.revCycle) P.revCycle = 1;
  if(prevReport){
    // التقرير الجديد يبدأ نسخة من آخر تقرير للطالب (من غير الصورة)، وتعدّل عليه
    const c = JSON.parse(JSON.stringify(prevReport));
    c.id = ''; c.date = today(); c.updatedAt = undefined; delete c.updatedAt;
    if(c.reading){ c.reading.photo = ''; c.reading.photos = []; }
    c.studentId = st.id; c.academyId = st.academyId; c.progress = P;
    c.sheikh = st.sheikh || c.sheikh; c.level = st.level || c.level;
    c.did = c.did || {}; c.rnotes = c.rnotes || {}; c.ratings = c.ratings || { reading:0, tajweed:0, memo:0, rev:0, focus:0 };
    return c;
  }
  const tr = st.tracks || {};
  const lang = st.lang==='both' ? 'ar' : (st.lang || 'en');
  return {
    id:'', studentId:st.id, academyId:st.academyId, date:today(), lang, level:st.level||1, levelNote:'',
    did:{ memo:!!tr.memo, rev:!!tr.rev, reading:!!tr.reading, tajweed:false, islamic:false },
    memo:{}, rev:{}, reading:{}, tajweed:{ pdf:true }, islamic:{},
    ratings:{ reading:0, tajweed:0, memo:0, rev:0, focus:0 }, rnotes:{}, well:'', work:'',
    hw:{ memoSurah:tr.memo?nextMemo(P.memoSurah,P.memoAyah).surah:'', memoAyah:tr.memo?nextMemo(P.memoSurah,P.memoAyah).ayah:'', revSurah:tr.rev?(nextRev(P.revDone,P.memoSurah)||''):'', tip:!!(tr.memo||tr.rev) },
    sheikh: st.sheikh || 'husary', progress:P
  };
}
function newReport(studentId, date){
  const st = studentById(studentId); if(!st) return home();
  const prev = S.reports.filter(x=>x.studentId===st.id).sort(sortDesc)[0];
  const r = blankReport(st, prev);
  if(/^\d{4}-\d{2}-\d{2}$/.test(date||'')) r.date = date;
  editor(r, st);
}
function reportPage(id){
  const r = S.reports.find(x=>x.id===id); if(!r) return home();
  const st = studentById(r.studentId);
  editor(JSON.parse(JSON.stringify(r)), st);
}

let R = null, ST = null, touched = {};
// بيتسجّل مرة واحدة بس؛ قبل كده كل فتحة للمحرر كانت بتضيف مستمعين جداد على #app ومبيتشالوش
let editorPaint = null;
const onEditorInput = () => setTimeout(() => { if(editorPaint && $('#pv')) editorPaint(); fitAll(); }, 0);
app.addEventListener('input', onEditorInput); app.addEventListener('change', onEditorInput);
function prevBox(pr){
  if(!pr) return '';
  const sn = n => SURAHS[n-1] ? SURAHS[n-1][1] : '';
  const H = pr.hw || {}, L = [];
  const mem = [{surah:H.memoSurah, ayah:H.memoAyah}, ...(H.memoExtra||[])].filter(x=>x&&x.surah).map(x=>`${sn(x.surah)}${x.ayah?' حتى آية '+x.ayah:''}`);
  if(mem.length) L.push('<b>حفظ:</b> '+mem.map(esc).join(' · '));
  const rv = [{from:H.revSurah, to:H.revTo}, ...(H.revExtra||[])].filter(x=>x&&x.from).map(x=> x.to&&x.to!==x.from ? `من ${sn(x.from)} إلى ${sn(x.to)}` : `من ${sn(x.from)}`);
  if(rv.length) L.push('<b>مراجعة:</b> '+rv.map(esc).join(' · '));
  if(H.reading) L.push('<b>قراءة:</b> '+esc(H.reading));
  if(H.tajweed) L.push('<b>تجويد:</b> '+esc(H.tajweed));
  if(H.islamic) L.push('<b>دراسات إسلامية:</b> '+esc(H.islamic));
  const names = {reading:'القراءة',tajweed:'التجويد',memo:'الحفظ',rev:'المراجعة',focus:'التركيز'};
  const rt = Object.keys(names).filter(k=>pr.ratings?.[k]).map(k=>`${names[k]} ${pr.ratings[k]}`).join(' · ');
  const nl = t => esc(t).replace(/\n/g,'<br>');
  return `<details class="card prevbox" open><summary><b>من التقرير السابق (${fmtDate(pr.date,false)})</b></summary>
<p style="margin:8px 0 4px"><b>الواجب اللي كان علينا:</b></p>${L.length?'<ul style="margin:0;padding:0 18px">'+L.map(x=>`<li>${x}</li>`).join('')+'</ul>':'<span style="color:var(--soft)">لا يوجد واجب مسجّل.</span>'}
${pr.well?`<p style="margin:10px 0 2px"><b>ما أحسن فيه:</b></p><div style="color:var(--soft)">${nl(pr.well)}</div>`:''}
${pr.work?`<p style="margin:10px 0 2px"><b>ما يحتاج إلى العمل عليه:</b></p><div style="color:var(--soft)">${nl(pr.work)}</div>`:''}
${rt?`<p style="margin:10px 0 0"><b>التقييمات:</b> ${esc(rt)}</p>`:''}
</details>`;
}
function editor(report, st){
  R = report; ST = st; touched = {};
  const ac = academyById(R.academyId);
  const prev = S.reports.filter(x=>x.studentId===st.id && x.id!==R.id && (x.date||'')<=(R.date||'9999')).sort(sortDesc)[0];
  const tr = st.tracks||{};
  const stars = k => `<div class="stars" data-rate="${k}">${[1,2,3,4,5].map(n=>`<button type="button" data-n="${n}">${n}</button>`).join('')}<button type="button" data-n="0" style="width:auto;padding:0 10px">بدون</button></div>`;
  const rrow = (k,l) => `<div class="ratingrow"><b>${l}</b>${stars(k)}<textarea rows="1" class="auto" data-p="rnotes.${k}" placeholder="تعليق قصير (اختياري) بلغة التقرير"></textarea></div>`;
  shell(`${st.name} — تقرير`, `
<div class="crumbs">${esc(ac?.nameAr||ac?.name||'')} · ${R.id?'تعديل تقرير':'تقرير جديد'}</div>
${(!R.id && prev)?'<div class="box warn" style="margin-bottom:8px">التقرير ده بدأ <b>نسخة من آخر تقرير</b> (من غير الصورة). عدّل الحفظ والمراجعة والقراءة والتقييمات والملاحظات والواجب على حصة النهارده قبل ما تحفظ.</div>':''}
<div id="warn"></div>
${prevBox(prev)}
<div class="card"><h3>الأساسيات</h3><div class="row">
<label>التاريخ<input type="date" data-p="date"></label>
<label>لغة التقرير<select data-p="lang"><option value="en">English</option><option value="ar">عربي</option></select></label>
<label>المستوى<select data-p="level" data-num>${LEVELS.map((L,i)=>`<option value="${i+1}">${i+1} · ${L.en[0]} / ${L.ar[0]}</option>`).join('')}</select></label></div>
<label>جملة تحت المستوى (اختياري)<textarea rows="1" class="auto" data-p="levelNote"></textarea></label></div>

<div class="card"><h3>إيه اللي عملناه النهارده؟</h3><p class="hint">علّم على الأقسام اللي اتعملت في الحصة بس، والباقي مش هيظهر في التقرير.</p>
<label class="chk"><input type="checkbox" data-did="memo">حفظ</label><label class="chk"><input type="checkbox" data-did="rev">مراجعة</label><label class="chk"><input type="checkbox" data-did="reading">قراءة</label><label class="chk"><input type="checkbox" data-did="tajweed">تجويد</label><label class="chk"><input type="checkbox" data-did="islamic">دراسات إسلامية</label></div>

<div class="card" data-sec="memo"><h3>الحفظ</h3><p class="hint">اكتب هنا الحفظ الجديد اللي سمّعه الطالب النهارده: السورة وآخر آية وصلها.</p><div class="row"><label>السورة<select data-p="memo.surah" data-num>${surahOpts()}</select></label><div><label>حتى آية<input type="number" min="1" data-p="memo.ayah" data-num></label><label class="chk" style="margin-top:6px"><input type="checkbox" data-full="memo">السورة كاملة</label></div></div><div id="mxBox"></div><button class="btn alt sm" type="button" id="mxAdd">+ إضافة سورة حفظ أخرى</button>
<label>ملاحظة قصيرة (اختياري)<textarea rows="1" class="auto" data-p="memo.note"></textarea></label></div>

<div class="card" data-sec="rev"><h3>المراجعة</h3><p class="hint">اكتب هنا اللي راجعه الطالب النهارده: من أي سورة لأي سورة.</p><div class="row"><label>من سورة<select data-p="rev.from" data-num>${surahOpts()}</select></label><label>إلى سورة<select data-p="rev.to" data-num>${surahOpts()}</select></label></div>
<p class="hint" style="margin-top:6px">مراجعة إضافية (اختياري): لو راجع سورة أو مدى تاني غير الأول، اكتبه هنا. مش بيأثر على تقدّم دورة المراجعة.</p>
<div class="row"><label>من سورة<select data-p="rev.from2" data-num>${surahOpts()}</select></label><label>إلى سورة (اختياري)<select data-p="rev.to2" data-num>${surahOpts()}</select></label></div><label>ملاحظة قصيرة (اختياري)<textarea rows="1" class="auto" data-p="rev.note"></textarea></label></div>

<div class="card" data-sec="reading"><h3>القراءة</h3><p class="hint">اكتب هنا اللي قرأه الطالب النهارده في كتاب القراءة أو المصحف: الصفحة أو السورة.</p><label>إيه اللي قريناه (صفحة/سورة/كتاب)<textarea rows="1" class="auto" data-p="reading.text" placeholder="مثال: Iqraa’ book 6, page 15"></textarea></label>
<div id="riBox"></div><button class="btn alt sm" type="button" id="riAdd">+ إضافة قراءة أخرى (سورة أو قراءة عادية)</button>
<label>القاعدة اللي اتدرّبنا عليها (اختياري)<textarea data-p="reading.rule"></textarea></label>
<label>صور الصفحات (لحد 4 صور، بتتمسح تلقائيًا بعد 3 شهور من تاريخ التقرير)<input type="file" accept="image/*" id="photoIn" multiple></label><div id="photoGrid" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px"></div></div>

<div class="card" data-sec="tajweed"><h3>تجويد</h3><p class="hint">اكتب هنا القاعدة اللي اتشرحت النهارده وملخصها.</p><label>اسم القاعدة<textarea rows="1" class="auto" data-p="tajweed.name" placeholder="مثال: Izhar Halqi"></textarea></label>
<label>ملخص في سطرين أو تلاتة (بلغة التقرير)<textarea data-p="tajweed.summary"></textarea></label>
<div class="row"><label>الحروف (اختياري)<input data-p="tajweed.letters" placeholder="ء ه ع ح غ خ"></label><label>أمثلة (اختياري)<input data-p="tajweed.examples" placeholder="مَنْ آمَنَ · مِنْ هَادٍ"></label></div>
<label class="chk"><input type="checkbox" data-pc="tajweed.pdf">اكتب إن الشرح الكامل في ملف الـPDF المرفق</label></div>

<div class="card" data-sec="islamic"><h3>دراسات إسلامية</h3><p class="hint">اكتب هنا الكتاب والموضوع اللي اتشرح النهارده.</p><div class="row"><label>الكتاب / المادة<textarea rows="1" class="auto" data-p="islamic.book" placeholder="I Love Islam book 1"></textarea></label><label>الموضوع<textarea rows="1" class="auto" data-p="islamic.title"></textarea></label></div><label>اللي اتشرح (بلغة التقرير)<textarea data-p="islamic.text"></textarea></label></div>

<div class="card"><h3>التقييمات</h3>${rrow('reading','القراءة')}${rrow('tajweed','التجويد')}${rrow('memo','الحفظ')}${rrow('rev','المراجعة')}${rrow('focus','التركيز والأدب')}<p style="font-size:13px;color:var(--soft);margin:6px 0 0">اللي تقييمه "بدون" مش هيظهر في التقرير.</p></div>

<div class="card"><h3>الملاحظات (سطر لكل نقطة، بلغة التقرير)</h3><label>ما أحسن فيه<textarea data-p="well"></textarea></label><label>ما يحتاج إلى العمل عليه<textarea data-p="work"></textarea></label></div>

<div class="card"><h3>الواجب</h3><p class="hint">اللي الطالب هيذاكره قبل الحصة الجاية. بيتملي تلقائي من الحفظ والمراجعة، وتقدر تعدّله.</p>
<div class="row"><label>حفظ: السورة<select data-p="hw.memoSurah" data-num data-touch="memo">${surahOpts()}</select></label><div><label>حتى آية<input type="number" min="1" data-p="hw.memoAyah" data-num data-touch="memo"></label><label class="chk" style="margin-top:6px"><input type="checkbox" data-full="hw">السورة كاملة</label></div></div>
<div id="hmBox"></div><button class="btn alt sm" type="button" id="hmAdd">+ إضافة سورة حفظ أخرى</button>
<label>ملاحظة على الحفظ (اختياري)<textarea rows="1" class="auto" data-p="hw.memoNote"></textarea></label>
<div class="row"><label>مراجعة: من سورة<select data-p="hw.revSurah" data-num data-touch="rev">${surahOpts()}</select></label><label>إلى سورة (اختياري)<select data-p="hw.revTo" data-num>${surahOpts()}</select></label></div>
<div id="rxBox"></div><button class="btn alt sm" type="button" id="rxAdd">+ إضافة مدى آخر</button>
<label>ملاحظة على المراجعة (اختياري)<textarea rows="1" class="auto" data-p="hw.revNote"></textarea></label>
<div class="row"><label>قراءة<textarea rows="1" class="auto" data-p="hw.reading"></textarea></label><label>تجويد<textarea rows="1" class="auto" data-p="hw.tajweed"></textarea></label></div>
<label>دراسات إسلامية<textarea rows="1" class="auto" data-p="hw.islamic"></textarea></label>
<div class="row"><label>الشيخ للاستماع<select data-p="sheikh"><option value="husary">الحصري</option><option value="mishary">مشاري العفاسي</option><option value="none">بدون صفحة استماع</option></select></label>
<label class="chk" style="margin-top:22px"><input type="checkbox" data-pc="hw.tip">نصيحة الاستماع قبل الحفظ</label></div></div>

<div class="card"><h3>صفحة التقدّم (بتتملي لوحدها، وتقدر تعدّلها)</h3>
<div class="row"><label>الحفظ: السورة<select data-p="progress.memoSurah" data-num>${surahOpts()}</select></label><label>آية<input type="number" min="1" data-p="progress.memoAyah" data-num></label></div>
<div class="row"><label>المراجعة وصلت لسورة<select data-p="progress.revDone" data-num>${surahOpts()}</select></label><label>رقم الدورة<input type="number" min="1" data-p="progress.revCycle" data-num></label></div>
<label>القراءة (وصلنا فين)<textarea rows="1" class="auto" data-p="progress.reading"></textarea></label>
<div class="row"><label>التجويد: اللي خلّصناه (سطر لكل قاعدة)<textarea data-p="progress.tajweedDone"></textarea></label><label>التجويد: الحالي<textarea rows="1" class="auto" data-p="progress.tajweedNow"></textarea></label></div>
<label>الدراسات الإسلامية (سطر لكل كتاب، بالشكل: الكتاب | وصلنا فين)<textarea data-p="islamicLines" placeholder="I Love Islam 1 | Lesson 4: Prayer"></textarea></label></div>

<div id="chg"></div>
<div class="sticky"><button class="btn" data-act="saveRep">حفظ</button><button class="btn gold" data-act="savePdf">حفظ وتحميل PDF</button><button class="btn alt" data-act="dupLang">نسخة بلغة تانية</button></div>
<h2>معاينة التقرير</h2><div class="pv" id="pv"></div>`, '#/student/'+st.id);

  // fill inputs
  R.islamicLines = (R.progress.islamic||[]).map(b=>`${b.title} | ${b.where||''}`).join('\n');
  $$('[data-p]').forEach(el => { const v = getPath(R, el.dataset.p); el.value = v==null ? '' : v; });
  $$('[data-pc]').forEach(el => { el.checked = getPath(R, el.dataset.pc) !== false && !!getPath(R, el.dataset.pc); });
  $$('[data-did]').forEach(el => { el.checked = !!R.did[el.dataset.did]; });
  const showSecs = () => { $$('[data-sec]').forEach(c => c.classList.toggle('hide', !R.did[c.dataset.sec])); };
  const paintRates = () => $$('[data-rate]').forEach(b => $$('button',b).forEach(x => x.classList.toggle('on', Number(x.dataset.n)===(R.ratings[b.dataset.rate]||0) && Number(x.dataset.n)>0)));
  R.reading = R.reading || {}; R.reading.photos = R.reading.photos || (R.reading.photo ? [R.reading.photo] : []);
  const setPhotos = arr => { R.reading.photos = arr; R.reading.photo = arr[0] || ''; };
  const paintPhoto = () => { $('#photoGrid').innerHTML = R.reading.photos.map((u,i)=>`<div style="position:relative"><img src="${u}" alt="" class="photo-prev" style="margin:0"><button type="button" data-phdel="${i}" style="position:absolute;top:2px;inset-inline-end:2px;border:0;border-radius:50%;width:24px;height:24px;background:#b3261e;color:#fff;cursor:pointer">×</button></div>`).join(''); };
  R.hw = R.hw || {}; R.hw.revExtra = R.hw.revExtra || []; R.hw.memoExtra = R.hw.memoExtra || [];
  R.memo = R.memo || {}; R.memo.extra = R.memo.extra || []; R.reading = R.reading || {}; R.reading.items = R.reading.items || [];
  const memoRows = (arr, k) => arr.map((x,i)=>`<div class="row" style="align-items:end"><label>حفظ: السورة<select data-${k}="${i}.surah" data-num>${surahOpts(x.surah)}</select></label><div><label>حتى آية<input type="number" min="1" data-${k}="${i}.ayah" data-num value="${esc(x.ayah||'')}"></label><label class="chk" style="margin-top:6px"><input type="checkbox" data-full="${k}:${i}">السورة كاملة</label></div><button class="btn red sm" type="button" data-${k}del="${i}">حذف</button></div>`).join('');
  const fullEntry = key => { const [k,i] = key.split(':');
    if(k==='memo') return { o:R.memo, sk:'surah', ak:'ayah', inp:'[data-p="memo.ayah"]' };
    if(k==='hw') return { o:R.hw, sk:'memoSurah', ak:'memoAyah', inp:'[data-p="hw.memoAyah"]' };
    if(k==='mx') return { o:R.memo.extra[i], sk:'surah', ak:'ayah', inp:`[data-mx="${i}.ayah"]` };
    if(k==='hm') return { o:R.hw.memoExtra[i], sk:'surah', ak:'ayah', inp:`[data-hm="${i}.ayah"]` };
  };
  const paintFull = () => $$('[data-full]').forEach(cb => { const e = fullEntry(cb.dataset.full); cb.checked = !!(e && e.o && e.o[e.sk] && e.o[e.ak] !== '' && e.o[e.ak] != null && Number(e.o[e.ak]) >= totAy(e.o[e.sk])); });
  const paintMx = () => { $('#mxBox').innerHTML = memoRows(R.memo.extra,'mx'); paintFull(); };
  const paintHm = () => { $('#hmBox').innerHTML = memoRows(R.hw.memoExtra,'hm'); paintFull(); };
  const paintRi = () => { $('#riBox').innerHTML = R.reading.items.map((x,i)=>`<div class="row" style="align-items:end"><label>النوع<select data-ri="${i}.type"><option value="text" ${x.type!=='surah'?'selected':''}>قراءة عادية (كتيب/صفحة)</option><option value="surah" ${x.type==='surah'?'selected':''}>سورة من القرآن</option></select></label>${x.type==='surah' ? `<label>السورة<select data-ri="${i}.surah" data-num>${surahOpts(x.surah)}</select></label><label>الآيات (اختياري)<input data-ri="${i}.ayahs" placeholder="مثال: 1-10" value="${esc(x.ayahs||'')}"></label>` : `<label>إيه اللي قريناه<textarea rows="1" class="auto" data-ri="${i}.text" placeholder="مثال: Iqraa’ book 6, page 15">${esc(x.text||'')}</textarea></label>`}<button class="btn red sm" type="button" data-ridel="${i}">حذف</button></div>`).join(''); };
  const paintRx = () => { $('#rxBox').innerHTML = R.hw.revExtra.map((x,i)=>`<div class="row" style="align-items:end"><label>مراجعة: من سورة<select data-rx="${i}.from" data-num>${surahOpts(x.from)}</select></label><label>إلى سورة (اختياري)<select data-rx="${i}.to" data-num>${surahOpts(x.to)}</select></label><button class="btn red sm" type="button" data-rxdel="${i}">حذف</button></div>`).join(''); };
  showSecs(); paintRates(); paintPhoto(); paintRx(); paintMx(); paintHm(); paintRi(); paintFull(); refresh();
  editorPaint = paintFull; setTimeout(fitAll, 0);

  const root = app;
  root.oninput = root.onchange = async ev => {
    const el = ev.target;
    if(el.dataset.full){ const e = fullEntry(el.dataset.full); if(!e || !e.o) return;
      if(el.checked){ if(!e.o[e.sk]){ toast('اختار السورة الأول'); el.checked = false; return; } e.o[e.ak] = totAy(e.o[e.sk]); } else { e.o[e.ak] = ''; }
      const ai = $(e.inp); if(ai) ai.value = e.o[e.ak];
      if(el.dataset.full==='hw') touched.memo = true; else sync();
      refresh(); return; }
    if(el.id==='photoIn' && el.files.length){
      const arr = [...R.reading.photos]; let skipped = 0;
      for(const f of el.files){ if(arr.length >= 4){ skipped++; continue; } arr.push(await fileToDataURL(f, 900, 'image/jpeg', .66)); }
      el.value = ''; setPhotos(arr); paintPhoto(); sync(); refresh(); if(skipped) toast('الحد الأقصى 4 صور'); return; }
    for(const [k,get] of [['mx',()=>R.memo.extra],['hm',()=>R.hw.memoExtra],['ri',()=>R.reading.items]]){
      if(el.dataset[k]!==undefined){ const [i,f] = el.dataset[k].split('.'); const row = get()[i]; row[f] = el.hasAttribute('data-num') ? (el.value===''?'':Number(el.value)) : el.value;
        if(k==='ri' && f==='type'){ paintRi(); } if(k==='mx'||k==='ri') sync(); refresh(); return; }
    }
    if(el.dataset.rx){ const [i,k] = el.dataset.rx.split('.'); R.hw.revExtra[i][k] = el.value==='' ? '' : Number(el.value); refresh(); return; }
    if(el.dataset.did){ R.did[el.dataset.did] = el.checked; showSecs(); sync(); refresh(); return; }
    if(el.dataset.pc){ setPath(R, el.dataset.pc, el.checked); refresh(); return; }
    if(el.dataset.p){
      let v = el.value; if(el.hasAttribute('data-num')) v = v==='' ? '' : Number(v);
      if(el.dataset.touch) touched[el.dataset.touch] = true;
      if(el.dataset.p==='islamicLines'){ R.islamicLines = v; R.progress.islamic = String(v).split('\n').map(x=>x.trim()).filter(Boolean).map(x=>{ const [t,...w]=x.split('|'); const old=(ST.progress.islamic||[]).find(b=>b.title===t.trim()); return { title:t.trim(), where:w.join('|').trim(), date: old && old.where===w.join('|').trim() ? old.date : R.date }; }); refresh(); return; }
      setPath(R, el.dataset.p, v);
      if(/^(memo|rev|reading|tajweed|islamic|date)/.test(el.dataset.p)) sync();
      refresh();
    }
  };
  root.onclick = ev => {
    const b = ev.target.closest('[data-rate] button'); if(b){ R.ratings[b.parentElement.dataset.rate] = Number(b.dataset.n); paintRates(); refresh(); return; }
    const tg = ev.target;
    if(tg.id==='mxAdd'){ R.memo.extra.push({surah:'',ayah:''}); paintMx(); refresh(); return; }
    if(tg.id==='hmAdd'){ R.hw.memoExtra.push({surah:'',ayah:''}); paintHm(); refresh(); return; }
    if(tg.id==='riAdd'){ R.reading.items.push({type:'text',text:''}); paintRi(); refresh(); return; }
    for(const [k,get,paint] of [['mx',()=>R.memo.extra,paintMx],['hm',()=>R.hw.memoExtra,paintHm],['ri',()=>R.reading.items,paintRi]]){
      if(tg.dataset[k+'del']!==undefined){ get().splice(Number(tg.dataset[k+'del']),1); paint(); if(k!=='hm') sync(); refresh(); return; }
    }
    if(ev.target.id==='rxAdd'){ R.hw.revExtra.push({from:'',to:''}); paintRx(); refresh(); return; }
    if(ev.target.dataset.rxdel!==undefined){ R.hw.revExtra.splice(Number(ev.target.dataset.rxdel),1); paintRx(); refresh(); return; }
    if(ev.target.dataset.phdel!==undefined){ const arr = [...R.reading.photos]; arr.splice(Number(ev.target.dataset.phdel),1); setPhotos(arr); paintPhoto(); refresh(); return; }
  };
}

// today's inputs → progress + default homework
function sync(){
  const P = R.progress, D = R.did;
  const mAll = [{surah:R.memo?.surah, ayah:R.memo?.ayah}, ...(R.memo?.extra||[])].filter(x=>x && x.surah); const mLast = mAll.at(-1);
  if(D.memo && mLast){ P.memoSurah = mLast.surah; P.memoAyah = mLast.ayah||''; P.memoDate = R.date; if(!touched.memo){ const nm = nextMemo(mLast.surah, mLast.ayah); R.hw.memoSurah = nm.surah; R.hw.memoAyah = nm.ayah; } }
  if(D.rev && R.rev?.from){ const to = Math.min(R.rev.from, R.rev.to || R.rev.from); P.revDone = to; P.revDate = R.date; if(!touched.rev) R.hw.revSurah = nextRev(to, P.memoSurah); }
  if(D.reading){ const lastTxt = (R.reading?.items||[]).filter(x=>x && x.type!=='surah' && x.text).at(-1); if(lastTxt){ P.reading = lastTxt.text; P.readingDate = R.date; } else if(R.reading?.text){ P.reading = R.reading.text; P.readingDate = R.date; } if(R.reading?.photo){ P.readingPhoto = R.reading.photo; P.readingDate = R.date; } }
  if(D.tajweed && R.tajweed?.name){ P.tajweedNow = R.tajweed.name; P.tajweedDate = R.date; }
  if(D.islamic && R.islamic?.title){ const arr = P.islamic = P.islamic||[]; const key = R.islamic.book || R.islamic.title; const e = arr.find(b=>b.title===key); const where = R.islamic.title; if(e){ e.where=where; e.date=R.date; } else arr.push({ title:key, where, date:R.date }); R.islamicLines = arr.map(b=>`${b.title} | ${b.where||''}`).join('\n'); }
  // reflect into form
  $$('[data-p^="progress."],[data-p^="hw."],[data-p="islamicLines"]').forEach(el => { const v=getPath(R, el.dataset.p); if(document.activeElement!==el) el.value = v==null?'':v; });
}

let rt; function refresh(){ clearTimeout(rt); rt = setTimeout(()=>{ renderPreview(); renderMeta(); }, 120); }
function renderMeta(){
  const prev = S.reports.filter(x=>x.studentId===ST.id && x.id!==R.id && (x.date||'')<=(R.date||'9999')).sort(sortDesc)[0];
  const miss = missing(R, ST);
  $('#warn').innerHTML = miss.length ? `<div class="box warn"><b>ناقص:</b><ul>${miss.map(x=>`<li>${x}</li>`).join('')}</ul></div>` : '';
  $('#chg').innerHTML = `<div class="box info"><b>إيه اللي اتغيّر عن التقرير السابق:</b><ul>${changes(R, prev, ST).map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`;
}
function renderPreview(){
  const ac = academyById(R.academyId);
  const pages = derive(R, ST, ac, S.settings);
  const pv = $('#pv'); if(!pv) return;
  pv.innerHTML = pages.map(([id,html]) => `<div class="pvwrap">${html}</div>`).join('');
  scalePreview();
}
function scalePreview(){ $$('.pvwrap').forEach(w => { const s = w.clientWidth/1920; const pg = $('.page', w); if(pg) pg.style.transform = `scale(${s})`; }); }
window.addEventListener('resize', scalePreview);

// ---------- save / pdf ----------
// لو الزرار اتداس مرتين بسرعة (أو حفظ ثم حفظ وPDF) قبل ما الحفظ الأول يخلص، كان بيتعمل تقريرين مكررين
let saving = false;
async function saveReport(){
  if(saving){ toast('لحظة، بيتحفظ…'); return null; }
  saving = true;
  try { return await doSaveReport(); } finally { saving = false; }
}
async function doSaveReport(){
  const st = ST;
  const o = JSON.parse(JSON.stringify(R)); delete o.islamicLines;
  if(o.hw){ o.hw.revExtra = (o.hw.revExtra||[]).filter(x=>x && x.from); o.hw.memoExtra = (o.hw.memoExtra||[]).filter(x=>x && x.surah); }
  if(o.memo) o.memo.extra = (o.memo.extra||[]).filter(x=>x && x.surah);
  const progForStudent = JSON.parse(JSON.stringify(o.progress||{}));
  if(o.reading){ o.reading.photos = (o.reading.photos||[]).filter(Boolean); delete o.reading.photo; if(o.reading.photos.length && o.progress) delete o.progress.readingPhoto; }
  if(JSON.stringify(o).length > 950000){ toast('حجم الصور كبير على التقرير ده، شيل صورة أو اتنين وحاول تاني'); return null; }
  if(o.reading) o.reading.items = (o.reading.items||[]).filter(x=>x && (x.type==='surah' ? x.surah : x.text));
  if(!o.date) { toast('اكتب التاريخ'); return null; }
  const saved = await store.put('reports', o); R.id = saved.id;
  // update the student's current state from this report if it is their latest
  const later = S.reports.some(x=>x.studentId===st.id && x.id!==saved.id && (x.date||'')>o.date);
  if(!later){ const s2 = { ...st, progress: progForStudent, level:Number(o.level), sheikh:o.sheikh }; await store.put('students', s2); }
  await loadAll(); ST = studentById(st.id);
  return saved;
}
// لو التقرير المحذوف كان آخر تقرير للطالب، "آخر حالة" بتاعته كانت بتفضل من التقرير المحذوف،
// والتقرير الجديد كان بيبدأ منها. دلوقتي بترجع لحالة التقرير اللي قبله.
async function deleteReport(id){
  const r = S.reports.find(x=>x.id===id);
  await store.del('reports', id);
  const st = r && studentById(r.studentId);
  if(st){
    const rest = S.reports.filter(x=>x.studentId===st.id && x.id!==id).sort(sortDesc);
    const prev = rest[0];
    // لو مفيش تقارير تانية، نسيب حالة الطالب زي ما هي (ممكن تكون جاية من ملف استيراد)
    if(prev && sortDesc(r, prev) <= 0){
      const progress = JSON.parse(JSON.stringify(prev.progress || {}));
      const ph = (prev.reading?.photos||[]).filter(Boolean)[0] || prev.reading?.photo;
      if(ph && !progress.readingPhoto) progress.readingPhoto = ph;
      await store.put('students', { ...st, progress, level:Number(prev.level)||st.level, sheikh:prev.sheikh||st.sheikh });
    }
  }
  await loadAll();
}
function printPages(report, student){
  const ac = academyById(report.academyId);
  const pages = derive(report, student, ac, S.settings);
  $('#printRoot').innerHTML = pages.map(p=>p[1]).join('');
  const old = document.title;
  document.title = `${student.name} - ${ac.short||ac.name} - ${fileDate(report.date)}${report.lang==='ar'&&student.lang==='both'?' (AR)':report.lang==='en'&&student.lang==='both'?' (EN)':''}`;
  const done = () => { document.title = old; window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done);
  setTimeout(()=>window.print(), 400);
}

// ---------- images ----------
function fileToDataURL(file, maxW, type='image/jpeg', q=.8){
  return new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onload = () => { const img = new Image(); img.onload = () => {
      const k = Math.min(1, maxW/img.width), c = document.createElement('canvas'); c.width = Math.round(img.width*k); c.height = Math.round(img.height*k);
      const x = c.getContext('2d'); if(type==='image/jpeg'){ x.fillStyle='#fff'; x.fillRect(0,0,c.width,c.height); } x.drawImage(img,0,0,c.width,c.height); res(c.toDataURL(type,q)); };
      img.onerror = rej; img.src = fr.result; };
    fr.onerror = rej; fr.readAsDataURL(file);
  });
}

// ---------- global actions ----------
// شكل الزرار وهو شغال: بيتقفل ويكتب "بيتحفظ…"، وبعد الحفظ يكتب "✓ اتحفظ" ثانية ونص
const BUSY = { saveRep:'بيتحفظ…', savePdf:'بيتحفظ…', saveSettings:'بيتحفظ…', dupLang:'بيتعمل…', pdf:'بيتجهز…', login:'لحظة…' };
const DONE = { saveRep:'✓ اتحفظ', savePdf:'✓ اتحفظ', saveSettings:'✓ اتحفظ' };
const sleep = ms => new Promise(r => setTimeout(r, ms));
document.addEventListener('click', async ev => {
  const b = ev.target.closest('[data-act]'); if(!b) return;
  const act = b.dataset.act;
  if(!BUSY[act] || b.tagName !== 'BUTTON') return runAction(b);
  if(b.classList.contains('busy')) return;
  const label = b.innerHTML, t0 = Date.now();
  b.classList.add('busy'); b.textContent = BUSY[act];
  const ok = await runAction(b);
  await sleep(Math.max(0, 500 - (Date.now() - t0))); // عشان التغيير يبان حتى لو الحفظ كان سريع
  b.classList.remove('busy');
  if(ok && DONE[act]){ b.classList.add('done'); b.textContent = DONE[act]; await sleep(1500); b.classList.remove('done'); }
  b.innerHTML = label;
});
async function runAction(b){
  const act = b.dataset.act, id = b.dataset.id;
  try {
    if(act==='login') await store.signIn();
    else if(act==='out'){ await store.signOut(); }
    else if(act==='addStudent') studentForm(null, b.dataset.ac);
    else if(act==='editStudent') studentForm(studentById(id));
    else if(act==='editAcademy') academyForm(academyById(id));
    else if(act==='saveSettings'){ await store.saveSettings({ teacherEn:$('#se_en').value.trim(), teacherAr:$('#se_ar').value.trim() }); await loadAll(); toast('اتحفظ'); }
    else if(act==='backup'){ const blob = new Blob([JSON.stringify({ students:S.students, reports:S.reports, academies:S.academies.filter(a=>!a.builtin), settings:S.settings })], {type:'application/json'}); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `reports-backup-${today()}.json`; a.click(); }
    else if(act==='saveRep'){ const s = await saveReport(); if(s){ toast('اتحفظ في السجل'); history.replaceState(null,'','#/report/'+s.id); } return !!s; }
    else if(act==='savePdf'){ const s = await saveReport(); if(s){ history.replaceState(null,'','#/report/'+s.id); toast('اتحفظ في السجل، وبيتجهز الـPDF…'); printPages(R, ST); } return !!s; }
    else if(act==='dupLang'){ const c = JSON.parse(JSON.stringify(R)); c.id=''; c.lang = R.lang==='ar'?'en':'ar'; delete c.islamicLines; editor(c, ST); toast('اتعملت نسخة بلغة '+(c.lang==='ar'?'العربي':'الإنجليزي')+'. اكتب النصوص الحرة بلغتها.'); }
    else if(act==='pdf'){ const r = S.reports.find(x=>x.id===id); printPages(r, studentById(r.studentId)); }
    else if(act==='day'){ const st = studentById(id), d = Number(b.dataset.day), days = daysOf(st); await patchStudent(st, { days: days.includes(d) ? days.filter(x=>x!==d) : [...days, d] }, schedulePage); }
    else if(act==='skip' || act==='unskip'){ const st = studentById(id), date = b.dataset.date, rest = (st.skips||[]).filter(x=>x!==date); await patchStudent(st, { skips: act==='skip' ? [...rest, date].slice(-100) : rest }, todayPage); }
    else if(act==='delrep'){ if(confirm('حذف التقرير ده من السجل؟')){ await deleteReport(id); route(); } }
    return true;
  } catch(e){ console.error(e); toast('حصلت مشكلة: '+(e.message||e)); return false; }
}

// ---------- استيراد ----------
// الملف ممكن يكون جاي من حد تاني، فبنتأكد إن الـ IDs والصور والألوان سليمة قبل ما تتحط في الصفحة
// (القيم دي بتتحط في HTML من غير esc، فملف متلاعب فيه كان ممكن يشغّل كود جوه الموقع).
const okId = x => typeof x === 'string' && /^[A-Za-z0-9_-]{1,80}$/.test(x);
const okImg = x => typeof x === 'string' && /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(x);
const okColor = x => typeof x === 'string' && /^#[0-9A-Fa-f]{6}$/.test(x);
function cleanImported(kind, o){
  if(!o || typeof o !== 'object' || !okId(o.id)) return null;
  o = JSON.parse(JSON.stringify(o));
  if(kind==='academies'){
    if(o.builtin || BUILTIN_ACADEMIES.some(a=>a.id===o.id)) return null;
    o.theme = 'custom'; if(!okColor(o.color)) o.color = '#2F5D50'; if(o.logo && !okImg(o.logo)) delete o.logo;
  }
  if(kind==='students' || kind==='reports'){
    if(o.academyId != null && !okId(o.academyId)) return null;
    const lv = Number(o.level); o.level = lv>=1 && lv<=LEVELS.length ? lv : 1;
    if(o.progress && o.progress.readingPhoto && !okImg(o.progress.readingPhoto)) o.progress.readingPhoto = '';
  }
  if(kind==='reports'){
    if(!okId(o.studentId)) return null;
    if(o.reading){ o.reading.photos = (o.reading.photos||[]).filter(okImg); if(o.reading.photo && !okImg(o.reading.photo)) o.reading.photo = ''; }
  }
  return o;
}
document.addEventListener('change', async ev => {
  if(ev.target.id!=='impIn' || !ev.target.files[0]) return;
  const inp = ev.target;
  try{ const j = JSON.parse(await inp.files[0].text()); let n=0, skipped=0;
    // الأكاديميات والإعدادات كانت بتتحفظ في النسخة الاحتياطية ومبتترجعش، فطلاب الأكاديميات الخاصة كانوا بيضيعوا
    for(const [kind, arr] of [['academies', j.academies], ['students', j.students], ['reports', j.reports]]){
      for(const raw of (Array.isArray(arr) ? arr : [])){
        const o = cleanImported(kind, raw); if(!o){ skipped++; continue; }
        await store.put(kind, o); if(kind==='students') n++;
      }
    }
    if(j.settings && typeof j.settings === 'object'){
      const s = { ...S.settings };
      if(typeof j.settings.teacherEn === 'string') s.teacherEn = j.settings.teacherEn;
      if(typeof j.settings.teacherAr === 'string') s.teacherAr = j.settings.teacherAr;
      await store.saveSettings(s);
    }
    await loadAll(); toast('تم استيراد '+n+' طالب'+(skipped?` (واتجاهل ${skipped} عنصر مش سليم)`:'')); route();
  }catch(e){ console.error(e); toast('الملف غير صالح'); }
  finally { inp.value = ''; }
});
// ---------- خانات النص بتكبر وانت بتكتب ----------
const fitTA = el => { el.style.height = 'auto'; el.style.height = (el.scrollHeight + 2) + 'px'; };
const fitAll = () => document.querySelectorAll('textarea.auto').forEach(el => { if(el.clientHeight < 20 || el.scrollHeight > el.clientHeight + 2) fitTA(el); });
document.addEventListener('input', e => { if(e.target.matches && e.target.matches('textarea.auto')) fitTA(e.target); });
new MutationObserver(() => requestAnimationFrame(fitAll)).observe(document.body, { childList:true, subtree:true });
window.addEventListener('resize', fitAll);
setInterval(fitAll, 1500);
// ---------- بحث بالكتابة في خانات السور ----------
(function surahSearch(){
  const norm2 = x => String(x||'').toLowerCase().replace(/[ً-ْـ]/g,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/[ىئ]/g,'ي').replace(/ؤ/g,'و').replace(/[\s\-_'’]/g,'');
  let dl = null;
  const ensureList = () => {
    if(dl) return dl;
    dl = document.createElement('datalist'); dl.id = 'surahList';
    dl.innerHTML = SURAHS.map((x,i)=>`<option value="${esc(`${i+1} · ${x[0]} — ${x[1]}`)}"></option>`).join('');
    document.body.appendChild(dl); return dl;
  };
  const vdesc = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
  const enhance = sel => {
    sel.dataset.enh = '1'; ensureList();
    const txt = document.createElement('input');
    txt.type = 'text'; txt.className = 'sp'; txt.setAttribute('list','surahList'); txt.autocomplete = 'off';
    txt.placeholder = 'اكتب اسم السورة (عربي أو English) أو رقمها';
    const show = () => { const o = sel.selectedOptions[0]; txt.value = (o && o.value) ? o.text : ''; };
    sel.parentNode.insertBefore(txt, sel); sel.style.display = 'none';
    Object.defineProperty(sel, 'value', { get(){ return vdesc.get.call(sel); }, set(v){ vdesc.set.call(sel, v); show(); }, configurable:true });
    sel.addEventListener('change', show);
    const pick = () => {
      const q = txt.value.trim();
      let hit = null;
      if(!q) hit = sel.options[0];
      else {
        hit = [...sel.options].find(o => o.text === q);
        if(!hit && /^\d{1,3}$/.test(q)) hit = [...sel.options].find(o => o.value === String(Number(q)));
        if(!hit){ const nq = norm2(q); const m = [...sel.options].filter(o => o.value && norm2(o.text).includes(nq)); if(m.length===1) hit = m[0]; }
      }
      if(hit){ if(vdesc.get.call(sel) !== hit.value){ vdesc.set.call(sel, hit.value); sel.dispatchEvent(new Event('change',{bubbles:true})); } }
      show();
    };
    txt.addEventListener('change', pick);
    txt.addEventListener('focus', () => txt.select());
    show();
  };
  const scan = () => document.querySelectorAll('select:not([data-enh])').forEach(sel => { if(sel.options.length===115 && sel.options[0].value==='') enhance(sel); });
  new MutationObserver(scan).observe(document.body, { childList:true, subtree:true });
  scan();
})();
// ---------- حذف الصور القديمة (أكتر من 3 شهور) ----------
const PHOTO_DAYS = 90;
async function purgeOldPhotos(){
  const cut = new Date(Date.now() - PHOTO_DAYS*864e5).toISOString().slice(0,10);
  let n = 0;
  for(const r of S.reports){ if(r.date && r.date < cut && (r.reading?.photo || (r.reading?.photos||[]).length)){ const o = JSON.parse(JSON.stringify(r)); o.reading.photo = ''; o.reading.photos = []; await store.put('reports', o); n++; } }
  for(const st of S.students){ if(st.progress?.readingPhoto && st.progress.readingDate && st.progress.readingDate < cut){ const o = JSON.parse(JSON.stringify(st)); o.progress.readingPhoto = ''; await store.put('students', o); n++; } }
  if(n){ await loadAll(); toast('اتمسحت '+n+' صورة أقدم من 3 شهور'); }
}
// ---------- boot ----------
store.init(async u => {
  S.user = u;
  if(u){ try{ await loadAll(); }catch(e){ console.error(e); toast('تعذّر تحميل البيانات: '+e.message); } }
  route();
  if(u){ try{ await purgeOldPhotos(); }catch(e){ console.error(e); } }
}).catch(e => { app.innerHTML = `<div class="wrap"><div class="box warn">تعذّر تشغيل Firebase: ${esc(e.message)}</div></div>`; });
