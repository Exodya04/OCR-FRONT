import { onBeforeUnmount, ref, shallowRef } from "vue";

export type CameraState = "idle" | "starting" | "live" | "denied" | "unavailable";

/**
 * Pide enfoque automático continuo donde el navegador lo permite (Chrome en Android).
 * `focusMode` no está en los tipos estándar de TypeScript; si no existe, no pasa nada.
 */
async function keepFocusing(stream: MediaStream) {
  const [track] = stream.getVideoTracks();
  const modes = (track?.getCapabilities?.() as { focusMode?: string[] } | undefined)?.focusMode;
  if (!track || !modes?.includes("continuous")) return;
  try {
    await track.applyConstraints({ advanced: [{ focusMode: "continuous" } as MediaTrackConstraintSet] });
  } catch {
    // El teléfono ya enfoca solo: no es un error que deba ver el usuario.
  }
}

/** Cámara trasera con getUserMedia. Se apaga sola al desmontar el componente. */
export function useCamera() {
  const video = shallowRef<HTMLVideoElement | null>(null);
  const state = ref<CameraState>("idle");
  let stream: MediaStream | null = null;

  async function start() {
    if (!navigator.mediaDevices?.getUserMedia || !window.isSecureContext) {
      state.value = "unavailable";
      return;
    }
    state.value = "starting";
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: "environment" }, width: { ideal: 2560 }, height: { ideal: 1440 } },
      });
      await keepFocusing(stream);
      if (video.value) {
        video.value.srcObject = stream;
        await video.value.play();
      }
      state.value = "live";
    } catch (error) {
      const name = (error as DOMException)?.name;
      state.value = name === "NotAllowedError" || name === "SecurityError" ? "denied" : "unavailable";
      stop();
    }
  }

  function stop() {
    stream?.getTracks().forEach((track) => track.stop());
    stream = null;
    if (video.value) video.value.srcObject = null;
  }

  /** Toma el cuadro actual a resolución completa del sensor. */
  async function capture(): Promise<Blob> {
    const el = video.value;
    if (!el || !el.videoWidth) throw new Error("La cámara todavía no está lista.");
    const canvas = document.createElement("canvas");
    canvas.width = el.videoWidth;
    canvas.height = el.videoHeight;
    canvas.getContext("2d")!.drawImage(el, 0, 0);
    return new Promise((resolve, reject) =>
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("No se pudo tomar la foto."))), "image/jpeg", 0.92),
    );
  }

  onBeforeUnmount(stop);
  return { video, state, start, stop, capture };
}
