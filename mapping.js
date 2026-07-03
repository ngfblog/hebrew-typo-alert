// מיפוי מקלדת סטנדרטי - מקש פיזי (אנגלית) -> אות עברית
// זהה למיפוי הרשמי של פריסת המקלדת העברית בישראל
const EN_TO_HE = {
  q: '/', w: "'", e: 'ק', r: 'ר', t: 'א', y: 'ט', u: 'ו', i: 'ן', o: 'ם', p: 'פ',
  a: 'ש', s: 'ד', d: 'ג', f: 'כ', g: 'ע', h: 'י', j: 'ח', k: 'ל', l: 'ך',
  z: 'ז', x: 'ס', c: 'ב', v: 'ה', b: 'נ', n: 'מ', m: 'צ',
  ',': 'ת', '.': 'ץ', '/': '.', "'": ',', ';': 'ף'
};

function convertEnglishToHebrew(word) {
  let out = '';
  for (const ch of word.toLowerCase()) {
    out += EN_TO_HE[ch] !== undefined ? EN_TO_HE[ch] : ch;
  }
  return out;
}
