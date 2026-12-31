<script setup lang="ts">
import { NDropdown } from 'naive-ui';
import { h } from 'vue';

const { availableLocales, locale, t } = useI18n({ useScope: 'global' });
// English pinned on top; the rest alphabetical by ISO locale code.
const localeOrder = ['en', 'ar', 'bn', 'cs', 'de', 'es', 'fa', 'fr', 'he', 'hi', 'hu', 'id', 'it', 'ja', 'kk', 'ko', 'nl', 'no', 'pl', 'pt', 'ru', 'sl', 'sv', 'th', 'tr', 'uk', 'ur', 'vi', 'zh', 'zh-TW'];
// Arabic, Hebrew, Persian and Urdu mirror the page, so the menu opens from the
// flag's other side to stay on screen.
const rtlLocales = ['ar', 'he', 'fa', 'ur'];
const localeCodes: Record<string, string> = {
  'en': 'en-US',
  'ar': 'ar',
  'bn': 'bn-BD',
  'cs': 'cs-CZ',
  'de': 'de-DE',
  'es': 'es-ES',
  'fa': 'fa-IR',
  'fr': 'fr-FR',
  'he': 'he-IL',
  'hi': 'hi-IN',
  'hu': 'hu-HU',
  'id': 'id-ID',
  'it': 'it-IT',
  'ja': 'ja-JP',
  'kk': 'kk-KZ',
  'ko': 'ko-KR',
  'nl': 'nl-NL',
  'no': 'nb-NO',
  'pl': 'pl-PL',
  'pt': 'pt-BR',
  'ru': 'ru-RU',
  'sl': 'sl-SI',
  'sv': 'sv-SE',
  'th': 'th-TH',
  'tr': 'tr-TR',
  'uk': 'uk-UA',
  'ur': 'ur-PK',
  'vi': 'vi-VN',
  'zh': 'zh-CN',
  'zh-TW': 'zh-TW',
};
const localesLong: Record<string, string> = {
  en: 'English',
  de: 'Deutsch',
  es: 'Español',
  fr: 'Français',
  ja: '日本語',
  kk: 'Қазақша',
  ko: '한국어',
  ru: 'Русский',
  sl: 'Slovenščina',
  sv: 'Svenska',
  nl: 'Nederlands',
  th: 'ไทย',
  tr: 'Türkçe',
  vi: 'Tiếng Việt',
  zhTW: '繁體中文',
  zh: '简体中文',
  bn: 'বাংলা',
  cs: 'Čeština',
  pl: 'Polski',
  hu: 'Magyar',
  it: 'Italiano',
  no: 'Norsk',
  pt: 'Português',
  uk: 'Українська',
  ar: 'العربية',
  he: 'עברית',
  fa: 'فارسی',
  ur: 'اردو',
  hi: 'हिन्दी',
  id: 'Bahasa Indonesia',
};

