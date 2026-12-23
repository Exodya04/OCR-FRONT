<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import AppIcon from "../components/AppIcon.vue";
import { documentLabel } from "../fields";
import { fieldRows } from "../fieldRows";
import type { ProcessResult } from "../types";

const props = defineProps<{ result: ProcessResult; photoUrl: string }>();
defineEmits<{ again: []; gallery: []; home: [] }>();

const heading = ref<HTMLElement | null>(null);
onMounted(() => heading.value?.focus());

const tone = computed(() =>
  props.result.status === "ok" ? "ok" : props.result.status === "rechazado" ? "err" : "warn",
);

const title = computed(
  () =>
    ({
      ok: "Datos leídos",
      con_observaciones: "Revisa algunos datos",
      rechazado: "Necesitamos otra foto",
    })[props.result.status],
);

/** Varias credenciales en la misma foto: el servidor manda un resultado por cada una. */
const many = computed(() => props.result.documents ?? []);

/** El servidor reconoció el tipo pero leyó muy pocos datos (documento lejos o chico en la foto). */
const tooFew = computed(() => props.result.status === "rechazado" && props.result.message.startsWith("Datos insuficientes"));

const summary = computed(() => {
  const r = props.result;
  if (many.value.length) {
    const read = many.value.filter((d) => d.status !== "rechazado").length;
    if (r.status === "ok") return `Encontramos ${many.value.length} documentos en la foto. Comprueba que coincidan.`;
    if (r.status === "con_observaciones")
      return read === many.value.length
        ? `Encontramos ${many.value.length} documentos en la foto. Hay datos que conviene revisar; están marcados abajo.`
        : `Encontramos ${many.value.length} documentos en la foto y leímos ${read}. ${
            many.value.length - read === 1 ? "El otro necesita" : "Los demás necesitan"
          } otra foto.`;
    return `Encontramos ${many.value.length} documentos en la foto, pero no alcanzamos a leer ninguno.`;
  }
  if (r.status === "ok") return "Comprueba que coincidan con tu documento.";
  if (r.status === "con_observaciones") return "Leímos el documento, pero hay datos que conviene revisar. Están marcados abajo.";
  // Rechazo: el mensaje del servidor es técnico; aquí se explica en palabras de la persona.
  if (r.blur.is_blurry) return "La foto salió borrosa y no se alcanzan a leer los datos.";
  if (r.quality?.reasons.some((x) => x.startsWith("Reflejo"))) return "Un reflejo tapa parte del documento.";
  if (r.quality?.reasons.some((x) => x.startsWith("Resolución"))) return "El documento se ve muy pequeño en la foto.";
  if (tooFew.value) return "Reconocimos el documento, pero se ve muy lejos y no alcanzamos a leer sus datos.";
  if (r.classification?.document_type === "desconocido") return "No reconocimos una INE, un pasaporte, un acta de nacimiento o de defunción, una licencia para conducir ni una carátula bancaria.";
  if (r.classification && !r.classification.is_legible) return "No se alcanzan a leer los datos del documento.";
  return "No pudimos leer los datos de esta foto.";
});

// Sin clasificación (la foto se rechazó antes) no se afirma nada sobre el tipo de documento.
const docLabel = computed(() =>
  many.value.length
    ? `${many.value.length} documentos en la foto`
    : props.result.classification
    ? documentLabel(props.result.classification.document_type, props.result.classification.side)
    : "Foto enviada",
);

const single = computed(() => fieldRows(props.result));

/** Una hoja por credencial, en el orden de lectura de la foto (de arriba abajo, de izquierda a derecha). */
const cards = computed(() =>
  many.value.map((doc, i) => ({
    id: `doc-${i}`,
    label: doc.classification ? documentLabel(doc.classification.document_type, doc.classification.side) : "Documento",
    tone: doc.status === "ok" ? "ok" : doc.status === "rechazado" ? "err" : "warn",
    statusText: { ok: "Datos leídos", con_observaciones: "Revisar", rechazado: "No se pudo leer" }[doc.status],
    reason: doc.status === "rechazado" ? rejectReason(doc) : null,
    ...fieldRows(doc),
  })),
);

