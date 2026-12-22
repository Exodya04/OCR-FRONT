import { createApp } from "vue";
import { registerSW } from "virtual:pwa-register";
import App from "./App.vue";
import "./styles.css";
import "./useInstallPrompt"; // escucha el aviso de instalación desde el arranque

registerSW({ immediate: true });
createApp(App).mount("#app");
