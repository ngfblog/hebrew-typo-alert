(function () {
  'use strict';

  // ---- הגדרות ברירת מחדל (ניתנות לשינוי דרך הפופאפ, נשמרות ב-storage) ----
  let settings = {
    enabled: true,
    minWordLength: 3,   // מתחת לאורך הזה (בלי סימני פיסוק) לא בודקים
    threshold: 3.0,      // כמה יותר "עברי" מ"אנגלי" צריך הניקוד כדי להתריע
    volume: 0.15,
    showBanner: true,
    highlightField: true
  };

  chrome.storage.sync.get(settings, (stored) => {
    settings = Object.assign(settings, stored);
  });
  chrome.storage.onChanged.addListener((changes) => {
    for (const key in changes) settings[key] = changes[key].newValue;
  });

  let lastAlertedWord = '';
  let audioCtx = null;

  function beep() {
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 880;
      gain.gain.value = settings.volume;
      osc.connect(gain).connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.14);
    } catch (e) { /* מדיניות autoplay וכו' - מתעלמים בשקט */ }
  }

  let banner = null;
  function showBanner(rawWord, hebrewWord) {
    if (!settings.showBanner) return;
    if (!banner) {
      banner = document.createElement('div');
      banner.setAttribute('dir', 'rtl');
      Object.assign(banner.style, {
        position: 'fixed', top: '16px', left: '50%', transform: 'translateX(-50%)',
        background: '#222', color: '#fff', padding: '8px 14px', borderRadius: '8px',
        fontFamily: 'Arial, sans-serif', fontSize: '14px', zIndex: 2147483647,
        boxShadow: '0 2px 10px rgba(0,0,0,.35)', opacity: '0', transition: 'opacity .15s',
        pointerEvents: 'none'
      });
      document.documentElement.appendChild(banner);
    }
    banner.textContent = `⌨️ נראה שהמקלדת באנגלית: "${rawWord}" → "${hebrewWord}"`;
    banner.style.opacity = '1';
    clearTimeout(banner._t);
    banner._t = setTimeout(() => { banner.style.opacity = '0'; }, 2200);
  }

  function flashField(el) {
    if (!settings.highlightField || !el || !el.style) return;
    const prevOutline = el.style.outline;
    const prevOffset = el.style.outlineOffset;
    el.style.outline = '2px solid #e03131';
    el.style.outlineOffset = '1px';
    setTimeout(() => {
      el.style.outline = prevOutline;
      el.style.outlineOffset = prevOffset;
    }, 500);
  }

  // ---- מודל בי-גרם: הסתברות (לוג) שרצף אותיות שייך לשפה X ----
  // ^ ו-$ מסמנים תחילת/סוף מילה - כך שהמודל גם "יודע" אילו אותיות פותחות/
  // מסיימות מילה בכל שפה (כולל אותיות סופיות עבריות - ן ם ך ף ץ)
  function langLogProb(word, table) {
    const seq = '^' + word + '$';
    let total = 0;
    for (let i = 0; i < seq.length - 1; i++) {
      const a = seq[i], b = seq[i + 1];
      if (!table[a] || table[a][b] === undefined) return -999;
      total += table[a][b];
    }
    return total;
  }

  const ENGLISH_WHITELIST = new Set([...HTA_MODEL.enWhitelist, ...COMMON_ENGLISH_WORDS]);
  const HEBREW_RAW_WHITELIST = new Set(HTA_MODEL.heRawWhitelist);

  // תווים שנחשבים "בתוך מילה" - אותיות + סימנים שהם בעצם אותיות עבריות
  // סופיות/גרש כשמקלידים על מקלדת אנגלית (למשל ת נמצאת על מקש פסיק)
  const WORD_CHAR = /[a-zA-Z,.';]/;

  function looksLikeMistypedHebrew(rawWord) {
    const pureLetters = rawWord.replace(/[,.';]/g, '');
    if (pureLetters.length < 2) return null; // סף מוחלט - מתחת לזה אין מספיק מידע בכלל
    if (!/^[a-zA-Z]+$/.test(pureLetters)) return null;

    const lower = rawWord.toLowerCase();
    const pureLower = pureLetters.toLowerCase();

    // מסלול מהיר: מילה אנגלית נפוצה (אפילו עם פסיק/נקודה שנדבקו אחריה) - לא מתריעים
    if (ENGLISH_WHITELIST.has(pureLower)) return null;

    // מסלול מהיר: המילה (בדיוק, כולל סימני פיסוק) מופיעה ברשימת מילים
    // עבריות נפוצות אחרי המרה למקשים גולמיים - כמעט תמיד זו עברית אמיתית.
    // זה בודק תמיד, גם למילים קצרות (2 אותיות) - כי התאמה מדויקת ברשימה
    // אמינה גם כשהמודל הסטטיסטי מתקשה עם מילים קצרות מדי.
    if (HEBREW_RAW_WHITELIST.has(lower)) {
      return { hebrew: convertEnglishToHebrew(rawWord), confidence: 'high' };
    }

    // מכאן והלאה - המודל הסטטיסטי, שפחות אמין למילים קצרות, לכן מכבד
    // את סף האורך המינימלי מההגדרות
    if (pureLetters.length < settings.minWordLength) return null;

    // המקרה הכללי: מודל בי-גרם - כמה סביר שזו אנגלית מול כמה סביר שזו
    // עברית-שהוקלדה-באנגלית
    const enScore = langLogProb(lower, HTA_MODEL.en);
    const heScore = langLogProb(lower, HTA_MODEL.he);
    const diff = heScore - enScore;

    if (diff >= settings.threshold) {
      return { hebrew: convertEnglishToHebrew(rawWord), confidence: 'model', diff };
    }
    return null;
  }

  function getCurrentWord(target) {
    if (target && typeof target.value === 'string' && typeof target.selectionStart === 'number') {
      const pos = target.selectionStart;
      const value = target.value;
      let start = pos;
      while (start > 0 && WORD_CHAR.test(value[start - 1])) start--;
      return value.substring(start, pos);
    }
    // contenteditable - עורכי טקסט עשירים (כמו כאן ב-Claude, Gmail, Slack
    // וכו') לרוב מפרקים כל שורה למספר <span> פנימיים, כך שהתא הממוקד
    // (focusNode) הוא רק חתיכה קטנה, לא כל השורה. לכן משתמשים ב-Range
    // כדי לקרוא את כל הטקסט מתחילת אלמנט ה-contenteditable ועד הסמן.
    const sel = window.getSelection();
    if (!sel || !sel.rangeCount) return '';
    const range = sel.getRangeAt(0).cloneRange();

    let root = range.startContainer;
    while (root && !(root.nodeType === Node.ELEMENT_NODE && root.isContentEditable &&
           (!root.parentElement || !root.parentElement.isContentEditable))) {
      root = root.parentNode;
    }
    if (!root) return '';

    const preRange = document.createRange();
    preRange.selectNodeContents(root);
    preRange.setEnd(range.endContainer, range.endOffset);
    const textBefore = preRange.toString();

    let i = textBefore.length;
    while (i > 0 && WORD_CHAR.test(textBefore[i - 1])) i--;
    return textBefore.substring(i);
  }

  function isEditable(el) {
    if (!el) return false;
    const tag = el.tagName;
    if (tag === 'TEXTAREA') return true;
    if (tag === 'INPUT') {
      const type = (el.type || 'text').toLowerCase();
      return ['text', 'search', 'email', 'url', ''].includes(type);
    }
    return !!el.isContentEditable;
  }

  function handleInput(e) {
    if (!settings.enabled) return;
    const el = e.target;
    if (!isEditable(el)) return;

    const word = getCurrentWord(el);
    const key = word.toLowerCase();
    if (!word || key === lastAlertedWord) {
      if (!word) lastAlertedWord = '';
      return;
    }

    const result = looksLikeMistypedHebrew(word);
    if (result) {
      lastAlertedWord = key;
      beep();
      showBanner(word, result.hebrew);
      flashField(el);
    }
  }

  document.addEventListener('input', handleInput, true);
})();