function rejectReason(doc: ProcessResult): string {
  if (doc.quality?.reasons.some((x) => x.startsWith("Resolución"))) return "Se ve muy pequeño: toma una foto más cerca de este documento.";
  if (doc.quality?.reasons.some((x) => x.startsWith("Reflejo"))) return "Un reflejo lo tapa: inclínalo un poco y toma otra foto.";
  if (doc.classification?.document_type === "desconocido") return "No alcanzamos a reconocerlo: toma una foto solo de este documento.";
  return "No alcanzamos a leer sus datos: toma una foto solo de este documento.";
}
const retakeTips = computed(() => {
  const r = props.result;
  const tips: string[] = [];
  if (r.blur.is_blurry) tips.push("Apoya los codos o el celular para que no se mueva, y espera a que enfoque.");
  if (r.quality && r.quality.glare_ratio > 0.02) tips.push("Inclina un poco el documento o apaga el flash para quitar el reflejo.");
  if ((r.quality && r.quality.reasons.some((x) => x.startsWith("Resolución"))) || tooFew.value) tips.push("Acerca el celular: el documento debe llenar el marco.");
  if (r.classification?.document_type === "desconocido") tips.push("Usa tu INE (frente o reverso), la página de datos del pasaporte, un acta de nacimiento o de defunción, el frente de tu licencia de la CDMX o la carátula de tu cuenta de débito con RFC y CLABE.");
  if (!tips.length) tips.push("Toma la foto con luz pareja y el documento completo dentro del marco.");
  return tips;
});

const technical = computed(() => {
  const r = props.result;
  const items = [
    { label: "Resultado", value: r.message },
    ...many.value.map((d, i) => ({ label: `Documento ${i + 1}`, value: d.message })),
    { label: "Nitidez", value: `${r.blur.laplacian_variance.toFixed(0)} (mínimo ${r.blur.threshold.toFixed(0)})` },
  ];
  if (r.quality) {
    items.push({ label: "Reflejo", value: `${(r.quality.glare_ratio * 100).toFixed(1)} % del documento` });
    items.push({ label: "Resolución", value: `${r.quality.short_side_px} px de lado corto` });
    items.push({ label: "Recorte automático", value: r.quality.document_cropped ? "Sí" : "No, se usó la foto completa" });
  }
  items.push({ label: "Motor", value: r.backend === "ocr" ? "OCR local" : "Claude" });
  return items;
});
</script>

