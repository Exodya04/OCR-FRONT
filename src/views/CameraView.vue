<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import AppIcon from "../components/AppIcon.vue";
import type { DocMode } from "../frameQuality";
import { useCamera } from "../useCamera";
import { useFrameQuality } from "../useFrameQuality";

const emit = defineEmits<{ captured: [photo: Blob]; gallery: []; close: [] }>();

const { video, state, start, stop, capture } = useCamera();
const busy = ref(false);
const flash = ref(false);
const mode = ref<DocMode>("card");
/** Proporción real del video: la caja de la cámara la copia para mostrar la imagen completa, sin recortes. */
const aspect = ref("16 / 9");
const checking = computed(() => state.value === "live" && !busy.value && !flash.value);

// El escáner es la imagen completa de la cámara (lo mismo que se envía). El semáforo solo guía:
// no sabe si hay un documento enfrente, así que la foto la toma la persona.
const { verdict, metrics } = useFrameQuality(video, mode, checking);
const ready = computed(() => verdict.value?.level === "good");
/** Con `?calidad` en la URL se ven las medidas crudas, para calibrar con la cámara real. */
const showMetrics = new URLSearchParams(location.search).has("calidad");

onMounted(start);

function onMetadata() {
  const el = video.value;
  if (el?.videoWidth && el.videoHeight) aspect.value = `${el.videoWidth} / ${el.videoHeight}`;
}

