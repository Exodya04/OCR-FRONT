<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";

defineProps<{ photoUrl: string }>();
defineEmits<{ cancel: [] }>();

// La primera lectura carga los modelos de OCR en el servidor y puede tardar ~30 s.
const slow = ref(false);
let timer: number | undefined;
onMounted(() => (timer = window.setTimeout(() => (slow.value = true), 6000)));
onBeforeUnmount(() => window.clearTimeout(timer));
</script>

<template>
  <main class="processing" aria-busy="true">
    <div class="stage">
      <figure class="photo">
        <img :src="photoUrl" alt="Foto que se está leyendo" />
        <span class="scan" aria-hidden="true" />
      </figure>
    </div>
    <div class="status" role="status" aria-live="polite">
      <h1>Leyendo tu identificación</h1>
      <p>{{ slow ? "La primera lectura puede tardar hasta medio minuto. Ya casi." : "Revisamos la nitidez y extraemos los datos." }}</p>
    </div>
    <button type="button" class="btn btn-ghost-ink btn-block" @click="$emit('cancel')">Cancelar</button>
  </main>
</template>

<style scoped>
.processing {
  min-height: 100dvh;
  max-width: 480px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 2rem;
  padding: calc(2.5rem + var(--safe-top)) 1.5rem calc(1.5rem + var(--safe-bottom));
}

.stage {
  flex: 1;
  display: grid;
  place-items: center;
}

.photo {
  position: relative;
  margin: 0;
  width: 100%;
  border-radius: var(--radius);
  overflow: hidden;
  background: var(--ink-raised);
  box-shadow: 0 18px 40px -18px rgb(0 0 0 / 0.8);
}

.photo img {
  display: block;
  width: 100%;
  max-height: 52dvh;
  object-fit: contain;
  filter: saturate(0.85);
}

/* El momento de la app: una línea de lectura que recorre la foto mientras el servidor trabaja. */
.scan {
  position: absolute;
  inset: 0 0 auto;
  height: 38%;
  background: linear-gradient(180deg, transparent, rgb(159 171 255 / 0.22) 82%, rgb(159 171 255 / 0.95) 100%);
  border-bottom: 2px solid var(--accent-on-ink);
  animation: scan 1.9s cubic-bezier(0.45, 0, 0.2, 1) infinite alternate;
}

@keyframes scan {
  from { transform: translateY(-100%); }
  to { transform: translateY(165%); }
}

@media (prefers-reduced-motion: reduce) {
  .scan {
    animation: none;
    transform: none;
    height: 100%;
    background: rgb(159 171 255 / 0.12);
    border: 0;
  }
}

.status {
  display: grid;
  gap: 0.5rem;
  text-align: center;
}

.status h1 {
  font-size: 1.5rem;
}

.status p {
  color: var(--ink-muted);
}
</style>
