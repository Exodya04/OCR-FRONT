import type { ProcessResult } from "./types";

// Vacío = mismo origen (proxy de Vite en desarrollo; FastAPI sirve la PWA en producción).
const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/$/, "");
const TIMEOUT_MS = 90_000; // la primera lectura carga los modelos de OCR (~30 s)

export class ApiError extends Error {
  constructor(message: string, readonly status?: number) {
    super(message);
  }
}

export async function extractDocument(image: Blob, signal?: AbortSignal): Promise<ProcessResult> {
  const form = new FormData();
  form.append("file", image, image.type === "application/pdf" ? "documento.pdf" : "documento.jpg");

  const timeout = AbortSignal.timeout(TIMEOUT_MS);
  const combined = signal ? AbortSignal.any([signal, timeout]) : timeout;

  let response: Response;
  try {
    response = await fetch(`${API_BASE}/v1/documents/extract`, {
      method: "POST",
      body: form,
      signal: combined,
      cache: "no-store",
    });
  } catch (error) {
    if (timeout.aborted) throw new ApiError("La lectura tardó demasiado. Revisa tu conexión e inténtalo de nuevo.");
    if (signal?.aborted) throw error;
    throw new ApiError("No pudimos conectar con el servicio. Revisa tu conexión e inténtalo de nuevo.");
  }

  if (!response.ok) {
    let detail = "";
    try {
      const body = await response.json();
      detail = typeof body?.detail === "string" ? body.detail : "";
    } catch {
      /* respuesta sin JSON */
    }
    const fallback =
      response.status === 413 ? "La foto es demasiado pesada." :
      response.status >= 500 ? "El servicio tuvo un problema al leer la foto." :
      "No pudimos procesar la foto.";
    throw new ApiError(detail || fallback, response.status);
  }
  return (await response.json()) as ProcessResult;
}

/** Reduce la foto a un tamaño razonable y la re-codifica como JPEG (respeta la orientación EXIF). */
export async function normalizePhoto(source: Blob, maxSide = 2400): Promise<Blob> {
  const bitmap = await createImageBitmap(source, { imageOrientation: "from-image" });
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("No se pudo preparar la foto."))), "image/jpeg", 0.92),
  );
}
