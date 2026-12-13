import Link from "next/link";
import { Empty, PageHeader } from "@/components/ui";

export default function ExecutiveOverview() {
  return (
    <>
      <PageHeader no="01" title="경영진 개요" en="Executive Overview" />
      <Empty title="분석 결과가 쌓이면 이 화면이 채워집니다 (Day 12)">
        현재는 데이터 수집·검증 단계입니다. 수집 현황은{" "}
        <Link href="/data-sources" className="text-accent hover:underline">데이터 소스</Link>에서 확인하세요.
      </Empty>
    </>
  );
}
