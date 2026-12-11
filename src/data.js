// بيانات تجريبية (seed) — كلها محلية داخل المتصفح
export const ME = { id: 'u0', name: 'أحمد صابر', role: 'مدير التطبيق', handle: '@ahmed' }

export const GRADS = [
  'linear-gradient(140deg,#5b8def,#2f5fd0)',
  'linear-gradient(140deg,#7c5cf0,#4b2fbf)',
  'linear-gradient(140deg,#16b8ab,#0e8f85)',
  'linear-gradient(140deg,#f0a35e,#d4703a)',
  'linear-gradient(140deg,#e86a8a,#b8405f)',
  'linear-gradient(140deg,#4fa3e3,#2b6ea8)',
  'linear-gradient(140deg,#8e9bb3,#5c6880)',
  'linear-gradient(140deg,#37c2a0,#1c8f77)',
  'linear-gradient(140deg,#b07cf5,#7a44c9)',
  'linear-gradient(140deg,#f2b544,#c8862a)',
  'linear-gradient(140deg,#5fb0d8,#357c9e)',
  'linear-gradient(140deg,#e07a5f,#b4513a)'
]

export const USERS = [
  { id: 'u1', name: 'أحمد العتبي', status: 'active', since: 'منذ 5 دقائق', role: 'مستخدم', joined: '2024/08/12' },
  { id: 'u2', name: 'ريم عبدالله', status: 'active', since: 'منذ 12 دقيقة', role: 'مستخدم', joined: '2024/08/11' },
  { id: 'u3', name: 'خالد محمد', status: 'room', since: 'منذ 28 دقيقة', role: 'مستخدم', joined: '2024/08/10' },
  { id: 'u4', name: 'نورة علي', status: 'active', since: 'منذ 41 دقيقة', role: 'مستخدم', joined: '2024/08/10' },
  { id: 'u5', name: 'فهد السبيعي', status: 'active', since: 'منذ ساعة', role: 'وكالة', joined: '2024/08/09' },
  { id: 'u6', name: 'سارة الحربي', status: 'room', since: 'منذ ساعتين', role: 'مستخدم', joined: '2024/08/08' },
  { id: 'u7', name: 'يوسف إبراهيم', status: 'active', since: 'منذ 3 ساعات', role: 'مستخدم', joined: '2024/08/07' },
  { id: 'u8', name: 'ديمة العلي', status: 'inactive', since: 'أمس', role: 'مستخدم', joined: '2024/08/06' },
  { id: 'u9', name: 'عبدالرحمن ناصر', status: 'active', since: 'أمس', role: 'مشرف', joined: '2024/08/05' },
  { id: 'u10', name: 'لمى الزهراني', status: 'room', since: 'أمس', role: 'مستخدم', joined: '2024/08/04' },
  { id: 'u11', name: 'مازن الشمري', status: 'active', since: 'منذ يومين', role: 'وكالة', joined: '2024/08/03' },
  { id: 'u12', name: 'هيا القحطاني', status: 'active', since: 'منذ يومين', role: 'مستخدم', joined: '2024/08/02' },
  { id: 'u13', name: 'تركي الدوسري', status: 'inactive', since: 'منذ 3 أيام', role: 'مستخدم', joined: '2024/08/01' },
  { id: 'u14', name: 'منى العسيري', status: 'active', since: 'منذ 3 أيام', role: 'مستخدم', joined: '2024/07/30' },
  { id: 'u15', name: 'بدر الغامدي', status: 'active', since: 'منذ 4 أيام', role: 'مشرف', joined: '2024/07/28' },
  { id: 'u16', name: 'شهد المطيري', status: 'room', since: 'منذ 5 أيام', role: 'مستخدم', joined: '2024/07/26' }
]

const P = (names, mics) => names.map((n, i) => ({ name: n, muted: mics ? mics[i] : false }))

