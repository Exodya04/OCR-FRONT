/**
 * Revisión en vivo de la calidad del cuadro de la cámara, antes de tomar la foto.
 *
 * Mide el cuadro completo de la cámara (lo mismo que se envía), en el dispositivo y sin
 * librerías: nitidez (varianza del Laplaciano, la misma idea que `blur_check.py` del servidor),
 * movimiento entre cuadros, reflejo (píxeles casi blancos y sin color, como
 * `preprocess.check_quality`) y luz. No sabe si hay un documento enfrente, así que solo guía:
 * la foto la toma la persona y el servidor la acepta o la rechaza (p. ej. con menos de 3 datos).
 */

/** Credencial o pasaporte (ISO ID-1) u hoja tamaño carta (acta). */
export type DocMode = "card" | "sheet";
export type Level = "bad" | "warn" | "good";

export interface FrameMetrics {
  /** Varianza del Laplaciano de 4 vecinos con el lado mayor del recorte a `LIVE_SIDE`. */
  sharpness: number;
  /** Diferencia media (0-255) contra el cuadro anterior; null en el primer cuadro. */
  motion: number | null;
  /** Fracción de píxeles quemados por reflejo. */
  glare: number;
  /** Brillo medio (0-255). */
  brightness: number;
  /** Desviación estándar del brillo: casi cero si no hay nada que ver. */
  contrast: number;
}

export interface Verdict {
  level: Level;
  message: string;
}

/** Lado mayor al que se reduce el recorte (nunca se amplía). Los umbrales de nitidez están calibrados a este tamaño. */
export const LIVE_SIDE = 800;
/** Lado de la miniatura con la que se compara un cuadro con el anterior. */
const MOTION_SIDE = 64;

/**
 * Umbrales de nitidez, calibrados (dic-2026) desenfocando a propósito las fotos buenas de
 * `samples/` y pasándolas por el servidor:
 * - Credencial/pasaporte (6 muestras): las que el servidor leyó completas midieron 120 o más
 *   (casi todas > 160); con desenfoque que ya hacía fallar la lectura midieron 30-150.
 *   Debajo de 100 es rojo; de 100 a 160, ámbar. Se calibró sobre el documento recortado; el
 *   cuadro completo incluye fondo, así que conviene revisarlo con `?calidad` en la cámara real.
 * - Acta: solo hay un acta sintética (imagen limpia, no foto); leyó bien hasta 270 y falló en
 *   93. Ajustar con fotos reales de actas usando `?calidad` en la URL.
 * El desenfoque por movimiento a veces no baja tanto esta medida: lo detecta `motionMax`.
 */
export const THRESHOLDS = {
  card: { sharpMin: 100, sharpOk: 160 },
  sheet: { sharpMin: 120, sharpOk: 250 },
  /** Diferencia media entre cuadros (0-255) a partir de la cual la mano se está moviendo. Sin calibrar en teléfono. */
  motionMax: 6,
  /** Igual que MAX_GLARE_RATIO del servidor. */
  glareMax: 0.04,
  darkMin: 60,
  /** Un pasaporte escaneado en papel blanco ya promedia ~226: solo se avisa si casi todo está blanco. */
  brightMax: 240,
  contrastMin: 8,
};

/**
 * Mide un recorte RGBA. `previous` es la miniatura del cuadro anterior (para el movimiento);
 * devuelve la de este cuadro para la siguiente llamada.
 */