<template>
  <main class="result on-paper" :data-tone="tone">
    <header class="verdict">
      <div class="verdict-inner">
        <span class="badge" aria-hidden="true">
          <AppIcon :name="tone === 'ok' ? 'check' : tone === 'warn' ? 'alert' : 'stop'" :size="26" />
        </span>
        <h1 ref="heading" tabindex="-1">{{ title }}</h1>
        <p class="summary">{{ summary }}</p>
        <div class="doc">
          <img v-if="photoUrl" :src="photoUrl" alt="" class="thumb" />
          <span>{{ docLabel }}</span>
        </div>
      </div>
    </header>

    <div class="body">
      <template v-if="result.status === 'rechazado'">
        <section class="sheet tips" aria-labelledby="tips-title">
          <h2 id="tips-title">Para la siguiente foto</h2>
          <ul>
            <li v-for="tip in retakeTips" :key="tip">{{ tip }}</li>
          </ul>
        </section>
      </template>

      <template v-else-if="many.length">
        <section v-for="card in cards" :key="card.id" class="sheet" :aria-labelledby="card.id" :data-tone="card.tone">
          <header class="card-head">
            <h2 :id="card.id">{{ card.label }}</h2>
            <span class="chip">
              <AppIcon :name="card.tone === 'ok' ? 'check' : card.tone === 'warn' ? 'alert' : 'stop'" :size="16" />
              {{ card.statusText }}
            </span>
          </header>
          <p v-if="card.reason" class="card-reason">{{ card.reason }}</p>
          <dl v-else class="fields">
            <div v-for="row in card.rows" :key="row.key" class="row" :data-severity="row.severity ?? undefined">
              <dt>{{ row.label }}</dt>
              <dd>
                <span v-if="row.value" class="value" :class="{ mono: row.mono }">{{ row.value }}</span>
                <span v-else class="value empty">Sin leer</span>
                <span v-for="note in row.notes" :key="note" class="note">
                  <AppIcon name="alert" :size="16" />
                  {{ note }}
                </span>
              </dd>
            </div>
          </dl>
          <ul v-if="!card.reason && card.otherIssues.length" class="card-others">
            <li v-for="issue in card.otherIssues" :key="issue.code + issue.field">{{ issue.message }}</li>
          </ul>
        </section>
      </template>

      <template v-else>
        <section class="sheet" aria-labelledby="fields-title">
          <h2 id="fields-title" class="visually-hidden">Datos leídos</h2>
          <dl class="fields">
            <div v-for="row in single.rows" :key="row.key" class="row" :data-severity="row.severity ?? undefined">
              <dt>{{ row.label }}</dt>
              <dd>
                <span v-if="row.value" class="value" :class="{ mono: row.mono }">{{ row.value }}</span>
                <span v-else class="value empty">Sin leer</span>
                <span v-for="note in row.notes" :key="note" class="note">
                  <AppIcon name="alert" :size="16" />
                  {{ note }}
                </span>
              </dd>
            </div>
          </dl>
        </section>

        <section v-if="single.otherIssues.length" class="sheet others" aria-labelledby="others-title">
          <h2 id="others-title">Otras observaciones</h2>
          <ul>
            <li v-for="issue in single.otherIssues" :key="issue.code + issue.field">{{ issue.message }}</li>
          </ul>
        </section>
      </template>

      <details class="technical">
        <summary>Detalles de la foto</summary>
        <dl>
          <div v-for="item in technical" :key="item.label">
            <dt>{{ item.label }}</dt>
            <dd>{{ item.value }}</dd>
          </div>
        </dl>
      </details>

      <p class="privacy">
        <AppIcon name="lock" :size="16" />
        Al salir de esta pantalla, los datos se borran del dispositivo.
      </p>
    </div>

    <footer class="actions">
      <!-- Rechazo: lo urgente es repetir la foto. Éxito: volver al menú para elegir cámara o archivo. -->
      <template v-if="result.status === 'rechazado'">
        <button type="button" class="btn btn-primary btn-block" @click="$emit('again')">
          <AppIcon name="camera" />
          Tomar otra foto
        </button>
        <button type="button" class="btn btn-ghost btn-block" @click="$emit('gallery')">
          <AppIcon name="image" />
          Elegir otra foto o PDF
        </button>
        <button type="button" class="btn-text" @click="$emit('home')">Volver al inicio</button>
      </template>
      <button v-else type="button" class="btn btn-primary btn-block" @click="$emit('home')">
        <AppIcon name="retry" />
        Escanear otro documento
      </button>
    </footer>
  </main>
</template>

<style scoped>
.result {
  --tone: var(--ok);
  --tone-tint: var(--ok-tint);
  min-height: 100dvh;
  background: var(--paper);
  color: var(--text);
  display: flex;
  flex-direction: column;
}

.result[data-tone="warn"] { --tone: var(--warn); --tone-tint: var(--warn-tint); }
.result[data-tone="err"] { --tone: var(--err); --tone-tint: var(--err-tint); }

/* El veredicto tiñe toda la franja superior: el estado se entiende antes de leer. */
.verdict {
  background: var(--tone-tint);
  padding: calc(2rem + var(--safe-top)) 1.5rem 1.5rem;
}

.verdict-inner,
.body,
.actions {
  width: 100%;
  max-width: 560px;
  margin: 0 auto;
}

.verdict-inner {
  display: grid;
  gap: 0.6rem;
}

.badge {
  display: grid;
  place-items: center;
  width: 52px;
  height: 52px;
  border-radius: 999px;
  background: var(--tone);
  color: #fff;
  margin-bottom: 0.4rem;
  animation: pop 420ms var(--ease-out) both;
}

@keyframes pop {
  from { transform: scale(0.6); opacity: 0; }
  to { transform: scale(1); opacity: 1; }
}

.verdict h1 {
  color: var(--text);
  outline: none;
}

.summary {
  color: #3d4350;
  font-size: 1.0625rem;
  max-width: 60ch;
}