const flags: Record<string, string> = {
  en: '<svg viewBox="0 0 24 24"><rect width="24" height="24" fill="#fff"/><g fill="#b22234"><rect width="24" height="1.85"/><rect y="3.7" width="24" height="1.85"/><rect y="7.4" width="24" height="1.85"/><rect y="11.1" width="24" height="1.85"/><rect y="14.8" width="24" height="1.85"/><rect y="18.5" width="24" height="1.85"/><rect y="22.2" width="24" height="1.8"/></g><rect width="11" height="12.95" fill="#3c3b6e"/></svg>',
  es: '<svg viewBox="0 0 24 24"><rect width="24" height="24" fill="#c60b1e"/><rect y="6" width="24" height="12" fill="#ffc400"/></svg>',
  de: '<svg viewBox="0 0 24 24"><rect width="24" height="8" fill="#000"/><rect y="8" width="24" height="8" fill="#dd0000"/><rect y="16" width="24" height="8" fill="#ffce00"/></svg>',
  fr: '<svg viewBox="0 0 24 24"><rect width="8" height="24" fill="#0055a4"/><rect x="8" width="8" height="24" fill="#fff"/><rect x="16" width="8" height="24" fill="#ef4135"/></svg>',
  ja: '<svg viewBox="0 0 24 24"><rect width="24" height="24" fill="#fff"/><circle cx="12" cy="12" r="7" fill="#bc002d"/></svg>',
  kk: '<svg viewBox="0 0 24 24"><rect width="24" height="24" fill="#00afca"/><circle cx="12" cy="12" r="4.5" fill="#f6d34a"/><g stroke="#f6d34a" stroke-width="1"><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/></g></svg>',
  ko: '<svg viewBox="0 0 24 24"><rect width="24" height="24" fill="#fff"/><g transform="rotate(34 12 12)"><circle cx="12" cy="12" r="5.2" fill="#0047a0"/><path d="M6.8 12a5.2 5.2 0 0 1 10.4 0a2.6 2.6 0 0 0-5.2 0a2.6 2.6 0 0 1-5.2 0Z" fill="#cd2e3a"/></g><g fill="#000"><g transform="translate(4.3 4.3) rotate(-45)"><rect x="-1.8" y="-1.75" width="3.6" height=".7"/><rect x="-1.8" y="-.35" width="3.6" height=".7"/><rect x="-1.8" y="1.05" width="3.6" height=".7"/></g><g transform="translate(4.3 19.7) rotate(45)"><rect x="-1.8" y="-1.75" width="3.6" height=".7"/><rect x="-1.8" y="-.35" width="1.5" height=".7"/><rect x=".3" y="-.35" width="1.5" height=".7"/><rect x="-1.8" y="1.05" width="3.6" height=".7"/></g><g transform="translate(19.7 4.3) rotate(45)"><rect x="-1.8" y="-1.75" width="1.5" height=".7"/><rect x=".3" y="-1.75" width="1.5" height=".7"/><rect x="-1.8" y="-.35" width="3.6" height=".7"/><rect x="-1.8" y="1.05" width="1.5" height=".7"/><rect x=".3" y="1.05" width="1.5" height=".7"/></g><g transform="translate(19.7 19.7) rotate(-45)"><rect x="-1.8" y="-1.75" width="1.5" height=".7"/><rect x=".3" y="-1.75" width="1.5" height=".7"/><rect x="-1.8" y="-.35" width="1.5" height=".7"/><rect x=".3" y="-.35" width="1.5" height=".7"/><rect x="-1.8" y="1.05" width="1.5" height=".7"/><rect x=".3" y="1.05" width="1.5" height=".7"/></g></g></svg>',
  nl: '<svg viewBox="0 0 24 24"><rect width="24" height="8" fill="#ae1c28"/><rect y="8" width="24" height="8" fill="#fff"/><rect y="16" width="24" height="8" fill="#21468b"/></svg>',
  th: '<svg viewBox="0 0 24 24"><rect width="24" height="24" fill="#a51931"/><rect y="4" width="24" height="16" fill="#f4f5f8"/><rect y="8" width="24" height="8" fill="#2d2a4a"/></svg>',
  sv: '<svg viewBox="0 0 24 24"><rect width="24" height="24" fill="#006aa7"/><rect x="7" width="4" height="24" fill="#fecc00"/><rect y="10" width="24" height="4" fill="#fecc00"/></svg>',
  ru: '<svg viewBox="0 0 24 24"><rect width="24" height="8" fill="#fff"/><rect y="8" width="24" height="8" fill="#0039a6"/><rect y="16" width="24" height="8" fill="#d52b1e"/></svg>',
  sl: '<svg viewBox="0 0 24 24"><rect width="24" height="8" fill="#fff"/><rect y="8" width="24" height="8" fill="#005da4"/><rect y="16" width="24" height="8" fill="#ed1c24"/><path d="M4 4h7v6c0 3-3.5 5-3.5 5S4 13 4 10Z" fill="#005da4" stroke="#ed1c24" stroke-width=".5"/><path d="m5 10 1.5-2 1 1 1-1 1.5 2v1H5Z" fill="#fff"/></svg>',
  tr: '<svg viewBox="0 0 24 24"><rect width="24" height="24" fill="#e30a17"/><circle cx="9.5" cy="12" r="5" fill="#fff"/><circle cx="11" cy="12" r="4" fill="#e30a17"/><polygon points="15.5,9.4 16.12,11.15 17.97,11.2 16.5,12.32 17.03,14.1 15.5,13.05 13.97,14.1 14.5,12.32 13.03,11.2 14.88,11.15" fill="#fff"/></svg>',
  vi: '<svg viewBox="0 0 24 24"><rect width="24" height="24" fill="#da251d"/><polygon points="12,4.5 13.76,9.93 19.47,9.93 14.86,13.28 16.62,18.72 12,15.36 7.38,18.72 9.14,13.28 4.53,9.93 10.24,9.93" fill="#ff0"/></svg>',
  zhTW: '<svg viewBox="0 0 24 24"><rect width="24" height="24" fill="#fe0000"/><rect width="12" height="12" fill="#000095"/><polygon points="6,3 7.2,6.6 11,6.6 7.9,8.8 9.1,12.4 6,10.2 2.9,12.4 4.1,8.8 1,6.6 4.8,6.6" fill="#fff"/></svg>',
  zh: '<svg viewBox="0 0 24 24"><rect width="24" height="24" fill="#de2910"/><polygon points="4,3 4.9,5.6 7.6,5.6 5.4,7.3 6.2,9.9 4,8.3 1.8,9.9 2.6,7.3 0.4,5.6 3.1,5.6" fill="#ffde00"/></svg>',
  bn: '<svg viewBox="0 0 24 24"><rect width="24" height="24" fill="#006a4e"/><circle cx="10.5" cy="12" r="6" fill="#f42a41"/></svg>',
  cs: '<svg viewBox="0 0 24 24"><rect width="24" height="12" fill="#fff"/><rect y="12" width="24" height="12" fill="#d7141a"/><polygon points="0,0 12,12 0,24" fill="#11457e"/></svg>',
  pl: '<svg viewBox="0 0 24 24"><rect width="24" height="12" fill="#fff"/><rect y="12" width="24" height="12" fill="#dc143c"/></svg>',
  hu: '<svg viewBox="0 0 24 24"><rect width="24" height="8" fill="#ce2939"/><rect y="8" width="24" height="8" fill="#fff"/><rect y="16" width="24" height="8" fill="#477050"/></svg>',
  it: '<svg viewBox="0 0 24 24"><rect width="8" height="24" fill="#009246"/><rect x="8" width="8" height="24" fill="#fff"/><rect x="16" width="8" height="24" fill="#ce2b37"/></svg>',
  no: '<svg viewBox="0 0 24 24"><rect width="24" height="24" fill="#ba0c2f"/><rect x="6" width="6" height="24" fill="#fff"/><rect y="9" width="24" height="6" fill="#fff"/><rect x="7.5" width="3" height="24" fill="#00205b"/><rect y="10.5" width="24" height="3" fill="#00205b"/></svg>',
  pt: '<svg viewBox="0 0 24 24"><rect width="24" height="24" fill="#009c3b"/><polygon points="12,3.5 21.5,12 12,20.5 2.5,12" fill="#ffdf00"/><circle cx="12" cy="12" r="4.6" fill="#002776"/></svg>',
  uk: '<svg viewBox="0 0 24 24"><rect width="24" height="12" fill="#0057b7"/><rect y="12" width="24" height="12" fill="#ffd700"/></svg>',
  ar: '<svg viewBox="0 0 24 24"><rect width="24" height="24" fill="#007a3d"/><text x="12" y="12.5" text-anchor="middle" dominant-baseline="central" font-family="Segoe UI, Tahoma, sans-serif" font-size="16" fill="#fff">ع</text></svg>',
  he: '<svg viewBox="0 0 24 24"><rect width="24" height="24" fill="#fff"/><rect y="3.5" width="24" height="3" fill="#0038b8"/><rect y="17.5" width="24" height="3" fill="#0038b8"/><path d="M12 8.2 15.3 13.9 8.7 13.9Z M12 15.8 8.7 10.1 15.3 10.1Z" fill="none" stroke="#0038b8" stroke-width="1"/></svg>',
  fa: '<svg viewBox="0 0 24 24"><rect width="24" height="8" fill="#239f40"/><rect y="8" width="24" height="8" fill="#fff"/><rect y="16" width="24" height="8" fill="#da0000"/><path d="M12 9.2v5.6M10.4 9.8a2.4 2.4 0 0 0 0 4.4M13.6 9.8a2.4 2.4 0 0 1 0 4.4" fill="none" stroke="#da0000" stroke-width=".9"/></svg>',
  ur: '<svg viewBox="0 0 24 24"><rect width="24" height="24" fill="#01411c"/><rect width="6" height="24" fill="#fff"/><circle cx="14.6" cy="12.4" r="5" fill="#fff"/><circle cx="16" cy="11.2" r="4.3" fill="#01411c"/><polygon points="18,7.9 18.38,8.97 19.52,9.01 18.62,9.7 18.94,10.79 18,10.15 17.06,10.79 17.38,9.7 16.48,9.01 17.62,8.97" fill="#fff"/></svg>',
  hi: '<svg viewBox="0 0 24 24"><rect width="24" height="8" fill="#ff9933"/><rect y="8" width="24" height="8" fill="#fff"/><rect y="16" width="24" height="8" fill="#138808"/><circle cx="12" cy="12" r="2.8" fill="none" stroke="#000080" stroke-width=".7"/><path d="M12 9.2v5.6M9.2 12h5.6M10 10l4 4M14 10l-4 4" stroke="#000080" stroke-width=".4"/></svg>',
  id: '<svg viewBox="0 0 24 24"><rect width="24" height="12" fill="#ce1126"/><rect y="12" width="24" height="12" fill="#fff"/></svg>',
};

