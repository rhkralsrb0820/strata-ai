"use server";

import { refresh } from "next/cache";
import { write } from "@/lib/db";

const STATUSES = new Set(["verified", "rejected", "unverified"]);

/** HITL: AI PM confirms or rejects a transcribed fact against its official source. Every change is logged. */
export async function setValidation(formData: FormData) {
  const id = Number(formData.get("id"));
  const status = String(formData.get("status"));
  if (!Number.isInteger(id) || !STATUSES.has(status)) throw new Error("invalid input");
  write((db) => {
    const row = db.prepare("SELECT validation_status FROM record WHERE id = ?").get(id) as { validation_status: string } | undefined;
    if (!row) throw new Error(`record ${id} not found`);
    if (row.validation_status === status) return;
    db.prepare("UPDATE record SET validation_status = ?, updated_at = datetime('now') WHERE id = ?").run(status, id);
    db.prepare("INSERT INTO change_log (table_name, row_id, field, old, new, changed_by) VALUES ('record', ?, 'validation_status', ?, ?, 'AI PM (local UI)')")
      .run(String(id), row.validation_status, status);
  });
  refresh();
}
