import json, re, math
from collections import defaultdict

EN_TO_HE = {
 'q':'/', 'w':"'", 'e':'ק','r':'ר','t':'א','y':'ט','u':'ו','i':'ן','o':'ם','p':'פ',
 'a':'ש','s':'ד','d':'ג','f':'כ','g':'ע','h':'י','j':'ח','k':'ל','l':'ך',
 'z':'ז','x':'ס','c':'ב','v':'ה','b':'נ','n':'מ','m':'צ',
 ',':'ת','.':'ץ','/':'.', "'":',', ';':'ף'
}
HE_TO_EN = {v:k for k,v in EN_TO_HE.items() if re.match(r'[\u05D0-\u05EA]', v)}
print("HE_TO_EN coverage:", len(HE_TO_EN), "letters")

def hebrew_to_raw(word):
    out = []
    for ch in word:
        if ch not in HE_TO_EN:
            return None
        out.append(HE_TO_EN[ch])
    return ''.join(out)

# ---- load English frequency list ----
en_words = []
with open('FrequencyWords-master/content/2016/en/en_50k.txt', encoding='utf-8') as f:
    for line in f:
        parts = line.strip().split(' ')
        if len(parts) != 2: continue
        w, c = parts[0], int(parts[1])
        if re.fullmatch(r"[a-z']{2,}", w) and re.search(r'[a-z]', w):
            en_words.append((w, c))
en_words = en_words[:8000]
print("english words kept:", len(en_words))

# ---- load Hebrew frequency list, convert to raw keys ----
he_words_raw = []
with open('FrequencyWords-master/content/2016/he/he_50k.txt', encoding='utf-8') as f:
    for line in f:
        parts = line.strip().split(' ')
        if len(parts) != 2: continue
        w, c = parts[0], int(parts[1])
        if len(w) < 2: continue
        raw = hebrew_to_raw(w)
        if raw:
            he_words_raw.append((raw, c))
he_words_raw = he_words_raw[:8000]
print("hebrew words kept:", len(he_words_raw))
print("sample hebrew->raw:", he_words_raw[:10])

def build_bigrams(word_counts):
    counts = defaultdict(lambda: defaultdict(int))
    totals = defaultdict(int)
    for w, c in word_counts:
        weight = int(math.log2(c + 2))  # dampen dominance of hyper-frequent words
        seq = '^' + w + '$'
        for i in range(len(seq) - 1):
            a, b = seq[i], seq[i+1]
            counts[a][b] += weight
            totals[a] += weight
    return counts, totals

en_counts, en_totals = build_bigrams(en_words)
he_counts, he_totals = build_bigrams(he_words_raw)

ALPHABET = list('abcdefghijklmnopqrstuvwxyz') + [',', '.', "'", ';'] + ['^', '$']
V = len(ALPHABET)
ALPHA = 0.5  # smoothing

def to_logprob_table(counts, totals):
    table = {}
    for a in ALPHABET:
        table[a] = {}
        tot = totals.get(a, 0)
        for b in ALPHABET:
            c = counts.get(a, {}).get(b, 0)
            p = (c + ALPHA) / (tot + ALPHA * V)
            table[a][b] = round(math.log(p), 3)
    return table

en_table = to_logprob_table(en_counts, en_totals)
he_table = to_logprob_table(he_counts, he_totals)

# exact-match fast paths
english_whitelist = sorted(set(w for w, c in en_words[:4000]))
hebrew_raw_whitelist = sorted(set(w for w, c in he_words_raw[:4000]))

out = {
    "en": en_table,
    "he": he_table,
    "enWhitelist": english_whitelist,
    "heRawWhitelist": hebrew_raw_whitelist
}
with open('model.json', 'w', encoding='utf-8') as f:
    json.dump(out, f, ensure_ascii=False, separators=(',', ':'))

import os
print("model.json size (KB):", os.path.getsize('model.json') / 1024)
