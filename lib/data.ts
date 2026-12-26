export type LeadSlide = {
  kicker: string;
  title: string;
  titleRed: string;
  dek: string;
  image: string;
  caption: string;
  href: string;
};

export const leadSlides: LeadSlide[] = [
  {
    kicker: "مشروع ضخم يواصل التقدم",
    title: "مترو مصر يقترب من",
    titleRed: "اكتمال المرحلة الجديدة",
    dek: "وزير النقل: نعمل على تعزيز شبكة المترو لخدمة ملايين المواطنين، والمرحلة الجديدة تضيف ١٢ محطة تربط شرق القاهرة بغربها.",
    image: "/img/metro3.jpg",
    caption: "قطار جديد بمحطة جمال عبد الناصر — تصوير: أرشيف مترو مصر",
    href: "/section/masr",
  },
  {
    kicker: "الخط الرابع",
    title: "١٢ محطة جديدة تدخل",
    titleRed: "الخدمة قبل نهاية ٢٠٢٧",
    dek: "خطة زمنية معلنة لربط مطار القاهرة بالشبكة الحالية، مع أسطول من ٣٢ قطارًا يعمل بنظام التشغيل الآلي.",
    image: "/img/train-detail.jpg",
    caption: "الخط الرابع — تصميم المحطات الجديدة",
    href: "/section/masr",
  },
  {
    kicker: "توسعات الشبكة",
    title: "القاهرة والجيزة تنتظران",
    titleRed: "خطين جديدين بحلول ٢٠٢٨",
    dek: "دراسات الجدوى النهائية لخطين بطول ٤٦ كيلومترًا، ضمن خطة الدولة لتوسيع شبكة النقل السريع.",
    image: "/img/tahrir.jpg",
    caption: "محطة التحرير — أكبر محطات الشبكة",
    href: "/section/masr",
  },
];

export const mostRead = [
  { title: "مصر تحقق قفزة في مؤشرات الاقتصاد الكلي", image: "/img/pound.jpg" },
  { title: "الأهلي يواصل انتصاراتها ويقترب من الصدارة", image: "/img/stadium.jpg" },
  { title: "تفاصيل خطة تطوير شبكة الطرق الجديدة", image: "/img/newcapital.jpg" },
  { title: "طقس مستقر في معظم الأنحاء حتى نهاية الأسبوع", image: "/img/nile.jpg" },
  { title: "نجوم الفن يزينون مهرجان القاهرة", image: "/img/opera.jpg" },
];

export const breaking = [
  { time: "١٢:٤٥", title: "مترو مصر يشهد توسعات جديدة في القاهرة والجيزة" },
  { time: "١٢:٣٠", title: "البنك المركزي يعلن استقرار سعر الصرف" },
  { time: "١٢:٢٠", title: "وزير الرياضة يكرم أبطال الألعاب في مختلف الألعاب" },
  { time: "١٢:١٥", title: "القاهرة تستضيف مؤتمرًا دوليًا حول المناخ" },
];

export type IconName = "ball" | "coins" | "chip";

export const sectionCards: {
  section: string;
  icon: IconName;
  title: string;
  image: string;
  href: string;
}[] = [
  {
    section: "رياضة",
    icon: "ball",
    title: "الأهلي يواصل الانتصارات ويقترب من صدارة الدوري",
    image: "/img/stadium.jpg",
    href: "/section/sports",
  },
  {
    section: "اقتصاد",
    icon: "coins",
    title: "مصر تجذب استثمارات جديدة في المنطقة الاقتصادية",
    image: "/img/canal.jpg",
    href: "/section/economy",
  },
  {
    section: "تكنولوجيا",
    icon: "chip",
    title: "أحدث هواتف آيفون مواصفات أقوى وكاميرا أفضل",
    image: "/img/smartphone.jpg",
    href: "/section/tech",
  },
];

export const navItems = [
  { label: "الرئيسية", href: "/", home: true },
  { label: "مصر", href: "/section/masr" },
  { label: "اقتصاد", href: "/section/economy" },
  { label: "رياضة", href: "/section/sports" },
  { label: "تكنولوجيا", href: "/section/tech" },
  { label: "منوعات", href: "/section/misc" },
  { label: "ثقافة وفن", href: "/section/culture" },
  { label: "عالم", href: "/section/world" },
  { label: "محافظات", href: "/section/governorates" },
  { label: "أخبار عاجلة", href: "/section/breaking", alert: true },
];

export const tickerLines = [
  "مترو مصر: ١٢ محطة جديدة على الخط الرابع تدخل الخدمة قبل نهاية ٢٠٢٧",
  "البنك المركزي: استقرار سعر الصرف وتراجع التضخم للشهر الثالث",
  "الأهلي يفوز على الزمالك في قمة الدوري ويوسع الفارق إلى ٤ نقاط",
  "افتتاح أكبر مركز بيانات في الشرق الأوسط بمدينة العاصمة الإدارية",
];

export const sections: { slug: string; label: string }[] = [
  { slug: "masr", label: "مصر" },
  { slug: "economy", label: "اقتصاد" },
  { slug: "sports", label: "رياضة" },
  { slug: "tech", label: "تكنولوجيا" },
  { slug: "misc", label: "منوعات" },
  { slug: "culture", label: "ثقافة وفن" },
  { slug: "world", label: "عالم" },
  { slug: "governorates", label: "محافظات" },
  { slug: "breaking", label: "أخبار عاجلة" },
];