export function measureFrame(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  previous: Float32Array | null,
): { metrics: FrameMetrics; thumb: Float32Array } {
  const n = width * height;
  const gray = new Float32Array(n);
  let sum = 0;
  let sumSq = 0;
  let glare = 0;

  for (let i = 0, p = 0; i < n; i++, p += 4) {
    const r = rgba[p]!;
    const g = rgba[p + 1]!;
    const b = rgba[p + 2]!;
    const y = 0.299 * r + 0.587 * g + 0.114 * b;
    gray[i] = y;
    sum += y;
    sumSq += y * y;
    const max = r > g ? (r > b ? r : b) : g > b ? g : b;
    const min = r < g ? (r < b ? r : b) : g < b ? g : b;
    // V >= 245 y S <= 30 en la escala HSV de OpenCV (S = (max - min) / max * 255).
    if (max >= 245 && (max - min) * 255 <= 30 * max) glare++;
  }

  // Laplaciano de 4 vecinos sobre el interior (sin el borde de un píxel).
  let lapSum = 0;
  let lapSq = 0;
  let count = 0;
  for (let yy = 1; yy < height - 1; yy++) {
    const row = yy * width;
    for (let xx = 1; xx < width - 1; xx++) {
      const i = row + xx;
      const v = gray[i - 1]! + gray[i + 1]! + gray[i - width]! + gray[i + width]! - 4 * gray[i]!;
      lapSum += v;
      lapSq += v * v;
      count++;
    }
  }
  const lapMean = count ? lapSum / count : 0;
  const sharpness = count ? lapSq / count - lapMean * lapMean : 0;

  // Miniatura por promedio de bloques, para comparar con el cuadro anterior.
  const tw = MOTION_SIDE;
  const th = Math.max(1, Math.round((MOTION_SIDE * height) / width));
  const thumb = new Float32Array(tw * th);
  const cells = new Uint32Array(tw * th);
  for (let yy = 0; yy < height; yy++) {
    const ty = Math.min(th - 1, Math.floor((yy * th) / height));
    for (let xx = 0; xx < width; xx++) {
      const t = ty * tw + Math.min(tw - 1, Math.floor((xx * tw) / width));
      thumb[t]! += gray[yy * width + xx]!;
      cells[t]!++;
    }
  }
  for (let t = 0; t < thumb.length; t++) thumb[t] = thumb[t]! / Math.max(1, cells[t]!);

  let motion: number | null = null;
  if (previous && previous.length === thumb.length) {
    let diff = 0;
    for (let t = 0; t < thumb.length; t++) diff += Math.abs(thumb[t]! - previous[t]!);
    motion = diff / thumb.length;
  }

  const brightness = n ? sum / n : 0;
  const contrast = n ? Math.sqrt(Math.max(0, sumSq / n - brightness * brightness)) : 0;
  return { metrics: { sharpness, motion, glare: n ? glare / n : 0, brightness, contrast }, thumb };
}

/** Traduce las medidas a un semáforo con un solo mensaje, el problema más urgente primero. */
export function judgeFrame(m: FrameMetrics, mode: DocMode): Verdict {
  const t = THRESHOLDS;
  const sharp = t[mode];
  if (m.contrast < t.contrastMin) return { level: "bad", message: "No alcanzamos a ver el documento" };
  if (m.brightness < t.darkMin) return { level: "bad", message: "Está muy oscuro: busca más luz" };
  if (m.brightness > t.brightMax) return { level: "bad", message: "Hay demasiada luz: aléjate de la ventana o la lámpara" };
  // Primer cuadro: aún no hay con qué comparar el movimiento.
  if (m.motion === null) return { level: "warn", message: "Coloca el documento frente a la cámara" };
  if (m.motion > t.motionMax) return { level: "bad", message: "No muevas el documento ni la cámara" };
  if (m.sharpness < sharp.sharpMin) return { level: "bad", message: "Está borroso: espera a que enfoque o aleja un poco el documento" };
  // El reflejo es ámbar, no rojo: una hoja de pasaporte muy clara o papel blanco alrededor
  // también cuentan como "quemado", y el servidor lo tolera si la MRZ o la CURP se verifican.
  // En el acta no se revisa: todo el papel blanco parecería reflejo.
  if (mode === "card" && m.glare > t.glareMax) return { level: "warn", message: "Hay reflejo: inclina un poco el documento" };
  if (m.sharpness < sharp.sharpOk) return { level: "warn", message: "Casi: mantén firme hasta que se vea nítido" };
  return { level: "good", message: "Así está bien, no te muevas" };
}
