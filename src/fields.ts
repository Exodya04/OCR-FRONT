import type { DocumentType, FieldValue, Side } from "./types";

export interface FieldDef {
  key: string;
  label: string;
  mono?: boolean;     // identificadores: CURP, claves, MRZ
  kind?: "date" | "sex-ine" | "sex-passport" | "presence" | "account-type";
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
  { key: "curp", label: "CURP", mono: true },
  { key: "codigo_pais_emisor", label: "País emisor", mono: true },
  { key: "mrz_linea_1", label: "MRZ, línea 1", mono: true },
  { key: "mrz_linea_2", label: "MRZ, línea 2", mono: true },
];

export const BIRTH_CERTIFICATE_FIELDS: FieldDef[] = [
  { key: "primer_apellido", label: "Primer apellido" },
  { key: "segundo_apellido", label: "Segundo apellido" },
  { key: "nombres", label: "Nombre(s)" },
  { key: "fecha_nacimiento", label: "Fecha de nacimiento", kind: "date" },
  { key: "sexo", label: "Sexo", kind: "sex-ine" },
  { key: "lugar_nacimiento", label: "Lugar de nacimiento" },
  { key: "curp", label: "CURP", mono: true },
  { key: "progenitor_1_nombre", label: "Progenitor 1" },
  { key: "progenitor_1_curp", label: "CURP del progenitor 1", mono: true },
  { key: "progenitor_1_nacionalidad", label: "Nacionalidad del progenitor 1" },
  { key: "progenitor_2_nombre", label: "Progenitor 2" },
  { key: "progenitor_2_curp", label: "CURP del progenitor 2", mono: true },
  { key: "progenitor_2_nacionalidad", label: "Nacionalidad del progenitor 2" },
  { key: "entidad_registro", label: "Entidad de registro" },
  { key: "municipio_registro", label: "Municipio de registro" },
  { key: "oficialia", label: "Oficialía", mono: true },
  { key: "libro", label: "Libro", mono: true },
  { key: "numero_acta", label: "Número de acta", mono: true },
  { key: "fecha_registro", label: "Fecha de registro", kind: "date" },
  { key: "identificador_electronico", label: "Identificador electrónico", mono: true },
];

export const DEATH_CERTIFICATE_FIELDS: FieldDef[] = [
  { key: "primer_apellido", label: "Primer apellido" },
  { key: "segundo_apellido", label: "Segundo apellido" },
  { key: "nombres", label: "Nombre(s)" },
  { key: "sexo", label: "Sexo", kind: "sex-ine" },
  { key: "edad", label: "Edad" },
  { key: "estado_civil", label: "Estado civil" },
  { key: "nacionalidad", label: "Nacionalidad" },
  { key: "fecha_nacimiento", label: "Fecha de nacimiento", kind: "date" },
  { key: "curp", label: "CURP", mono: true },
  { key: "fecha_defuncion", label: "Fecha de defunción", kind: "date" },
  { key: "lugar_defuncion", label: "Lugar de defunción" },
  { key: "folio_certificado_defuncion", label: "Folio del certificado de defunción", mono: true },
  { key: "conyuge_nombre", label: "Cónyuge" },
  { key: "declarante_nombre", label: "Declarante" },
  { key: "declarante_parentesco", label: "Parentesco del declarante" },
  { key: "entidad_registro", label: "Entidad de registro" },
  { key: "municipio_registro", label: "Municipio de registro" },
  { key: "oficialia", label: "Oficialía", mono: true },
  { key: "libro", label: "Libro", mono: true },
  { key: "numero_acta", label: "Número de acta", mono: true },
  { key: "fecha_registro", label: "Fecha de registro", kind: "date" },
  { key: "identificador_electronico", label: "Identificador electrónico", mono: true },
];

export const BANK_STATEMENT_FIELDS: FieldDef[] = [
  { key: "titular", label: "Titular" },
  { key: "rfc", label: "RFC", mono: true },
  { key: "clabe", label: "CLABE interbancaria", mono: true },
  { key: "banco", label: "Banco" },
  { key: "numero_cuenta", label: "Número de cuenta", mono: true },
  { key: "tipo_cuenta", label: "Tipo de cuenta", kind: "account-type" },
  { key: "fecha_documento", label: "Fecha del documento", kind: "date" },
];

export const DRIVER_LICENSE_FIELDS: FieldDef[] = [
  { key: "nombre_completo", label: "Nombre completo" },
  { key: "curp", label: "CURP", mono: true },
  { key: "numero_licencia", label: "Número de licencia", mono: true },
  { key: "tipo", label: "Tipo", mono: true },
  { key: "vigencia", label: "Vigencia" },
  { key: "fecha_expedicion", label: "Fecha de expedición", kind: "date" },
  { key: "antiguedad", label: "Antigüedad", kind: "date" },
  { key: "entidad", label: "Entidad" },
  { key: "tiene_firma", label: "Firma", kind: "presence" },
  { key: "tiene_qr", label: "Código QR", kind: "presence" },
];

export function fieldsFor(type: DocumentType | undefined): FieldDef[] {
  if (type === "pasaporte") return PASSPORT_FIELDS;
  if (type === "ine") return INE_FIELDS;
  if (type === "acta_nacimiento") return BIRTH_CERTIFICATE_FIELDS;
  if (type === "acta_defuncion") return DEATH_CERTIFICATE_FIELDS;
  if (type === "licencia_conducir") return DRIVER_LICENSE_FIELDS;
  if (type === "caratula_bancaria") return BANK_STATEMENT_FIELDS;
  return [];
}

const dateFormat = new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export function formatValue(def: FieldDef, value: FieldValue): string | null {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value === "boolean") return value ? "Se ve en la foto" : "No se encontró";
  if (Array.isArray(value)) return value.join("\n");
  if (def.kind === "date" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return dateFormat.format(new Date(`${value}T00:00:00Z`));
  }
  if (def.kind === "sex-ine") return ({ H: "Hombre", M: "Mujer", X: "No binario" } as Record<string, string>)[value] ?? value;
  if (def.kind === "account-type") return ({ debito: "Débito", credito: "Crédito" } as Record<string, string>)[value] ?? value;
  if (def.kind === "sex-passport") return ({ M: "Masculino", F: "Femenino", X: "No especificado" } as Record<string, string>)[value] ?? value;
  return value;
}

export function documentLabel(type: DocumentType | undefined, side: Side | undefined): string {
  if (type === "ine") return side === "reverso" ? "INE · Reverso" : side === "anverso" ? "INE · Frente" : "INE";
  if (type === "pasaporte") return "Pasaporte";
  if (type === "acta_nacimiento") return "Acta de nacimiento";
  if (type === "acta_defuncion") return "Acta de defunción";
  if (type === "licencia_conducir") return "Licencia para conducir";
  if (type === "caratula_bancaria") return "Carátula bancaria";
  return "Documento no reconocido";
}