export const ROOMS = [
  {
    id: 'r1', title: 'جلسة المساء', subtitle: 'موسيقى ودردشة حرة', category: 'موسيقى',
    listeners: 624, live: true, cover: 0, host: 'أحمد',
    people: P(['أحمد', 'سارة', 'خالد', 'ريم', 'يوسف', 'نورة', 'فهد', 'ديمة'], [false, false, false, true, true, false, true, false]),
    messages: [
      { id: 'm1', who: 'نورة', time: '9:40', text: 'أهلاً بالجميع' },
      { id: 'm2', who: 'أحمد', time: '9:41', text: 'يسعدنا وجودكم في الجلسة' },
      { id: 'm3', who: 'سارة', time: '9:42', text: 'مناقشة جميلة اليوم' }
    ]
  },
  {
    id: 'r2', title: 'حوار الشباب', subtitle: 'نقاشات وتجارب', category: 'دردشة',
    listeners: 485, live: true, cover: 1, host: 'خالد',
    people: P(['خالد', 'مازن', 'هيا', 'بدر', 'لمى'], [false, true, false, false, true]),
    messages: [
      { id: 'm1', who: 'خالد', time: '8:55', text: 'نبدأ بسؤال بسيط: إيه أكتر حاجة اتعلمتوها السنة دي؟' },
      { id: 'm2', who: 'هيا', time: '8:57', text: 'الصبر، بجد' }
    ]
  },
  {
    id: 'r3', title: 'قصص من حياتنا', subtitle: 'تجارب ملهمة', category: 'ثقافة',
    listeners: 312, live: true, cover: 2, host: 'منى',
    people: P(['منى', 'ديمة', 'شهد', 'نورة'], [false, false, true, false]),
    messages: [{ id: 'm1', who: 'منى', time: '9:05', text: 'حكايتنا الليلة عن أول شغلانة لكل واحد فينا' }]
  },
  {
    id: 'r4', title: 'تقنية وذكاء اصطناعي', subtitle: 'مستقبل التقنية', category: 'ثقافة',
    listeners: 278, live: true, cover: 3, host: 'تركي',
    people: P(['تركي', 'عبدالرحمن', 'يوسف', 'مازن', 'سارة'], [false, false, true, false, false]),
    messages: [{ id: 'm1', who: 'عبدالرحمن', time: '9:12', text: 'الـ AI بقى بيكتب كود أحسن من نص الفريق' }]
  },
  {
    id: 'r5', title: 'جلسة كتاب', subtitle: 'مناقشات وفبرات', category: 'ثقافة',
    listeners: 198, live: true, cover: 4, host: 'ريم',
    people: P(['ريم', 'لمى', 'هيا', 'ديمة'], [false, true, false, false]),
    messages: [{ id: 'm1', who: 'ريم', time: '9:18', text: 'الكتاب ده غيّر نظرتي للروتين اليومي' }]
  },
  {
    id: 'r6', title: 'سهرة طرب', subtitle: 'أغاني وطرب أصيل', category: 'موسيقى',
    listeners: 156, live: false, cover: 5, host: 'فهد',
    people: P(['فهد', 'خالد', 'بدر'], [false, false, true]),
    messages: [{ id: 'm1', who: 'فهد', time: '8:30', text: 'نبدأ بأغنية كلاسيكية' }]
  },
  {
    id: 'r7', title: 'ضحك وفرفشة', subtitle: 'نكت ومواقف', category: 'ترفيه',
    listeners: 142, live: true, cover: 6, host: 'يوسف',
    people: P(['يوسف', 'أحمد', 'سارة', 'شهد'], [false, true, false, false]),
    messages: [{ id: 'm1', who: 'يوسف', time: '9:22', text: 'مين عنده موقف محرج يحكيه؟' }]
  },
  {
    id: 'r8', title: 'كورة وتحليل', subtitle: 'مباريات وتحليل', category: 'ترفيه',
    listeners: 96, live: false, cover: 7, host: 'بدر',
    people: P(['بدر', 'تركي', 'مازن'], [false, false, false]),
    messages: [{ id: 'm1', who: 'بدر', time: '7:50', text: 'ماتش النهاردة كان حاجة تانية' }]
  }
]

export const CATEGORIES = ['الكل', 'موسيقى', 'دردشة', 'ثقافة', 'ترفيه']

export const AGENCIES = [
  { id: 'a1', name: 'وكالة صدى', rooms: 14, listeners: 3120, color: '#2f6bff', bg: '#e9f0ff', initial: 'ص' },
  { id: 'a2', name: 'وكالة نغم', rooms: 9, listeners: 2140, color: '#7c5cf0', bg: '#f1ebff', initial: 'ن' },
  { id: 'a3', name: 'وكالة أثير', rooms: 7, listeners: 1480, color: '#10b5a4', bg: '#e4faf6', initial: 'أ' },
  { id: 'a4', name: 'وكالة رجع', rooms: 5, listeners: 860, color: '#c47a06', bg: '#fdf3e2', initial: 'ر' },
  { id: 'a5', name: 'وكالة بيان', rooms: 3, listeners: 420, color: '#e86a8a', bg: '#fdeef2', initial: 'ب' }
]

// سلاسل الرسم البياني (7 / 30 / 90 يوم)
export const SERIES = {
  7: {
    labels: ['السبت', 'الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'],
    a: [8200, 9100, 8400, 9600, 10100, 9800, 11200],
    b: [3100, 3600, 3300, 3900, 4200, 3900, 4600]
  },
  30: {
    labels: ['السبت', 'الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'],
    a: [6200, 8100, 5400, 7200, 9600, 11800, 10400, 8900, 12600],
    b: [4100, 5200, 3400, 3900, 5600, 4800, 6100, 5000, 6600]
  },
  90: {
    labels: ['الشهر 1', 'الشهر 2', 'الشهر 3', 'الشهر 4'],
    a: [18000, 22400, 20100, 28600],
    b: [9800, 12400, 11200, 15600]
  }
}

export const NOTIFS = [
  { id: 'n1', title: '٣ غرف جديدة اتفتحت', sub: 'في قسم الموسيقى · منذ ١٠ دقائق' },
  { id: 'n2', title: 'خالد محمد دخل غرفة «حوار الشباب»', sub: 'منذ ٢٨ دقيقة' },
  { id: 'n3', title: 'تقرير الأسبوع جاهز', sub: 'نمو المستخدمين ١٢٪ · أمس' }
]
