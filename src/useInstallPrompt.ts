import { computed, ref } from "vue";

/**
 * Botón "Instalar app".
 *
 * Edge, Chrome y Android avisan con `beforeinstallprompt` cuando la app se puede instalar; aquí
 * se guarda ese aviso para lanzarlo desde un botón propio. iPhone/iPad (Safari) no tienen ese
 * aviso: solo se instala desde Compartir → "Agregar a pantalla de inicio", así que ahí se
 * muestran las instrucciones. Si la app ya corre instalada, no se ofrece nada.
 *
 * El aviso puede llegar antes de que Vue monte la pantalla: por eso el listener se registra al
 * importar este módulo (lo importa `main.ts`).
 */

interface InstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const deferred = ref<InstallPromptEvent | null>(null);
const installed = ref(
  window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true,
);

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault(); // se muestra con el botón propio, no con la barra del navegador
  deferred.value = event as InstallPromptEvent;
});
window.addEventListener("appinstalled", () => {
  installed.value = true;
  deferred.value = null;
});

const isIos =
  /iPad|iPhone|iPod/.test(navigator.userAgent) ||
  // iPadOS se presenta como Mac, pero con pantalla táctil.
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

export function useInstallPrompt() {
  const canInstall = computed(() => !installed.value && deferred.value !== null);
  const showIosHint = computed(() => !installed.value && isIos);

  async function install() {
    const event = deferred.value;
    if (!event) return;
    deferred.value = null; // el aviso solo se puede usar una vez
    await event.prompt();
    const { outcome } = await event.userChoice;
    if (outcome === "accepted") installed.value = true;
  }

  return { canInstall, showIosHint, install };
}
