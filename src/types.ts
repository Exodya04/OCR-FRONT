// Contrato de `POST /v1/documents/extract` (ver src/service.py::ProcessResult en el backend).

export type Status = "ok" | "con_observaciones" | "rechazado";
export type DocumentType = "ine" | "pasaporte" | "acta_nacimiento" | "acta_defuncion" | "licencia_conducir" | "caratula_bancaria" | "desconocido";
export type Side = "anverso" | "reverso" | "no_aplica";

export interface Issue {
  field: string;
  code: string;
  message: string;
  severity: "error" | "warning";
}

export interface Classification {
  document_type: DocumentType;
  side: Side;
  is_legible: boolean;
  reason: string;
}

export interface BlurInfo {
  is_blurry: boolean;
  laplacian_variance: number;
  threshold: number;
  reason: string;
}

export interface QualityInfo {
  ok: boolean;
  glare_ratio: number;
  short_side_px: number;
  reasons: string[];
  document_cropped: boolean;
}

export type FieldValue = string | string[] | boolean | null;

export interface ProcessResult {
  status: Status;
  backend: "ocr" | "claude";
  blur: BlurInfo;
  quality: QualityInfo | null;
  classification: Classification | null;
  data: (Record<string, FieldValue> & { illegible_fields?: string[] }) | null;
  issues: Issue[];
  message: string;
  /** Solo si la foto traía varias credenciales: un resultado completo por cada una. Entonces
   *  `classification` y `data` vienen vacíos y el resultado de arriba es el resumen. */
  documents?: ProcessResult[];
}
