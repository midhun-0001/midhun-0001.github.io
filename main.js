/* Midhun K. — one orbit.
   A scroll-driven story: the scroll position is a "stage" (0 intro, 1-12 chapters, 13 finale, then the footer).
   The canvas draws a planet, stars and one red thread that ties itself into an orbit as you scroll;
   each chapter adds its own scene on top (drones, ground link, constellation, the road, the tank, the sketch…). */
(() => {
  const S = window.SITE || {};
  // an old copy of the page (phones keep them for a while): if a newer version is online, reload once
  (() => {
    const build = (document.querySelector('meta[name="build"]') || {}).content;
    if (!build || build === 'dev') return;
    fetch(`version.txt?${Date.now()}`, { cache: 'no-store' }).then((r) => (r.ok ? r.text() : '')).then((v) => {
      v = v.trim();
      if (v && v > build && sessionStorage.getItem('reloaded-for') !== v) { sessionStorage.setItem('reloaded-for', v); location.reload(); }
    }).catch(() => {});
  })();
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // phones and touch screens get a lighter site: a smaller canvas at 30 fps, no pixel effects, no tracking model
  const lite = matchMedia('(max-width: 720px), (pointer: coarse)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (t) => t * t * (3 - 2 * t);
  const pad = (n, l = 2) => String(n).padStart(l, '0');
  const h = (tag, attrs = {}, ...kids) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) if (v != null && v !== false) el.setAttribute(k, v);
    el.append(...kids.filter((k) => k != null));
    return el;
  };
  const svg = (markup) => { const d = document.createElement('div'); d.innerHTML = markup.trim(); return d.firstChild; };

  /* ---------- the stages ---------- */
  const chapters = $$('.chapter');
  const N = chapters.length;          // 12
  const LAST = N + 1;                 // the finale
  // constellation and projects: chapters removed (projects merged into At work); -10 keeps their scenes off
  const CH = { about: 1, drones: 2, vyomic: 3, constellation: -10, regulation: 4, projects: -10, interests: 5, duke: 6, longboard: 7, aquarium: 8, drawing: 9, magic: 10, creative: 11, photography: 12 };
  $('#count-all').textContent = pad(N);

  // split chapter titles into characters for the blur-in
  chapters.forEach((ch) => {
    const t = $('.ch-title', ch);
    const text = t.textContent.trim();
    t.setAttribute('aria-label', text);
    let i = 0;
    t.replaceChildren(...text.split(' ').flatMap((w, wi, arr) => {
      const word = h('span', { class: 'ch-word', 'aria-hidden': 'true' },
        ...[...w].map((c) => { const s = h('span', { class: 'ch-char' }, c); s.style.setProperty('--i', i++); return s; }));
      return wi < arr.length - 1 ? [word, ' '] : [word];
    }));
    $$('.ch-stats div', ch).forEach((d, j) => d.style.setProperty('--j', j));
  });

  // the rail and the index
  const rail = $('#rail');
  rail.append(h('i', { class: 'rail-fill', id: 'rail-fill' }));
  // chapters from the Duke on are side quests; the ones before are the main mission
  const SQ = 6, SQN = N - SQ + 1;
  const railLinks = chapters.map((ch, i) => {
    const a = h('a', { href: '#', 'data-jump': i + 1, class: i + 1 >= SQ ? 'quest' : null, 'aria-label': `${pad(i + 1)} ${ch.dataset.title}` }, h('span', {}, ch.dataset.title));
    a.style.top = `${(i / (N - 1)) * 100}%`;
    rail.append(a);
    return a;
  });
  const indexItems = [['00', 'Start', 0], ...chapters.map((ch, i) => [i + 1 >= SQ ? `SQ ${i + 2 - SQ}` : pad(i + 1), ch.dataset.title, i + 1]), ['—', 'Contact', 'footer']];
  const indexLinks = indexItems.map(([n, label, jump]) => {
    if (jump === 1) $('#index-list').append(h('li', { class: 'ix-group mono' }, 'Main mission'));
    if (jump === SQ) $('#index-list').append(h('li', { class: 'ix-group mono' }, `Side quests · ${SQN}`));
    const a = h('a', { href: '#', 'data-jump': jump }, h('small', {}, n), label);
    $('#index-list').append(h('li', {}, a));
    return a;
  });

  const scrollEl = $('#scroll');
  const footer = $('#footer');
  const size = () => { scrollEl.style.height = `${(LAST + 1) * innerHeight}px`; };
  size();

  const jump = (to) => {
    const top = to === 'footer' ? document.documentElement.scrollHeight : Number(to) * innerHeight;
    scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' });
  };
  document.addEventListener('click', (e) => {
    const j = e.target.closest('[data-jump]');
    if (!j) return;
    e.preventDefault();
    closeIndex();
    jump(j.dataset.jump);
  });

  // index open / close
  const indexBtn = $('#index-btn'), index = $('#index');
  const closeIndex = () => { index.classList.remove('open'); indexBtn.setAttribute('aria-expanded', 'false'); };
  indexBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const open = !index.classList.contains('open');
    index.classList.toggle('open', open);
    indexBtn.setAttribute('aria-expanded', String(open));
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeIndex(); });

  // the interface follows the scroll
  let stage = -1, s = 0;
  let onStage = null; // set once GSAP is in: plays each chapter's entrance
  const intro = $('#intro'), finale = $('#finale'), cue = $('#cue'), magicLine = $('#mk-line'), magicSys = $('#mk-sys');
  let orbitDone = false;
  const questsFound = new Set();
  function ui() {
    s = innerHeight ? scrollY / innerHeight : 0; // a window with no height yet (a background tab) counts as the start
    const st = clamp(Math.round(s), 0, LAST);
    const footerOn = scrollY + innerHeight > footer.offsetTop + innerHeight * 0.25;
    document.body.classList.toggle('footer-on', footerOn);
    intro.classList.toggle('off', s > 0.45);
    cue.classList.toggle('off', s > 0.15);
    finale.classList.toggle('on', st === LAST && !footerOn);
    chapters.forEach((ch, i) => $('.ch-rule', ch).style.setProperty('--p', clamp(s - i - 0.5)));
    $('#rail-fill').style.transform = `scaleY(${clamp((s - 1) / (N - 1))})`;
    $('#tm-bar').style.transform = `scaleX(${clamp(s / LAST)})`;
    // the card trick's system messages follow the same scroll as the cards
    const mk = reduce ? 1 : clamp((s - (CH.magic - 0.45)) / 0.42);
    magicLine.classList.toggle('revealed', mk > 0.9);
    const sys = mk > 0.9 ? 'A♠ — Don’t ask how. It’s classified.' : mk > 0.3 ? 'Accessing subconscious…' : 'Analysing your thoughts…';
    if (magicSys.textContent !== sys) magicSys.textContent = sys;
    magicSys.classList.toggle('blink', mk > 0.3 && mk <= 0.9);
    // the end of the page: one orbit done
    if (footerOn && !orbitDone) { orbitDone = true; toast('Congratulations. You successfully completed one orbit.'); }
    if (st !== stage) {
      const was = stage;
      stage = st;
      if (onStage) onStage(st, was);
      chapters.forEach((ch, i) => ch.classList.toggle('on', i + 1 === st));
      railLinks.forEach((a, i) => a.classList.toggle('on', i + 1 === st));
      indexLinks.forEach((a, i) => a.classList.toggle('on', i === st));
      wakeStacks(st);
      const n = pad(Math.min(st, N));
      $('#count-now').textContent = n;
      $('#tm-ch').textContent = st === 0 ? '00 · Start' : st > N ? `${pad(N)} · Complete` : `${n} · ${chapters[st - 1].dataset.title}`;
      // side quests: count the ones found, unlock on the first, celebrate the last
      if (st >= SQ && st <= N && !questsFound.has(st)) {
        questsFound.add(st);
        const k = questsFound.size;
        $('#tm-sq').textContent = `${k}/${SQN} found`;
        $('#finale-kick').textContent = `Main mission complete · Side quests ${k}/${SQN}`;
        // deferred: ui() can run before the toast is set up
        if (k === 1) setTimeout(() => toast('Side quests unlocked. The main mission can wait.'), 0);
        else if (k === SQN) setTimeout(() => toast(`All ${SQN} side quests found. Achievement unlocked: Main character energy.`), 0);
      }
    }
  }
  addEventListener('scroll', ui, { passive: true });
  addEventListener('resize', () => { size(); ui(); resize(); });

  /* ---------- panels: projects, notes, gallery ---------- */
  // the drawn cursor is a popover: it lives in the top layer, and is raised again above each panel that opens
  const raiseCursor = () => {
    const c = document.getElementById('cursor');
    if (!c || !c.showPopover || !root.classList.contains('has-cursor')) return;
    try { if (c.matches(':popover-open')) c.hidePopover(); c.showPopover(); } catch {}
  };
  const openPanel = (id) => { const d = document.getElementById(id); if (!d.open) { d.showModal(); raiseCursor(); root.classList.add('panel-open'); closeIndex(); } };
  document.addEventListener('click', (e) => {
    const o = e.target.closest('[data-open]');
    if (o) { e.preventDefault(); openPanel(o.dataset.open); }
  });
  $$('dialog.panel').forEach((d) => {
    d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-close]')) d.close(); });
    d.addEventListener('close', () => { if (!$$('dialog.panel').some((x) => x.open)) root.classList.remove('panel-open'); $$('video', d).forEach((v) => v.pause()); });
  });

  /* ---------- your own photos (site.config.js) ---------- */
  if (S.photo && $('.mark-pic')) $('.mark-pic').append(h('img', { src: S.photo, alt: '', onerror: 'this.remove()' }));

  /* ---------- contact links ---------- */
  const real = (u) => /^(https?:|mailto:|[\w-]+\/)/.test(u || '');
  if (S.email) {
    $('#ft-mail').replaceWith(h('a', { class: 'ft-mail', id: 'ft-mail', href: `mailto:${S.email}?subject=${encodeURIComponent('Hello Midhun')}` }, S.email, h('span', { 'aria-hidden': 'true' }, '→')));
  }
  if (S.workEmail) {
    $('#ft-mail').after(h('a', { class: 'ft-work mono', href: `mailto:${S.workEmail}` }, h('small', {}, 'Work'), S.workEmail));
  }
  [['LinkedIn', S.linkedin], ['VyomIC', S.company], ['GitHub', S.github], ...(S.instagram || []).map((i) => [i.name, i.url]), ['Resume', S.resume]]
    .filter(([, u]) => real(u))
    .forEach(([label, url]) => $('#ft-links').append(
      /^https?:/.test(url) ? h('a', { href: url, target: '_blank', rel: 'noopener' }, `${label} ↗`) : h('a', { href: url, download: '' }, `${label} ↓`)));

  /* ---------- diagrams (drawn, no stock) ---------- */
  const DIAGRAMS = {
    constellation: `<svg class="dg" viewBox="0 0 800 500" role="img" aria-label="Diagram: satellites on several orbital planes, four of them in view of one receiver on the ground">
      <circle cx="400" cy="270" r="92" class="node"/>
      ${[-32, 0, 32].map((r) => `<ellipse cx="400" cy="270" rx="250" ry="78" class="ln" transform="rotate(${r} 400 270)"/>`).join('')}
      ${[[178, 172], [622, 368], [262, 120], [538, 420], [152, 270], [648, 270], [560, 132], [238, 404]].map(([x, y]) => `<rect x="${x - 4}" y="${y - 4}" width="8" height="8" fill="#f2eee7"/>`).join('')}
      <circle cx="400" cy="180" r="5" class="dot"/>
      ${[[262, 120], [560, 132], [178, 172], [152, 270]].map(([x, y]) => `<path class="flow" d="M400 180 L${x} ${y}"/>`).join('')}
      <text x="412" y="196" class="t-ink">Receiver</text>
      <text x="40" y="470">Orbital planes, satellites evenly spaced</text>
      <text x="760" y="470" text-anchor="end">Four or more in view: position + time</text>
    </svg>`,
    itu: `<svg class="dg" viewBox="0 0 800 500" role="img" aria-label="Diagram: the ITU filing steps for a satellite network, from advance publication to recording in the Master Register">
      ${[['Advance', 'publication'], ['Coordination', 'with administrations'], ['Notification', 'to the ITU'], ['Recorded', 'in the MIFR']].map(([a, b], i) => {
        const x = 40 + i * 190;
        return `<rect x="${x}" y="200" width="150" height="96" rx="10" class="node"/>
          <text x="${x + 16}" y="186">${pad(i + 1)}</text>
          <text x="${x + 16}" y="240" class="t-ink">${a}</text><text x="${x + 16}" y="264">${b}</text>
          ${i < 3 ? `<path class="flow" d="M${x + 152} 248 H${x + 188}"/>` : ''}`;
      }).join('')}
      <text x="40" y="120" class="t-ink">Filing a satellite network</text>
      <text x="40" y="144">ITU Radio Regulations, Articles 9 and 11</text>
      <text x="40" y="380">MIFR: the Master International Frequency Register</text>
    </svg>`,
    ground: `<svg class="dg" viewBox="0 0 800 500" role="img" aria-label="Diagram: the ground segment, from the satellite to the ground station, the network, mission control and operations">
      <rect x="350" y="60" width="100" height="56" rx="10" class="node"/><text x="400" y="93" text-anchor="middle" class="t-ink">Satellite</text>
      <path class="flow" d="M400 118 V196"/>
      <rect x="320" y="198" width="160" height="56" rx="10" class="node"/><text x="400" y="231" text-anchor="middle" class="t-ink">Ground station</text>
      <path class="flow" d="M400 256 V306"/>
      <rect x="320" y="308" width="160" height="56" rx="10" class="node"/><text x="400" y="341" text-anchor="middle" class="t-ink">Network</text>
      <path class="flow" d="M318 336 H200 V396"/><path class="flow" d="M482 336 H600 V396"/>
      <rect x="110" y="398" width="180" height="56" rx="10" class="node"/><text x="200" y="431" text-anchor="middle" class="t-ink">Mission control</text>
      <rect x="510" y="398" width="180" height="56" rx="10" class="node"/><text x="600" y="431" text-anchor="middle" class="t-ink">Operations</text>
      <text x="40" y="60">Ground segment</text>
    </svg>`,
  };

  /* ---------- gallery ---------- */
  const gal = $('#gallery'), gStage = $('#ga-stage'), gThumbs = $('#ga-thumbs'), gCredit = $('#ga-credit');
  let gItems = [], gi = 0;
  const isVideo = (src) => /\.(mp4|webm|mov)$/i.test(src || '');
  let gDir = 1, gToken = 0;
  /* ---------- pixel dither (after a poster reference): 1-bit ordered dither, warm white on black ---------- */
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function dither(img, cols, cv) {
    const nw = img.naturalWidth, nh = img.naturalHeight;
    if (!nw || !nh) return null;
    const w = Math.max(4, Math.round(cols)), hgt = Math.max(4, Math.round(cols * nh / nw));
    cv = cv || document.createElement('canvas');
    cv.width = w; cv.height = hgt;
    const c = cv.getContext('2d', { willReadFrequently: true });
    c.drawImage(img, 0, 0, w, hgt);
    let d;
    try { d = c.getImageData(0, 0, w, hgt); } catch (e) { return null; }
    const p = d.data;
    for (let y = 0; y < hgt; y++) for (let x = 0; x < w; x++) {
      const k = (y * w + x) * 4;
      const l = (0.299 * p[k] + 0.587 * p[k + 1] + 0.114 * p[k + 2]) / 255;
      const on = Math.pow(l, 0.9) * 1.12 - 0.04 > (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
      p[k] = on ? 242 : 10; p[k + 1] = on ? 238 : 9; p[k + 2] = on ? 231 : 8; p[k + 3] = 255;
    }
    c.putImageData(d, 0, 0);
    return cv;
  }
  // where an object-fit: contain image actually sits inside its box
  function containRect(img, box) {
    const bw = box.clientWidth, bh = box.clientHeight, nw = img.naturalWidth || 1, nh = img.naturalHeight || 1;
    const s = Math.min(bw / nw, bh / nh), w = nw * s, hh = nh * s;
    return { x: (bw - w) / 2, y: (bh - hh) / 2, w, h: hh };
  }
  // a photo "develops": coarse pixels, finer, finer, then the real thing
  function develop(pic) {
    const fg = $('.ga-fg', pic);
    if (!fg || reduce || lite) return;
    const r = containRect(fg, pic);
    const cv = h('canvas', { class: 'ga-dither', 'aria-hidden': 'true' });
    Object.assign(cv.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px` });
    if (!dither(fg, 22, cv)) return;
    pic.append(cv);
    [44, 88, 176].forEach((cols, k) => setTimeout(() => dither(fg, cols, cv), 130 * (k + 1)));
    setTimeout(() => cv.classList.add('gone'), 560);
    setTimeout(() => cv.remove(), 1100);
  }

  /* ---------- the viewfinder HUD over gallery photos (after a "video tracking" reference) ---------- */
  const today = new Date().toISOString().slice(0, 10);
  const hud = h('div', { class: 'ga-hud', 'aria-hidden': 'true' },
    h('i', { class: 'hc tl' }), h('i', { class: 'hc tr' }), h('i', { class: 'hc bl' }), h('i', { class: 'hc br' }),
    h('span', { class: 'hud-t hud-date' }, today),
    h('span', { class: 'hud-t hud-bat' }, '● REC'),
    h('span', { class: 'hud-t hud-who' }, 'MIDHUN K.'),
    h('span', { class: 'hud-t hud-year' }, today.slice(0, 4)),
    h('span', { class: 'hud-t hud-col' }, 'COLLECTION'),
    h('div', { class: 'hud-box' }, h('b', { class: 'hud-tag' }, '')),
    h('i', { class: 'hud-wire' }),
    h('div', { class: 'hud-card' },
      h('b', { class: 'hud-card-h' }, ''),
      h('span', { class: 'hud-obj' }, ''),
      h('span', { class: 'hud-src' }, ''),
      h('span', { class: 'hud-prog' }, h('em', {}, ''), h('i', {}, h('u', {})), h('em', { class: 'hud-pc' }, ''))));
  if (navigator.getBattery) navigator.getBattery().then((b) => {
    const show = () => { $('.hud-bat', hud).textContent = `▮▮▮ ${Math.round(b.level * 100)}%`; };
    show(); b.addEventListener('levelchange', show);
  }).catch(() => {});
  /* real-time "what is it" guessing: an object detector (COCO-SSD, TensorFlow.js) runs in the
     visitor's browser on the photo being shown. Nothing is uploaded. It loads on the first gallery
     opened, and if it cannot load the box simply settles on the centre as before. */
  const TF_URL = 'https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js';
  const SSD_URL = 'https://cdn.jsdelivr.net/npm/@tensorflow-models/coco-ssd@2.2.3/dist/coco-ssd.min.js';
  const addScript = (src) => new Promise((ok, no) => { const sc = h('script', { src, async: '' }); sc.onload = ok; sc.onerror = no; document.head.append(sc); });
  let detector = null;
  const loadDetector = () => lite ? Promise.resolve(null) : detector || (detector = addScript(TF_URL).then(() => addScript(SSD_URL))
    .then(() => window.cocoSsd.load({ base: 'lite_mobilenet_v2' })).catch((e) => { console.warn('tracking model unavailable', e); return null; }));
  const seen = new Map(); // src -> detections, so a photo is only analysed once
  // the detector reads a fresh, unscaled copy of the photo: the one on the page is stretched to the frame
  const raw = (src) => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = src; });
  const detect = (src) => lite ? Promise.resolve([]) : seen.has(src) ? Promise.resolve(seen.get(src))
    : Promise.all([loadDetector(), raw(src)]).then(([m, im]) => m ? m.detect(im, 6, 0.35).then((d) => d.map((x) => ({ ...x, nw: im.naturalWidth, nh: im.naturalHeight }))) : [])
      .catch(() => []).then((d) => { seen.set(src, d); return d; });
  const GUESSES = ['person', 'bird', 'kite', 'bicycle', 'umbrella', 'cat', 'clock', 'airplane', 'motorcycle', 'tv', 'book', 'cell phone', 'chair', 'potted plant', 'dog', 'car', 'vase', 'laptop'];
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  let hudRun = 0;
  function placeHud(pic, it, n) {
    const fg = $('.ga-fg', pic);
    if (!fg) { hud.hidden = true; return; }
    hud.hidden = false;
    const run = ++hudRun, alive = () => run === hudRun && !hud.hidden;
    $$('.hud-sub', hud).forEach((b) => b.remove());
    const r = containRect(fg, gStage);
    const box = $('.hud-box', hud), card = $('.hud-card', hud), wire = $('.hud-wire', hud), tag = $('.hud-tag', hud), obj = $('.hud-obj', hud);
    const sw = gStage.clientWidth, cw = Math.min(240, sw * 0.34);
    const sh = gStage.clientHeight;
    let crowd = false; // several things tracked: the card stays in the corner, clear of all of them
    const put = (x, y, w, hh) => {
      Object.assign(box.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${hh}px` });
      box.classList.toggle('tag-up', y + hh + 34 > sh - 30); // no room under the box: label goes on top
      const right = x + w + 28 + cw < sw - 12, left = x - 28 - cw > 12;
      if (crowd || (!right && !left)) { // the subject fills the frame, or there are several: dock the card, no wire
        Object.assign(card.style, { left: `${sw - cw - 46}px`, top: '44px', width: `${cw}px` });
        wire.style.width = '0px';
        return;
      }
      const cx = right ? x + w + 28 : x - 28 - cw, cy = Math.max(40, y - 6);
      Object.assign(card.style, { left: `${cx}px`, top: `${cy}px`, width: `${cw}px` });
      const wx1 = right ? x + w : cx + cw, wx2 = right ? cx : x, wy = y + Math.min(hh * 0.3, 60);
      Object.assign(wire.style, { left: `${Math.min(wx1, wx2)}px`, top: `${wy}px`, width: `${Math.max(0, Math.abs(wx2 - wx1))}px` });
    };
    const centre = () => { const side = Math.min(r.w, r.h) * 0.36; put(r.x + r.w / 2 - side / 2, r.y + r.h * 0.46 - side / 2, side, side); };
    const roam = () => {
      const side = Math.min(r.w, r.h) * (0.22 + Math.random() * 0.22);
      put(r.x + Math.random() * (r.w - side), r.y + Math.random() * (r.h - side), side, side * (0.8 + Math.random() * 0.4));
    };
    const label = (t) => { tag.textContent = String(t).toUpperCase(); };
    $('.hud-card-h', hud).textContent = ($('#ga-kick').textContent || '').toUpperCase();
    $('.hud-src', hud).textContent = it.credit ? 'SOURCE: STAND-IN' : 'SOURCE: OWN PHOTO';
    $('.hud-prog em', hud).textContent = 'FRAME';
    $('.hud-pc', hud).textContent = `${pad(gi + 1)}/${pad(n)}`;
    $('.hud-prog u', hud).style.width = `${((gi + 1) / n) * 100}%`;
    obj.textContent = 'OBJECT: ANALYSING…';
    // 1. searching: the box hunts around the frame
    hud.classList.remove('lock'); hud.classList.add('scan');
    centre(); label('Scanning…');
    const roamer = reduce ? 0 : setInterval(() => { if (alive()) roam(); else clearInterval(roamer); }, 520);
    const started = performance.now();
    detect(it.src).then((found) => {
      if (!alive()) return;
      const wait = Math.max(0, (reduce ? 0 : lite ? 700 : 1400) - (performance.now() - started)); // always search for a moment
      setTimeout(() => {
        if (!alive()) return;
        clearInterval(roamer);
        const boxes = found.map((d) => {
          const sx = r.w / (d.nw || fg.naturalWidth || 1), sy = r.h / (d.nh || fg.naturalHeight || 1);
          return { x: r.x + d.bbox[0] * sx, y: r.y + d.bbox[1] * sy, w: d.bbox[2] * sx, h: d.bbox[3] * sy, cls: d.class, p: Math.round(d.score * 100) };
        })
          .filter((b) => b.w > 14 && b.h > 14);
        // 2. guessing: a few wrong answers flicker by before it makes up its mind
        const best = boxes[0];
        const final = best ? `${best.cls} · ${best.p}%` : (it.alt || 'Subject').split(',')[0].slice(0, 30);
        crowd = boxes.length > 1;
        if (best) put(best.x, best.y, best.w, best.h); else centre();
        let k = 0;
        const guesses = reduce || lite ? 0 : 4;
        const flick = () => {
          if (!alive()) return;
          if (k++ < guesses) { label(`${pick(GUESSES)}? ${10 + Math.floor(Math.random() * 50)}%`); obj.textContent = 'OBJECT: MATCHING…'; setTimeout(flick, 130); return; }
          // 3. locked
          label(final);
          obj.textContent = best ? `OBJECT: ${best.cls.toUpperCase()} · ${best.p}%` : lite ? 'OBJECT: SUBJECT' : 'OBJECT: NO MATCH';
          hud.classList.remove('scan'); void hud.offsetWidth; hud.classList.add('lock');
          boxes.slice(1, 4).forEach((b, q) => {
            const sub = h('div', { class: 'hud-box hud-sub' + (b.y < 22 ? ' tag-in' : '') }, h('b', { class: 'hud-tag' }, `${b.cls} · ${b.p}%`.toUpperCase()));
            Object.assign(sub.style, { left: `${b.x}px`, top: `${b.y}px`, width: `${b.w}px`, height: `${b.h}px`, animationDelay: `${0.35 + q * 0.18}s` });
            hud.append(sub);
          });
        };
        flick();
      }, wait);
    });
  }
  // phones: a CSS blur over a whole photo is one of the heaviest things to draw, so the backdrop
  // is the photo shrunk to 16 px and stretched back up, which reads as a blur for free
  const tinyBg = new Map();
  function shrinkBg(img, key) {
    if (tinyBg.has(key)) return;
    const make = () => {
      try {
        const c = document.createElement('canvas'), w = 16, hh = Math.max(1, Math.round(16 * img.naturalHeight / (img.naturalWidth || 1)));
        c.width = w; c.height = hh; c.getContext('2d').drawImage(img, 0, 0, w, hh);
        const url = c.toDataURL('image/png'); tinyBg.set(key, url); img.src = url;
      } catch (e) { /* keep the image as it is */ }
    };
    if (img.complete && img.naturalWidth) make(); else img.addEventListener('load', make, { once: true });
  }
  // phones: the viewer is a plain strip of photos that the browser itself scrolls and snaps:
  // a swipe is native scrolling, nothing waits for a photo to decode, and there is no effect layer
  let strip = null;
  function stripMeta(k) {
    const n = gItems.length, it = gItems[k];
    gi = k;
    const slides = $$('.ga-slide', strip);
    slides.forEach((sl, q) => {
      const v = $('video', sl);
      if (v && q !== k) v.pause();
      if (Math.abs(q - k) > 1) return; // load this photo and its neighbours only
      const m = $('img', sl);
      if (m && !m.getAttribute('src')) m.src = m.dataset.src;
    });
    $('#ga-count').textContent = n > 1 ? `${pad(k + 1)} / ${pad(n)}` : '';
    gCredit.replaceChildren(
      h('span', { class: 'ga-alt' }, it.diagram ? 'Diagram' : (it.alt || '')),
      it.credit ? h('span', { class: 'ga-by' }, `Stand-in photograph · ${it.credit}`) : '');
    const bs = $$('button', gThumbs);
    bs.forEach((b, q) => b.setAttribute('aria-current', String(q === k)));
    if (bs[k]) gThumbs.scrollTo({ left: bs[k].offsetLeft - (gThumbs.clientWidth - bs[k].offsetWidth) / 2 });
  }
  function buildStrip(items) {
    strip = h('div', { class: 'ga-strip' }, ...items.map((it) => h('div', { class: 'ga-slide' },
      it.diagram ? svg(DIAGRAMS[it.diagram])
        : isVideo(it.src) ? h('video', { src: it.src, controls: '', playsinline: '', preload: 'none', 'aria-label': it.alt || '' })
        : h('img', { 'data-src': it.mid || it.src, alt: it.alt || '', decoding: 'async' }))));
    let raf = 0;
    strip.addEventListener('scroll', () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const k = Math.round(strip.scrollLeft / (strip.clientWidth || 1));
        if (k !== gi && k >= 0 && k < gItems.length) stripMeta(k);
      });
    }, { passive: true });
    gStage.replaceChildren(strip);
    stripMeta(0);
  }
  function showItem(i) {
    const n = gItems.length;
    if (lite && strip) {
      const k = (i + n) % n;
      strip.scrollTo({ left: k * strip.clientWidth, behavior: Math.abs(k - gi) > 1 || reduce ? 'auto' : 'smooth' });
      stripMeta(k);
      return;
    }
    gDir = i < gi ? -1 : 1;
    gi = (i + n) % n;
    const it = gItems[gi];
    let el;
    if (it.diagram) el = svg(DIAGRAMS[it.diagram]);
    else if (isVideo(it.src)) el = h('video', { src: it.src, controls: '', playsinline: '', preload: 'metadata', 'aria-label': it.alt || '' });
    else el = h('div', { class: 'ga-pic' }, h('img', { class: 'ga-bg', src: (lite && tinyBg.get(it.thumb || it.src)) || it.thumb || it.src, alt: '' }), h('img', { class: 'ga-fg', src: (lite && it.mid) || it.src, alt: it.alt || '' }));
    if (lite) shrinkBg($('.ga-bg', el), it.thumb || it.src);
    el.style.setProperty('--dir', gDir);
    // swap only once the new photo is decoded, laid over the old one: no black flash between photos
    const token = ++gToken;
    const imgs = el.classList.contains('ga-pic') ? $$('img', el) : [];
    Promise.all(imgs.map((im) => im.decode().catch(() => {}))).then(() => {
      if (token !== gToken) return;
      const old = [...gStage.children].filter((c) => c !== hud);
      el.classList.add('ga-in');
      gStage.append(el, hud);
      if (el.classList.contains('ga-pic')) { develop(el); placeHud(el, it, n); } else hud.hidden = true;
      setTimeout(() => old.forEach((o) => o.remove()), reduce ? 0 : 560);
    });
    $('#ga-count').textContent = n > 1 ? `${pad(gi + 1)} / ${pad(n)}` : '';
    gCredit.replaceChildren(
      h('span', { class: 'ga-alt' }, it.diagram ? 'Diagram' : (it.alt || '')),
      it.credit ? h('span', { class: 'ga-by' }, `Stand-in photograph · ${it.credit}`) : '');
    $$('button', gThumbs).forEach((b, k) => b.setAttribute('aria-current', String(k === gi)));
    const cur = $$('button', gThumbs)[gi];
    if (cur) cur.scrollIntoView({ block: 'nearest', inline: 'center' });
    // warm the next photo so the carousel never waits
    const nx = gItems[(gi + 1) % n];
    if (nx && nx.src && !isVideo(nx.src)) new Image().src = (lite && nx.mid) || nx.src;
  }
  function openGallery(kick, title, items) {
    if (!items.length) return;
    gItems = items; gi = 0;
    $('#ga-kick').textContent = kick;
    $('#ga-title').textContent = title;
    gal.classList.toggle('ga-single', items.length < 2);
    gThumbs.replaceChildren(...items.map((it, k) => h('button', { type: 'button', 'aria-label': `Show ${k + 1}: ${it.alt || 'item'}` },
      it.diagram ? 'DG' : isVideo(it.src) ? '▶' : h('img', { src: it.thumb || it.src, alt: '', loading: 'lazy' }))));
    $$('button', gThumbs).forEach((b, k) => b.addEventListener('click', () => showItem(k)));
    gStage.replaceChildren();
    strip = null;
    if (lite) buildStrip(items); else showItem(0);
    $$('dialog.panel').forEach((d) => d !== gal && d.open && d.close());
    openPanel('gallery');
  }
  addEventListener('resize', () => { if (lite) return; const p = [...$$('.ga-pic', gStage)].pop(); if (gal.open && p) placeHud(p, gItems[gi], gItems.length); });
  $('#ga-prev').addEventListener('click', () => showItem(gi - 1));
  $('#ga-next').addEventListener('click', () => showItem(gi + 1));
  gal.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') showItem(gi - 1);
    if (e.key === 'ArrowRight') showItem(gi + 1);
  });
  // swipe on touch screens
  let sx = null;
  gStage.addEventListener('pointerdown', (e) => { sx = lite ? null : e.clientX; }); // phones swipe the strip natively
  gStage.addEventListener('pointerup', (e) => {
    if (sx === null || gItems.length < 2) return;
    const dx = e.clientX - sx; sx = null;
    if (Math.abs(dx) > 40) showItem(gi + (dx < 0 ? 1 : -1));
  });

  // chapter galleries: a stack of photos beside each chapter's label opens the carousel
  const CH_KEYS = ['about', 'drones', 'vyomic', 'regulation', 'interests', 'duke', 'longboard', 'aquarium', 'drawings', 'magic', 'creative', 'photography'];
  const G = S.galleries || {};
  $$('#chapters .chapter').forEach((ch, idx) => {
    const key = CH_KEYS[idx];
    // your own photos from photos/<chapter>/ (photos.py lists them) replace the stand-ins
    const own = ((window.PHOTOS || {})[key] || []).filter((i) => i && i.src);
    const items = own.length ? own : (G[key] || []).filter((i) => i && (i.src || i.diagram));
    if (!items.length) return;
    const num = pad(idx + 1), name = ch.dataset.title;
    const pics = items.filter((i) => i.src && !isVideo(i.src)).slice(0, 3);
    const b = h('button', { type: 'button', class: 'ch-photos', 'aria-label': `${name}: open ${items.length} ${items.length === 1 ? 'photo' : 'photos'}` },
      h('span', { class: 'ch-stack', 'aria-hidden': 'true' }, ...pics.map((i) => h('img', { 'data-src': i.thumb || i.src, alt: '', decoding: 'async', width: '44', height: '44' }))),
      h('span', { class: 'ch-photos-n' }, `${items.length} ${items.length === 1 ? 'photo' : 'photos'}`), h('i', { 'aria-hidden': 'true' }, '→'));
    b.addEventListener('click', () => openGallery(`${num} · ${name}`, items[0].credit ? `${name}, in pictures` : name, items));
    $$('.ch-stack img', b).forEach((im) => {
      im.addEventListener('load', function once() {
        im.removeEventListener('load', once);
        const cv = dither(im, 16);
        if (!cv) return;
        im.dataset.real = im.src; im.dataset.dith = cv.toDataURL(); im.src = im.dataset.dith; im.classList.add('dith');
      });
    });
    const swap = (real) => $$('.ch-stack img', b).forEach((im) => { if (im.dataset.dith) { im.src = real ? im.dataset.real : im.dataset.dith; im.classList.toggle('dith', !real); } });
    b.addEventListener('pointerenter', () => { swap(true); loadDetector(); });
    b.addEventListener('pointerleave', () => swap(false));
    b.addEventListener('focus', () => swap(true));
    b.addEventListener('blur', () => swap(false));
    $('.ch-meta', ch).append(b);
  });

  // the photo stacks' thumbnails (and their pixel effect) load only around the chapter on screen,
  // not all 36 at start-up: the next and previous chapters are ready before they slide in
  function wakeStacks(st) {
    for (let k = Math.max(1, st - 1); k <= Math.min(N, st + 1); k++) {
      const ch = chapters[k - 1];
      if (!ch) continue;
      $$('.ch-stack img[data-src]', ch).forEach((im) => { im.src = im.dataset.src; im.removeAttribute('data-src'); });
    }
  }
  wakeStacks(Math.max(0, stage));

  // projects list from the config
  const plist = $('#project-list');
  (S.projects || []).forEach((p) => {
    const inner = [h('span', {}, h('b', {}, p.title), h('small', {}, p.note)), h('span', { class: 'mono' }, p.tag)];
    const media = (p.media || []).filter((m) => m.src || m.diagram);
    if (media.length) {
      const b = h('button', { type: 'button', class: 'row-btn', 'aria-label': `${p.title}: open the gallery` }, ...inner);
      b.addEventListener('click', () => openGallery(`06 · ${p.tag}`, p.title, media));
      plist.append(h('li', {}, b));
    } else plist.append(h('li', {}, ...inner));
  });

  /* ---------- notes: search and filter ---------- */
  const TYPES = { learning: 'Learning', research: 'Research', 'case-study': 'Case studies', idea: 'Ideas', reading: 'Reading', tool: 'Tools', observation: 'Observations' };
  const notes = (S.notes || []).map((n) => ({ ...n, hay: [n.title, TYPES[n.type], ...(n.tags || [])].join(' ').toLowerCase() }));
  const q = $('#note-q'), list = $('#note-list'), empty = $('#note-empty'), filters = $('#note-filters');
  let type = 'all';
  const used = ['all', ...Object.keys(TYPES).filter((t) => notes.some((n) => n.type === t))];
  filters.append(...used.map((t) => h('button', { type: 'button', 'data-type': t, 'aria-pressed': String(t === 'all') }, t === 'all' ? 'All' : TYPES[t])));
  filters.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    type = b.dataset.type;
    $$('button', filters).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    renderNotes();
  });
  const mark = (text, term) => {
    const i = term ? text.toLowerCase().indexOf(term) : -1;
    return i < 0 ? [text] : [text.slice(0, i), h('mark', {}, text.slice(i, i + term.length)), text.slice(i + term.length)];
  };
  function renderNotes() {
    const term = q.value.trim().toLowerCase();
    const rows = notes.filter((n) => (type === 'all' || n.type === type) && (!term || n.hay.includes(term)));
    list.replaceChildren(...rows.map((n) => h('li', {},
      h('span', {}, h('b', {}, ...mark(n.title, term)), n.tags?.length ? h('small', {}, n.tags.join(' · ')) : null),
      h('span', { class: 'mono' }, TYPES[n.type] || n.type))));
    empty.hidden = rows.length > 0;
    empty.textContent = term ? `No notes match “${q.value.trim()}” yet.` : 'No notes of this type yet.';
  }
  q.addEventListener('input', renderNotes);
  renderNotes();

  /* ---------- live data: the ISS and the UTC clock ---------- */
  let iss = null;
  const issEl = $('#tm-iss'), utcEl = $('#tm-utc');
  let issWait = 10000; // 10 s while the signal is good; backs off to 2 min while it is not
  async function locateISS() {
    try {
      const r = await fetch('https://api.wheretheiss.at/v1/satellites/25544', { cache: 'no-store', signal: AbortSignal.timeout ? AbortSignal.timeout(6000) : undefined });
      if (!r.ok) throw new Error(r.status);
      const d = await r.json();
      iss = { lat: d.latitude, lon: d.longitude, alt: d.altitude };
      const ns = d.latitude >= 0 ? 'N' : 'S', ew = d.longitude >= 0 ? 'E' : 'W';
      issEl.textContent = `${Math.abs(d.latitude).toFixed(1)}°${ns} ${Math.abs(d.longitude).toFixed(1)}°${ew} · ${Math.round(d.altitude)} km`;
      issWait = 10000;
    } catch { if (!iss) issEl.textContent = 'Signal lost'; issWait = Math.min(120000, issWait * 2); }
  }
  (function issLoop() { (document.hidden ? Promise.resolve() : locateISS()).finally(() => setTimeout(issLoop, issWait)); })();
  const tick = () => { const d = new Date(); utcEl.textContent = `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`; };
  tick(); setInterval(tick, 1000);

  /* ---------- cursor ----------
     The drawn cursor switches on with the first mouse movement and off on touch, whatever the device
     reported at load; the system cursor is hidden only while the drawn one is actually showing. */
  const cursor = $('#cursor');
  {
    const dot = $('.c-dot', cursor), ring = $('.c-ring', cursor);
    let mx = -100, my = -100, rx = -100, ry = -100, on = false;
    const isOpen = () => { try { return cursor.matches(':popover-open'); } catch { return true; } };
    const enable = () => {
      if (reduce && !on) { /* reduced motion keeps the drawn cursor, with no trailing ring */ }
      if (cursor.showPopover && !isOpen()) { try { cursor.showPopover(); } catch {} }
      if (cursor.showPopover && !isOpen()) return disable(); // could not show it: keep the system cursor
      if (!on) { on = true; root.classList.add('has-cursor'); rx = mx; ry = my; follow(); }
    };
    const disable = () => { on = false; root.classList.remove('has-cursor'); };
    function follow() {
      if (!on) return;
      rx = lerp(rx, mx, reduce ? 1 : 0.18); ry = lerp(ry, my, reduce ? 1 : 0.18);
      ring.style.transform = `translate(${rx}px,${ry}px)`;
      requestAnimationFrame(follow);
    }
    addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') { if (on) disable(); return; }
      mx = e.clientX; my = e.clientY;
      enable();
      dot.style.transform = `translate(${mx}px,${my}px)`;
      document.body.classList.toggle('hovering', !!(e.target.closest && e.target.closest('a,button,input,label')));
      cursor.classList.remove('away');
    }, { passive: true });
    addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' && on) disable(); }, { passive: true });
    document.addEventListener('pointerleave', () => cursor.classList.add('away'));
  }

  /* ---------- easter eggs ---------- */
  const toastEl = $('#toast');
  let toastT;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(() => toastEl.classList.remove('show'), 3200);
  }
  // anything with a tip or a click line says it when tapped
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-click], [data-tip]');
    if (el) toast(el.dataset.click || el.dataset.tip);
  });
  // the logo, clicked five times
  let marks = 0, markT;
  $('.mark').addEventListener('click', () => {
    marks++; clearTimeout(markT); markT = setTimeout(() => { marks = 0; }, 1500);
    if (marks >= 5) { marks = 0; toast('Mission control says stop clicking.'); }
  });
  // the tank: click the water
  $('#gl').addEventListener('click', () => { if (Math.round(s) === CH.aquarium) toast('Fish is currently the project manager.'); });

  /* ---------- live GNSS: the real navigation satellites over Bengaluru (chapter 04) ----------
     Orbits: CelesTrak's GNSS element sets (TLE), fetched at most every 6 hours and kept in localStorage.
     Positions: satellite.js (SGP4). Each satellite is drawn at its true azimuth and elevation from Bengaluru. */
  const GNSS_FAM = [
    ['GPS', /^GPS/, '#f2eee7'],
    ['NavIC', /^(IRNSS|NVS)/, '#ff9933'],
    ['Galileo', /GSAT0|GALILEO/, '#5aa9ff'],
    ['GLONASS', /GLONASS|^COSMOS/, '#c39bff'],
    ['BeiDou', /^BEIDOU/, '#ffd24d'],
  ];
  const BLR = { lat: 12.9716, lon: 77.5946, h: 0.9 };
  const gnss = { ok: false, sats: [], sky: [], counts: null, at: 0 };
  const gnssEl = $('#gnss-live');
  async function loadGnss() {
    const SJ = window.satellite;
    if (!SJ || !gnssEl) return;
    const KEY = 'gnss-tle-v1', MAX_AGE = 6 * 3600e3;
    let text = '', fetched = 0;
    try {
      const c = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (c && Date.now() - c.t < MAX_AGE) { text = c.text; fetched = c.t; }
    } catch {}
    if (!text) {
      try {
        const r = await fetch('https://celestrak.org/NORAD/elements/gp.php?GROUP=gnss&FORMAT=tle');
        if (!r.ok) throw new Error(r.status);
        text = await r.text(); fetched = Date.now();
        try { localStorage.setItem(KEY, JSON.stringify({ t: fetched, text })); } catch {}
      } catch {
        gnssEl.textContent = 'Live orbits unavailable right now · showing a model constellation';
        return;
      }
    }
    const L = text.split(/\r?\n/).filter((l) => l.trim());
    for (let i = 0; i + 2 < L.length + 1; i += 3) {
      const name = L[i].trim(), fam = GNSS_FAM.find(([, re]) => re.test(name));
      if (!fam || !/^1 /.test(L[i + 1] || '') || !/^2 /.test(L[i + 2] || '')) continue;
      try { gnss.sats.push({ name, fam: fam[0], col: fam[2], rec: SJ.twoline2satrec(L[i + 1], L[i + 2]) }); } catch {}
    }
    gnss.ok = gnss.sats.length > 0;
    gnss.fetched = fetched;
    updateGnss();
    setInterval(() => { if (!document.hidden) updateGnss(); }, 5000);
  }
  // az/el of every satellite now, plus where it was over the last 30 minutes
  function updateGnss() {
    const SJ = window.satellite, d2r = Math.PI / 180;
    const obs = { latitude: BLR.lat * d2r, longitude: BLR.lon * d2r, height: BLR.h };
    const look = (rec, when) => {
      const pv = SJ.propagate(rec, when);
      if (!pv || !pv.position) return null;
      const la = SJ.ecfToLookAngles(obs, SJ.eciToEcf(pv.position, SJ.gstime(when)));
      return { az: la.azimuth, el: la.elevation };
    };
    const nowD = new Date(), counts = Object.fromEntries(GNSS_FAM.map(([f]) => [f, 0]));
    const sky = [];
    for (const s of gnss.sats) {
      const p = look(s.rec, nowD);
      if (!p || p.el < 0) continue;
      const trail = [];
      for (let m = 30; m >= 3; m -= 3) { const q = look(s.rec, new Date(nowD - m * 60e3)); if (q && q.el > -0.05) trail.push(q); }
      const used = p.el > 10 * d2r;
      if (used) counts[s.fam]++;
      sky.push({ ...p, trail, used, col: s.col, fam: s.fam });
    }
    gnss.sky = sky; gnss.counts = counts; gnss.at = Date.now();
    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    const hhmm = new Date(gnss.fetched).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    gnssEl.replaceChildren(
      h('span', { class: 'gl-head' }, h('i', { class: 'gl-dot', 'aria-hidden': 'true' }), `Live · ${total} navigation satellites above Bengaluru right now`),
      h('span', { class: 'gl-fams' }, ...GNSS_FAM.map(([f, , col]) => h('span', { class: 'gl-fam' }, h('i', { style: `background:${col}`, 'aria-hidden': 'true' }), `${f} ${counts[f]}`))),
      h('span', { class: 'gl-src', 'data-tip': 'More than 10° above the horizon. Positions from SGP4, refreshed every 5 s.' }, `Orbits: CelesTrak, ${hhmm}`));
  }
  loadGnss();

  // a small cache for public APIs: one fetch per visitor per `age` ms, kept in localStorage
  async function cachedJSON(key, url, age) {
    try {
      const c = JSON.parse(localStorage.getItem(key) || 'null');
      if (c && Date.now() - c.t < age) return c.d;
    } catch {}
    const r = await fetch(url);
    if (!r.ok) throw new Error(r.status);
    const d = await r.json();
    try { localStorage.setItem(key, JSON.stringify({ t: Date.now(), d })); } catch {}
    return d;
  }

  /* ---------- live space weather (status panel): NOAA SWPC planetary Kp, 1-minute estimate ---------- */
  const swEl = $('#tm-sw');
  async function loadSpaceWeather() {
    if (!swEl) return;
    try {
      const d = await cachedJSON('swpc-kp-v1', 'https://services.swpc.noaa.gov/json/planetary_k_index_1m.json', 5 * 60e3);
      const last = d[d.length - 1], kp = Number(last.estimated_kp ?? last.kp_index);
      if (!isFinite(kp)) throw new Error('kp');
      const g = kp >= 5 ? Math.min(5, Math.floor(kp) - 4) : 0;
      const mood = g >= 3 ? `G${g} storm. Ionosphere having a day.`
        : g >= 1 ? `G${g} storm. Your blue dot may wander.`
        : kp >= 4 ? 'Active. GPS mostly behaving.'
        : kp >= 3 ? 'Unsettled. GPS behaving.' : 'Quiet. GPS behaving.';
      swEl.textContent = `Kp ${kp.toFixed(1)} · ${mood}`;
      swEl.classList.toggle('storm', g >= 1);
    } catch { swEl.textContent = 'No data. Assume sunny.'; }
  }
  loadSpaceWeather();
  setInterval(() => { if (!document.hidden) loadSpaceWeather(); }, 5 * 60e3);

  /* ---------- next ISRO launch (chapter 03): Launch Library 2, The Space Devs ----------
     Many dates are placeholders (month, quarter, year): only a confirmed hour or better gets a ticking countdown. */
  const lnEl = $('#launch-live');
  let launch = null;
  async function loadLaunch() {
    if (!lnEl) return;
    try {
      const d = await cachedJSON('ll2-isro-v1',
        'https://ll.thespacedevs.com/2.2.0/launch/upcoming/?lsp__name=Indian%20Space%20Research%20Organization&limit=5&mode=list', 60 * 60e3);
      launch = (d.results || []).find((r) => new Date(r.net) > Date.now() - 3600e3) || null;
      if (!launch) throw new Error('none');
      drawLaunch();
      setInterval(drawLaunch, 1000);
    } catch { lnEl.textContent = 'Next ISRO launch: schedule unavailable right now'; }
  }
  function drawLaunch() {
    if (!launch) return;
    const net = new Date(launch.net), prec = (launch.net_precision || {}).name || 'Day';
    const sure = /^(Second|Minute|Hour)$/i.test(prec) && launch.status && /^(Go|TBC)$/i.test(launch.status.abbrev || '');
    let when;
    if (sure) {
      const ms = Math.max(0, net - Date.now()), dd = Math.floor(ms / 864e5);
      when = `T− ${dd}d ${pad(Math.floor(ms / 36e5) % 24)}:${pad(Math.floor(ms / 6e4) % 60)}:${pad(Math.floor(ms / 1e3) % 60)}`;
    } else {
      const M = net.toLocaleString('en-GB', { month: 'long', timeZone: 'UTC' }), Y = net.getUTCFullYear();
      const q = /^Quarter (\d)/i.exec(prec);
      when = prec === 'Day' ? `NET ${net.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })}`
        : prec === 'Month' ? `NET ${M} ${Y}` : q ? `NET Q${q[1]} ${Y}` : /half/i.test(prec) ? `NET ${prec} ${Y}` : `NET ${Y}`;
    }
    const name = (launch.name || '').replace(' | ', ' · ');
    lnEl.replaceChildren(
      h('span', { class: 'ln-head' }, h('i', { class: 'gl-dot', 'aria-hidden': 'true' }), 'Next ISRO launch'),
      h('span', { class: 'ln-name' }, name),
      h('span', { class: 'ln-when' }, when),
      sure ? '' : h('span', { class: 'ln-note', 'data-tip': 'Dates from Launch Library 2 (The Space Devs). NET: no earlier than.' }, 'Date not confirmed yet. Very relatable.'));
  }
  loadLaunch();

  /* tracking boxes over the footage: keyframes [t, x1, y1, x2, y2] in video fractions, read off the clips by eye.
     Each inner list is one shot; between shots (cuts) the box hides. */
  const TRACKS = {
    ride: {
      card: ['Spec sheet', 'Board: longboard', 'Wheels: big, soft'],
      objs: [
        { tag: 'Rider', segs: [
          [[0.6, .5, .03, .7, .66], [1, .51, .03, .7, .66], [2, .56, .03, .75, .66], [3, .47, .03, .67, .66], [4, .48, .03, .67, .66], [5, .56, .03, .75, .66], [6, .51, .03, .7, .66], [7, .54, .03, .73, .66], [7.85, .57, .03, .75, .66]],
          [[7.95, .55, .02, .85, .6], [11.88, .55, .02, .85, .6]],
          [[12, .25, .1, .47, .95], [13, .33, .1, .51, .95], [14, .41, .1, .59, .95], [15, .47, .38, .66, .98], [16, .39, .38, .61, .98], [17, .39, .38, .56, .98], [18, .39, .38, .56, .98]]] },
        { tag: 'Longboard', segs: [
          [[0.6, .57, .68, .7, .8], [1, .57, .68, .7, .8], [2, .62, .68, .72, .8], [3, .44, .68, .58, .81], [4, .47, .66, .61, .78], [5, .62, .66, .73, .78], [6, .53, .68, .61, .8], [7, .54, .68, .67, .8], [7.85, .6, .68, .69, .8]],
          [[7.95, .62, .45, .85, .69], [8.5, .63, .45, .88, .7], [9, .62, .5, .86, .72], [9.5, .65, .48, .88, .7], [10, .67, .48, .9, .7], [10.5, .65, .48, .88, .7], [11, .62, .5, .86, .72], [11.88, .6, .5, .85, .72]]] },
      ],
    },
    tank: {
      card: ['Spec sheet', 'Method: Walstad', 'Running: ~8 years'],
      objs: [
        { tag: 'Betta splendens', segs: [
          [[0, .02, .28, .78, .6], [1, .02, .22, .6, .66], [2, .02, .19, .8, .63], [3, .02, .2, .87, .66], [4, .02, .19, .87, .66], [5, .02, .22, .83, .66], [6, .02, .2, .84, .67], [7, .02, .22, .88, .66], [8, .14, .33, .94, .7], [9, .02, .23, .87, .62], [10, .02, .19, .86, .56], [11, .02, .12, .78, .59], [12, .04, .2, .76, .71], [13, .17, .14, .89, .65], [14, .23, .05, .9, .57], [15, .19, .12, .77, .57], [16, .19, .12, .77, .57]]] },
      ],
    },
  };
  function trackAt(segs, t) {
    for (const s of segs) {
      if (t < s[0][0] || t > s[s.length - 1][0]) continue;
      let k = 0; while (k < s.length - 2 && t > s[k + 1][0]) k++;
      const a = s[k], b = s[k + 1] || a, f = b[0] > a[0] ? (t - a[0]) / (b[0] - a[0]) : 0;
      const e = f * f * (3 - 2 * f);
      return [1, 2, 3, 4].map((j) => a[j] + (b[j] - a[j]) * e);
    }
    return null;
  }
  function makeVidHud(el, vid, tr) {
    const glass = $('.tank-glass', el);
    const boxes = tr.objs.map((o) => h('div', { class: 'vh-box' }, h('b', { class: 'hud-tag' }, o.tag.toUpperCase())));
    const card = h('div', { class: 'hud-card vh-card' }, ...tr.card.map((l, k) => h(k ? 'span' : 'b', {}, l.toUpperCase())));
    const wrap = h('div', { class: 'vhud', 'aria-hidden': 'true' },
      h('i', { class: 'hc tl' }), h('i', { class: 'hc tr' }), h('i', { class: 'hc bl' }), h('i', { class: 'hc br' }), ...boxes, card);
    glass.append(wrap);
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const W = glass.clientWidth, H = glass.clientHeight, vw = vid.videoWidth, vh = vid.videoHeight;
      if (!vw) return;
      const s = Math.max(W / vw, H / vh), ox = (W - vw * s) / 2, oy = (H - vh * s) / 2;
      tr.objs.forEach((o, k) => {
        const b = trackAt(o.segs, vid.currentTime), bx = boxes[k];
        if (!b) { bx.style.opacity = 0; return; }
        const top = innerWidth <= 720 ? 66 : 6;
        const x1 = Math.max(6, ox + b[0] * vw * s), y1 = Math.max(top, oy + b[1] * vh * s);
        const x2 = Math.min(W - 6, ox + b[2] * vw * s), y2 = Math.min(H - 6, oy + b[3] * vh * s);
        if (x2 - x1 < 12 || y2 - y1 < 12) { bx.style.opacity = 0; return; }
        bx.style.opacity = 1;
        bx.style.transform = `translate(${x1}px, ${y1}px)`;
        bx.style.width = `${x2 - x1}px`; bx.style.height = `${y2 - y1}px`;
        bx.classList.toggle('tag-up', y1 < top + 20 || y2 > H - 40);
      });
    };
    return { on: (v) => { if (v && !raf && !reduce) tick(); else if (!v && raf) { cancelAnimationFrame(raf); raf = 0; } } };
  }
  /* ---------- real footage: the longboard (chapter 07) and the planted tank (chapter 08) ---------- */
  function makeClip(el, vid, creditEl, src, poster, credit, track) {
    const c = { ok: false, shown: -1 };
    const vh = src && track ? makeVidHud(el, vid, track) : null;
    if (src) {
      el.dataset.poster = poster || '';
      vid.src = src;
      creditEl.textContent = credit || '';
      c.ok = true;
      vid.addEventListener('error', () => { c.ok = false; el.style.visibility = 'hidden'; });
    }
    c.frame = (wt) => {
      if (!c.ok) return;
      if (wt > 0 && el.dataset.poster) { vid.poster = el.dataset.poster; el.dataset.poster = ''; }
      const o = Math.round(smooth(clamp(wt)) * 100) / 100;
      if (o === c.shown) return;
      c.shown = o;
      el.style.opacity = o;
      el.style.visibility = o > 0.01 ? 'visible' : 'hidden';
      el.style.transform = innerWidth > 720 ? `translate(-50%, calc(-50% + ${(1 - o) * 40}px)) scale(${0.96 + o * 0.04})` : '';
      if (vh) vh.on(o > 0.01);
      if (o > 0.05 && vid.paused && !reduce) vid.play().catch(() => {});
      else if (o <= 0.05 && !vid.paused) vid.pause();
      if (reduce && o > 0.05 && vid.preload !== 'auto') { vid.preload = 'auto'; vid.load(); }
    };
    return c;
  }
  // your own video.mp4 in photos/08-aquarium-fish or photos/07-skateboarding replaces the stand-in
  // (no poster, no credit, and no tracking boxes: those were timed to the stand-in footage)
  const OWNV = (window.PHOTOS || {}).videos || {};
  const tankClip = OWNV.aquarium
    ? makeClip($('#tank'), $('#tank-vid'), $('#tank-credit'), OWNV.aquarium, '', '', null)
    : makeClip($('#tank'), $('#tank-vid'), $('#tank-credit'), (lite && S.aquariumVideoSmall) || S.aquariumVideo, S.aquariumPoster, S.aquariumCredit, TRACKS.tank);
  /* a YouTube video in a chapter frame: muted, looping, no controls. It is embedded with YouTube's own
     player (allowed for any public video, unlike copying the file), created only when the chapter is
     reached, and paused whenever it is off screen. */
  function makeYtClip(el, id, credit, tag) {
    const c = { ok: true, shown: -1 };
    const glass = $('.tank-glass', el);
    el.classList.add('yt');
    $('video', glass)?.remove();
    if (tag) $('.tank-tag', el).lastChild.textContent = tag;
    $('.tank-credit', el).textContent = credit || '';
    let frame = null, playing = false;
    const cmd = (func) => frame && frame.contentWindow && frame.contentWindow.postMessage(JSON.stringify({ event: 'command', func, args: [] }), '*');
    const make = () => {
      const q = new URLSearchParams({ autoplay: 1, mute: 1, loop: 1, playlist: id, controls: 0, playsinline: 1, rel: 0, modestbranding: 1, iv_load_policy: 3, disablekb: 1, fs: 0, enablejsapi: 1 });
      frame = h('iframe', { class: 'yt-frame', src: `https://www.youtube-nocookie.com/embed/${id}?${q}`, title: 'Longboard video', allow: 'autoplay; encrypted-media; picture-in-picture', tabindex: '-1', loading: 'eager', referrerpolicy: 'strict-origin-when-cross-origin' });
      frame.addEventListener('load', () => { playing = true; });
      glass.prepend(frame);
    };
    c.frame = (wt) => {
      const o = Math.round(smooth(clamp(wt)) * 100) / 100;
      if (o === c.shown) return;
      c.shown = o;
      el.style.opacity = o;
      el.style.visibility = o > 0.01 ? 'visible' : 'hidden';
      el.style.transform = innerWidth > 720 ? `translate(-50%, calc(-50% + ${(1 - o) * 40}px)) scale(${0.96 + o * 0.04})` : '';
      if (o > 0.01 && !frame) make();
      if (o > 0.05 && !playing && frame) { cmd('playVideo'); playing = true; }
      else if (o <= 0.05 && playing) { cmd('pauseVideo'); playing = false; }
    };
    return c;
  }
  const rideClip = OWNV.longboard
    ? makeClip($('#ride'), $('#ride-vid'), $('#ride-credit'), OWNV.longboard, '', '', null)
    : S.longboardYouTube
      ? makeYtClip($('#ride'), S.longboardYouTube, S.longboardYouTubeCredit, S.longboardYouTubeTag)
      : makeClip($('#ride'), $('#ride-vid'), $('#ride-credit'), (lite && S.longboardVideoSmall) || S.longboardVideo, S.longboardPoster, S.longboardCredit, TRACKS.ride);
  let tankOk = tankClip.ok;
  const tankFrame = (wt) => { tankClip.frame(wt); tankOk = tankClip.ok; };

  /* ---------- the scene ---------- */
  const cv = $('#gl'), ctx = cv.getContext('2d');
  let W = 0, H = 0, DPR = 1;
  function resize() {
    DPR = Math.min(devicePixelRatio || 1, lite ? 1.25 : 1.75);
    W = innerWidth; H = innerHeight;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  resize();

  // seeded random so the sky is the same on every visit
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const TAU = Math.PI * 2;

  const stars = Array.from({ length: 2400 }, () => {
    const u = rnd() * 2 - 1, a = rnd() * TAU, r = Math.sqrt(1 - u * u);
    return { x: r * Math.cos(a) * 40, y: u * 40, z: r * Math.sin(a) * 40, m: 0.3 + rnd() * 0.9, tw: rnd() * 6.28 };
  });
  const surface = Array.from({ length: 900 }, (_, i) => {
    const y = 1 - (i / 899) * 2, r = Math.sqrt(1 - y * y), th = i * 2.399963;
    return { x: Math.cos(th) * r, y, z: Math.sin(th) * r };
  });

  // the thread: an incoming trajectory that spirals down into an inclined orbit
  const INC = 0.62, ORBIT = 1.55;
  const orbitPoint = (u) => {
    const k = clamp(u / 0.55);
    const r = ORBIT + 7 * Math.pow(1 - k, 2.2);
    const a = u * Math.PI * 5.2 + 0.6;
    const lift = 2.2 * Math.pow(1 - k, 2);
    const x = Math.cos(a) * r, z = Math.sin(a) * r, y = lift;
    return { x, y: y * Math.cos(INC) - z * Math.sin(INC), z: y * Math.sin(INC) + z * Math.cos(INC) };
  };
  const ringPoint = (a, rad = ORBIT, inc = INC) => {
    const x = Math.cos(a) * rad, z = Math.sin(a) * rad;
    return { x, y: -z * Math.sin(inc), z: z * Math.cos(inc) };
  };
  const norm = (p) => { const m = Math.hypot(p.x, p.y, p.z); return { x: p.x / m, y: p.y / m, z: p.z / m }; };

  // the constellation: 6 planes x 8 satellites
  const PLANES = 6, PER = 8, C_INC = 0.95, C_RAD = 1.45;
  const conPoint = (p, u) => {
    const x0 = Math.cos(u) * C_RAD, y0 = Math.sin(u) * C_RAD;
    const y1 = y0 * Math.cos(C_INC), z1 = y0 * Math.sin(C_INC);
    const R = (p * Math.PI) / PLANES, cr = Math.cos(R), sr = Math.sin(R);
    return { x: x0 * cr - z1 * sr, y: y1, z: x0 * sr + z1 * cr };
  };

  // the drone formation: the figure 5, sampled from type
  const makeDrones = () => {
    const oc = document.createElement('canvas'); oc.width = 200; oc.height = 160;
    const o = oc.getContext('2d');
    o.fillStyle = '#fff'; o.font = '200 150px "Roboto Mono", monospace'; o.textAlign = 'center'; o.textBaseline = 'middle';
    o.fillText('5+', 100, 86);
    const d = o.getImageData(0, 0, 200, 160).data, pts = [];
    for (let y = 0; y < 160; y += 4) for (let x = 0; x < 200; x += 4) if (d[(y * 200 + x) * 4 + 3] > 128) pts.push({ tx: (x / 200 - 0.5) * (200 / 120), ty: y / 160 - 0.5 });
    return pts.map((p) => ({ ...p, sx: rnd() * 2 - 1, sy: rnd() * 1.4 - 0.2, ph: rnd() * 6.28 }));
  };
  let drones = makeDrones();
  document.fonts.ready.then(() => { drones = makeDrones(); });

  // the tank: one betta, bubbles and plants
  const betta = { dir: 1 };
  const bubbles = Array.from({ length: 22 }, () => ({ x: rnd(), y: rnd(), r: 1 + rnd() * 3, v: 0.03 + rnd() * 0.05, ph: rnd() * 6.28 }));
  const plants = Array.from({ length: 9 }, () => ({ x: rnd(), hgt: 0.18 + rnd() * 0.3, ph: rnd() * 6.28, red: rnd() > 0.6 }));


  /* ---------- drawn props: the cards and the betta ---------- */
  const rr = (x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); };

  function drawCard(x, y, ang, cw, chh, sx, face) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(sx, 1);
    ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
    rr(-cw / 2, -chh / 2, cw, chh, cw * 0.08);
    ctx.fillStyle = face ? '#f2eee7' : '#170c0a'; ctx.fill();
    ctx.shadowColor = 'transparent';
    if (face) {
      const red = face[1] === '♥' || face[1] === '♦';
      ctx.fillStyle = red ? '#d0101e' : '#141312';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = `500 ${cw * 0.17}px "Roboto Mono", monospace`;
      ctx.fillText(face[0], -cw * 0.34, -chh * 0.39); ctx.fillText(face[1], -cw * 0.34, -chh * 0.27);
      ctx.save(); ctx.rotate(Math.PI); ctx.fillText(face[0], -cw * 0.34, -chh * 0.39); ctx.fillText(face[1], -cw * 0.34, -chh * 0.27); ctx.restore();
      ctx.font = `${cw * (face[0] === 'A' ? 0.62 : 0.42)}px "Roboto Mono", monospace`;
      ctx.fillText(face[1], 0, chh * 0.02);
    } else {
      // the back: a red border, a lattice and the orbit mark
      ctx.save();
      rr(-cw / 2 + cw * 0.07, -chh / 2 + cw * 0.07, cw - cw * 0.14, chh - cw * 0.14, cw * 0.05); ctx.clip();
      ctx.strokeStyle = 'rgba(255,58,38,0.35)'; ctx.lineWidth = 0.8;
      ctx.beginPath();
      for (let k = -chh; k < chh; k += cw * 0.09) { ctx.moveTo(-cw, k); ctx.lineTo(cw, k + cw * 2); ctx.moveTo(cw, k); ctx.lineTo(-cw, k + cw * 2); }
      ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = 'rgba(255,58,38,0.9)'; ctx.lineWidth = 1.2;
      rr(-cw / 2 + cw * 0.07, -chh / 2 + cw * 0.07, cw - cw * 0.14, chh - cw * 0.14, cw * 0.05); ctx.stroke();
      ctx.fillStyle = '#170c0a'; ctx.beginPath(); ctx.arc(0, 0, cw * 0.2, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(242,238,231,0.8)'; ctx.beginPath(); ctx.arc(0, 0, cw * 0.12, 0, TAU); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,58,38,1)'; ctx.beginPath(); ctx.ellipse(0, 0, cw * 0.2, cw * 0.06, -0.4, 0, TAU); ctx.stroke();
      // the date, set in small type under the mark
      ctx.fillStyle = 'rgba(242,238,231,0.85)'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = `500 ${Math.max(8, cw * 0.085)}px "Roboto Mono", monospace`;
      ctx.fillText('7·11·2000', 0, chh * 0.3);
      ctx.fillText('7·11·2000', 0, -chh * 0.3);
    }
    ctx.restore();
  }

  function drawBetta(x, y, dir, sc, t) {
    const tt = reduce ? 0 : t;
    ctx.save(); ctx.translate(x, y); ctx.scale(dir * sc, sc);
    // a soft glow in the water
    const glow = ctx.createRadialGradient(-20, 0, 0, -20, 0, 170);
    glow.addColorStop(0, 'rgba(70,130,255,0.16)'); glow.addColorStop(1, 'rgba(70,130,255,0)');
    ctx.fillStyle = glow; ctx.fillRect(-190, -170, 340, 340);
    // a smooth closed curve through points (midpoint quadratics: no corners anywhere)
    const smoothPath = (pts) => {
      ctx.moveTo((pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2);
      for (let k = 1; k < pts.length; k++) {
        const p0 = pts[k], p1 = pts[(k + 1) % pts.length];
        ctx.quadraticCurveTo(p0[0], p0[1], (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2);
      }
      const p0 = pts[0], p1 = pts[1];
      ctx.quadraticCurveTo(p0[0], p0[1], (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2);
    };
    // the tail: a rounded, flowing fin in two soft layers
    for (let L = 0; L < 2; L++) {
      const pts = [[-24, 0], [-30, -10]];
      for (let k = 0; k <= 8; k++) {
        const a = -1 + (k / 8) * 2, an = a * 1.05;
        const r = (78 - L * 12) * (1 + 0.05 * Math.sin(tt * 2.1 + a * 2.5 + L));
        pts.push([-30 - Math.cos(an) * r + Math.sin(tt * 1.8 + a * 2 + L) * 5, Math.sin(an) * r * 0.85 + Math.sin(tt * 1.5 + a * 2 + L) * 4]);
      }
      pts.push([-30, 10]);
      const g = ctx.createRadialGradient(-30, 0, 4, -30, 0, 90);
      g.addColorStop(0, 'rgba(60,120,255,0.92)'); g.addColorStop(0.55, 'rgba(110,70,230,0.62)'); g.addColorStop(0.88, 'rgba(70,210,255,0.4)'); g.addColorStop(1, 'rgba(240,248,255,0.4)');
      ctx.fillStyle = g; ctx.globalAlpha *= 0.7;
      ctx.beginPath(); smoothPath(pts); ctx.closePath(); ctx.fill();
      ctx.globalAlpha /= 0.7;
      if (L === 0) {
        // soft curved rays fanning from the base of the tail
        ctx.strokeStyle = 'rgba(200,230,255,0.16)'; ctx.lineWidth = 0.8;
        ctx.beginPath();
        for (let k = 3; k < pts.length - 2; k++) {
          const [px, py] = pts[k];
          ctx.moveTo(-30, 0); ctx.quadraticCurveTo((px - 30) / 2, py * 0.25, px * 0.92 - 2, py * 0.9);
        }
        ctx.stroke();
      }
    }
    const wv = Math.sin(tt * 2) * 4;
    // dorsal and anal fins: smooth sails that ripple at the edge
    const fin = (d) => {
      const g = ctx.createLinearGradient(0, 0, 0, d * 55);
      g.addColorStop(0, 'rgba(50,100,240,0.9)'); g.addColorStop(1, 'rgba(160,110,255,0.4)');
      ctx.fillStyle = g; ctx.beginPath();
      if (d < 0) {
        ctx.moveTo(14, -14);
        ctx.bezierCurveTo(4, -30, -10, -44 + wv, -30, -42 + wv);
        ctx.bezierCurveTo(-42, -38 + wv * 0.5, -40, -20, -28, -10);
        ctx.quadraticCurveTo(-6, -17, 14, -14);
      } else {
        ctx.moveTo(24, 13);
        ctx.bezierCurveTo(12, 34, -6, 50 - wv, -28, 48 - wv);
        ctx.bezierCurveTo(-42, 44 - wv * 0.5, -40, 22, -28, 10);
        ctx.quadraticCurveTo(0, 17, 24, 13);
      }
      ctx.closePath(); ctx.fill();
    };
    fin(-1); fin(1);
    // ventral streamers
    ctx.strokeStyle = 'rgba(90,150,255,0.85)'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    for (const o of [0, 5]) { ctx.beginPath(); ctx.moveTo(28 - o, 13); ctx.quadraticCurveTo(24 - o, 28, 14 - o + wv, 44 + o); ctx.stroke(); }
    // body
    const bg = ctx.createLinearGradient(52, 0, -32, 0);
    bg.addColorStop(0, '#7fd8ff'); bg.addColorStop(0.45, '#2f5bea'); bg.addColorStop(1, '#251a8a');
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.moveTo(52, 1);
    ctx.quadraticCurveTo(44, -17, 10, -16); ctx.quadraticCurveTo(-20, -15, -32, 0);
    ctx.quadraticCurveTo(-20, 15, 10, 16); ctx.quadraticCurveTo(44, 17, 52, 1); ctx.fill();
    // sheen and scales
    ctx.strokeStyle = 'rgba(220,245,255,0.45)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(44, -9); ctx.quadraticCurveTo(10, -16, -22, -7); ctx.stroke();
    ctx.strokeStyle = 'rgba(160,240,255,0.3)'; ctx.lineWidth = 0.8;
    for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.arc(26 - k * 10, 2, 7, -1.2, 1.2); ctx.stroke(); }
    // pectoral fin, fluttering
    ctx.fillStyle = 'rgba(170,220,255,0.45)';
    ctx.beginPath(); ctx.ellipse(24, 6, 10, 4.5, 0.6 + Math.sin(tt * 9) * 0.3, 0, TAU); ctx.fill();
    // eye and mouth
    ctx.fillStyle = '#0a0606'; ctx.beginPath(); ctx.arc(40, -4, 3.8, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.arc(41.2, -5.2, 1.1, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(10,20,60,0.6)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(52, 1); ctx.lineTo(47, 3); ctx.stroke();
    ctx.restore();
  }

  // camera presets per stage: distance, pitch, screen offset (x, y as fractions of the viewport), zoom
  const CAM = [
    { d: 2.6, p: 0.18, ox: 0.0, oy: 0.84, z: 2.1 },  // 0 intro: the horizon
    { d: 4.4, p: 0.35, ox: 0.24, oy: 0.02, z: 1 },   // 1 about
    { d: 7.5, p: 0.3, ox: 0.36, oy: 0.28, z: 1 },    // 2 drone shows
    { d: 3.1, p: 0.95, ox: 0.25, oy: 0.08, z: 1 },   // 3 VyomIC: the ground link
    { d: 3.6, p: 0.55, ox: 0.22, oy: 0.04, z: 1 },   // 4 at work: the signals
    { d: 3.5, p: -0.25, ox: 0.22, oy: 0.0, z: 1 },   // 7 interests: the links
    { d: 4.4, p: 0.3, ox: 0.14, oy: -0.1, poy: -0.2, z: 1 }, // 6 the Duke: the road runs to the planet on the horizon
    { d: 7, p: 0.3, ox: 0.4, oy: -0.32, z: 1 },      // 7 longboarding: the planet steps back for the footage
    { d: 7, p: 0.3, ox: 0.4, oy: -0.32, z: 1 },      // 9 the tank
    { d: 3.6, p: 0.3, ox: 0.22, oy: 0.0, z: 1 },     // 10 drawing: the planet, sketched
    { d: 7, p: 0.3, ox: 0.4, oy: -0.32, z: 1 },      // 11 card magic: the planet steps back for the cards
    { d: 4.6, p: 0.42, ox: 0.22, oy: 0.02, z: 1 },   // 12 creative: the viewfinder
    { d: 4.6, p: 0.36, ox: 0.22, oy: -0.1, poy: -0.17, z: 1 }, // 13 photography: the planet through an aperture
    { d: 2.6, p: 0.3, ox: 0.0, oy: 0.78, z: 1.8 },   // 14 finale: back to the horizon, the orbit closed
  ];
  // poy: the vertical offset on phones (by default 0.2 higher than on desktop)
  CAM.forEach((c) => { if (c.poy == null) c.poy = c.oy - 0.2; });
  const cam = { ...CAM[0] };
  const shutter = { fired: false, t: 0 };
  let ss = 0; // smoothed stage
  const LIGHT = norm({ x: -0.55, y: 0.45, z: 0.7 });
  let lastT = 0;

  let lastDraw = 0;
  function frame(now) {
    if (lite && now - lastDraw < 31) { requestAnimationFrame(frame); return; } // phones: 30 fps is plenty, and halves the work
    if (root.classList.contains('panel-open') || root.classList.contains('gate')) { requestAnimationFrame(frame); return; } // covered by a panel or the loading screen: nothing to draw
    lastDraw = now;
    const t = reduce ? 0 : now / 1000;
    const raw = Math.min(0.5, (now - lastT) / 1000 || 0);
    const dt = reduce ? 0 : Math.min(0.05, raw);
    lastT = now;
    // time-based easing: the same feel at 30, 60 or 120 fps
    ss = reduce ? s : lerp(ss, s, 1 - Math.exp(-raw * 4.5));
    const w = (i) => clamp(1 - Math.abs(ss - i) * 1.25);
    const a = clamp(Math.floor(ss), 0, CAM.length - 1), b = clamp(a + 1, 0, CAM.length - 1), f = smooth(clamp(ss - a));
    for (const k of ['d', 'p', 'ox', 'oy', 'poy', 'z']) cam[k] = lerp(CAM[a][k], CAM[b][k], f);
    const phone = W < 720;
    const ox = phone ? 0 : cam.ox, oy = phone ? cam.poy : cam.oy;
    const yaw = ss * 0.55 + t * 0.025;
    const cy0 = Math.cos(yaw), sy0 = Math.sin(yaw), cp = Math.cos(cam.p), sp = Math.sin(cam.p);
    const F = Math.min(W, H) * (phone ? 0.95 : 0.85) * cam.z;
    const CX = W / 2 + ox * W, CY = H / 2 + oy * H;
    const rot = (p) => {
      const x1 = p.x * cy0 - p.z * sy0, z1 = p.x * sy0 + p.z * cy0;
      return { x: x1, y: p.y * cp - z1 * sp, z: p.y * sp + z1 * cp };
    };
    const proj = (p) => { const r = rot(p); const dep = cam.d - r.z; return { x: CX + (r.x * F) / dep, y: CY - (r.y * F) / dep, dep, z: r.z }; };
    // camera space back to world space: a point that always faces the viewer
    const unrot = (v) => {
      const y1 = v.y * cp + v.z * sp, z1 = -v.y * sp + v.z * cp;
      return { x: v.x * cy0 + z1 * sy0, y: y1, z: -v.x * sy0 + z1 * cy0 };
    };

    const wDuke = w(CH.duke), wLong = w(CH.longboard), wTank = w(CH.aquarium), wSketch = w(CH.drawing);
    const wMagic = w(CH.magic);
    tankFrame(wTank);
    rideClip.frame(wLong);
    const planetVis = 1 - Math.max(wLong, wTank, wMagic * 0.8);

    ctx.globalAlpha = 1;
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);

    // stars (rotation only: they sit at infinity)
    const SF = Math.min(W, H) * 1.1;
    ctx.fillStyle = 'rgb(242,238,231)';
    const starDim = 1 - wTank * 0.7;
    for (const st of stars) {
      const r = rot(st);
      if (r.z > -1) continue;
      const dep = -r.z;
      const x = W / 2 + (r.x * SF) / dep, y = H / 2 - (r.y * SF) / dep;
      if (x < 0 || x > W || y < 0 || y > H) continue;
      const tw = reduce ? 1 : 0.75 + 0.25 * Math.sin(t * 1.3 + st.tw);
      ctx.globalAlpha = 0.55 * st.m * tw * starDim;
      ctx.fillRect(x, y, st.m * 1.2, st.m * 1.2);
    }
    ctx.globalAlpha = 1;

    const c = proj({ x: 0, y: 0, z: 0 });
    const R = F / c.dep;
    const hidden = (pp) => pp.z < 0 && Math.hypot(pp.x - c.x, pp.y - c.y) < R;

    if (planetVis > 0.01) {
      const real = 1 - wSketch * 0.9;
      // the planet
      ctx.globalAlpha = planetVis * real;
      const halo = ctx.createRadialGradient(c.x, c.y, R * 0.96, c.x, c.y, R * 1.22);
      halo.addColorStop(0, 'rgba(255,90,50,0.38)'); halo.addColorStop(0.25, 'rgba(255,70,40,0.12)'); halo.addColorStop(1, 'rgba(255,58,38,0)');
      ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(c.x, c.y, R * 1.22, 0, TAU); ctx.fill();
      ctx.globalAlpha = planetVis;
      const body = ctx.createRadialGradient(c.x + LIGHT.x * R * 0.5, c.y - LIGHT.y * R * 0.5, R * 0.1, c.x, c.y, R);
      body.addColorStop(0, real > 0.5 ? '#1b0f0b' : '#0a0908'); body.addColorStop(0.7, '#070504'); body.addColorStop(1, '#020202');
      ctx.fillStyle = body; ctx.beginPath(); ctx.arc(c.x, c.y, R, 0, TAU); ctx.fill();
      ctx.globalAlpha = planetVis * real;
      ctx.save();
      ctx.beginPath(); ctx.arc(c.x, c.y, R, 0, TAU); ctx.clip();
      const limb = ctx.createLinearGradient(c.x + LIGHT.x * R, c.y - LIGHT.y * R, c.x - LIGHT.x * R * 0.2, c.y + LIGHT.y * R * 0.2);
      limb.addColorStop(0, 'rgba(255,120,70,0.30)'); limb.addColorStop(0.35, 'rgba(255,70,40,0.06)'); limb.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = limb; ctx.fillRect(c.x - R, c.y - R, R * 2, R * 2);
      ctx.restore();
      ctx.strokeStyle = 'rgba(255,110,70,0.55)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(c.x, c.y, R, 0, TAU); ctx.stroke();
      for (const p of surface) {
        const r = rot(p);
        if (r.z < 0.02) continue;
        const dep = cam.d - r.z;
        const x = CX + (r.x * F) / dep, y = CY - (r.y * F) / dep;
        if (x < -4 || x > W + 4 || y < -4 || y > H + 4) continue;
        const lit = clamp(r.x * LIGHT.x + r.y * LIGHT.y + r.z * LIGHT.z, 0, 1);
        ctx.fillStyle = `rgba(242,238,231,${0.05 + 0.4 * lit * r.z})`;
        ctx.fillRect(x, y, 1.1, 1.1);
      }

      // the planet, sketched (drawing chapter): hatching on the night side and a hand-drawn outline
      if (wSketch > 0.01) {
        ctx.globalAlpha = planetVis * wSketch;
        ctx.save();
        ctx.beginPath(); ctx.arc(c.x, c.y, R, 0, TAU); ctx.clip();
        ctx.strokeStyle = 'rgba(242,238,231,0.32)'; ctx.lineWidth = 0.8;
        ctx.beginPath();
        for (let k = -2 * R; k < 2 * R; k += 7) { ctx.moveTo(c.x + k - R, c.y - R); ctx.lineTo(c.x + k + R, c.y + R); }
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(c.x, c.y, R, 0, TAU);
        ctx.arc(c.x + LIGHT.x * R * 0.55, c.y - LIGHT.y * R * 0.55, R * 1.02, 0, TAU);
        ctx.clip('evenodd');
        ctx.strokeStyle = 'rgba(242,238,231,0.45)';
        ctx.beginPath();
        for (let k = -2 * R; k < 2 * R; k += 5) { ctx.moveTo(c.x + k + R, c.y - R); ctx.lineTo(c.x + k - R, c.y + R); }
        ctx.stroke();
        ctx.restore();
        const reach = TAU * smooth(wSketch);
        ctx.strokeStyle = 'rgba(242,238,231,0.85)'; ctx.lineWidth = 1.3;
        for (const [j, off] of [[0, 0], [1, 2.5]]) {
          ctx.beginPath();
          for (let k = 0; k <= 90; k++) {
            const ang = -1.9 + (k / 90) * reach + j * 0.15;
            const rr = R + Math.sin(ang * 7 + j) * 1.4 + off;
            const x = c.x + Math.cos(ang) * rr, y = c.y + Math.sin(ang) * rr;
            k ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
          }
          ctx.stroke();
        }
      }

      // the thread: drawn as far as the scroll has reached
      ctx.globalAlpha = planetVis;
      const reach = clamp(0.06 + (ss / LAST) * 0.94);
      const steps = 420, end = Math.floor(steps * reach);
      const pts = [];
      for (let i = 0; i <= end; i++) pts.push(proj(orbitPoint(i / steps)));
      ctx.lineCap = 'round';
      for (const [lw, al] of [[7, 0.08], [3, 0.18], [1.3, 0.95]]) {
        ctx.lineWidth = lw;
        for (let i = 1; i < pts.length; i++) {
          const p0 = pts[i - 1], p1 = pts[i];
          if (p0.dep < 0.3 || p1.dep < 0.3) continue;
          const fade = 0.25 + 0.75 * (i / pts.length);
          ctx.strokeStyle = `rgba(255,58,38,${al * fade * (hidden(p1) ? 0.12 : 1)})`;
          ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
        }
      }
      if (pts.length) {
        const hd = pts[pts.length - 1];
        const g = ctx.createRadialGradient(hd.x, hd.y, 0, hd.x, hd.y, 22);
        g.addColorStop(0, 'rgba(255,190,160,0.95)'); g.addColorStop(0.2, 'rgba(255,58,38,0.6)'); g.addColorStop(1, 'rgba(255,58,38,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(hd.x, hd.y, 22, 0, TAU); ctx.fill();
      }

      // the live ISS, on the planet at its real latitude and longitude
      if (iss) {
        const la = (iss.lat * Math.PI) / 180, lo = (iss.lon * Math.PI) / 180;
        const ip = proj({ x: Math.cos(la) * Math.cos(lo) * 1.06, y: Math.sin(la) * 1.06, z: Math.cos(la) * Math.sin(lo) * 1.06 });
        if (!hidden(ip) && ip.z > 0) {
          ctx.globalAlpha = planetVis * (1 - w(0) * 0.5);
          ctx.fillStyle = '#f2eee7'; ctx.fillRect(ip.x - 2, ip.y - 2, 4, 4);
          ctx.strokeStyle = 'rgba(242,238,231,0.5)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(ip.x + 4, ip.y - 4); ctx.lineTo(ip.x + 14, ip.y - 14); ctx.stroke();
          ctx.fillStyle = 'rgba(242,238,231,0.8)'; ctx.font = '10px "Roboto Mono", monospace'; ctx.fillText('ISS · live', ip.x + 17, ip.y - 16);
        }
      }

      // satellites on the closed orbit, from chapter 3 on
      const satW = clamp(ss - 2.4) * (1 - w(CH.constellation));
      if (satW > 0) {
        ctx.globalAlpha = planetVis;
        for (let k = 0; k < 3; k++) {
          const sp3 = proj(ringPoint(t * 0.35 + k * 2.094));
          if (hidden(sp3)) continue;
          ctx.fillStyle = `rgba(242,238,231,${0.95 * satW})`;
          ctx.fillRect(sp3.x - 2, sp3.y - 2, 4, 4);
          ctx.strokeStyle = `rgba(242,238,231,${0.35 * satW})`; ctx.lineWidth = 1;
          ctx.strokeRect(sp3.x - 5.5, sp3.y - 5.5, 11, 11);
        }
      }

      // VyomIC: a ground station talking to a satellite
      const wLink = w(CH.vyomic);
      if (wLink > 0) {
        ctx.globalAlpha = planetVis;
        const gs = proj(unrot(norm({ x: -0.25, y: 0.62, z: 0.74 })));
        const sat = proj(ringPoint(t * 0.35));
        if (gs.z > 0) {
          ctx.setLineDash([4, 6]); ctx.lineDashOffset = -t * 30;
          ctx.strokeStyle = `rgba(242,238,231,${0.6 * wLink})`; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(gs.x, gs.y); ctx.lineTo(sat.x, sat.y); ctx.stroke();
          ctx.setLineDash([]);
          const pulse = reduce ? 0.5 : (t * 0.6) % 1;
          ctx.strokeStyle = `rgba(255,58,38,${wLink * (1 - pulse)})`;
          ctx.beginPath(); ctx.arc(gs.x, gs.y, 4 + pulse * 26, 0, TAU); ctx.stroke();
          ctx.fillStyle = `rgba(255,58,38,${wLink})`;
          ctx.beginPath(); ctx.arc(gs.x, gs.y, 3, 0, TAU); ctx.fill();
        }
      }

      // constellations: six planes of satellites, four in view of one receiver
      const wCon = w(CH.constellation);
      if (wCon > 0 && gnss.ok && gnss.sky.length) {
        // live: a sky dome over Bengaluru, every satellite at its true azimuth and elevation
        ctx.globalAlpha = planetVis;
        const R0 = norm({ x: -0.12, y: 0.5, z: 0.86 });            // Bengaluru, facing the viewer
        const ta = Math.atan2(R0.y, R0.z), ca = Math.cos(ta), sa = Math.sin(ta);
        // local east/north/up at Bengaluru -> camera space (north tips up the screen)
        const toCam = (e, n, u) => ({ x: e, y: n * ca + u * sa, z: -n * sa + u * ca });
        const DOME = 0.78, grow = smooth(wCon);
        const skyPt = (az, el) => {
          const ce = Math.cos(el), L = toCam(ce * Math.sin(az), ce * Math.cos(az), Math.sin(el));
          return proj(unrot({ x: R0.x + L.x * DOME * grow, y: R0.y + L.y * DOME * grow, z: R0.z + L.z * DOME * grow }));
        };
        const rcv = proj(unrot(R0));
        // the horizon ring and a 10° mask ring, dashed
        ctx.lineWidth = 1;
        for (const [elv, a] of [[0, 0.16], [10 * Math.PI / 180, 0.08]]) {
          ctx.setLineDash(elv ? [2, 5] : []);
          ctx.strokeStyle = `rgba(242,238,231,${a * wCon})`;
          ctx.beginPath();
          for (let k = 0; k <= 64; k++) { const q = skyPt((k / 64) * TAU, elv); k ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); }
          ctx.stroke();
        }
        ctx.setLineDash([]);
        // N on the horizon
        const nq = skyPt(0, 0);
        ctx.fillStyle = `rgba(242,238,231,${0.6 * wCon})`; ctx.font = '10px "Roboto Mono", monospace'; ctx.textAlign = 'center';
        ctx.fillText('N', nq.x, nq.y - 6); ctx.textAlign = 'start';
        // trails, links, satellites
        for (const sv of gnss.sky) {
          if (sv.trail.length > 1) {
            ctx.strokeStyle = sv.col; ctx.globalAlpha = planetVis * wCon * 0.16;
            ctx.beginPath();
            sv.trail.forEach((p, k) => { const q = skyPt(p.az, Math.max(0, p.el)); k ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); });
            const q = skyPt(sv.az, sv.el); ctx.lineTo(q.x, q.y); ctx.stroke();
          }
        }
        ctx.setLineDash([3, 5]); ctx.lineDashOffset = reduce ? 0 : t * 24;
        for (const sv of gnss.sky) {
          if (!sv.used) continue;
          const q = skyPt(sv.az, sv.el);
          ctx.strokeStyle = sv.col; ctx.globalAlpha = planetVis * wCon * 0.12;
          ctx.beginPath(); ctx.moveTo(rcv.x, rcv.y); ctx.lineTo(q.x, q.y); ctx.stroke();
        }
        ctx.setLineDash([]);
        for (const sv of gnss.sky) {
          const q = skyPt(sv.az, sv.el);
          ctx.globalAlpha = planetVis * wCon * (sv.used ? 0.7 : 0.25);
          ctx.fillStyle = sv.col; ctx.beginPath(); ctx.arc(q.x, q.y, sv.used ? 1.8 : 1.3, 0, TAU); ctx.fill();
        }
        // the receiver: Bengaluru
        ctx.globalAlpha = planetVis * wCon;
        const pulse = reduce ? 0.5 : (t * 0.6) % 1;
        ctx.strokeStyle = `rgba(255,58,38,${1 - pulse})`;
        ctx.beginPath(); ctx.arc(rcv.x, rcv.y, 4 + pulse * 18, 0, TAU); ctx.stroke();
        ctx.fillStyle = '#ff3a26'; ctx.beginPath(); ctx.arc(rcv.x, rcv.y, 3.5, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(242,238,231,0.85)'; ctx.font = '10px "Roboto Mono", monospace';
        ctx.fillText('Bengaluru', rcv.x + 9, rcv.y + 14);
        ctx.globalAlpha = 1;
      } else if (wCon > 0) {
        ctx.globalAlpha = planetVis;
        ctx.lineWidth = 1;
        for (let p = 0; p < PLANES; p++) {
          ctx.strokeStyle = `rgba(242,238,231,${0.24 * wCon})`;
          ctx.beginPath();
          for (let k = 0; k <= 72; k++) {
            const q = proj(conPoint(p, (k / 72) * TAU));
            k ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y);
          }
          ctx.stroke();
        }
        const rcvN = unrot(norm({ x: -0.15, y: 0.5, z: 0.85 }));
        const rcv = proj(rcvN);
        const sats = [];
        for (let p = 0; p < PLANES; p++) for (let k = 0; k < PER; k++) {
          const w3 = conPoint(p, t * 0.22 + (k / PER) * TAU + p * 0.37);
          const q = proj(w3);
          if (hidden(q)) continue;
          const up = (w3.x - rcvN.x) * rcvN.x + (w3.y - rcvN.y) * rcvN.y + (w3.z - rcvN.z) * rcvN.z;
          sats.push({ q, up, d: Math.hypot(w3.x - rcvN.x, w3.y - rcvN.y, w3.z - rcvN.z) });
          ctx.fillStyle = `rgba(242,238,231,${0.9 * wCon})`;
          ctx.fillRect(q.x - 2.2, q.y - 2.2, 4.4, 4.4);
        }
        if (rcv.z > 0) {
          const inView = sats.filter((x) => x.up > 0.05).sort((x, y) => x.d - y.d).slice(0, 4);
          ctx.setLineDash([3, 5]); ctx.lineDashOffset = t * 24;
          ctx.strokeStyle = `rgba(255,58,38,${0.75 * wCon})`;
          for (const v of inView) { ctx.beginPath(); ctx.moveTo(rcv.x, rcv.y); ctx.lineTo(v.q.x, v.q.y); ctx.stroke(); }
          ctx.setLineDash([]);
          for (const v of inView) { ctx.strokeStyle = `rgba(255,58,38,${wCon})`; ctx.strokeRect(v.q.x - 5, v.q.y - 5, 10, 10); }
          ctx.fillStyle = `rgba(255,58,38,${wCon})`;
          ctx.beginPath(); ctx.arc(rcv.x, rcv.y, 3.5, 0, TAU); ctx.fill();
        }
      }

      // regulation: each satellite's signal, rings spreading toward the ground
      const wReg = w(CH.regulation);
      if (wReg > 0) {
        ctx.globalAlpha = planetVis;
        for (let k = 0; k < 3; k++) {
          const q = proj(ringPoint(t * 0.35 + k * 2.094));
          if (hidden(q)) continue;
          const toC = Math.atan2(c.y - q.y, c.x - q.x);
          for (let j = 0; j < 3; j++) {
            const ph = reduce ? j / 3 : (t * 0.45 + j / 3) % 1;
            ctx.strokeStyle = `rgba(255,58,38,${wReg * (1 - ph) * 0.8})`; ctx.lineWidth = 1;
            ctx.beginPath(); ctx.arc(q.x, q.y, 6 + ph * 60, toC - 0.7, toC + 0.7); ctx.stroke();
          }
        }
      }

      // interests: inter-satellite links, pulses running along them
      const wIsl = w(CH.interests);
      if (wIsl > 0) {
        ctx.globalAlpha = planetVis;
        const chain = [0, 0.95, 1.9, 2.85].map((o) => proj(ringPoint(t * 0.3 + o)));
        for (let k = 1; k < chain.length; k++) {
          const p0 = chain[k - 1], p1 = chain[k];
          if (hidden(p0) || hidden(p1)) continue;
          ctx.strokeStyle = `rgba(255,58,38,${0.55 * wIsl})`; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
          for (let j = 0; j < 2; j++) {
            const u = reduce ? 0.5 : (t * 0.7 + j * 0.5 + k * 0.2) % 1;
            const x = lerp(p0.x, p1.x, u), y = lerp(p0.y, p1.y, u);
            const g = ctx.createRadialGradient(x, y, 0, x, y, 7);
            g.addColorStop(0, `rgba(255,200,180,${wIsl})`); g.addColorStop(1, 'rgba(255,58,38,0)');
            ctx.fillStyle = g; ctx.fillRect(x - 7, y - 7, 14, 14);
          }
        }
        for (const q of chain) if (!hidden(q)) { ctx.fillStyle = `rgba(242,238,231,${wIsl})`; ctx.fillRect(q.x - 2.5, q.y - 2.5, 5, 5); }
      }
      ctx.globalAlpha = 1;
    }

    // the drone show: lights gather into 5+
    const dW = w(CH.drones);
    if (dW > 0) {
      const k = smooth(dW);
      const sz = Math.min(W, H) * (phone ? 0.34 : 0.46);
      const fx = phone ? W / 2 : W * 0.64, fy = phone ? H * 0.3 : H * 0.36;
      for (const d of drones) {
        const jx = reduce ? 0 : Math.sin(t * 1.7 + d.ph) * 0.6, jy = reduce ? 0 : Math.cos(t * 1.3 + d.ph) * 0.6;
        const x = lerp(fx + d.sx * sz * 1.1, fx + d.tx * sz * 0.75, k) + jx;
        const y = lerp(fy + d.sy * sz, fy + d.ty * sz, k) + jy;
        const g = ctx.createRadialGradient(x, y, 0, x, y, 4.5);
        g.addColorStop(0, `rgba(255,235,220,${0.95 * dW})`); g.addColorStop(0.3, `rgba(255,90,60,${0.45 * dW})`); g.addColorStop(1, 'rgba(255,58,38,0)');
        ctx.fillStyle = g; ctx.fillRect(x - 4.5, y - 4.5, 9, 9);
      }
    }

    // the Duke: a night road running to the horizon, lane marks streaming past
    if (wDuke > 0.01) {
      ctx.globalAlpha = wDuke;
      const hy = c.y + R * 0.18, vx = c.x;
      const K = Math.max(40, H - hy), RW = phone ? W * 0.9 : W * 0.5;
      // the ground: the planet sets behind the horizon
      const gr = ctx.createLinearGradient(0, hy, 0, H);
      gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(6,4,4,1)');
      ctx.fillStyle = gr; ctx.fillRect(0, hy, W, H - hy);
      ctx.strokeStyle = 'rgba(255,90,50,0.55)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(0, hy); ctx.lineTo(W, hy); ctx.stroke();
      const sway = (z) => Math.sin(t * 0.35 + z * 0.05) * W * 0.06 * (1 - 1 / z);
      const at = (z) => ({ y: hy + K / z, x: vx + sway(z), hw: RW / z });
      const hl = ctx.createRadialGradient(vx, H * 1.05, 0, vx, H * 1.05, RW * 0.9);
      hl.addColorStop(0, 'rgba(255,90,50,0.16)'); hl.addColorStop(1, 'rgba(255,90,50,0)');
      ctx.fillStyle = hl; ctx.fillRect(0, hy, W, H - hy);
      ctx.fillStyle = 'rgba(20,16,14,0.9)';
      ctx.beginPath();
      for (let z = 1; z <= 60; z += 1) { const p = at(z); z === 1 ? ctx.moveTo(p.x - p.hw, p.y) : ctx.lineTo(p.x - p.hw, p.y); }
      for (let z = 60; z >= 1; z -= 1) { const p = at(z); ctx.lineTo(p.x + p.hw, p.y); }
      ctx.closePath(); ctx.fill();
      for (const side of [-1, 1]) {
        for (const [lw, al] of [[6, 0.1], [1.4, 0.9]]) {
          ctx.lineWidth = lw; ctx.strokeStyle = `rgba(255,58,38,${al})`;
          ctx.beginPath();
          for (let z = 1; z <= 60; z += 0.5) { const p = at(z); z === 1 ? ctx.moveTo(p.x + side * p.hw, p.y) : ctx.lineTo(p.x + side * p.hw, p.y); }
          ctx.stroke();
        }
      }
      const off = reduce ? 0 : (t * 7) % 4;
      ctx.fillStyle = 'rgba(242,238,231,0.85)';
      for (let z0 = 1 - off; z0 < 60; z0 += 4) {
        const z1 = Math.max(1, z0), z2 = z0 + 1.6;
        if (z2 <= 1) continue;
        const p1 = at(z1), p2 = at(z2);
        const w1 = (3 / z1) * (phone ? 2 : 3), w2 = (3 / z2) * (phone ? 2 : 3);
        ctx.beginPath(); ctx.moveTo(p1.x - w1, p1.y); ctx.lineTo(p1.x + w1, p1.y); ctx.lineTo(p2.x + w2, p2.y); ctx.lineTo(p2.x - w2, p2.y); ctx.closePath(); ctx.fill();
      }
      // the planet's glow on the horizon
      const sky = ctx.createRadialGradient(vx, hy, 0, vx, hy, W * 0.45);
      sky.addColorStop(0, 'rgba(255,70,40,0.22)'); sky.addColorStop(0.4, 'rgba(255,70,40,0.05)'); sky.addColorStop(1, 'rgba(255,70,40,0)');
      ctx.fillStyle = sky; ctx.fillRect(0, hy - W * 0.45, W, W * 0.9);
      const fog = ctx.createLinearGradient(0, hy - 2, 0, hy + K * 0.12);
      fog.addColorStop(0, 'rgba(0,0,0,1)'); fog.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = fog; ctx.fillRect(0, hy - 2, W, K * 0.12);
      ctx.globalAlpha = 1;
    }


    // the tank: light from above, plants, bubbles and the betta
    // the drawn tank is the fallback when there is no footage
    if (wTank > 0.01 && !tankOk) {
      ctx.globalAlpha = wTank;
      const bx = phone ? 0 : W * 0.38, bw = phone ? W : W * 0.62, by = phone ? H * 0.06 : H * 0.08, bh = phone ? H * 0.5 : H * 0.84;
      for (let k = 0; k < 4; k++) {
        const x = bx + bw * (0.15 + k * 0.24) + Math.sin(t * 0.3 + k) * 20;
        const g = ctx.createLinearGradient(x, by, x + 60, by + bh);
        g.addColorStop(0, 'rgba(255,238,220,0.07)'); g.addColorStop(1, 'rgba(255,238,220,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.moveTo(x - 20, by); ctx.lineTo(x + 30, by); ctx.lineTo(x + 140, by + bh); ctx.lineTo(x + 40, by + bh); ctx.closePath(); ctx.fill();
      }
      // plants: tapering blades that sway, rooted on the floor of the tank
      for (const p of plants) {
        const x0 = bx + p.x * bw, y0 = by + bh;
        for (let k = 0; k < 4; k++) {
          const ht = p.hgt * bh * (0.55 + k * 0.15), base = 5 + k;
          const lean = (k - 1.5) * 10 + Math.sin(t * 0.8 + p.ph + k) * 14;
          ctx.fillStyle = p.red && k % 2 ? 'rgba(255,90,60,0.32)' : 'rgba(95,208,196,0.3)';
          ctx.beginPath();
          ctx.moveTo(x0 - base + k * 3, y0);
          ctx.quadraticCurveTo(x0 + lean * 0.3 + k * 3, y0 - ht * 0.6, x0 + lean + k * 3, y0 - ht);
          ctx.quadraticCurveTo(x0 + lean * 0.3 + k * 3 + base * 0.8, y0 - ht * 0.6, x0 + base + k * 3, y0);
          ctx.closePath(); ctx.fill();
        }
      }
      // the gravel line
      ctx.fillStyle = 'rgba(242,238,231,0.06)'; ctx.fillRect(bx, by + bh - 3, bw, 3);
      for (const bb of bubbles) {
        bb.y -= bb.v * dt; if (bb.y < 0) { bb.y = 1; bb.x = rnd(); }
        const x = bx + bb.x * bw + Math.sin(t * 2 + bb.ph) * 3, y = by + bb.y * bh;
        ctx.strokeStyle = 'rgba(242,238,231,0.35)'; ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.arc(x, y, bb.r, 0, TAU); ctx.stroke();
      }
      // the betta wanders the tank, turning when it changes direction
      const bt = reduce ? 0.6 : t;
      const vxB = Math.cos(bt * 0.12);
      betta.dir = reduce ? 1 : lerp(betta.dir, vxB >= 0 ? 1 : -1, 1 - Math.exp(-raw * 2.5));
      const bxB = bx + bw * (0.45 + 0.22 * Math.sin(bt * 0.12)), byB = by + bh * (0.42 + 0.12 * Math.sin(bt * 0.19));
      drawBetta(bxB, byB, betta.dir, Math.min(W, H) * (phone ? 0.0019 : 0.0017), t);
      ctx.globalAlpha = 1;
    }

    if (wTank > 0.01 && tankOk) {
      const gx = phone ? W * 0.5 : W * 0.57, gy = phone ? H * 0.3 : H * 0.47;
      const glow = ctx.createRadialGradient(gx, gy, 0, gx, gy, Math.max(W, H) * 0.5);
      glow.addColorStop(0, `rgba(60,150,80,${0.22 * wTank})`); glow.addColorStop(1, 'rgba(60,150,80,0)');
      ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
    }

    // card magic: a fan of cards; the middle card rises, turns and reveals the ace
    if (wMagic > 0.01) {
      ctx.globalAlpha = wMagic;
      const k = smooth(wMagic);
      const cw = Math.min(W, H) * (phone ? 0.2 : 0.15), chh = cw * 1.4;
      const fx = phone ? W / 2 : W * 0.66, fy = phone ? H * 0.3 : H * 0.47;
      const pivotY = fy + chh * 1.1;
      // 7 · 11 · 2000: the seven, the jack (11) and the two in the fan; the full date on the back of the chosen card
      const fan = [['7', '♥', -0.42], ['J', '♣', -0.2], ['2', '♦', 0.22]];
      // the trick follows the scroll: the card rises, then turns, and is face up by the time the chapter settles
      const u = reduce ? 1 : clamp((ss - (CH.magic - 0.45)) / 0.42);
      const rise = smooth(clamp(u / 0.3));
      // a dramatic pause, then the turn
      const turn = smooth(clamp((u - 0.5) / 0.42));
      fan.forEach((c) => {
        const ang = c[2] * k;
        const x = fx + Math.sin(ang) * chh * 1.1, y = pivotY - Math.cos(ang) * chh * 1.1;
        drawCard(x, y, ang, cw, chh, 1, c);
      });
      // the chosen card
      const sx = Math.cos(turn * Math.PI);
      drawCard(fx, pivotY - chh * 1.1 - rise * chh * 0.55, 0, cw, chh, Math.abs(sx) || 0.001, sx < 0 ? ['A', '♠'] : null);
      if (turn > 0.95) {
        // a glint on the ace
        const gl = 0.6 + (reduce ? 0 : Math.sin(t * 3) * 0.4);
        const gx = fx + cw * 0.3, gy = pivotY - chh * 1.1 - rise * chh * 0.55 - chh * 0.35;
        const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, 26);
        g.addColorStop(0, `rgba(255,255,255,${0.9 * gl})`); g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g; ctx.fillRect(gx - 26, gy - 26, 52, 52);
      }
      ctx.globalAlpha = 1;
    }

    // creative: a camera viewfinder framing the planet
    const wCam = w(CH.creative);
    if (wCam > 0.01) {
      ctx.globalAlpha = wCam;
      const fw = Math.max(R * 1.6, 120), fh = fw * 0.5625 * 1.4;
      const x0 = c.x - fw, y0 = c.y - fh, x1 = c.x + fw, y1 = c.y + fh, L = 22;
      ctx.strokeStyle = 'rgba(242,238,231,0.8)'; ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x0, y0 + L); ctx.lineTo(x0, y0); ctx.lineTo(x0 + L, y0);
      ctx.moveTo(x1 - L, y0); ctx.lineTo(x1, y0); ctx.lineTo(x1, y0 + L);
      ctx.moveTo(x1, y1 - L); ctx.lineTo(x1, y1); ctx.lineTo(x1 - L, y1);
      ctx.moveTo(x0 + L, y1); ctx.lineTo(x0, y1); ctx.lineTo(x0, y1 - L);
      ctx.moveTo(c.x - 8, c.y); ctx.lineTo(c.x + 8, c.y); ctx.moveTo(c.x, c.y - 8); ctx.lineTo(c.x, c.y + 8);
      ctx.stroke();
      const sec = Math.floor(now / 1000), fr = Math.floor(((now % 1000) / 1000) * 24);
      if (reduce || sec % 2 === 0) { ctx.fillStyle = '#ff3a26'; ctx.beginPath(); ctx.arc(x0 + 14, y0 + 18, 4, 0, TAU); ctx.fill(); }
      ctx.fillStyle = 'rgba(242,238,231,0.85)'; ctx.font = '11px "Roboto Mono", monospace';
      ctx.fillText(`REC  ${pad(Math.floor(sec / 3600))}:${pad(Math.floor(sec / 60) % 60)}:${pad(sec % 60)}:${pad(fr)}`, x0 + 24, y0 + 22);
      ctx.globalAlpha = 1;
    }

    // photography: the planet seen through a lens aperture; the blades open as you scroll in, then the shutter fires
    const wPh = w(CH.photography);
    if (wPh > 0.01) {
      const open = reduce ? 1 : smooth(clamp((ss - (CH.photography - 0.6)) / 0.55));
      const Ro = Math.max(R * 1.55, 130), Ri = Ro * (0.1 + 0.62 * open), turn = (1 - open) * 0.9;
      ctx.globalAlpha = wPh;
      // the blades: a dark ring with a hexagonal hole, cut with the even-odd rule
      const hex = [];
      for (let k = 0; k < 6; k++) { const a = turn + (k / 6) * TAU; hex.push([c.x + Math.cos(a) * Ri, c.y + Math.sin(a) * Ri]); }
      ctx.beginPath(); ctx.arc(c.x, c.y, Ro, 0, TAU);
      ctx.moveTo(hex[0][0], hex[0][1]); for (let k = 1; k < 6; k++) ctx.lineTo(hex[k][0], hex[k][1]); ctx.closePath();
      const bladeG = ctx.createRadialGradient(c.x, c.y, Ri, c.x, c.y, Ro);
      bladeG.addColorStop(0, 'rgba(26,24,22,0.96)'); bladeG.addColorStop(1, 'rgba(8,8,8,0.98)');
      ctx.fillStyle = bladeG; ctx.fill('evenodd');
      // blade edges: from each corner of the hole out to the barrel, curving with the turn
      ctx.strokeStyle = 'rgba(242,238,231,0.22)'; ctx.lineWidth = 1;
      for (let k = 0; k < 6; k++) {
        const [hx, hy] = hex[k], a = turn + (k / 6) * TAU + 1.15;
        ctx.beginPath(); ctx.moveTo(hx, hy);
        ctx.quadraticCurveTo(c.x + Math.cos(a - 0.4) * (Ri + Ro) * 0.55, c.y + Math.sin(a - 0.4) * (Ri + Ro) * 0.55, c.x + Math.cos(a) * Ro, c.y + Math.sin(a) * Ro);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(242,238,231,0.5)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); for (let k = 0; k < 6; k++) ctx[k ? 'lineTo' : 'moveTo'](hex[k][0], hex[k][1]); ctx.closePath(); ctx.stroke();
      // the barrel: a ring with focus ticks
      ctx.strokeStyle = 'rgba(242,238,231,0.6)'; ctx.beginPath(); ctx.arc(c.x, c.y, Ro, 0, TAU); ctx.stroke();
      ctx.strokeStyle = 'rgba(242,238,231,0.35)';
      for (let k = 0; k < 72; k++) {
        const a = (k / 72) * TAU, l = k % 6 ? 5 : 11;
        ctx.beginPath(); ctx.moveTo(c.x + Math.cos(a) * (Ro + 4), c.y + Math.sin(a) * (Ro + 4)); ctx.lineTo(c.x + Math.cos(a) * (Ro + 4 + l), c.y + Math.sin(a) * (Ro + 4 + l)); ctx.stroke();
      }
      // the exposure readout: the aperture number follows the blades
      const fstop = [22, 16, 11, 8, 5.6, 4, 2.8, 1.8][Math.min(7, Math.floor(open * 7.999))];
      ctx.fillStyle = 'rgba(242,238,231,0.85)'; ctx.font = '11px "Roboto Mono", monospace'; ctx.textAlign = 'center';
      ctx.fillText(`f/${fstop}  ·  1/250 s  ·  ISO 100`, c.x, phone ? c.y + Ro + 30 : c.y - Ro - 26);
      ctx.textAlign = 'start';
      // the shutter: one white flash the moment the aperture is fully open
      if (open > 0.985 && !shutter.fired) { shutter.fired = true; shutter.t = now; }
      if (open < 0.9) shutter.fired = false;
      const fl = shutter.fired && !reduce ? clamp(1 - (now - shutter.t) / 380) : 0;
      if (fl > 0) { ctx.fillStyle = `rgba(255,255,255,${0.55 * fl * fl})`; ctx.beginPath(); ctx.arc(c.x, c.y, Ro, 0, TAU); ctx.fill(); }
      ctx.globalAlpha = 1;
    }

    // a soft vignette so the type always reads
    const v = ctx.createLinearGradient(0, H * 0.45, 0, H);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.6)');
    ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);

    requestAnimationFrame(frame);
  }

  /* ---------- loader: time-based so it never stalls; fonts loaded = 100%, always open within 2.5 s ---------- */
  const fill = $('#loader-fill'), pct = $('#loader-p'), loader = $('#loader'), loadK = $('.loader-k');
  const LOAD_MSGS = [
    [0, 'Looking for the launch button…'], [15, 'Checking if everything is plugged in.'], [30, 'Negotiating with gravity.'],
    [45, 'Calculating orbital mechanics. Probably.'], [52, 'Summoning shadow clones for extra hands…'], [60, 'Asking vendors for an update.'], [75, 'Still waiting for procurement approval.'],
    [90, 'Almost operational. Don’t touch anything.'], [100, 'Houston, we have a website.'],
  ];
  let fontsIn = false;
  document.fonts.ready.then(() => { fontsIn = true; });
  const started = performance.now();
  const MIN = reduce ? 0 : 2400;

  /* ---------- chapter entrances with GSAP ----------
     GSAP (from jsDelivr, after the loading screen) plays each chapter's arrival as one staggered sequence:
     the label, the title letter by letter, the text, the numbers counting up, the photo stack fanning out.
     Scrolling down, things rise into place; scrolling back up, they drop in from above.
     Phones get a lighter cut (whole words, no blur). Without GSAP, or with reduced motion, the CSS version runs. */
  const GSAP_URL = 'https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/gsap.min.js';
  function startGsap() {
    if (reduce) return;
    addScript(GSAP_URL).then(() => {
      const g = window.gsap;
      if (!g) return;
      g.config({ nullTargetWarn: false }); // not every chapter has stats, a quote or a link
      root.classList.add('gs');
      const blur = (px) => (lite ? 'none' : `blur(${px}px)`);
      const COUNT = /^(\d{1,3})(\+?)$/; // small whole numbers count up; years and words do not
      const parts = (ch) => ({
        meta: $('.ch-meta', ch),
        stack: $$('.ch-stack img', ch),
        title: lite ? $$('.ch-word', ch) : $$('.ch-char', ch),
        line: $$('.ch-line', ch),
        stats: $$('.ch-stats > div', ch),
        quip: $$('.ch-quip', ch),
        pill: $$('.pill-link', ch),
      });
      const all = (o) => [o.meta, ...o.stack, ...o.title, ...o.line, ...o.stats, ...o.quip, ...o.pill];
      const tls = new Map();
      const play = (ch, dir) => {
        const o = parts(ch);
        if (tls.has(ch)) tls.get(ch).kill();
        const tl = g.timeline({ defaults: { ease: 'expo.out' } });
        tl.fromTo(o.meta, { opacity: 0, x: -18 }, { opacity: 1, x: 0, duration: 0.6 }, 0)
          .fromTo(o.title, { opacity: 0, yPercent: 70 * dir, rotationX: -60 * dir, filter: blur(8) },
            { opacity: 1, yPercent: 0, rotationX: 0, filter: blur(0), duration: lite ? 0.8 : 1, stagger: { each: lite ? 0.06 : 0.022, from: dir > 0 ? 'start' : 'end' } }, 0.05)
          .fromTo(o.line, { opacity: 0, y: 26 * dir, filter: blur(6) }, { opacity: 0.92, y: 0, filter: blur(0), duration: 1 }, 0.25)
          .fromTo(o.stats, { opacity: 0, y: 34 * dir, scale: 0.94 }, { opacity: (k, el) => (el.classList.contains('ch-next') ? 0.72 : 1), y: 0, scale: 1, duration: 0.9, ease: 'back.out(1.7)', stagger: 0.1 }, 0.4)
          .fromTo(o.quip, { opacity: 0, x: -22 }, { opacity: 1, x: 0, duration: 0.9 }, 0.6)
          .fromTo(o.pill, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.8, ease: 'back.out(2)' }, 0.75);
        if (o.stack.length) {
          tl.fromTo(o.stack, { opacity: 0, scale: 0.5, rotation: (k) => (k - 1) * 22 },
            { opacity: 1, scale: 1, rotation: 0, duration: 0.8, ease: 'back.out(2.2)', stagger: 0.08, clearProps: 'transform' }, 0.3);
        }
        // the numbers count up to their value, ending on the exact original text
        o.stats.forEach((d, k) => {
          const dt = $('dt', d), m = dt && dt.textContent.trim().match(COUNT);
          if (!m || +m[1] < 2) return;
          const text = dt.textContent, n = { v: 0 };
          tl.to(n, { v: +m[1], duration: 1.1, ease: 'power2.out', onUpdate: () => { dt.textContent = `${Math.round(n.v)}${m[2]}`; }, onComplete: () => { dt.textContent = text; }, onInterrupt: () => { dt.textContent = text; } }, 0.45 + k * 0.1);
        });
        tls.set(ch, tl);
      };
      onStage = (st, was) => {
        const dir = was > st ? -1 : 1;
        chapters.forEach((ch, i) => {
          if (i + 1 === st) play(ch, dir);
          else if (tls.has(ch)) { tls.get(ch).kill(); tls.delete(ch); g.set(all(parts(ch)), { clearProps: 'all' }); }
        });
      };
      // the chapter already on screen when GSAP arrives stays as it is; the next one plays
    }).catch(() => { /* no GSAP: the CSS entrances carry on */ });
  }
  const enter = () => { if (loader.classList.contains('done')) return; loader.classList.add('done'); root.classList.remove('gate'); setTimeout(startGsap, 600); };
  setTimeout(enter, 4500);
  (function load() {
    const el = performance.now() - started;
    const shown = Math.min(fontsIn ? 1 : 0.85, MIN ? el / MIN : 1);
    fill.style.transform = `scaleX(${shown})`;
    pct.textContent = pad(Math.round(shown * 100), 3);
    const msg = LOAD_MSGS.filter(([at]) => shown * 100 >= at).pop()[1];
    if (loadK.textContent !== msg) loadK.textContent = msg;
    if (shown >= 1) { setTimeout(enter, reduce ? 150 : 900); return; }
    if (!loader.classList.contains('done')) setTimeout(load, 30);
  })();

  /* ---------- latest posts (Creative chapter): LinkedIn and each Instagram account, as tabs ----------
     Every source is set in site.config.js and refreshed on every visit. A source gets a tab once it has something to show:
       LinkedIn: feeds.linkedinEmbed (a widget's embed code) or feeds.linkedinFeed (a JSON Feed URL)
       each Instagram account (S.instagram[]): its embed (widget code) or feed (a JSON feed URL, e.g. Behold),
       or at least its url, which shows a small profile card. */
  function feeds() {
    const F = S.feeds || {};
    const box = $('#feed');
    if (!box) return;
    const ago = (d) => {
      const t = Date.parse(d); if (!t) return '';
      const m = Math.max(0, (Date.now() - t) / 60000);
      if (m < 60) return `${Math.max(1, Math.round(m))} min ago`;
      if (m < 1440) return `${Math.round(m / 60)} h ago`;
      if (m < 43200) return `${Math.round(m / 1440)} d ago`;
      return new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    };
    const clip = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, s.lastIndexOf(' ', n) > n * 0.6 ? s.lastIndexOf(' ', n) : n) + '…' : s; };
    const getJSON = (u) => fetch(u, { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : Promise.reject(r.status)));
    // posts from Behold (array, or { username, posts }) or from a JSON Feed ({ items })
    const norm = (d) => {
      const list = Array.isArray(d) ? d : d.posts || d.items || d.data || [];
      return {
        user: d.username || (d.title || '').replace(/^.*@/, '@') || '',
        posts: list.map((p) => ({
          url: p.permalink || p.url || p.link || '',
          img: (p.sizes && (p.sizes.medium || p.sizes.small || p.sizes.large || {}).mediaUrl) || p.thumbnailUrl || p.image || p.banner_image || (p.mediaType !== 'VIDEO' && p.mediaUrl) || '',
          text: p.prunedCaption || p.caption || p.content_text || p.title || (p.content_html || '').replace(/<[^>]+>/g, ' '),
          date: p.timestamp || p.date_published || p.date || '',
          video: p.mediaType === 'VIDEO' || !!p.isReel,
        })).map((p) => ({ ...p, img: /^https:\/\//.test(p.img) ? p.img : '' })).filter((p) => /^https:\/\//.test(p.url)), // feed data: https links only
      };
    };

    // a widget's embed code (SociableKIT, Behold, Elfsight…): run its scripts, restyle what it draws, resolve once it has drawn
    const SHADOW_CSS = `
      :host([data-embed-id][class]) { padding: 8px !important; background: transparent !important; background-color: transparent !important; }
      [class*="sk-profile"], .sk-header, .sk-ig-profile { display: none !important; }
      .sk-linkedin-profile-post, .sk-posts-container, .sk-wrapper { background: transparent !important; padding-top: 0 !important; margin-top: 0 !important; }
      .sk-card, .sk-post-card { background: #141211 !important; border: 1px solid rgba(242,238,231,.12) !important; box-shadow: none !important; border-radius: 8px !important; }
      .sk-card, .sk-card * { color: #e9e4dc !important; font-family: "Roboto Mono", ui-monospace, monospace !important; letter-spacing: -.01em; }
      .sk-card a, .sk-card a * { color: #ff7a5c !important; }
      .sk-masonry-item, .sk-wrapper, .sk-posts-container, .sk-posts-body { padding: 0 !important; margin: 0 !important; gap: 10px !important; }
      .sk-card { padding: 14px 16px !important; margin: 0 0 10px !important; }
      .sk-card * { font-size: 13px !important; line-height: 1.5 !important; }
      .sk-card img[class*="avatar"], .sk-card [class*="avatar"] img, .sk-card [class*="avatar"] { width: 32px !important; height: 32px !important; min-width: 32px !important; }
      .sk_branding { opacity: .55; }
      .sk_branding, .sk_branding * { color: #9b948b !important; font-family: "Roboto Mono", ui-monospace, monospace !important; font-size: 11px !important; }`;
    const embed = (code) => {
      const wrap = h('div', { class: 'feed-embed' });
      wrap.innerHTML = code;
      $$('script', wrap).forEach((old) => { const sc = document.createElement('script'); [...old.attributes].forEach((a) => sc.setAttribute(a.name, a.value)); sc.text = old.text; old.replaceWith(sc); });
      const drawn = () => [...wrap.querySelectorAll('*')].some((el) => el.shadowRoot && el.shadowRoot.textContent.trim().length > 20)
        || (wrap.textContent.trim().length > 20 && !$('.sk-widget-loader', wrap));
      const styleShadows = () => [...wrap.querySelectorAll('*')].forEach((el) => {
        const sr = el.shadowRoot;
        if (sr && !sr.querySelector('style[data-site]')) { const st = document.createElement('style'); st.setAttribute('data-site', ''); st.textContent = SHADOW_CSS; sr.append(st); }
      });
      const ready = new Promise((ok, no) => {
        let tries = 0;
        const poll = setInterval(() => {
          styleShadows();
          if (drawn()) { clearInterval(poll); ok(); } else if (++tries > 120) { clearInterval(poll); no('widget did not draw'); }
        }, 500);
      });
      return { el: wrap, ready };
    };
    const igGrid = (posts) => h('div', { class: 'feed-grid' }, ...posts.map((p) => h('a', { class: 'feed-pic' + (p.video ? ' is-video' : ''), href: p.url, target: '_blank', rel: 'noopener', 'aria-label': clip(p.text, 90) || 'Instagram post', 'data-ago': ago(p.date) },
      p.img ? h('img', { src: p.img, alt: '', loading: 'lazy', decoding: 'async', referrerpolicy: 'no-referrer' }) : null)));
    const igCard = (acc) => h('a', { class: 'feed-card', href: acc.url, target: '_blank', rel: 'noopener' },
      h('span', { class: 'feed-card-name' }, acc.name), acc.note ? h('span', { class: 'feed-card-note' }, acc.note) : null,
      h('span', { class: 'feed-card-go mono' }, 'Open on Instagram ↗'));

    // the sources: { label, link, panel: Promise<Element> }
    const sources = [];
    (S.instagram || []).forEach((acc, k) => {
      const feed = acc.feed || (k === 0 ? F.instagramFeed : '');
      const el = h('div', { class: 'feed-ig' });
      let ready;
      if (acc.embed) { const e = embed(acc.embed); el.append(e.el); ready = e.ready; }
      else if (feed) {
        ready = getJSON(feed).then((d) => {
          const { posts } = norm(d);
          if (!posts.length) throw new Error('no posts');
          el.append(igGrid(posts.slice(0, F.instagramCount || 4)));
        }).catch((err) => { if (acc.url) { el.replaceChildren(igCard(acc)); return; } throw err; });
      } else if (acc.url) { el.append(igCard(acc)); ready = Promise.resolve(); }
      else return;
      sources.push({ label: acc.name, link: acc.url, el, ready, ig: true });
    });
    // LinkedIn last, after the Instagram accounts
    if (F.linkedinEmbed) {
      const e = embed(F.linkedinEmbed);
      sources.push({ label: 'LinkedIn', link: S.linkedin, el: e.el, ready: e.ready });
    } else if (F.linkedinFeed) {
      const el = h('div', { class: 'feed-li' });
      sources.push({ label: 'LinkedIn', link: S.linkedin, el, ready: getJSON(F.linkedinFeed).then((d) => {
        const p = norm(d).posts[0];
        if (!p) throw new Error('no posts');
        el.append(h('a', { class: 'feed-post', href: p.url, target: '_blank', rel: 'noopener' },
          h('span', { class: 'feed-text' }, `“${clip(p.text, 140)}”`), h('span', { class: 'feed-when mono' }, ago(p.date))));
      }) });
    }
    if (!sources.length) return;

    // the tabs
    const bar = h('div', { class: 'feed-tabs mono', role: 'tablist', 'aria-label': 'Latest posts' });
    const all = h('a', { class: 'feed-all mono', target: '_blank', rel: 'noopener' }, 'All ↗');
    const panels = h('div', { class: 'feed-panels' });
    box.append(h('div', { class: 'feed-top' }, h('span', { class: 'feed-dot', 'aria-hidden': 'true' }), h('span', { class: 'feed-label mono' }, 'Latest'), bar, all), panels);
    const shown = [];
    const select = (src) => {
      shown.forEach((o) => { const on = o === src; o.tab.setAttribute('aria-selected', on); o.tab.tabIndex = on ? 0 : -1; o.el.hidden = !on; });
      if (src.link) { all.href = src.link; all.hidden = false; } else all.hidden = true;
    };
    sources.forEach((src, k) => {
      src.el.hidden = true;
      src.el.setAttribute('role', 'tabpanel');
      panels.append(src.el); // in the page from the start, so widgets can load
      src.ready.then(() => {
        src.tab = h('button', { type: 'button', class: 'feed-tab', role: 'tab', 'data-k': k }, src.label);
        src.tab.addEventListener('click', () => select(src));
        // keep the tabs in the order of the config
        shown.push(src); shown.sort((a, b) => sources.indexOf(a) - sources.indexOf(b));
        bar.replaceChildren(...shown.map((o) => o.tab));
        if (shown.length === 1 || src === shown[0]) select(shown[0]);
        else select(shown.find((o) => o.tab.getAttribute('aria-selected') === 'true') || shown[0]);
        if (src.ig) box.dataset.ig = '';
        box.hidden = false;
        liftPhone();
      }).catch((err) => console.warn(`feed ${src.label} unavailable:`, err));
    });
    // arrow keys move between tabs
    bar.addEventListener('keydown', (e) => {
      if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      const k = shown.findIndex((o) => o.tab === document.activeElement);
      if (k < 0) return;
      const n = shown[(k + (e.key === 'ArrowRight' ? 1 : shown.length - 1)) % shown.length];
      select(n); n.tab.focus();
    });
  }
  // the feed widgets are the heaviest thing on the page: start them only on the way to the Creative chapter
  const feedsSoon = () => { if (scrollY / (innerHeight || 1) > CH.creative - 4.5) { removeEventListener('scroll', feedsSoon); feeds(); } };
  addEventListener('scroll', feedsSoon, { passive: true });
  feedsSoon();


  /* ---------- phones: lift each chapter off the bottom edge, as far as its height allows ---------- */
  const LIFT = 48, TOP_MIN = 76;
  const UNDER_VIDEO = { Skateboarding: 0.5, Aquarium: 0.52 }; // the video's height on phones, as a share of the screen
  // small phones (320 px wide, short screens): a chapter taller than the space it has is scaled down
  // just enough to fit, instead of running under the header. Each child is zoomed, not the chapter,
  // so the text keeps the full column width. Never below 62%, so it stays readable.
  function fitPhone(c, minTop) {
    c.style.setProperty('--fit', '1');
    c.classList.toggle('fit', false);
    for (let k = 0; k < 4; k++) {
      const r = c.getBoundingClientRect();
      if (r.top >= minTop - 1) return;
      const cur = parseFloat(c.style.getPropertyValue('--fit')) || 1;
      const next = Math.max(0.62, cur * (r.bottom - minTop) / r.height);
      if (next >= cur - 0.005) return;
      c.style.setProperty('--fit', next.toFixed(3));
      c.classList.toggle('fit', true);
    }
  }
  function liftPhone() {
    chapters.forEach((c) => { c.style.bottom = ''; c.classList.toggle('fit', false); });
    if (innerWidth > 720) { chapters.forEach((c) => fitPhone(c, TOP_MIN + 20)); return; } // wide screens: only scale a chapter that runs under the header
    chapters.forEach((c) => {
      const minTop = UNDER_VIDEO[c.dataset.title] ? innerHeight * UNDER_VIDEO[c.dataset.title] + 12 : TOP_MIN;
      fitPhone(c, minTop);
      const r = c.getBoundingClientRect();
      const lift = clamp(r.top - minTop, 0, LIFT);
      if (lift > 0) c.style.bottom = `${innerHeight - r.bottom + lift}px`;
    });
  }
  window.__liftPhone = liftPhone;
  let liftT;
  addEventListener('resize', () => { clearTimeout(liftT); liftT = setTimeout(liftPhone, 150); });
  document.fonts.ready.then(liftPhone);
  liftPhone();
  document.fonts.ready.then(liftPhone);
  let fitT; addEventListener('resize', () => { clearTimeout(fitT); fitT = setTimeout(liftPhone, 200); });

  if (history.scrollRestoration) history.scrollRestoration = 'manual';
  scrollTo(0, 0);
  ui();
  requestAnimationFrame(frame);
})();
