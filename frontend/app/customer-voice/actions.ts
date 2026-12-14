"use server";

import { refresh } from "next/cache";
import { write } from "@/lib/db";
import { CATEGORY } from "@/lib/taxonomy";

type Row = { category_ai: string | null; severity_ai: number | null; category_human: string | null; severity_human: number | null; review_status: string };

/** HITL: AI PM confirms, corrects or excludes Codex's classification. Every changed field goes to change_log. */
export async function review(formData: FormData) {
  const id = String(formData.get("id"));
  const intent = String(formData.get("intent"));
  const category = String(formData.get("category") || "") || null;
  const sevRaw = Number(formData.get("severity"));
  const severity = Number.isInteger(sevRaw) && sevRaw >= 1 && sevRaw <= 4 ? sevRaw : null;
  if (!["save", "exclude", "reset"].includes(intent)) throw new Error("invalid intent");
  if (category && !(category in CATEGORY)) throw new Error("invalid category");

  write((db) => {
    const row = db.prepare("SELECT category_ai, severity_ai, category_human, severity_human, review_status FROM feedback WHERE id = ?").get(id) as Row | undefined;
    if (!row) throw new Error(`feedback ${id} not found`);
    const next: Partial<Row> =
      intent === "exclude" ? { review_status: "excluded" }
      : intent === "reset" ? { category_human: null, severity_human: null, review_status: "unreviewed" }
      : { category_human: category, severity_human: severity,
          review_status: category === row.category_ai && severity === row.severity_ai ? "confirmed" : "corrected" };
    if (intent === "save" && (!category || !severity)) throw new Error("category and severity are required");
    for (const [field, value] of Object.entries(next) as [keyof Row, string | number | null][]) {
      if (row[field] === value) continue;
      db.prepare(`UPDATE feedback SET ${field} = ? WHERE id = ?`).run(value, id);
      db.prepare("INSERT INTO change_log (table_name, row_id, field, old, new, changed_by) VALUES ('feedback', ?, ?, ?, ?, 'AI PM (local UI)')")
        .run(id, field, row[field] == null ? null : String(row[field]), value == null ? null : String(value));
    }
  });
  refresh();
}
