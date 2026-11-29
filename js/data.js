// ===== Quran data: [English, Arabic, ayat] =====
export const SURAHS = [
["Al-Fatihah","الفاتحة",7],["Al-Baqarah","البقرة",286],["Aal-Imran","آل عمران",200],["An-Nisa","النساء",176],["Al-Ma’idah","المائدة",120],["Al-An’am","الأنعام",165],["Al-A’raf","الأعراف",206],["Al-Anfal","الأنفال",75],["At-Tawbah","التوبة",129],["Yunus","يونس",109],
["Hud","هود",123],["Yusuf","يوسف",111],["Ar-Ra’d","الرعد",43],["Ibrahim","إبراهيم",52],["Al-Hijr","الحجر",99],["An-Nahl","النحل",128],["Al-Isra","الإسراء",111],["Al-Kahf","الكهف",110],["Maryam","مريم",98],["Ta-Ha","طه",135],
["Al-Anbiya","الأنبياء",112],["Al-Hajj","الحج",78],["Al-Mu’minun","المؤمنون",118],["An-Nur","النور",64],["Al-Furqan","الفرقان",77],["Ash-Shu’ara","الشعراء",227],["An-Naml","النمل",93],["Al-Qasas","القصص",88],["Al-Ankabut","العنكبوت",69],["Ar-Rum","الروم",60],
["Luqman","لقمان",34],["As-Sajdah","السجدة",30],["Al-Ahzab","الأحزاب",73],["Saba","سبأ",54],["Fatir","فاطر",45],["Ya-Sin","يس",83],["As-Saffat","الصافات",182],["Sad","ص",88],["Az-Zumar","الزمر",75],["Ghafir","غافر",85],
["Fussilat","فصلت",54],["Ash-Shura","الشورى",53],["Az-Zukhruf","الزخرف",89],["Ad-Dukhan","الدخان",59],["Al-Jathiyah","الجاثية",37],["Al-Ahqaf","الأحقاف",35],["Muhammad","محمد",38],["Al-Fath","الفتح",29],["Al-Hujurat","الحجرات",18],["Qaf","ق",45],
["Adh-Dhariyat","الذاريات",60],["At-Tur","الطور",49],["An-Najm","النجم",62],["Al-Qamar","القمر",55],["Ar-Rahman","الرحمن",78],["Al-Waqi’ah","الواقعة",96],["Al-Hadid","الحديد",29],["Al-Mujadila","المجادلة",22],["Al-Hashr","الحشر",24],["Al-Mumtahanah","الممتحنة",13],
["As-Saff","الصف",14],["Al-Jumu’ah","الجمعة",11],["Al-Munafiqun","المنافقون",11],["At-Taghabun","التغابن",18],["At-Talaq","الطلاق",12],["At-Tahrim","التحريم",12],["Al-Mulk","الملك",30],["Al-Qalam","القلم",52],["Al-Haqqah","الحاقة",52],["Al-Ma’arij","المعارج",44],
["Nuh","نوح",28],["Al-Jinn","الجن",28],["Al-Muzzammil","المزمل",20],["Al-Muddaththir","المدثر",56],["Al-Qiyamah","القيامة",40],["Al-Insan","الإنسان",31],["Al-Mursalat","المرسلات",50],["An-Naba","النبأ",40],["An-Nazi’at","النازعات",46],["Abasa","عبس",42],
["At-Takwir","التكوير",29],["Al-Infitar","الانفطار",19],["Al-Mutaffifin","المطففين",36],["Al-Inshiqaq","الانشقاق",25],["Al-Buruj","البروج",22],["At-Tariq","الطارق",17],["Al-A’la","الأعلى",19],["Al-Ghashiyah","الغاشية",26],["Al-Fajr","الفجر",30],["Al-Balad","البلد",20],
["Ash-Shams","الشمس",15],["Al-Layl","الليل",21],["Ad-Duha","الضحى",11],["Ash-Sharh","الشرح",8],["At-Tin","التين",8],["Al-Alaq","العلق",19],["Al-Qadr","القدر",5],["Al-Bayyinah","البينة",8],["Az-Zalzalah","الزلزلة",8],["Al-Adiyat","العاديات",11],
["Al-Qari’ah","القارعة",11],["At-Takathur","التكاثر",8],["Al-Asr","العصر",3],["Al-Humazah","الهمزة",9],["Al-Fil","الفيل",5],["Quraysh","قريش",4],["Al-Ma’un","الماعون",7],["Al-Kawthar","الكوثر",3],["Al-Kafirun","الكافرون",6],["An-Nasr","النصر",3],
["Al-Masad","المسد",5],["Al-Ikhlas","الإخلاص",4],["Al-Falaq","الفلق",5],["An-Nas","الناس",6]
];
export const sname = (n, ar) => { const s = SURAHS[n-1]; if(!s) return ''; return ar ? 'سورة ' + s[1] : 'Surah ' + s[0]; };
export const sshort = (n, ar) => { const s = SURAHS[n-1]; if(!s) return ''; return ar ? s[1] : s[0]; };