function displayKey(code: string) {
  return code === 'zh-TW' ? 'zhTW' : code;
}

function localeRank(code: string) {
  const rank = localeOrder.indexOf(code);
  return rank < 0 ? localeOrder.length : rank;
}

const localeOptions = computed(() =>
  [...availableLocales].sort((a, b) => localeRank(a) - localeRank(b)).map((code, i) => ({
    label: () => h('span', { class: 'locale-menu-name' }, [
      h('span', localesLong[displayKey(code)] ?? code),
      h('span', { class: 'locale-code' }, localeCodes[code] ?? code),
    ]),
    props: code === locale.value ? { 'aria-current': 'true' } : undefined,
    // Neither the next one below nor the one beside it, 10 or 15 further on, has the same shape
    icon: () => h('span', { 'class': `kt-quad kt-quad-${(i + Math.floor(i / 5)) % 5 + 1} locale-menu-flag`, 'aria-hidden': 'true' }, [
      h('span', {
        class: 'kt-quad-art',
        innerHTML: (flags[displayKey(code)] ?? flags.en).replace('<svg ', '<svg width="100%" height="100%" '),
      }),
    ]),
    key: code,
  })),
);

function selectLocale(code: string) {
  locale.value = code;
}
</script>

<template>
  <NDropdown
    trigger="click"
    class="locale-menu"
    :placement="rtlLocales.includes(locale) ? 'bottom-start' : 'bottom-end'"
    :options="localeOptions"
    @select="selectLocale"
  >
    <button type="button" class="kt-quad-button locale-selector" :aria-label="`${t('components.localeSelector.language')}: ${localesLong[displayKey(locale)] ?? locale}`">
      <span class="kt-quad kt-quad-3" aria-hidden="true">
        <span class="kt-quad-art" v-html="flags[displayKey(locale)] ?? flags.en" />
      </span>
    </button>
  </NDropdown>
