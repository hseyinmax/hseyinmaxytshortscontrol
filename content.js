(() => {
  'use strict';

  const DEFAULTS = { autoScroll: true, speed: 1, showProgress: true };
  let settings = { ...DEFAULTS };

  let video = null;
  let lastTime = 0;
  let lastSrc = '';
  let advancing = false;
  let userSeek = false;
  let dragging = false;

  const isShorts = () => location.pathname.startsWith('/shorts');

  // ---------- Settings ----------
  chrome.storage.sync.get(DEFAULTS, (v) => { settings = { ...DEFAULTS, ...v }; });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'sync') return;
    for (const k in changes) settings[k] = changes[k].newValue;
    if (video) applySpeed(video);
  });

  // ---------- Find the active video ----------
  function getActiveVideo() {
    const selectors = [
      'ytd-reel-video-renderer[is-active] video',
      'ytd-shorts #shorts-player video',
      'ytd-shorts video'
    ];
    for (const sel of selectors) {
      const v = document.querySelector(sel);
      if (v && isVisible(v)) return v;
    }
    const mid = innerHeight / 2;
    return [...document.querySelectorAll('video')].find((v) => {
      const r = v.getBoundingClientRect();
      return r.height > 0 && r.top < mid && r.bottom > mid;
    }) || null;
  }

  function isVisible(el) {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight;
  }

  // ---------- Speed ----------
  function applySpeed(v) {
    const sp = Number(settings.speed) || 1;
    if (Math.abs(v.playbackRate - sp) > 0.01) {
      try { v.playbackRate = sp; } catch (_) {}
    }
  }

  // ---------- Auto-scroll ----------
  function goNext() {
    advancing = true;
    lastTime = 0;
    setTimeout(() => { advancing = false; }, 1500);

    const btn = document.querySelector(
      '#navigation-button-down button, #navigation-button-down ytd-button-renderer button'
    );
    if (btn && btn.offsetParent !== null) { btn.click(); return; }

    const opts = { key: 'ArrowDown', code: 'ArrowDown', keyCode: 40, which: 40, bubbles: true, cancelable: true };
    document.dispatchEvent(new KeyboardEvent('keydown', opts));
    document.dispatchEvent(new KeyboardEvent('keyup', opts));
  }

  function checkEnd(v) {
    if (!settings.autoScroll || !isShorts() || advancing || dragging) return;
    const d = v.duration, t = v.currentTime;
    if (!d || !isFinite(d) || d < 1) return;

    if (t >= d - 0.25) { goNext(); return; }                       // reached the end
    if (lastTime > d - 1.5 && t < lastTime - 1) { goNext(); return; } // looped back to the start
  }

  // ---------- Video binding ----------
  function bind(v) {
    if (video === v) return;
    if (video) unbindEvents(video);
    video = v;
    lastTime = v.currentTime || 0;
    lastSrc = v.currentSrc;
    v.addEventListener('timeupdate', onTimeUpdate);
    v.addEventListener('seeking', onSeeking);
    v.addEventListener('ended', onEnded);
    v.addEventListener('loadedmetadata', onMeta);
    v.addEventListener('play', onMeta);
    v.addEventListener('ratechange', onMeta);
    applySpeed(v);
  }
  function unbindEvents(v) {
    v.removeEventListener('timeupdate', onTimeUpdate);
    v.removeEventListener('seeking', onSeeking);
    v.removeEventListener('ended', onEnded);
    v.removeEventListener('loadedmetadata', onMeta);
    v.removeEventListener('play', onMeta);
    v.removeEventListener('ratechange', onMeta);
  }
  function onMeta() { if (video) applySpeed(video); }
  function onEnded() { if (settings.autoScroll && isShorts() && !advancing) goNext(); }
  function onTimeUpdate() {
    if (!video || video.seeking) return;
    checkEnd(video);
    lastTime = video.currentTime;
  }
  function onSeeking() {
    if (!video) return;
    if (!userSeek) checkEnd(video); // a loop back to 0 also arrives as "seeking"
    userSeek = false;
    lastTime = video.currentTime;
  }

  // ---------- Fonts ----------
  // Chrome ignores @font-face inside Shadow DOM, so the faces are added to the document.
  // Prefixed names keep them from affecting YouTube's own text.
  const fontStyle = document.createElement('style');
  fontStyle.textContent = `
    @font-face { font-family: "SC DM Sans"; font-style: normal; font-weight: 100 1000;
      src: url("${chrome.runtime.getURL('fonts/DMSans.ttf')}") format("truetype"); }`;
  (document.head || document.documentElement).appendChild(fontStyle);

  // ---------- Progress bar (Shadow DOM) ----------
  const host = document.createElement('div');
  host.id = 'shorts-control-host';
  host.style.cssText = 'position:fixed;z-index:2147483646;left:0;top:0;display:none;pointer-events:none;';
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `
    <style>
      :host { all: initial; }
      .bar {
        /* ivory + navy + terracotta */
        --bg: rgba(30,42,58,.86); --fg: #f6f1e9; --muted: rgba(246,241,233,.6);
        --track: rgba(246,241,233,.2); --fill: #d98157; --border: rgba(246,241,233,.14);
        pointer-events: auto;
        box-sizing: border-box;
        display: flex; align-items: center; gap: 10px;
        height: 36px; padding: 0 14px;
        border-radius: 18px;
        background: var(--bg);
        border: 0.5px solid var(--border);
        backdrop-filter: saturate(180%) blur(20px);
        -webkit-backdrop-filter: saturate(180%) blur(20px);
        box-shadow: 0 6px 24px rgba(30,42,58,.25);
        color: var(--fg);
        font-family: "SC DM Sans", "DM Sans", "Segoe UI", system-ui, sans-serif;
        font-size: 13px; font-weight: 500;
        font-variant-numeric: tabular-nums;
        -webkit-font-smoothing: antialiased;
        user-select: none;
      }
      .time { min-width: 34px; text-align: center; }
      .time.total { color: var(--muted); }
      .track {
        position: relative; flex: 1; height: 20px; cursor: pointer;
        display: flex; align-items: center;
      }
      .rail {
        position: relative; width: 100%; height: 4px; border-radius: 2px;
        background: var(--track); overflow: visible;
        transition: height .15s;
      }
      .track:hover .rail, .track.drag .rail { height: 6px; border-radius: 3px; }
      .fill {
        position: absolute; left: 0; top: 0; bottom: 0; width: 0;
        border-radius: inherit; background: var(--fill);
      }
      .knob {
        position: absolute; top: 50%; left: 0; width: 12px; height: 12px;
        margin: -6px 0 0 -6px; border-radius: 50%;
        background: var(--fg); box-shadow: 0 0 0 2px var(--fill);
        transform: scale(0); transition: transform .15s;
      }
      .track:hover .knob, .track.drag .knob { transform: scale(1); }
      .badge {
        padding: 2px 7px; border-radius: 8px;
        background: var(--track); color: var(--fg);
        font-size: 12px; font-weight: 700;
      }
      .auto { width: 6px; height: 6px; border-radius: 50%; background: var(--muted); }
      .auto.on { background: var(--fill); }
    </style>
    <div class="bar" part="bar">
      <span class="auto" title="Auto-scroll"></span>
      <span class="time cur">0:00</span>
      <div class="track"><div class="rail"><div class="fill"></div><div class="knob"></div></div></div>
      <span class="time total">0:00</span>
      <span class="badge">1x</span>
    </div>`;
  (document.body || document.documentElement).appendChild(host);

  const bar = root.querySelector('.bar');
  const track = root.querySelector('.track');
  const rail = root.querySelector('.rail');
  const fill = root.querySelector('.fill');
  const knob = root.querySelector('.knob');
  const cur = root.querySelector('.cur');
  const total = root.querySelector('.total');
  const badge = root.querySelector('.badge');
  const autoDot = root.querySelector('.auto');

  const fmt = (s) => {
    if (!isFinite(s) || s < 0) s = 0;
    const m = Math.floor(s / 60), sec = Math.floor(s % 60);
    return `${m}:${String(sec).padStart(2, '0')}`;
  };

  function seekFromEvent(e) {
    if (!video || !video.duration) return;
    const r = rail.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    userSeek = true;
    video.currentTime = p * video.duration;
    lastTime = video.currentTime;
    render(p);
  }
  track.addEventListener('pointerdown', (e) => {
    e.preventDefault(); e.stopPropagation();
    dragging = true;
    track.classList.add('drag');
    track.setPointerCapture(e.pointerId);
    seekFromEvent(e);
  });
  track.addEventListener('pointermove', (e) => { if (dragging) seekFromEvent(e); });
  const endDrag = (e) => {
    if (!dragging) return;
    dragging = false;
    track.classList.remove('drag');
    try { track.releasePointerCapture(e.pointerId); } catch (_) {}
  };
  track.addEventListener('pointerup', endDrag);
  track.addEventListener('pointercancel', endDrag);
  // Keep clicks on the bar from reaching YouTube's own handlers
  ['click', 'mousedown', 'wheel'].forEach((ev) => bar.addEventListener(ev, (e) => e.stopPropagation()));

  function render(p) {
    const pct = (p * 100).toFixed(2) + '%';
    fill.style.width = pct;
    knob.style.left = pct;
  }

  function position(v) {
    const player = v.closest('.html5-video-player') || v.closest('#player-container') || v;
    const r = player.getBoundingClientRect();
    if (r.width < 50 || r.height < 50) { host.style.display = 'none'; return false; }
    const w = Math.max(220, r.width - 16);
    const left = r.left + (r.width - w) / 2;
    const h = 36, gap = 8;
    // Below the video if it fits, otherwise inside its bottom edge
    const top = (r.bottom + gap + h <= innerHeight) ? r.bottom + gap : r.bottom - h - gap;
    host.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
    bar.style.width = w + 'px';
    host.style.display = 'block';
    return true;
  }

  // ---------- Main loop ----------
  function frame() {
    if (isShorts()) {
      const v = getActiveVideo();
      if (v) {
        bind(v);
        if (v.currentSrc !== lastSrc) { lastSrc = v.currentSrc; lastTime = 0; advancing = false; }
        applySpeed(v);
        if (!v.seeking) { checkEnd(v); if (!advancing) lastTime = v.currentTime; }

        if (settings.showProgress && position(v)) {
          const d = v.duration;
          if (!dragging) render(d ? v.currentTime / d : 0);
          cur.textContent = fmt(v.currentTime);
          total.textContent = fmt(d);
          badge.textContent = `${settings.speed}x`;
          autoDot.classList.toggle('on', !!settings.autoScroll);
        } else {
          host.style.display = 'none';
        }
      } else {
        host.style.display = 'none';
      }
    } else {
      host.style.display = 'none';
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // rAF pauses in background tabs; keep the speed applied anyway
  setInterval(() => {
    if (document.hidden && isShorts()) {
      const v = getActiveVideo();
      if (v) { bind(v); applySpeed(v); }
    }
  }, 1000);
})();