export const MONTHS_EN = ['January','February','March','April','May','June','July','August','September','October','November','December'];
export const MONTHS_AR = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
export function fmtDate(iso, ar, short) {
  if(!iso) return '';
  const [y,m,d] = iso.split('-').map(Number);
  if(short) return `${d} ${MONTHS_EN[m-1].slice(0,3)} ${y}`;
  return `${d} ${(ar?MONTHS_AR:MONTHS_EN)[m-1]} ${y}`;
}
export const fileDate = iso => { const [y,m,d] = iso.split('-'); return `${d}-${m}-${y}`; };

export const SHEIKHS = {
  husary: { en:'Sheikh Al-Husary', ar:'الشيخ الحصري', url:'https://www.youtube.com/playlist?list=PLRS01CBgbAXvGzpWZ5annPgSfV36rPs3u', descEn:'Slow, clear recitation to copy ayah by ayah', descAr:'تلاوة بطيئة واضحة، تردّد معها آية آية' },
  mishary: { en:'Sheikh Mishary Alafasy', ar:'الشيخ مشاري العفاسي', url:'https://www.youtube.com/playlist?list=PL2hoGhz2jBSqpWTv6svf4e3HCtPMwqY0g', descEn:'Beautiful, clear recitation to listen to daily', descAr:'تلاوة جميلة واضحة، نستمع إليها يوميًا' }
};

// ===== Levels =====
export const LEVELS = [
 { en:['Letters','Letters and their shapes'], ar:['الحروف','الحروف وأشكالها'] },
 { en:['Joining','Short vowels and joining letters'], ar:['الحركات','الحركات وربط الحروف'] },
 { en:['Words','Long vowels, sukoon, shaddah, tanween'], ar:['الكلمات','المد والسكون والشدة والتنوين'] },
 { en:['Reading','Reads from the Mushaf with help'], ar:['القراءة','يقرأ من المصحف بمساعدة'] },
 { en:['Tajweed','Reads fluently, learning the rules'], ar:['التجويد','قراءة سلسة مع تعلّم الأحكام'] },
 { en:['Mastery','Fluent, accurate recitation'], ar:['الإتقان','تلاوة صحيحة متقنة'] }
];
export const ORD_AR = ['الأول','الثاني','الثالث','الرابع','الخامس','السادس'];

// ===== Academies =====
export const BUILTIN_ACADEMIES = [
 { id:'alhalaqa', name:'AlHalaqa Quran Academy', short:'AlHalaqa', nameAr:'أكاديمية الحلقة للقرآن', lang:'en', theme:'alhalaqa', builtin:true },
 { id:'hafizoon', name:'Hafizoon Academy', short:'Hafizoon', nameAr:'أكاديمية حافظون', lang:'en', theme:'hafizoon', builtin:true },
 { id:'itqan', name:'Itqan Academy', short:'Itqan', nameAr:'أكاديمية إتقان', lang:'ar', theme:'itqan', builtin:true }
];
export const THEMES = {
  alhalaqa: { dark:'#0E4F57', ink:'#0B3A40', soft:'#4A6366', acc:'#D49A3D', accInk:'#8A5F10', accSoft:'#FBF1DC', paper:'#F6F8F5', card:'#FFFFFF', line:'#CFDEDD', gold:'#D49A3D', cream:'#F3ECDD', onDarkSoft:'#B7D3D3', rating:'dots', radius:20, hw:600,
    hEn:"Lora, Georgia, serif", bEn:"Poppins, Arial, sans-serif", logoDark:'assets/alhalaqa-dark.png', logoLight:'assets/alhalaqa-light.png', logoFull:'assets/alhalaqa-full-light.png',
    fonts:'https://fonts.googleapis.com/css2?family=Lora:wght@400;600;700&family=Poppins:wght@400;500;600;700&family=Amiri:wght@400;700&family=Cairo:wght@400;600;700&display=swap',
    slogan:['Every step of the Quran journey, together','كل خطوة في رحلة القرآن، معًا'] },
  hafizoon: { dark:'#E8650A', ink:'#3B2416', soft:'#6E5646', acc:'#E8650A', accInk:'#B84A00', accSoft:'#FDE8D6', paper:'#FFF8F2', card:'#FFFFFF', line:'#F1D6C1', gold:'#FFFFFF', cream:'#FFFFFF', onDarkSoft:'#FFE3CF', rating:'dots', radius:24, hw:700,
    hEn:"Lora, Georgia, serif", bEn:"Nunito, Arial, sans-serif", logoDark:'assets/hafizoon.png', logoLight:'assets/hafizoon.png',
    fonts:'https://fonts.googleapis.com/css2?family=Lora:wght@400;600;700&family=Nunito:wght@400;600;700&family=Amiri:wght@400;700&family=Cairo:wght@400;600;700&display=swap' },
  itqan: { dark:'#28305F', ink:'#28305F', soft:'#5A6185', acc:'#C9A24A', accInk:'#5A6185', accSoft:'#E4E6F4', paper:'#F3F4FA', card:'#FFFFFF', line:'#D9DCEC', gold:'#C9A24A', cream:'#FFFFFF', onDarkSoft:'#B9BEDD', rating:'stars', radius:28, hw:700,
    hEn:"Amiri, serif", bEn:"Cairo, Arial, sans-serif", logoDark:'assets/itqan.png', logoLight:'assets/itqan.png',
    fonts:'https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Cairo:wght@400;600;700&display=swap' }
};
