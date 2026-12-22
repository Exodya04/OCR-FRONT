import { onBeforeUnmount, ref, shallowRef, watch, type Ref } from "vue";
import { LIVE_SIDE, judgeFrame, measureFrame, type DocMode, type FrameMetrics, type Verdict } from "./frameQuality";

/** Cada cuánto se revisa un cuadro. ~6 por segundo basta y no calienta el dispositivo. */
const INTERVAL_MS = 160;

/**
 * Revisa en bucle el cuadro completo de la cámara (lo mismo que se enviará) mientras `active`
 * sea verdadero. Solo guía: no toma la foto. Nada sale del dispositivo ni se guarda.
 */
export function useFrameQuality(video: Ref<HTMLVideoElement | null>, mode: Ref<DocMode>, active: Ref<boolean>) {
  const verdict = ref<Verdict | null>(null);
  const metrics = shallowRef<FrameMetrics | null>(null);

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  let previous: Float32Array | null = null;
  let timer: number | undefined;

  function reset() {
    previous = null;
    verdict.value = null;
    metrics.value = null;
  }

  function tick() {
    timer = window.setTimeout(tick, INTERVAL_MS);
    const el = video.value;
    if (!active.value || !ctx || !el || !el.videoWidth || document.hidden) return;

    // Solo se reduce: ampliar un video de baja resolución suaviza los bordes y la nitidez
    // saldría baja aunque el documento esté enfocado.
    const s = Math.min(1, LIVE_SIDE / Math.max(el.videoWidth, el.videoHeight));
    canvas.width = Math.round(el.videoWidth * s);
    canvas.height = Math.round(el.videoHeight * s);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(el, 0, 0, canvas.width, canvas.height);
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);

    const result = measureFrame(data, canvas.width, canvas.height, previous);
    previous = result.thumb;
    metrics.value = result.metrics;
    const next = judgeFrame(result.metrics, mode.value);
    if (next.level !== verdict.value?.level || next.message !== verdict.value?.message) verdict.value = next;
  }

  watch(mode, reset);
  watch(active, (on) => {
    if (!on) reset();
  });

  timer = window.setTimeout(tick, INTERVAL_MS);
  onBeforeUnmount(() => window.clearTimeout(timer));

  return { verdict, metrics };
}