.doc {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-top: 0.6rem;
  font-weight: 600;
}

.thumb {
  width: 64px;
  height: 42px;
  object-fit: cover;
  border-radius: 6px;
  border: 1px solid rgb(0 0 0 / 0.08);
  background: var(--surface);
}

.body {
  display: grid;
  gap: 1rem;
  padding: 1.25rem 1rem 1.5rem;
}

.sheet {
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  overflow: hidden;
}

.fields {
  margin: 0;
}

.row {
  display: grid;
  gap: 0.2rem;
  padding: 0.9rem 1.1rem;
}

/* Varias credenciales: cada hoja lleva su nombre y su estatus en la cabecera. */
.card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.9rem 1.1rem;
  border-bottom: 1px solid var(--line);
}

.card-head h2 {
  font-size: 1.0625rem;
}

.sheet[data-tone] { --card-tone: var(--ok); --card-tint: var(--ok-tint); }
.sheet[data-tone="warn"] { --card-tone: var(--warn); --card-tint: var(--warn-tint); }
.sheet[data-tone="err"] { --card-tone: var(--err); --card-tint: var(--err-tint); }

.chip {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  flex: none;
  padding: 0.2rem 0.6rem;
  border-radius: 999px;
  background: var(--card-tint);
  color: var(--card-tone);
  font-size: 0.875rem;
  font-weight: 600;
}

.card-reason {
  padding: 0.9rem 1.1rem 1rem;
  color: #3d4350;
}

.card-others {
  margin: 0;
  padding: 0.8rem 1.1rem 1rem 2.3rem;
  border-top: 1px solid var(--line);
  display: grid;
  gap: 0.4rem;
  color: var(--warn);
}

.row + .row {
  border-top: 1px solid var(--line);
}

.row[data-severity="warn"] { background: var(--warn-tint); }
.row[data-severity="err"] { background: var(--err-tint); }

dt {
  color: var(--muted);
  font-size: 0.875rem;
  font-weight: 500;
}

dd {
  margin: 0;
  display: grid;
  gap: 0.35rem;
}

.value {
  font-size: 1.0625rem;
  font-weight: 600;
  overflow-wrap: anywhere;
  white-space: pre-line;
}

.value.mono {
  font-size: 1rem;
}

.value.empty {
  color: var(--muted);
  font-weight: 500;
  font-style: italic;
}

.note {
  display: flex;
  align-items: flex-start;
  gap: 0.4rem;
  font-size: 0.9375rem;
  color: var(--warn);
}

.row[data-severity="err"] .note {
  color: var(--err);
}

.note :deep(svg) {
  flex: none;
  margin-top: 0.2rem;
}

.tips,
.others {
  padding: 1.1rem 1.1rem 1.2rem;
}

.tips ul,
.others ul {
  margin: 0.6rem 0 0;
  padding-left: 1.2rem;
  display: grid;
  gap: 0.5rem;
}

.technical {
  border-radius: var(--radius);
  border: 1px solid var(--line);
  background: var(--surface);
}

.technical summary {
  cursor: pointer;
  padding: 0.95rem 1.1rem;
  font-weight: 600;
  min-height: 48px;
}

.technical dl {
  margin: 0;
  padding: 0 1.1rem 1rem;
  display: grid;
  gap: 0.6rem;
}

.technical dl > div {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
}

.technical dd {
  display: block;
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.privacy {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.4rem;
  color: var(--muted);
  font-size: 0.9375rem;
  text-align: center;
}

.actions {
  position: sticky;
  bottom: 0;
  display: grid;
  gap: 0.6rem;
  margin-top: auto;
  padding: 0.9rem 1rem calc(0.9rem + var(--safe-bottom));
  background: linear-gradient(to top, var(--paper) 72%, rgb(243 244 247 / 0));
}

.btn-text {
  justify-self: center;
  min-height: 44px;
  padding: 0 1rem;
  border: 0;
  background: none;
  color: var(--accent);
  font: inherit;
  font-weight: 600;
  cursor: pointer;
  border-radius: 8px;
}

.btn-text:hover {
  text-decoration: underline;
  text-underline-offset: 3px;
}
</style>
