// Filas de la tabla de datos de un resultado: valor formateado, avisos del servidor y severidad.
import { fieldsFor, formatValue, type FieldDef } from "./fields";
import type { Issue, ProcessResult } from "./types";

export interface FieldRow extends FieldDef {
  value: string | null;
  notes: string[];
  severity: "err" | "warn" | null;
}

export function fieldRows(result: ProcessResult): { rows: FieldRow[]; otherIssues: Issue[] } {
  const data = result.data;
  if (!data) return { rows: [], otherIssues: result.issues };
  const byField = new Map<string, Issue[]>();
  for (const issue of result.issues) byField.set(issue.field, [...(byField.get(issue.field) ?? []), issue]);
  const illegible = new Set(data.illegible_fields ?? []);

  const rows = fieldsFor(result.classification?.document_type)
    .map((def): FieldRow => {
      const value = formatValue(def, data[def.key] ?? null);
      const issues = byField.get(def.key) ?? [];
      const notes = issues.map((i) => i.message);
      if (illegible.has(def.key)) notes.unshift("No se pudo leer en la foto.");
      const severity = issues.some((i) => i.severity === "error") ? "err" : notes.length ? "warn" : null;
      return { ...def, value, notes, severity };
    })
    // Un campo vacío solo se muestra si la credencial lo debería tener (está marcado).
    .filter((row) => row.value !== null || row.notes.length > 0);

  const shown = new Set(rows.map((r) => r.key));
  return { rows, otherIssues: result.issues.filter((i) => !shown.has(i.field)) };
}
