// Section assignment for collected headlines.
//
// Matching is word-based, not substring-based: an Arabic keyword only counts
// when it starts a word, so «هدف» (goal, sport) no longer fires on «استهدفت»
// (targeted) and a drone strike is not filed under sport. Leading conjunction
// and article prefixes (و، ال، بال، لل…) are stripped before comparing, so
// «الكرة» matches «كرة» and «الصفقات» matches «صفقات».
//
// Order matters: the specific beats (metro, transport, governorates) are
// checked before the broad ones.

const RULES = [
  // War and conflict first: «دورية» (a patrol) was prefix-matching «دوري»
  // (the league) and filing army attacks under sport.
  ["world", ["هاجم", "يهاجم", "هاجمت", "هجوم", "هجمات", "مسيرات", "مسيّرات", "قتلى", "قتيل", "جرحى", "جريح", "غارة", "غارات", "قصف", "اشتباكات", "اشتباك", "اغتيال", "انفجار", "تفجير", "حرب", "هدنة", "صاروخ", "صواريخ", "توغل", "نزوح", "لاجئين", "معارك", "معركة", "جبهة", "سيطرة", "تحرير", "احتلال", "أسرى", "أسراء"]],
  ["metro", ["مترو", "المترو", "الأنفاق", "خط المترو", "محطة مترو", "مترو الأنفاق", "محطات المترو"]],
  ["transport", ["وزارة النقل", "النقل العام", "هيئة النقل", "الطيران", "مطار", "السكة", "القطار", "الموانئ", "المرور", "الأتوبيس", "التوك توك", "المونوريل", "القطار الكهربائي", "الكباري", "الأنفاق", "السكك الحديدية"]],
  ["governorates", ["الإسكندرية", "المنصورة", "أسيوط", "طنطا", "بورسعيد", "أسوان", "الأقصر", "سيناء", "الدلتا", "الصعيد", "الفيوم", "بنى سويف", "المنيا", "سوهاج", "قنا", "دمياط", "السويس", "الإسماعيلية", "كفر الشيخ", "الشرقية", "القليوبية", "البحيرة", "مرسى مطروح", "الوادى الجديد", "البحر الأحمر"]],
  ["sports", ["كرة", "الكرة", "الدوري", "الأهلى", "الأهلي", "الزمالك", "منتخب", "مباراة", "مباريات", "لاعب", "لاعبين", "أولمبياد", "أولمبية", "الأولمبية", "المصارعة", "التنس", "ميسي", "رونالدو", "البريميرليج", "البريميرليغ", "كأس", "هدف", "أهداف", "هدفين", "مهاجم", "مدرب", "فيفا", "الرياضة", "الميركاتو", "ميركاتو", "انتقالات", "صفقات", "ملعب", "بيراميدز", "فوز", "تعادل", "هزيمة", "ديربي", "ريال", "مدريد", "برشلونة", "برشلونه", "ليفربول", "مانشستر", "تشيلسي", "يوفنتوس", "بايرن", "إنتر", "سان جيرمان", "الدورى", "الكرة الذهبية", "ترتيب", "الهدافين"]],
  ["tech", ["تكنولوجيا", "التكنولوجيا", "ذكاء اصطناعى", "ذكاء اصطناعي", "إنترنت", "هاتف", "آبل", "أبل", "جوجل", "مايكروسوفت", "تطبيق", "سيبرانى", "سيبراني", "قرصنة", "قاعدة بيانات", "رقائق", "روبوت", "تويتر", "فيسبوك", "تيك توك", "واتساب", "أوبن إيه آى", "OpenAI", "شات جي بي تي", "الرقائق", "شريحة", "الكترونية", "إلكترونية"]],
  ["culture", ["ثقافة", "فن", "فيلم", "مسلسل", "مهرجان", "معرض الكتاب", "موسيقى", "مسرح", "رواية", "أوبرا", "جائزة نوبل", "متحف", "لوحة", "ممثل", "ممثلة", "مخرج", "شعر", "شاعر", "أدب", "روائى", "سينما", "مغنى", "مغني", "حفل"]],
  ["economy", ["اقتصاد", "الاقتصاد", "الدولار", "الجنيه", "البورصة", "التضخم", "البنك", "البنوك", "أسعار", "الاستثمار", "النفط", "البترول", "الذهب", "التجارة", "الصادرات", "الواردات", "الرسوم", "الجمارك", "الرواتب", "الميزانية", "الدين", "قرض", "صندوق النقد", "التمويل", "الشركات", "استثمار", "الاقتصادى", "الاقتصادي", "العملة", "الاستيراد", "التصدير", "الكهرباء"]],
  ["politics", ["سياسة", "السياسة", "انتخابات", "الحكومة", "البرلمان", "النواب", "الشيوخ", "أحزاب", "الحزب", "وزير", "وزارة", "الخارجية", "دبلوماسى", "دبلوماسي", "الرئيس", "السيسى", "السيسي", "رئيس الوزراء", "مجلس الأمن", "الأمم المتحدة", "قمة", "اتفاقية", "معاهدة", "سفير", "قنصلية", "الإرهاب", "إرهابية"]],
  ["masr", ["مصر", "المصريين", "المصرى", "المصري", "القاهرة", "الجيزة", "المحروسة", "الداخلية", "الجيش المصرى", "الجيش المصري", "النائب العام", "الأزهر", "الكنيسة", "النيابة", "الإخوان", "التموين"]],
  ["world", ["عالم", "أمريكا", "واشنطن", "ترامب", "بايدن", "إسرائيل", "غزة", "فلسطين", "روسيا", "بوتين", "الصين", "أوروبا", "أوكرانيا", "تركيا", "إيران", "السودان", "ليبيا", "سوريا", "لبنان", "العراق", "اليمن", "السعودية", "الإمارات", "قطر", "الكويت", "الأردن", "المغرب", "الجزائر", "تونس", "بريطانيا", "فرنسا", "ألمانيا", "اليابان", "كوريا", "الهند", "باكستان", "أفريقيا", "الناتو", "الأمم"]],
  ["misc", ["منوعات", "طقس", "الحرارة", "الأمطار", "مرض", "فيروس", "سياحة", "غرائب", "أطفال", "حيوانات"]],
];

