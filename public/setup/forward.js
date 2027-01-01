// killertools.net/setup/download: starts the download and says so, in the visitor's language and theme.
// Without this file the page is its four links.
(function () {
  const TEXTS = {
    'en': ['Your download has started.', 'If it hasn\'t started, [click here].', 'Other downloads'],
    'de': ['Ihr Download wurde gestartet.', 'Falls er nicht gestartet ist, [klicken Sie hier].', 'Weitere Downloads'],
    'fr': ['Votre téléchargement a commencé.', 'S\'il n\'a pas commencé, [cliquez ici].', 'Autres téléchargements'],
    'es': ['Tu descarga ha comenzado.', 'Si no ha comenzado, [haz clic aquí].', 'Otras descargas'],
    'it': ['Il download è iniziato.', 'Se non è iniziato, [fai clic qui].', 'Altri download'],
    'nl': ['Je download is gestart.', 'Als hij niet is gestart, [klik dan hier].', 'Andere downloads'],
    'pt': ['Seu download começou.', 'Se ele não começou, [clique aqui].', 'Outros downloads'],
    'no': ['Nedlastingen har startet.', 'Hvis den ikke har startet, [klikk her].', 'Andre nedlastinger'],
    'sv': ['Nedladdningen har startat.', 'Om den inte har startat, [klicka här].', 'Andra nedladdningar'],
    'pl': ['Pobieranie się rozpoczęło.', 'Jeśli się nie rozpoczęło, [kliknij tutaj].', 'Inne pliki do pobrania'],
    'cs': ['Stahování začalo.', 'Pokud nezačalo, [klikněte sem].', 'Další soubory ke stažení'],
    'sl': ['Prenos se je začel.', 'Če se ni začel, [kliknite tukaj].', 'Drugi prenosi'],
    'hu': ['A letöltés elindult.', 'Ha nem indult el, [kattintson ide].', 'További letöltések'],
    'tr': ['İndirme başladı.', 'Başlamadıysa [buraya tıklayın].', 'Diğer indirmeler'],
    'ru': ['Загрузка началась.', 'Если она не началась, [нажмите здесь].', 'Другие загрузки'],
    'uk': ['Завантаження почалося.', 'Якщо воно не почалося, [натисніть тут].', 'Інші завантаження'],
    'kk': ['Жүктеу басталды.', 'Егер басталмаса, [осы жерді басыңыз].', 'Басқа файлдар'],
    'th': ['เริ่มดาวน์โหลดแล้ว', 'หากยังไม่เริ่ม [คลิกที่นี่]', 'ดาวน์โหลดอื่นๆ'],
    'vi': ['Quá trình tải xuống đã bắt đầu.', 'Nếu chưa bắt đầu, [hãy nhấp vào đây].', 'Các bản tải xuống khác'],
    'id': ['Unduhan Anda telah dimulai.', 'Jika belum dimulai, [klik di sini].', 'Unduhan lainnya'],
    'ja': ['ダウンロードが始まりました。', '始まっていない場合は、[ここをクリック]してください。', 'その他のダウンロード'],
    'ko': ['다운로드가 시작되었습니다.', '시작되지 않았다면 [여기를 클릭하세요].', '다른 다운로드'],
    'zh': ['下载已开始。', '如果没有开始，请[点击这里]。', '其他下载'],
    'zh-TW': ['下載已開始。', '如果沒有開始，請[按這裡]。', '其他下載'],
    'bn': ['আপনার ডাউনলোড শুরু হয়েছে।', 'শুরু না হলে [এখানে ক্লিক করুন]।', 'অন্যান্য ডাউনলোড'],
    'hi': ['आपका डाउनलोड शुरू हो गया है।', 'अगर यह शुरू नहीं हुआ है, तो [यहाँ क्लिक करें]।', 'अन्य डाउनलोड'],
    'ar': ['بدأ التنزيل.', 'إذا لم يبدأ، [فانقر هنا].', 'تنزيلات أخرى'],
    'he': ['ההורדה התחילה.', 'אם היא לא התחילה, [לחצו כאן].', 'הורדות נוספות'],
    'fa': ['دانلود شما شروع شد.', 'اگر شروع نشده است، [اینجا کلیک کنید].', 'دانلودهای دیگر'],
    'ur': ['آپ کا ڈاؤن لوڈ شروع ہو گیا ہے۔', 'اگر شروع نہیں ہوا تو [یہاں کلک کریں]۔', 'دیگر ڈاؤن لوڈز'],
  };
  const WAIT = 5000;
  const root = document.documentElement;

  // Windows gets its file. Everything else goes to the setup page, which is told what the browser says about the system.
  // An address that names a file, like #windows or #deb, always gets that file.
  const agent = navigator.userAgent;
  const named = /^#(windows|killermcp|deb|rpm|appimage)$/.exec(location.hash);
  const file = named ? named[1] : /Windows NT/.test(agent) ? 'windows' : '';
  if (!file) {
    const linux = /Linux/.test(agent) && !/Android/.test(agent);
    const system = linux ? (/Ubuntu|Debian|Fedora|openSUSE/i.exec(agent) || ['linux'])[0].toLowerCase() : 'other';
    location.replace(`/setup/?system=${system}`);
    return;
  }

  function saved(name) {
    try {
      return (localStorage.getItem(name) || '').replace(/^"|"$/g, '');
    }
    catch {
      return '';
    }
  }

  // The language chosen on the site, or else the browser's first one that the site has.
  function language() {
    const wanted = [saved('locale')].concat(navigator.languages || navigator.language || []);
    for (const tag of wanted) {
      if (TEXTS[tag]) {
        return tag;
      }
      if (/^zh-(?:Hant|HK|MO|TW)/i.test(tag)) {
        return 'zh-TW';
      }
      const short = tag.split('-')[0].toLowerCase().replace(/^n[bn]$/, 'no');
      if (TEXTS[short]) {
        return short;
      }
    }
    return 'en';
  }

  // The look chosen on the site. forward.css has the colors, and a first visit's look when nothing is saved.
  // The themes with eight colors (src/eight-colors.ts) have them all there. Some of their colors were themes of their own.
  const old = { blood: ['bruised', 'red'], greed: ['bruised', 'green'], cyanotic: ['bruised', 'blue'], malaise: ['delirium', 'teal'], ectoplasm: ['delirium', 'purple'] }[saved('kt-theme')];
  const theme = old ? old[0] : saved('kt-theme');
  const eight = { bruised: ['kt-br-accent', 'red'], mourning: ['kt-mo-accent', 'purple'], delirium: ['kt-de-accent', 'red'], sepulchre: ['kt-se-accent', 'teal'] }[theme];
  if (eight) {
    root.setAttribute('data-kt-accent', old ? old[1] : saved(eight[0]) || eight[1]);
  }
  if (theme) {
    root.setAttribute('data-kt-theme', theme);
    const accent = saved('kt-av').split('|');
    if (/^(?:dark|light|black|trashpolka|exposure)$/.test(theme) && accent.length > 3) {
      root.style.setProperty('--accent', accent[0]);
      root.style.setProperty('--accent-rgb', accent[2]);
      root.style.setProperty('--ink', accent[3]);
      // Exposure's accent colors the page as well
      if (theme === 'exposure' && accent[4]) {
        root.style.setProperty('--bg', accent[4]);
      }
    }
  }
  // landing-ink.js draws the marker stroke behind the heading while this is set.
  root.toggleAttribute('data-yellow-outline', theme === 'light');
  if (saved('kt-grain') === 'false') {
    root.setAttribute('data-kt-grain', 'off');
  }

  const lang = language();
  root.lang = lang;
  root.dir = /^(?:ar|he|fa|ur)$/.test(lang) ? 'rtl' : 'ltr';
  root.setAttribute('data-file', file);

  document.addEventListener('DOMContentLoaded', () => {
    const [started, retry, others] = TEXTS[lang];
    const picked = document.getElementById(file);
    const address = picked.href;
    document.getElementById('started').textContent = started;
    document.getElementById('name').textContent = address.split('/').pop();
    document.getElementById('system').textContent = picked.querySelector('small').textContent;
    document.getElementById('others').textContent = others;
    // KillerMCP's file is Windows' file under another name, so then that one goes too.
    picked.remove();
    if (file === 'killermcp') {
      document.getElementById('windows').remove();
    }

    const line = document.getElementById('retry');
    const [before, words, after] = retry.split(/[[\]]/);
    const link = document.createElement('a');
    link.href = address;
    link.textContent = words;
    line.append(before, link, after);
    root.setAttribute('data-ready', '');

    // Not before the page is complete, or a browser may stop loading the rest of it.
    const start = () => {
      location.replace(address);
      // A page isn't told whether a download began, so the line comes after a fixed time.
      setTimeout(() => root.setAttribute('data-waited', ''), WAIT);
    };
    if (document.readyState === 'complete') {
      start();
    }
    else {
      addEventListener('load', start, { once: true });
    }
  });
})();
