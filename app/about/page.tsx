import type { Metadata } from "next";
import Link from "next/link";
import Chrome from "@/components/Chrome";
import { storyCount } from "@/lib/feed";
import { SECTIONS } from "@/lib/sections";
import { toArabicDigits } from "@/lib/format";
import { absolute } from "@/lib/site";

export const metadata: Metadata = {
  title: "عن الموقع | مترو مصر",
  description: "من نحن، وكيف نعمل، وكيف نتعامل مع المصادر والمحتوى.",
  alternates: { canonical: absolute("/about/") },
};

export default function AboutPage() {
  return (
    <Chrome>
      <div className="wrap" id="main">
        <nav className="crumbs" aria-label="مسار التنقل">
          <Link href="/">الرئيسية</Link>
          <span className="sep">/</span>
          <span>عن الموقع</span>
        </nav>

        <div className="pagehead">
          <div>
            <h1>عن مترو مصر</h1>
            <p>صحيفة إلكترونية مصرية بالعربية، أخبار على مدار الساعة، وملف خاص بالنقل ومترو الأنفاق.</p>
          </div>
        </div>

        <div className="doc">
          <p>
            «مترو مصر» موقع إخباري مصري يقدّم الأخبار في تجربة قراءة هادئة وواضحة: عنوان مباشر، ملخص
            قصير حين يتوفر، ثم رابط إلى الخبر في مصدره. نعنى بأخبار مصر والعالم، وبملف النقل والمواصلات
            ومترو الأنفاق على وجه الخصوص، وهو أصل اسم الموقع.
          </p>

          <h2>كيف نعمل</h2>
          <ul>
            <li>نتابع مصادر إخبارية مسجلة، ونقرأ ما تنشره من عناوين كل ربع ساعة.</li>
            <li>نصنّف كل عنوان إلى قسم من أقسام الموقع، ونستبعد المكرر.</li>
            <li>نكتب العنوان والملخص والمتن بصياغة مترو مصر، ونحفظ الإسناد إلى الخبر الأصلي في بيانات الصفحة وحدها.</li>
            <li>كل صياغة تمر على قواعد تحقق قبل النشر: لا رقم جديد، ولا ادعاء يتحول إلى تأكيد.</li>
          </ul>

          <h2>ما لا نفعله</h2>
          <ul>
            <li>لا ننسخ نص أي خبر من موقع آخر؛ نحرر المادة بأسلوبنا ونحفظ الحقائق كما وردت.</li>
            <li>لا نضيف أرقامًا أو اقتباسات أو تفاصيل غير موجودة في المصدر.</li>
            <li>لا نحوّل ما هو مرجّح في المصدر إلى خبر مؤكد.</li>
          </ul>

          <h2>غرفة الأخبار</h2>
          <p>
            يتابع نظامنا التغذيات الإخبارية المسجلة كل ربع ساعة، ويصل إلى غرفة التحرير ما يزيد على
            {" "}{toArabicDigits(storyCount())} خبرًا منشورًا حتى الآن. ولكل خبر رابط إلى صفحته الأصلية،
            وتجد آخر ما وصل في <Link href="/wire/">صفحة «آخر الوارد»</Link>.
          </p>

          <h2>الأقسام</h2>
          <p>
            {SECTIONS.map((section) => section.label).join(" · ")}
          </p>

          <h2 id="contact">التصحيح والتواصل</h2>
          <p>
            لأي تصحيح أو ملاحظة على خبر، اكتب لنا عبر صفحة المشروع على GitHub:{" "}
            <a href="https://github.com/metromasr/metro-masr/issues" target="_blank" rel="noopener noreferrer">
              github.com/metromasr/metro-masr
            </a>
            . نراجع كل ملاحظة، ونصحح الخطأ فور التأكد منه.
          </p>
          <div className="note-box">
            خريطة المترو المنشورة في الموقع تخطيطية ومبسطة للعرض، وليست خريطة تشغيل رسمية، ولا تُعرض
            فيها مواعيد أو أسعار قبل اعتمادها من المصدر الرسمي.
          </div>
          <p>
            <Link href="/editorial/">اقرأ سياسة النشر والتصحيح ←</Link>
          </p>
        </div>
      </div>
    </Chrome>
  );
}