export const SECTION_ORDER = [
  "masr",
  "breaking",
  "economy",
  "politics",
  "sports",
  "tech",
  "governorates",
  "world",
  "culture",
  "misc",
  "transport",
  "metro",
];

// Canonical form for comparing a word with a keyword: drop a leading
// conjunction plus the definite article, so «والكرة» and «الكرة» both read as
// «كرة», while «كوبا» keeps its first letter.
function canon(word) {
  let w = word.replace(/^[وف](?:ال|لل)/, "");
  if (w.startsWith("لل") && w.length > 4) w = w.slice(2);
  if (w.length > 3 && w.startsWith("ال")) w = w.slice(2);
  return w;
}

export function normalizeArabic(text) {
  return String(text || "")
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, "")
    .replace(/[\u0623\u0625\u0622]/g, "\u0627")
    .replace(/\u0649/g, "\u064A")
    .replace(/\u0629/g, "\u0647")
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .toLowerCase();
}

function stripPrefix(word) {
  const stripped = canon(word);
  return stripped.length >= 2 ? stripped : word;
}

function tokensOf(text) {
  return normalizeArabic(text)
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
    .map(stripPrefix);
}

const PREPARED = RULES.map(([section, words]) => [
  section,
  words
    .map((word) => normalizeArabic(word).split(/\s+/).filter(Boolean).map(canon))
    .filter((parts) => parts.length > 0),
]);

export function classify(title, fallback) {
  // Intake only has a headline, so this is the weighted classifier with the
  // headline as its whole text.
  return classifyStory({ title, fallback });
}

function classifyByFirstRule(title, fallback) {
  const tokens = tokensOf(title);
  if (tokens.length) {
    const haystack = " " + tokens.join(" ") + " ";
    for (const [section, words] of PREPARED) {
      for (const parts of words) {
        const pattern = parts.join("\\s+");
        // Short keywords must be a whole word («فن» must not match «فنلندا»);
        // longer ones may carry Arabic suffixes («قطار» matches «قطارات»).
        const exact = parts.every((part) => part.length <= 3);
        const rule = exact
          ? new RegExp("(?:^|\\s)" + pattern + "(?=\\s|$)", "u")
          : new RegExp("(?:^|\\s)" + pattern, "u");
        if (rule.test(haystack)) return section;
      }
    }
  }
  if (fallback && SECTION_ORDER.includes(fallback)) return fallback;
  return "world";
}

// Weighted scoring across a story's whole text. classify() reads the headline
// only, which is all there is at intake; this reads everything the story has.
export function scoreInto(text, weight, acc) {
  const tokens = tokensOf(text);
  if (!tokens.length) return acc;
  const hay = " " + tokens.join(" ") + " ";
  for (const [section, words] of PREPARED) {
    for (const parts of words) {
      const pattern = parts.join("\\s+");
      const exact = parts.every((part) => part.length <= 3);
      const rule = new RegExp("(?:^|\\s)" + pattern + (exact ? "(?=\\s|$)" : ""), "gu");
      const found = hay.match(rule);
      if (found) acc[section] = (acc[section] || 0) + weight * found.length;
    }
  }
  return acc;
}

// A reader files an Egyptian story under مصر, an Egyptian match under رياضة,
// a world story under عالم. This is that order, used to break ties.
export const TIE_ORDER = [
  "sports", "masr", "politics", "world", "economy", "tech", "culture",
  "transport", "metro", "governorates", "misc",
];

export function classifyStory({ title, summary, body, fallback }) {
  const acc = {};
  // A story from an Egyptian desk belongs in مصر unless its own text clearly
  // says sport, money, technology or culture.
  if (fallback === "masr") acc.masr = 3;
  scoreInto(title || "", 4, acc);
  scoreInto(summary || "", 2, acc);
  scoreInto(Array.isArray(body) ? body.join(" ") : body || "", 1, acc);
  let best = null;
  let bestScore = 0;
  for (const section of TIE_ORDER) {
    const s = acc[section] || 0;
    if (s > bestScore) { best = section; bestScore = s; }
  }
  if (best) return best;
  if (fallback && SECTION_ORDER.includes(fallback)) return fallback;
  return "world";
}
