import { notFound } from "next/navigation";
import { NAV } from "@/lib/nav";
import { Empty, PageHeader } from "@/components/ui";

// Placeholder for sections not built yet; real pages replace these routes one by one.
export function generateStaticParams() {
  return NAV.filter((n) => !["/", "/data-sources", "/competitive", "/customer-voice"].includes(n.href)).map((n) => ({ slug: n.href.slice(1) }));
}

export default async function Section({ params }: PageProps<"/[slug]">) {
  const { slug } = await params;
  const n = NAV.find((x) => x.href === `/${slug}`);
  if (!n) notFound();
  return (
    <>
      <PageHeader no={n.no} title={n.ko} en={n.en} />
      <Empty title="아직 구현되지 않은 화면입니다">
        {n.day ? `14일 파일럿 Day ${n.day}에 구현 예정입니다.` : "파일럿 이후 단계로 미뤄진 화면입니다."}
        {" "}이 화면에는 가상 데이터를 표시하지 않습니다.
      </Empty>
    </>
  );
}