async function shoot() {
  if (busy.value || state.value !== "live") return;
  busy.value = true;
  try {
    const photo = await capture();
    flash.value = true;
    stop();
    emit("captured", photo);
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <main class="camera" :class="{ flash }">
    <header class="top">
      <button type="button" class="icon-btn" aria-label="Cerrar cámara" @click="stop(); $emit('close')">
        <AppIcon name="close" />
      </button>
      <p v-if="state === 'live'" class="hint" :class="verdict?.level" role="status">
        {{ verdict?.message ?? "Coloca el documento frente a la cámara" }}
      </p>
      <p v-else-if="state === 'starting'" class="hint" role="status">Abriendo la cámara…</p>
    </header>

    <p v-if="showMetrics && metrics" class="metrics" aria-hidden="true">
      nitidez {{ metrics.sharpness.toFixed(0) }} · mov {{ metrics.motion?.toFixed(1) ?? "–" }} ·
      reflejo {{ (metrics.glare * 100).toFixed(1) }}% · luz {{ metrics.brightness.toFixed(0) }}
    </p>

    <div class="stage">
      <div class="viewfinder" :class="verdict?.level" :style="{ '--aspect': aspect }">
        <video
          ref="video"
          class="feed"
          playsinline
          muted
          autoplay
          aria-label="Vista de la cámara"
          @loadedmetadata="onMetadata"
          @resize="onMetadata"
        />
        <template v-if="state === 'live' || state === 'starting'">
          <span class="corner tl" /><span class="corner tr" /><span class="corner br" /><span class="corner bl" />
        </template>
      </div>
    </div>

    <section v-if="state === 'denied' || state === 'unavailable'" class="blocked" role="alert">
      <AppIcon name="camera" :size="36" />
      <h2>{{ state === "denied" ? "No tenemos permiso para usar la cámara" : "La cámara no está disponible" }}</h2>
      <p>
        {{
          state === "denied"
            ? "Permite el acceso a la cámara en la configuración del navegador, o elige una foto que ya tengas."
            : "Este navegador no puede abrir la cámara aquí. Puedes elegir una foto de tu galería."
        }}
      </p>
      <div class="blocked-actions">
        <button type="button" class="btn btn-primary btn-block" @click="$emit('gallery')">
          <AppIcon name="image" /> Elegir una foto
        </button>
        <button v-if="state === 'denied'" type="button" class="btn btn-ghost-ink btn-block" @click="start">
          <AppIcon name="retry" /> Intentar de nuevo
        </button>
      </div>
    </section>

    <footer v-else class="controls">
      <div class="modes" role="group" aria-label="Qué documento vas a fotografiar">
        <button type="button" :aria-pressed="mode === 'card'" @click="mode = 'card'">Credencial o pasaporte</button>
        <button type="button" :aria-pressed="mode === 'sheet'" @click="mode = 'sheet'">Acta de nacimiento</button>
      </div>
      <button type="button" class="icon-btn" aria-label="Elegir una foto de la galería" @click="stop(); $emit('gallery')">
        <AppIcon name="image" />
      </button>
      <button
        type="button"
        class="shutter"
        :class="{ ready }"
        :aria-label="ready ? 'Tomar foto (la imagen se ve bien)' : 'Tomar foto'"
        :disabled="state !== 'live' || busy"
        @click="shoot"
      />
      <span class="spacer" aria-hidden="true" />
    </footer>
  </main>
</template>

<style scoped>
.camera {
  position: fixed;
  inset: 0;
  display: flex;
  flex-direction: column;
  background: var(--ink);
  overflow: hidden;
}

.camera.flash::after {
  content: "";
  position: absolute;
  inset: 0;
  background: #fff;
  animation: flash 260ms var(--ease-out) forwards;
  pointer-events: none;
}

@keyframes flash {
  from { opacity: 0.85; }
  to { opacity: 0; }
}

.top {
  position: relative;
  z-index: 2; /* siempre por encima del aviso de permiso, para poder salir */
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: calc(0.75rem + var(--safe-top)) 1rem 0.75rem;
}

.hint {
  flex: 1;
  margin: 0 52px 0 0;
  text-align: center;
  color: var(--ink-text);
  font-weight: 600;
}

.hint.bad { color: var(--err-on-ink); }
.hint.warn { color: var(--warn-on-ink); }
.hint.good { color: var(--ok-on-ink); }

.metrics {
  margin: 0 0 0.5rem;
  text-align: center;
  font: 600 0.8rem/1.4 var(--mono);
  color: var(--ink-muted);
}

/* Espacio libre entre el aviso y los controles; la cámara se acomoda a él con su proporción. */
.stage {
  flex: 1;
  min-height: 0;
  display: grid;
  place-items: center;
  padding: 0 1rem;
  container-type: size;
}

/* La cámara es una caja centrada (no ocupa toda la página) y toda su imagen es el área que se
   escanea: las esquinas marcan sus bordes y cambian de color con el semáforo. */
.viewfinder {
  position: relative;
  width: min(100cqw, 880px, calc(100cqh * var(--aspect)));
  aspect-ratio: var(--aspect);
  border-radius: 16px;
  overflow: hidden;
  background: #000;
}

.feed {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.corner {
  position: absolute;
  width: 34px;
  height: 34px;
  border: 3.5px solid var(--accent-on-ink);
  transition: border-color 160ms var(--ease-out);
}

.viewfinder.bad .corner { border-color: var(--err-on-ink); }
.viewfinder.warn .corner { border-color: var(--warn-on-ink); }
.viewfinder.good .corner { border-color: var(--ok-on-ink); }

.tl { top: 0; left: 0; border-right: 0; border-bottom: 0; border-top-left-radius: 16px; }
.tr { top: 0; right: 0; border-left: 0; border-bottom: 0; border-top-right-radius: 16px; }
.br { bottom: 0; right: 0; border-left: 0; border-top: 0; border-bottom-right-radius: 16px; }
.bl { bottom: 0; left: 0; border-right: 0; border-top: 0; border-bottom-left-radius: 16px; }

.modes {
  grid-column: 1 / -1;
  display: flex;
  gap: 0.25rem;
  padding: 0.25rem;
  margin-bottom: 1rem;
  border-radius: 999px;
  background: var(--ink-raised);
}

.modes button {
  min-height: 40px;
  padding: 0 1rem;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--ink-muted);
  font: inherit;
  font-size: 0.9rem;
  font-weight: 600;
  cursor: pointer;
}

.modes button[aria-pressed="true"] {
  background: var(--ink-text);
  color: var(--ink);
}

.icon-btn {
  flex: none;
  display: grid;
  place-items: center;
  width: 52px;
  height: 52px;
  border-radius: 999px;
  border: 0;
  background: var(--ink-raised);
  color: var(--ink-text);
  cursor: pointer;
}

.controls {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  justify-items: center;
  padding: 1rem 1.5rem calc(1.5rem + var(--safe-bottom));
}

.spacer {
  width: 52px;
}

.shutter {
  width: 78px;
  height: 78px;
  border-radius: 999px;
  border: 4px solid #fff;
  background: rgb(255 255 255 / 0.18);
  box-shadow: inset 0 0 0 5px rgb(0 0 0 / 0.35);
  cursor: pointer;
  transition: transform 140ms var(--ease-out), background-color 140ms var(--ease-out), border-color 160ms var(--ease-out);
}

/* En verde: buen momento para tomar la foto. */
.shutter.ready {
  border-color: var(--ok-on-ink);
  background: rgb(95 212 140 / 0.28);
}

.shutter:not(:disabled):active {
  transform: scale(0.92);
  background: rgb(255 255 255 / 0.55);
}

.shutter:disabled {
  opacity: 0.45;
  cursor: default;
}

.blocked {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 1rem;
  max-width: 440px;
  margin: 0 auto;
  padding: 2rem 1.5rem calc(2rem + var(--safe-bottom));
  background: var(--ink);
  color: var(--ink-text);
}

.blocked > :deep(svg) {
  color: var(--accent-on-ink);
}

.blocked p {
  color: var(--ink-muted);
}

.blocked-actions {
  display: grid;
  gap: 0.75rem;
  margin-top: 0.75rem;
}
</style>
