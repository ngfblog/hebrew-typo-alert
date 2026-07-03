const defaults = {
  enabled: true,
  volume: 0.15,
  minWordLength: 3,
  threshold: 3.0,
  showBanner: true,
  highlightField: true
};

const els = {
  enabled: document.getElementById('enabled'),
  sound: document.getElementById('sound'),
  banner: document.getElementById('banner'),
  highlight: document.getElementById('highlight'),
  volume: document.getElementById('volume'),
  minLen: document.getElementById('minLen'),
  threshold: document.getElementById('threshold')
};

const valEls = {
  volume: document.getElementById('volumeVal'),
  minLen: document.getElementById('minLenVal'),
  threshold: document.getElementById('thresholdVal')
};

function updateLabels() {
  valEls.volume.textContent = els.volume.value;
  valEls.minLen.textContent = els.minLen.value;
  valEls.threshold.textContent = els.threshold.value;
}

chrome.storage.sync.get(defaults, (s) => {
  els.enabled.checked = s.enabled;
  els.sound.checked = s.volume > 0;
  els.banner.checked = s.showBanner;
  els.highlight.checked = s.highlightField;
  els.volume.value = s.volume;
  els.minLen.value = s.minWordLength;
  els.threshold.value = s.threshold;
  updateLabels();
});

function save() {
  chrome.storage.sync.set({
    enabled: els.enabled.checked,
    volume: els.sound.checked ? parseFloat(els.volume.value) : 0,
    showBanner: els.banner.checked,
    highlightField: els.highlight.checked,
    minWordLength: parseInt(els.minLen.value, 10),
    threshold: parseFloat(els.threshold.value)
  });
  updateLabels();
}

Object.values(els).forEach(el => el.addEventListener('input', save));
Object.values(els).forEach(el => el.addEventListener('change', save));
