import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { createHead } from '@unhead/vue/client';
import { createPinia } from 'pinia';
import { registerSW } from 'virtual:pwa-register';
import { createApp } from 'vue';
import shadow from 'vue-shadow-dom';
import App from './App.vue';
import { i18nPlugin } from './plugins/i18n.plugin';
import { naive } from './plugins/naive.plugin';
import router from './router';
import { cutLargeCards } from './utils/cut-cards';
import { keepForOffline, refreshOpenedPages, rememberOpenedPages } from './utils/keepForOffline';
import { drawMarkerHeadings } from './utils/marker-headings';
import { followNewBuild } from './utils/newBuild';
import 'virtual:uno.css';
import '@/assets/kt-terminal.css';
import '@/assets/kt-cut-paper.css';
import '@/assets/kt-logo.css';
import '@/assets/kt-eight-colors.css';
import '@/assets/kt-trash-polka.css';
import '@/assets/kt-exposure.css';

// Pages come from the server first (public/sw-pages.js), but an open tab keeps
// its build until the worker notices a new one. Browsers only look on a full
// navigation, which a phone resuming a tab never does, so also check when the
// tab comes back into view and once an hour. autoUpdate then swaps in the new
// build, and followNewBuild decides when the page moves to it.
const newBuild = followNewBuild(router);

// The browser can start on the new worker before registerSW listens for it, and
// then onNeedReload never comes. The new worker taking over the page always
// shows. On a first visit there's no old worker, so that isn't a new build.
if (navigator.serviceWorker?.controller) {
  navigator.serviceWorker.addEventListener('controllerchange', () => newBuild.ready());
}
else {
  navigator.serviceWorker?.addEventListener('controllerchange', keepForOffline, { once: true });
}
rememberOpenedPages(router);
// Later, so it never slows down the page that's opening.
setTimeout(refreshOpenedPages, 5000, router);

registerSW({
  immediate: true,
  onNeedReload() {
    newBuild.ready();
  },
  onRegisteredSW(_url, registration) {
    if (!registration) {
      return;
    }
    const checkForUpdate = () => {
      if (!registration.installing && navigator.onLine) {
        registration.update().catch(() => {});
      }
    };
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        checkForUpdate();
      }
    });
    setInterval(checkForUpdate, 60 * 60 * 1000);
    newBuild.checkWith(checkForUpdate);
  },
});

// Android hardware/gesture back: go back in history instead of exiting the app.
// At the history root, minimize like a normal Android app.
if (Capacitor.isNativePlatform()) {
  CapacitorApp.addListener('backButton', ({ canGoBack }) => {
    if (canGoBack) {
      window.history.back();
    }
    else {
      CapacitorApp.minimizeApp();
    }
  });
}

const app = createApp(App);

app.use(createPinia());
app.use(createHead());
app.use(i18nPlugin);
app.use(router);
app.use(naive);
app.use(shadow);

app.mount('#app');
drawMarkerHeadings();
cutLargeCards();
