<script setup lang="ts">
import { onBeforeUnmount, ref, shallowRef } from "vue";
import AppIcon from "./components/AppIcon.vue";
import { ApiError, extractDocument, normalizePhoto } from "./api";
import type { ProcessResult } from "./types";
import StartView from "./views/StartView.vue";
import CameraView from "./views/CameraView.vue";
import ProcessingView from "./views/ProcessingView.vue";
import ResultView from "./views/ResultView.vue";

type Screen = "start" | "camera" | "processing" | "result" | "error";

// Todo vive en memoria: ni la foto ni los datos se guardan en el dispositivo.
const screen = ref<Screen>("start");
const result = shallowRef<ProcessResult | null>(null);
const photoUrl = ref("");
const errorMessage = ref("");
const fileInput = ref<HTMLInputElement | null>(null);
let controller: AbortController | null = null;
let lastPhoto: Blob | null = null;

function isPdf(blob: Blob): boolean {
  return blob.type === "application/pdf" || (blob instanceof File && /\.pdf$/i.test(blob.name));
}

function setPhoto(blob: Blob | null) {
  if (photoUrl.value) URL.revokeObjectURL(photoUrl.value);
  // Un PDF no se puede mostrar como <img>: las vistas dibujan una hoja genérica.
  photoUrl.value = blob && !isPdf(blob) ? URL.createObjectURL(blob) : "";
  lastPhoto = blob;
}

function reset() {
  controller?.abort();
  setPhoto(null);
  result.value = null;
}

function openCamera() {
  reset();
  screen.value = "camera";
}

function openGallery() {
  fileInput.value?.click();
}

async function onFile(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = "";
  if (file) await process(file);
}

async function process(raw: Blob) {
  reset();
  screen.value = "processing";
  controller = new AbortController();
  try {
    // El PDF va tal cual (el servidor convierte su primera página); las fotos se reducen.
    const photo = isPdf(raw) ? raw : await normalizePhoto(raw);
    setPhoto(photo);
    result.value = await extractDocument(photo, controller.signal);
    screen.value = "result";
  } catch (error) {
    if (controller?.signal.aborted) return;
    errorMessage.value = error instanceof ApiError || error instanceof Error ? error.message : "Algo salió mal.";
    screen.value = "error";
  }
}

function cancel() {
  reset();
  screen.value = "start";
}

function retry() {
  if (lastPhoto) void process(lastPhoto);
  else screen.value = "start";
}

onBeforeUnmount(reset);
</script>

<template>
  <input
    ref="fileInput"
    class="visually-hidden"
    type="file"
    accept="image/jpeg,image/png,image/webp,image/heic,image/heif,application/pdf,.pdf"
    tabindex="-1"
    aria-hidden="true"
    @change="onFile"
  />

  <StartView v-if="screen === 'start'" @camera="openCamera" @gallery="openGallery" />
  <CameraView v-else-if="screen === 'camera'" @captured="process" @gallery="openGallery" @close="screen = 'start'" />
  <ProcessingView v-else-if="screen === 'processing'" :photo-url="photoUrl" @cancel="cancel" />
  <ResultView
    v-else-if="screen === 'result' && result"
    :result="result"
    :photo-url="photoUrl"
    @again="openCamera"
    @gallery="openGallery"
    @home="cancel"
  />
  <main v-else class="error" role="alert">
    <AppIcon name="alert" :size="36" />
    <h1>No pudimos leer la foto</h1>
    <p>{{ errorMessage }}</p>
    <div class="error-actions">
      <button type="button" class="btn btn-primary btn-block" @click="retry">
        <AppIcon name="retry" /> Intentar de nuevo
      </button>
      <button type="button" class="btn btn-ghost-ink btn-block" @click="cancel">
        <AppIcon name="back" /> Volver al inicio
      </button>
    </div>
  </main>
</template>

<style scoped>
.error {
  min-height: 100dvh;
  max-width: 440px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 1rem;
  padding: calc(2rem + var(--safe-top)) 1.5rem calc(2rem + var(--safe-bottom));
}

.error > :deep(svg) {
  color: var(--accent-on-ink);
}

.error h1 {
  font-size: 1.75rem;
}

.error p {
  color: var(--ink-muted);
}

.error-actions {
  display: grid;
  gap: 0.75rem;
  margin-top: 1rem;
}
</style>
