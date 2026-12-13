import Link from "next/link";
import { Empty } from "@/components/ui";

export default function NotFound() {
  return (
    <Empty title="페이지를 찾을 수 없습니다">
      <Link href="/" className="text-accent hover:underline">경영진 개요로 이동</Link>
    </Empty>
  );
}
