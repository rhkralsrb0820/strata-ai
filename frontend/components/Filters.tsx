import { query } from "@/lib/db";
import FilterControls from "./FilterControls";

export type Option = { id: string; name: string };

export default async function Filters() {
  const entities = await query<Option & { kind: string }>(
    "SELECT id, name, kind FROM entity WHERE is_ours = 0 AND kind IN ('company','product') ORDER BY name",
  );
  return (
    <FilterControls
      companies={entities.filter((e) => e.kind === "company")}
      products={entities.filter((e) => e.kind === "product")}
    />
  );
}