</template>

<style>
/* The menu is teleported to body, so these rules cannot be scoped. It never runs
   past the bottom of the window: it scrolls on its own without dragging the page.
   The 30 languages stand in three columns of 10, or in two of 15 where three have no
   room, and each column runs from the top down. Sides use logical properties so the
   divider and insets mirror in right to left languages. */
/* The menus' face. Its usual fallback is Courier New, which stretches Arabic and Hebrew letters. */
.locale-menu-name { display: flex; justify-content: space-between; gap: 12px; font-family: 'KtKiller', 'Segoe UI', system-ui, sans-serif; }
.locale-code { opacity: 0.6; }
.kt-quad.locale-menu-flag { width: 21PX; height: 20PX; }
.locale-menu.n-dropdown-menu {
  display: grid;
  grid-auto-flow: column;
  grid-template-rows: repeat(10, auto);
  grid-auto-columns: minmax(0, 1fr);
  column-gap: 8px;
  max-width: calc(100vw - 16px);
  max-height: calc(100dvh - 80px);
  /* The hover highlight is inset 4px on each side of a row but runs its full
     height, so the sides get 4px less than the top and bottom. With the 1px
     frame that puts every highlight 8px from the menu edge on all four sides. */
  padding: 7px 3px !important;
  overflow-y: auto;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
}
.locale-menu.n-dropdown-menu .n-dropdown-option-body__prefix {
  /* Flag 7px inside the highlight, 8px before the name */
  flex: none;
  width: 40PX !important;
  padding-inline-start: 11PX;
  justify-content: flex-start !important;
}
.locale-menu.n-dropdown-menu .n-dropdown-option-body__suffix {
  min-width: 0 !important;
  /* Code column ends 8px inside the highlight (4px inset + 8px) */
  padding: 0 !important;
  padding-inline-end: 12px !important;
}

