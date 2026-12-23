<script setup lang="ts">
import AppIcon from "../components/AppIcon.vue";
import { useInstallPrompt } from "../useInstallPrompt";

defineEmits<{ camera: []; gallery: [] }>();

const { canInstall, showIosHint, install } = useInstallPrompt();

const tips = [
  { icon: "light", text: "Luz pareja y sin flash directo." },
  { icon: "frame", text: "El documento completo, sin cortar las orillas." },
  { icon: "hand", text: "Sin dedos encima de los datos." },
] as const;
</script>

<template>
  <main class="start">
    <div class="art" aria-hidden="true">
      <svg viewBox="0 0 320 202" class="card">
        <rect x="14" y="14" width="292" height="174" rx="14" class="card-body" />
        <rect x="34" y="40" width="70" height="88" rx="6" class="card-photo" />
        <rect x="120" y="44" width="120" height="9" rx="4.5" class="card-line strong" />
        <rect x="120" y="64" width="92" height="7" rx="3.5" class="card-line" />
        <rect x="120" y="80" width="140" height="7" rx="3.5" class="card-line" />
        <rect x="120" y="102" width="74" height="7" rx="3.5" class="card-line" />
        <rect x="120" y="118" width="110" height="7" rx="3.5" class="card-line" />
        <rect x="34" y="148" width="226" height="8" rx="4" class="card-line faint" />
        <rect x="34" y="164" width="190" height="8" rx="4" class="card-line faint" />
        <path class="bracket" d="M4 34V12a8 8 0 0 1 8-8h22M286 4h22a8 8 0 0 1 8 8v22M316 168v22a8 8 0 0 1-8 8h-22M34 198H12a8 8 0 0 1-8-8v-22" />
        <rect x="14" y="0" width="292" height="2.5" rx="1.25" class="sweep" />
      </svg>
    </div>

    <div class="copy">
      <h1>Escanea tu documento</h1>
      <p class="lead">INE (frente o reverso), pasaporte, acta de nacimiento o de defunción, licencia para conducir de la CDMX o carátula bancaria. Leemos los datos y te los mostramos para que los revises.</p>
    </div>

    <ul class="tips">
      <li v-for="tip in tips" :key="tip.icon">
        <AppIcon :name="tip.icon" :size="22" />
        <span>{{ tip.text }}</span>
      </li>
    </ul>

    <div class="actions">
      <button type="button" class="btn btn-primary btn-block" @click="$emit('camera')">
        <AppIcon name="camera" />
        Abrir cámara
      </button>
      <button type="button" class="btn btn-ghost-ink btn-block" @click="$emit('gallery')">
        <AppIcon name="image" />
        Elegir foto o PDF
      </button>
      <button v-if="canInstall" type="button" class="btn-text install" @click="install">
        <AppIcon name="install" :size="18" />
        Instalar como app
      </button>
      <p v-else-if="showIosHint" class="ios-hint">
        Para instalarla: toca <strong>Compartir</strong> y luego <strong>Agregar a pantalla de inicio</strong>.
      </p>
      <p class="privacy">
        <AppIcon name="lock" :size="16" />
        Tus datos no se guardan en este dispositivo.
      </p>
    </div>
  </main>
</template>

<style scoped>
.start {
  min-height: 100dvh;
  max-width: 480px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 1.75rem;
  padding: calc(2rem + var(--safe-top)) 1.5rem calc(1.5rem + var(--safe-bottom));
}

.art {
  padding: 0.5rem 0.25rem 0;
}

.card {
  display: block;
  width: 100%;
  height: auto;
  overflow: visible;
}

.card-body {
  fill: var(--ink-raised);
  stroke: var(--ink-line);
  stroke-width: 1.5;
}

.card-photo {
  fill: #262b35;
}

.card-line {
  fill: #323846;
}

.card-line.strong {
  fill: #444b5b;
}

.card-line.faint {
  fill: #272c36;
}

.bracket {
  fill: none;
  stroke: var(--accent-on-ink);
  stroke-width: 3;
  stroke-linecap: round;
}

.sweep {
  fill: var(--accent-on-ink);
  opacity: 0;
  animation: sweep 2.8s var(--ease-out) 0.4s infinite;
}

@keyframes sweep {
  0% { transform: translateY(14px); opacity: 0; }
  12% { opacity: 0.9; }
  70% { transform: translateY(186px); opacity: 0.9; }
  85%, 100% { transform: translateY(186px); opacity: 0; }
}

.copy {
  display: grid;
  gap: 0.75rem;
}

.lead {
  color: var(--ink-muted);
  font-size: 1.0625rem;
}

.tips {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 0.9rem;
}

.tips li {
  display: flex;
  align-items: center;
  gap: 0.85rem;
  color: var(--ink-text);
}

.tips li :deep(svg) {
  flex: none;
  color: var(--accent-on-ink);
}

.actions {
  margin-top: auto;
  display: grid;
  gap: 0.75rem;
}

.install {
  justify-self: center;
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  min-height: 44px;
  padding: 0 1rem;
  border: 0;
  border-radius: 8px;
  background: none;
  color: var(--accent-on-ink);
  font: inherit;
  font-weight: 600;
  cursor: pointer;
}

.install:hover {
  text-decoration: underline;
  text-underline-offset: 3px;
}

.ios-hint {
  text-align: center;
  color: var(--ink-muted);
  font-size: 0.9375rem;
}

.ios-hint strong {
  color: var(--ink-text);
}

.privacy {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.4rem;
  margin-top: 0.25rem;
  color: var(--ink-muted);
  font-size: 0.9375rem;
}
</style>
