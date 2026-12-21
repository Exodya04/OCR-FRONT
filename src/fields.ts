import type { DocumentType, FieldValue, Side } from "./types";

export interface FieldDef {
  key: string;
  label: string;
  mono?: boolean;     // identificadores: CURP, claves, MRZ
  kind?: "date" | "sex-ine" | "sex-passport";
}

export const INE_FIELDS: FieldDef[] = [
  { key: "apellido_paterno", label: "Apellido paterno" },
  { key: "apellido_materno", label: "Apellido materno" },
  { key: "nombre", label: "Nombre(s)" },
  { key: "fecha_nacimiento", label: "Fecha de nacimiento", kind: "date" },
  { key: "sexo", label: "Sexo", kind: "sex-ine" },
  { key: "curp", label: "CURP", mono: true },
  { key: "clave_elector", label: "Clave de elector", mono: true },
  { key: "domicilio", label: "Domicilio" },
  { key: "seccion", label: "Sección", mono: true },
  { key: "anio_registro", label: "Año de registro", mono: true },
  { key: "vigencia", label: "Vigencia", mono: true },
  { key: "mrz", label: "Zona de lectura (MRZ)", mono: true },
];

export const PASSPORT_FIELDS: FieldDef[] = [
  { key: "apellidos", label: "Apellidos" },
  { key: "nombres", label: "Nombre(s)" },
  { key: "numero_pasaporte", label: "Número de pasaporte", mono: true },
  { key: "nacionalidad", label: "Nacionalidad" },
  { key: "fecha_nacimiento", label: "Fecha de nacimiento", kind: "date" },
  { key: "sexo", label: "Sexo", kind: "sex-passport" },
  { key: "lugar_nacimiento", label: "Lugar de nacimiento" },
  { key: "fecha_expedicion", label: "Fecha de expedición", kind: "date" },
  { key: "fecha_caducidad", label: "Fecha de caducidad", kind: "date" },
  { key: "autoridad", label: "Autoridad" },
  { key: "codigo_pais_emisor", label: "País emisor", mono: true },
  { key: "mrz_linea_1", label: "MRZ, línea 1", mono: true },
  { key: "mrz_linea_2", label: "MRZ, línea 2", mono: true },
];

export function fieldsFor(type: DocumentType | undefined): FieldDef[] {
  return type === "pasaporte" ? PASSPORT_FIELDS : type === "ine" ? INE_FIELDS : [];
}

const dateFormat = new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export function formatValue(def: FieldDef, value: FieldValue): string | null {
  if (value === null || value === undefined || value === "") return null;
  if (Array.isArray(value)) return value.join("\n");
  if (def.kind === "date" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return dateFormat.format(new Date(`${value}T00:00:00Z`));
  }
  if (def.kind === "sex-ine") return ({ H: "Hombre", M: "Mujer", X: "No binario" } as Record<string, string>)[value] ?? value;
  if (def.kind === "sex-passport") return ({ M: "Masculino", F: "Femenino", X: "No especificado" } as Record<string, string>)[value] ?? value;
  return value;
}

export function documentLabel(type: DocumentType | undefined, side: Side | undefined): string {
  if (type === "ine") return side === "reverso" ? "INE · Reverso" : side === "anverso" ? "INE · Frente" : "INE";
  if (type === "pasaporte") return "Pasaporte";
  return "Documento no reconocido";
}
