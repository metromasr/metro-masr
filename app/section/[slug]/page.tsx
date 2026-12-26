import type { Metadata } from "next";
import { notFound } from "next/navigation";
import BottomStrip from "@/components/BottomStrip";
import Masthead from "@/components/Masthead";
import NavBar from "@/components/NavBar";
import TopStrip from "@/components/TopStrip";
import { sections } from "@/lib/data";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return sections.map((s) => ({ slug: s.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const section = sections.find((s) => s.slug === slug);
  return { title: `${section?.label ?? "قسم"} | مترو مصر` };
}

export default async function SectionPage({ params }: Props) {
  const { slug } = await params;
  const section = sections.find((s) => s.slug === slug);
  if (!section) notFound();

  return (
    <main className="sheet">
      <TopStrip />
      <Masthead />
      <NavBar />

      <div className="wrap stub">
        <h2>قسم {section.label}</h2>
        <p>صفحة القسم قيد الإنشاء — المرحلة الثانية من المشروع.</p>
      </div>

      <BottomStrip />
    </main>
  );
}
