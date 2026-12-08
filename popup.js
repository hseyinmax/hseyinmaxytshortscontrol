const DEFAULTS = { autoScroll: true, speed: 1, showProgress: true };

const $ = (id) => document.getElementById(id);

function render(s) {
  $('autoScroll').checked = !!s.autoScroll;
  $('showProgress').checked = !!s.showProgress;
  document.querySelectorAll('#speed button').forEach((b) =>
    b.classList.toggle('on', Number(b.dataset.v) === Number(s.speed)));
}

const save = (patch) => chrome.storage.sync.set(patch);

chrome.storage.sync.get(DEFAULTS, render);
chrome.storage.onChanged.addListener(() => chrome.storage.sync.get(DEFAULTS, render));

$('autoScroll').addEventListener('change', (e) => save({ autoScroll: e.target.checked }));
$('showProgress').addEventListener('change', (e) => save({ showProgress: e.target.checked }));
document.querySelectorAll('#speed button').forEach((b) =>
  b.addEventListener('click', () => save({ speed: Number(b.dataset.v) })));