/* The current language is a selected piece, as in the site's own lists (kt-cut-paper.css) */
html[data-kt-theme] .locale-menu.n-dropdown-menu .n-dropdown-option-body[aria-current].n-dropdown-option-body::before { background: var(--kt-selection) !important; }
html[data-kt-theme] .locale-menu.n-dropdown-menu .n-dropdown-option-body[aria-current].n-dropdown-option-body--pending::before { background: linear-gradient(var(--kt-selection-hover), var(--kt-selection-hover)), var(--kt-selection) !important; }
.locale-menu [aria-current] .locale-menu-name { color: var(--kt-selection-text); }
.locale-menu [aria-current] .locale-code { opacity: 0.85; }

@media (max-width: 765px) {
  .locale-menu.n-dropdown-menu {
    grid-template-rows: repeat(15, auto);
    column-gap: 0;
  }
  /* Subtle divider between the columns, like the apps' two-column menus: a few px
     of air on each side (8px to the highlight), fading out at the first and last rows. */
  .locale-menu.n-dropdown-menu > .n-dropdown-option:nth-child(-n + 15) {
    --kt-locale-divider: var(--kt-menu-border, rgba(255, 255, 255, 0.12));
    padding-inline-end: 4px;
    border-inline-end: 1px solid var(--kt-locale-divider);
  }
  .locale-menu.n-dropdown-menu > .n-dropdown-option:nth-child(n + 16) {
    margin-inline-start: 4px;
  }
  .locale-menu.n-dropdown-menu > .n-dropdown-option:first-child {
    border-image: linear-gradient(to bottom, transparent, var(--kt-locale-divider)) 1;
  }
  .locale-menu.n-dropdown-menu > .n-dropdown-option:nth-child(15) {
    border-image: linear-gradient(to bottom, var(--kt-locale-divider), transparent) 1;
  }
}
/* On a phone the flag button sits about 48px in from the window's end edge, so
   the end-anchored menu would run off the far side. Slide it into that spare room.
   Its rows are as tight as Bahasa Indonesia needs at 375px. */
@media (max-width: 420px) {
  .locale-menu.n-dropdown-menu {
    margin-inline-end: -40px;
  }
  .locale-menu.n-dropdown-menu .n-dropdown-option-body {
    font-size: 12.5px !important;
  }
  .locale-menu.n-dropdown-menu .n-dropdown-option-body__label > span {
    gap: 6px !important;
  }
  .locale-menu.n-dropdown-menu .n-dropdown-option-body__prefix {
    width: 34PX !important;
    padding-inline-start: 7PX;
  }
  .locale-menu.n-dropdown-menu .n-dropdown-option-body__suffix {
    padding-inline-end: 7px !important;
  }
}
/* The smallest phones have room for the languages' names and not for their codes */
@media (max-width: 359px) {
  .locale-menu .locale-code { display: none; }
}
</style>
