<script setup lang="ts">
import { onMounted, ref } from "vue";
import AppIcon from "../components/AppIcon.vue";
import { useCamera } from "../useCamera";

const emit = defineEmits<{ captured: [photo: Blob]; gallery: []; close: [] }>();

const { video, state, start, stop, capture } = useCamera();
const busy = ref(false);
const flash = ref(false);

onMounted(start);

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
    <video ref="video" class="feed" playsinline muted autoplay aria-label="Vista de la cámara" />

    <div v-if="state === 'live' || state === 'starting'" class="guide" aria-hidden="true">
      <div class="frame">
        <span class="corner tl" /><span class="corner tr" /><span class="corner br" /><span class="corner bl" />
      </div>
    </div>

    <header class="top">
      <button type="button" class="icon-btn" aria-label="Cerrar cámara" @click="stop(); $emit('close')">
        <AppIcon name="close" />
      </button>
      <p v-if="state === 'live'" class="hint" role="status">Acomoda la credencial dentro del marco</p>
      <p v-else-if="state === 'starting'" class="hint" role="status">Abriendo la cámara…</p>
    </header>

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
      <button type="button" class="icon-btn" aria-label="Elegir una foto de la galería" @click="stop(); $emit('gallery')">
        <AppIcon name="image" />
      </button>
      <button
        type="button"
        class="shutter"
        aria-label="Tomar foto"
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
  background: #000;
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

.feed {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.guide {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  pointer-events: none;
}

/* Proporción ISO ID-1 (85.6 × 54 mm), la de la INE y la página de datos del pasaporte. */
.frame {
  position: relative;
  width: min(88vw, 560px);
  aspect-ratio: 85.6 / 54;
  border-radius: 16px;
  box-shadow: 0 0 0 100vmax rgb(8 9 12 / 0.62);
}

.corner {
  position: absolute;
  width: 34px;
  height: 34px;
  border: 3.5px solid var(--accent-on-ink);
}

.tl { top: -2px; left: -2px; border-right: 0; border-bottom: 0; border-top-left-radius: 16px; }
.tr { top: -2px; right: -2px; border-left: 0; border-bottom: 0; border-top-right-radius: 16px; }
.br { bottom: -2px; right: -2px; border-left: 0; border-top: 0; border-bottom-right-radius: 16px; }
.bl { bottom: -2px; left: -2px; border-right: 0; border-top: 0; border-bottom-left-radius: 16px; }

.top {
  position: absolute;
  z-index: 2; /* siempre por encima del aviso de permiso, para poder salir */
  inset: 0 0 auto;
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: calc(0.75rem + var(--safe-top)) 1rem 0.75rem;
}

.hint {
  flex: 1;
  text-align: center;
  margin-right: 52px;
  color: var(--ink-text);
  font-weight: 600;
  text-shadow: 0 1px 8px rgb(0 0 0 / 0.6);
}

.icon-btn {
  flex: none;
  display: grid;
  place-items: center;
  width: 52px;
  height: 52px;
  border-radius: 999px;
  border: 0;
  background: rgb(26 29 36 / 0.72);
  color: var(--ink-text);
  cursor: pointer;
}

.controls {
  position: absolute;
  inset: auto 0 0;
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  justify-items: center;
  padding: 1.25rem 1.5rem calc(1.75rem + var(--safe-bottom));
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
  transition: transform 140ms var(--ease-out), background-color 140ms var(--ease-out);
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
