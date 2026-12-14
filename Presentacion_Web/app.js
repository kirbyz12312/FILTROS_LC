/* ==========================================================================
   app.js — Presentación Interactiva: Filtros Pasivos LC y Práctica 2 MATLAB
   ========================================================================== */
(() => {
  'use strict';

  const TOTAL_SLIDES = 10;
  let currentSlide = 0;
  let ej1ChartMode = 'bode';
  let ej2ChartMode = 'gain';
  let ej3ChartMode = 'db';
  let p2aCurrent = 'ex1';
  let p2bCurrent = 'ex6';

  const DATA = window.LAB_DATA || {};

  // ==================== Helpers ====================
  function setupCanvas(canvas) {
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(280, Math.floor(rect.width));
    const height = Math.max(120, Math.floor(rect.height));
    if (canvas.width !== Math.floor(width * dpr) || canvas.height !== Math.floor(height * dpr)) {
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, width, height };
  }

  function renderKatex(targetEl) {
    if (typeof window.renderMathInElement === 'function' && targetEl) {
      window.renderMathInElement(targetEl, {
        delimiters: [
          { left: '$$', right: '$$', display: true },
          { left: '$', right: '$', display: false },
          { left: '\\(', right: '\\)', display: false },
          { left: '\\[', right: '\\]', display: true }
        ],
        throwOnError: false
      });
    }
  }

  function highlightMatlab(codeEl) {
    if (!codeEl) return;
    if (typeof window.hljs !== 'undefined') {
      delete codeEl.dataset.highlighted;
      window.hljs.highlightElement(codeEl);
      return;
    }
    const raw = codeEl.textContent || '';
    const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const tokens = [];
    const store = (html) => {
      const k = `@@TOK_${tokens.length}@@`;
      tokens.push(html);
      return k;
    };
    let txt = esc(raw);
    txt = txt.replace(/(%[^\n]*)/g, (m) => store(`<span class="tok-cmt">${m}</span>`));
    txt = txt.replace(/('[^'\n]*')/g, (m) => store(`<span class="tok-str">${m}</span>`));
    txt = txt.replace(/\b(syms|figure|subplot|grid|hold|clear|clc|close|all|on|off)\b/g, '<span class="tok-kw">$1</span>');
    txt = txt.replace(/\b([a-zA-Z_]\w*)(?=\()/g, '<span class="tok-fn">$1</span>');
    txt = txt.replace(/\b(\d+(?:\.\d+)?(?:e[+-]?\d+)?)\b/gi, '<span class="tok-num">$1</span>');
    txt = txt.replace(/@@TOK_(\d+)@@/g, (_, i) => tokens[Number(i)]);
    codeEl.innerHTML = txt;
  }

  function nearestIdx(arr, target) {
    let lo = 0, hi = arr.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (arr[mid] < target) lo = mid + 1;
      else hi = mid;
    }
    if (lo > 0 && Math.abs(arr[lo - 1] - target) < Math.abs(arr[lo] - target)) return lo - 1;
    return lo;
  }

  // ==================== Ambient Signal Canvas (Throttled ~24fps) ====================
  function initBackgroundCanvas() {
    const canvas = document.getElementById('bg-signals-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let w = 0, h = 0, t = 0, lastFrame = 0;

    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w;
      canvas.height = h;
    };
    resize();
    window.addEventListener('resize', resize);

    function tick(now) {
      requestAnimationFrame(tick);
      if (document.hidden || now - lastFrame < 42) return;
      lastFrame = now;
      ctx.clearRect(0, 0, w, h);
      const waves = [
        { y: h * 0.25, amp: 24, freq: 0.008, speed: 0.018, color: 'rgba(168,85,247,0.38)' },
        { y: h * 0.62, amp: 30, freq: 0.011, speed: -0.014, color: 'rgba(34,211,238,0.32)' },
        { y: h * 0.80, amp: 18, freq: 0.015, speed: 0.022, color: 'rgba(16,185,129,0.28)' }
      ];
      waves.forEach((wv) => {
        ctx.beginPath();
        ctx.strokeStyle = wv.color;
        ctx.lineWidth = 1.8;
        for (let x = 0; x <= w; x += 24) {
          const y = wv.y + Math.sin(x * wv.freq + t * wv.speed * 60) * wv.amp * Math.cos(x * 0.002 + t * 0.4);
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      });
      t += 0.04;
    }
    requestAnimationFrame(tick);
  }

  // ==================== ChartInspector (RAF-throttled Crosshair & Tooltip) ====================
  const ChartInspector = (() => {
    const registry = new Map();

    function bindCanvas(canvas) {
      if (!canvas || canvas.dataset.inspectorBound) return;
      canvas.dataset.inspectorBound = '1';
      const wrap = canvas.closest('.canvas-wrap');
      if (!wrap) return;
      const overlay = wrap.querySelector('.canvas-hover-overlay');
      const tooltip = wrap.querySelector('.chart-tooltip');

      let cachedRect = null;
      let pendingEvt = null;
      let rafQueued = false;

      const clear = () => {
        pendingEvt = null;
        cachedRect = null;
        if (overlay) {
          const octx = overlay.getContext('2d');
          octx.clearRect(0, 0, overlay.width, overlay.height);
        }
        tooltip?.classList.remove('visible');
      };

      wrap.addEventListener('mouseenter', () => { cachedRect = canvas.getBoundingClientRect(); });
      wrap.addEventListener('mouseleave', clear);
      wrap.addEventListener('mousemove', (e) => {
        pendingEvt = e;
        if (rafQueued) return;
        rafQueued = true;
        requestAnimationFrame(() => {
          rafQueued = false;
          if (!pendingEvt) return;
          const entry = registry.get(canvas.id);
          if (!entry || !overlay || !tooltip) return;
          const rect = cachedRect || (cachedRect = canvas.getBoundingClientRect());
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          const w = Math.floor(rect.width), h = Math.floor(rect.height);
          if (overlay.width !== w * dpr || overlay.height !== h * dpr) {
            overlay.width = w * dpr;
            overlay.height = h * dpr;
          }
          const mx = pendingEvt.clientX - rect.left;
          const my = pendingEvt.clientY - rect.top;
          const res = entry.evaluate(mx, my, w, h);
          if (!res) { clear(); return; }

          const octx = overlay.getContext('2d');
          octx.setTransform(dpr, 0, 0, dpr, 0, 0);
          octx.clearRect(0, 0, w, h);

          const b = res.bounds;
          octx.save();
          octx.setLineDash([4, 4]);
          octx.strokeStyle = 'rgba(226, 232, 240, 0.45)';
          octx.lineWidth = 1;
          octx.beginPath();
          octx.moveTo(res.snapX, b.padT);
          octx.lineTo(res.snapX, b.padT + b.plotH);
          octx.stroke();
          octx.restore();

          const drawDot = (x, y, color) => {
            octx.beginPath();
            octx.arc(x, y, 4.5, 0, Math.PI * 2);
            octx.fillStyle = color || '#22D3EE';
            octx.fill();
            octx.strokeStyle = '#030712';
            octx.lineWidth = 1.5;
            octx.stroke();
          };
          if (typeof res.snapY === 'number') drawDot(res.snapX, res.snapY, '#22D3EE');
          if (Array.isArray(res.extraDots)) {
            res.extraDots.forEach((d) => drawDot(res.snapX, d.y, d.color));
          }

          tooltip.innerHTML =
            `<div class="chart-tooltip-title">${res.title}</div>` +
            res.rows.map(([k, v, cls]) => `<div class="chart-tooltip-row"><span>${k}</span><strong class="${cls || 'cyan'}">${v}</strong></div>`).join('');
          tooltip.classList.add('visible');

          const tw = tooltip.offsetWidth || 180;
          const th = tooltip.offsetHeight || 75;
          let tx = res.snapX + 14;
          if (tx + tw > w - 8) tx = res.snapX - tw - 14;
          let ty = Math.max(8, Math.min(h - th - 8, my - th / 2));
          tooltip.style.left = `${tx}px`;
          tooltip.style.top = `${ty}px`;
        });
      });
    }

    return {
      register(id, evaluator) {
        const c = document.getElementById(id);
        if (!c) return;
        bindCanvas(c);
        registry.set(id, evaluator);
      }
    };
  })();

  // ==================== Lightbox Image Zoom / Pan Modal ====================
  const Lightbox = (() => {
    const modal = document.getElementById('lightbox-modal');
    const stage = document.getElementById('lightbox-stage');
    const img = document.getElementById('lightbox-img');
    const titleEl = document.getElementById('lightbox-title');
    const levelEl = document.getElementById('zoom-level');

    let scale = 1, panX = 0, panY = 0;
    let dragging = false, startX = 0, startY = 0;

    function applyTransform() {
      if (!img) return;
      img.style.transform = `translate(${panX}px, ${panY}px) scale(${scale})`;
      if (levelEl) levelEl.textContent = `${Math.round(scale * 100)}%`;
    }

    function open(src, title) {
      if (!modal || !img) return;
      img.src = src;
      if (titleEl) titleEl.textContent = title || 'Vista ampliada';
      scale = 1; panX = 0; panY = 0;
      applyTransform();
      modal.classList.add('open');
      modal.setAttribute('aria-hidden', 'false');
    }

    function close() {
      if (!modal) return;
      modal.classList.remove('open');
      modal.setAttribute('aria-hidden', 'true');
    }

    function setZoom(next) {
      scale = Math.max(0.5, Math.min(5, next));
      applyTransform();
    }

    function init() {
      document.getElementById('lightbox-close')?.addEventListener('click', close);
      document.getElementById('zoom-in')?.addEventListener('click', () => setZoom(scale + 0.35));
      document.getElementById('zoom-out')?.addEventListener('click', () => setZoom(scale - 0.35));
      document.getElementById('zoom-reset')?.addEventListener('click', () => { scale = 1; panX = 0; panY = 0; applyTransform(); });

      stage?.addEventListener('wheel', (e) => {
        e.preventDefault();
        const delta = e.deltaY < 0 ? 0.22 : -0.22;
        setZoom(scale + delta);
      }, { passive: false });

      stage?.addEventListener('mousedown', (e) => {
        if (e.target === stage || e.target === img) {
          dragging = true;
          startX = e.clientX - panX;
          startY = e.clientY - panY;
        }
      });
      window.addEventListener('mousemove', (e) => {
        if (!dragging) return;
        panX = e.clientX - startX;
        panY = e.clientY - startY;
        applyTransform();
      });
      window.addEventListener('mouseup', () => { dragging = false; });

      stage?.addEventListener('click', (e) => {
        if (e.target === stage && Math.abs(panX) < 3 && Math.abs(panY) < 3 && scale === 1) close();
      });

      // Delegated click handler for all zoom cards (including dynamic galleries!)
      document.addEventListener('click', (e) => {
        const card = e.target.closest('.zoom-card');
        if (card) {
          open(card.dataset.zoomSrc, card.dataset.zoomTitle);
        }
      });
    }

    return { init, open, close, isOpen: () => modal?.classList.contains('open') };
  })();

  // ==================== Navigation ====================
  function goToSlide(index) {
    currentSlide = Math.max(0, Math.min(TOTAL_SLIDES - 1, index));
    document.querySelectorAll('.slide').forEach((s) => {
      const active = Number(s.dataset.slide) === currentSlide;
      s.classList.toggle('active', active);
      if (active) s.scrollTop = 0;
    });
    document.querySelectorAll('.nav-item').forEach((item) => {
      item.classList.toggle('active', Number(item.dataset.goto) === currentSlide);
    });
    const activeSlide = document.querySelector(`.slide[data-slide="${currentSlide}"]`);
    const topicEl = document.getElementById('hud-current-topic');
    if (topicEl && activeSlide) topicEl.textContent = activeSlide.dataset.topic || '';

    const counterEl = document.getElementById('slide-counter');
    if (counterEl) counterEl.textContent = `${String(currentSlide + 1).padStart(2, '0')} / ${TOTAL_SLIDES}`;

    const prog = document.getElementById('progress-fill');
    if (prog) prog.style.width = `${(currentSlide / (TOTAL_SLIDES - 1)) * 100}%`;

    const prev = document.getElementById('btn-prev');
    const next = document.getElementById('btn-next');
    if (prev) prev.disabled = currentSlide === 0;
    if (next) next.disabled = currentSlide === TOTAL_SLIDES - 1;

    requestAnimationFrame(() => renderActiveVisuals(currentSlide));
  }

  function renderActiveVisuals(idx) {
    if (idx === 2) drawEj1SimChart();
    if (idx === 4) drawEj2SimChart();
    if (idx === 6) drawEj3SimChart();
    if (idx === 7) drawP2BodeChart();
    if (idx === 8) drawP2NoiseChart();
  }

  function initNavigation() {
    const sidebar = document.getElementById('sidebar-index');
    const backdrop = document.getElementById('sidebar-backdrop');
    const openSb = () => { sidebar?.classList.add('open'); backdrop?.classList.add('open'); };
    const closeSb = () => { sidebar?.classList.remove('open'); backdrop?.classList.remove('open'); };

    document.getElementById('btn-sidebar-toggle')?.addEventListener('click', openSb);
    document.getElementById('btn-sidebar-close')?.addEventListener('click', closeSb);
    backdrop?.addEventListener('click', closeSb);

    document.querySelectorAll('[data-goto]').forEach((el) => {
      el.addEventListener('click', () => { goToSlide(Number(el.dataset.goto)); closeSb(); });
    });

    document.getElementById('btn-prev')?.addEventListener('click', () => goToSlide(currentSlide - 1));
    document.getElementById('btn-next')?.addEventListener('click', () => goToSlide(currentSlide + 1));

    const toggleFs = () => {
      if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
      else document.exitFullscreen?.().catch(() => {});
    };
    document.getElementById('btn-fullscreen')?.addEventListener('click', toggleFs);

    document.addEventListener('keydown', (e) => {
      if (Lightbox.isOpen()) {
        if (e.key === 'Escape') Lightbox.close();
        return;
      }
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
      if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); goToSlide(currentSlide + 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); goToSlide(currentSlide - 1); }
      else if (e.key.toLowerCase() === 'm') { sidebar?.classList.contains('open') ? closeSb() : openSb(); }
      else if (e.key.toLowerCase() === 'f') toggleFs();
      else if (e.key === 'Escape') closeSb();
    });
  }

  // ==================== Step Tabs & Slide 1 Mode Toggle ====================
  function initStepTabs() {
    document.querySelectorAll('.step-tabs[data-group]').forEach((group) => {
      const btns = group.querySelectorAll('.step-tab-btn[data-step]');
      btns.forEach((btn) => {
        btn.addEventListener('click', () => {
          btns.forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
          const targetId = btn.dataset.step;
          const panel = group.parentElement;
          panel.querySelectorAll('.step-pane').forEach((p) => p.classList.toggle('active', p.id === targetId));
        });
      });
    });

    // Ejercicio 1 circuit toggle (limit vs margin)
    document.querySelectorAll('[data-ej1-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-ej1-mode]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        const isMargin = btn.dataset.ej1Mode === 'margin';
        const l1 = document.getElementById('svg-ej1-l1');
        const c2 = document.getElementById('svg-ej1-c2');
        const note = document.getElementById('ej1-circuit-note');
        if (l1) l1.textContent = isMargin ? 'L₁ = 768.12 mH' : 'L₁ = 873.26 mH';
        if (c2) c2.textContent = isMargin ? 'C₂ = 24.39 nF' : 'C₂ = 27.73 nF';
        if (note) {
          note.innerHTML = isMargin
            ? 'Diseño con margen ($f_c=1300\\text{ Hz}$): $\\alpha(1\\text{ kHz}) = 1.304\\text{ dB}$, $\\alpha(3\\text{ kHz}) = 14.678\\text{ dB}$.'
            : 'Límite exacto ($f_c=1143.49\\text{ Hz}$): $\\alpha(1\\text{ kHz}) = 2.000\\text{ dB}$, $\\alpha(3\\text{ kHz}) = 16.846\\text{ dB}$.';
          renderKatex(note);
        }
      });
    });
  }

  // ==================== SLIDE 2: Ejercicio III.1 Interactive Charts ====================
  function drawEj1SimChart() {
    const canvas = document.getElementById('canvas-ej1-sim');
    const setup = setupCanvas(canvas);
    if (!setup) return;
    const { ctx, width, height } = setup;
    const padL = 50, padR = 18, padT = 20, padB = 28;
    const plotW = width - padL - padR, plotH = height - padT - padB;

    ctx.fillStyle = '#040710';
    ctx.fillRect(0, 0, width, height);

    if (ej1ChartMode === 'bode' && DATA.ej1Bode) {
      const { f, atenRel, gan } = DATA.ej1Bode;
      const fMin = 100, fMax = 10000, yMin = -40, yMax = 40;
      const logMin = Math.log10(fMin), logMax = Math.log10(fMax);
      const xOf = (fv) => padL + ((Math.log10(fv) - logMin) / (logMax - logMin)) * plotW;
      const yOf = (yv) => padT + plotH - ((Math.max(yMin, Math.min(yMax, yv)) - yMin) / (yMax - yMin)) * plotH;

      // Grid
      ctx.strokeStyle = 'rgba(56,189,248,0.12)'; ctx.lineWidth = 1;
      ctx.font = '10px "JetBrains Mono", monospace';
      [100, 200, 500, 1000, 2000, 3000, 5000, 10000].forEach((fv) => {
        const x = xOf(fv);
        ctx.beginPath(); ctx.moveTo(x, padT); ctx.lineTo(x, padT + plotH); ctx.stroke();
        ctx.fillStyle = '#94A3B8'; ctx.textAlign = 'center';
        ctx.fillText(fv >= 1000 ? `${fv / 1000}k` : `${fv}`, x, height - 8);
      });
      [-40, -20, 0, 12, 20, 40].forEach((yv) => {
        const y = yOf(yv);
        ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(padL + plotW, y); ctx.stroke();
        ctx.fillStyle = '#94A3B8'; ctx.textAlign = 'right';
        ctx.fillText(`${yv}dB`, padL - 6, y + 3);
      });

      // Spec threshold lines (2 dB and 12 dB)
      ctx.save(); ctx.setLineDash([4, 4]);
      ctx.strokeStyle = 'rgba(16,185,129,0.5)';
      ctx.beginPath(); ctx.moveTo(padL, yOf(2)); ctx.lineTo(xOf(1000), yOf(2)); ctx.stroke();
      ctx.strokeStyle = 'rgba(239,68,68,0.55)';
      ctx.beginPath(); ctx.moveTo(xOf(3000), yOf(12)); ctx.lineTo(padL + plotW, yOf(12)); ctx.stroke();
      ctx.restore();

      // Curves
      ctx.strokeStyle = '#22D3EE'; ctx.lineWidth = 2.2; ctx.beginPath();
      f.forEach((fv, i) => { const x = xOf(fv), y = yOf(atenRel[i]); i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); });
      ctx.stroke();

      ctx.save(); ctx.setLineDash([5, 4]);
      ctx.strokeStyle = '#F59E0B'; ctx.lineWidth = 1.9; ctx.beginPath();
      f.forEach((fv, i) => { const x = xOf(fv), y = yOf(gan[i]); i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); });
      ctx.stroke(); ctx.restore();

      // Legend
      ctx.fillStyle = '#22D3EE'; ctx.textAlign = 'left'; ctx.fillText('— Atenuación relativa α(f) [dB]', padL + 8, padT + 14);
      ctx.fillStyle = '#F59E0B'; ctx.fillText('-- Ganancia total 20log|Vout/Vg| [dB]', padL + 8, padT + 28);

      ChartInspector.register('canvas-ej1-sim', {
        evaluate(mx) {
          if (mx < padL || mx > padL + plotW) return null;
          const fHover = Math.pow(10, logMin + ((mx - padL) / plotW) * (logMax - logMin));
          const i = nearestIdx(f, fHover);
          return {
            snapX: xOf(f[i]),
            snapY: yOf(atenRel[i]),
            extraDots: [{ y: yOf(gan[i]), color: '#F59E0B' }],
            bounds: { padL, padT, plotW, plotH },
            title: `Qucs AC · f = ${f[i].toFixed(1)} Hz`,
            rows: [
              ['Aten. rel α(f):', `${atenRel[i].toFixed(3)} dB`, 'cyan'],
              ['Ganancia total:', `${gan[i].toFixed(3)} dB`, 'amber']
            ]
          };
        }
      });
    } else {
      const ds = ej1ChartMode === 'osc1k' ? DATA.ej1Osc1k : DATA.ej1Osc3k;
      if (!ds) return;
      const { t, vg, vout } = ds;
      const tMax = t[t.length - 1], yMin = -11, yMax = 11;
      const xOf = (tv) => padL + (tv / tMax) * plotW;
      const yOf = (vv) => padT + plotH - ((vv - yMin) / (yMax - yMin)) * plotH;

      ctx.strokeStyle = 'rgba(56,189,248,0.12)'; ctx.lineWidth = 1;
      ctx.font = '10px "JetBrains Mono", monospace';
      for (let i = 0; i <= 5; i++) {
        const tv = (i / 5) * tMax;
        const x = xOf(tv);
        ctx.beginPath(); ctx.moveTo(x, padT); ctx.lineTo(x, padT + plotH); ctx.stroke();
        ctx.fillStyle = '#94A3B8'; ctx.textAlign = 'center';
        ctx.fillText(`${(tv * 1e3).toFixed(1)}ms`, x, height - 8);
      }
      [-10, -5, 0, 5, 10].forEach((vv) => {
        const y = yOf(vv);
        ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(padL + plotW, y); ctx.stroke();
        ctx.fillStyle = '#94A3B8'; ctx.textAlign = 'right';
        ctx.fillText(`${vv}V`, padL - 6, y + 3);
      });

      ctx.strokeStyle = '#3B82F6'; ctx.lineWidth = 1.7; ctx.beginPath();
      t.forEach((tv, i) => { const x = xOf(tv), y = yOf(vg[i]); i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); });
      ctx.stroke();

      ctx.strokeStyle = '#EF4444'; ctx.lineWidth = 2.0; ctx.beginPath();
      t.forEach((tv, i) => { const x = xOf(tv), y = yOf(vout[i]); i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); });
      ctx.stroke();

      ctx.fillStyle = '#60A5FA'; ctx.textAlign = 'left'; ctx.fillText('— Vg(t) Generador (10 V pico)', padL + 8, padT + 14);
      ctx.fillStyle = '#FCA5A5'; ctx.fillText('— Vout(t) Salida en RL', padL + 210, padT + 14);

      ChartInspector.register('canvas-ej1-sim', {
        evaluate(mx) {
          if (mx < padL || mx > padL + plotW) return null;
          const tHover = ((mx - padL) / plotW) * tMax;
          const i = nearestIdx(t, tHover);
          return {
            snapX: xOf(t[i]),
            snapY: yOf(vout[i]),
            extraDots: [{ y: yOf(vg[i]), color: '#3B82F6' }],
            bounds: { padL, padT, plotW, plotH },
            title: `t = ${(t[i] * 1e3).toFixed(3)} ms`,
            rows: [
              ['Vg(t):', `${vg[i].toFixed(3)} V`, 'cyan'],
              ['Vout(t):', `${vout[i].toFixed(3)} V`, 'red']
            ]
          };
        }
      });
    }
  }

  // ==================== SLIDE 4: Ejercicio III.2 Interactive Chart ====================
  function drawEj2SimChart() {
    const canvas = document.getElementById('canvas-ej2-sim');
    const setup = setupCanvas(canvas);
    if (!setup || !DATA.ej2) return;
    const { ctx, width, height } = setup;
    const { f, s21 } = DATA.ej2;
    const isAtten = ej2ChartMode === 'atten';

    const padL = 50, padR = 18, padT = 20, padB = 28;
    const plotW = width - padL - padR, plotH = height - padT - padB;
    const fMin = 500, fMax = 1500;
    const yMin = isAtten ? -2 : -40;
    const yMax = isAtten ? 40 : 3;
    const xOf = (fv) => padL + ((fv - fMin) / (fMax - fMin)) * plotW;
    const yOf = (yv) => padT + plotH - ((Math.max(yMin, Math.min(yMax, yv)) - yMin) / (yMax - yMin)) * plotH;

    ctx.fillStyle = '#040710';
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = 'rgba(56,189,248,0.12)'; ctx.lineWidth = 1;
    ctx.font = '10px "JetBrains Mono", monospace';
    [500, 700, 905, 1000, 1105, 1300, 1500].forEach((fv) => {
      const x = xOf(fv);
      ctx.beginPath(); ctx.moveTo(x, padT); ctx.lineTo(x, padT + plotH); ctx.stroke();
      ctx.fillStyle = (fv === 905 || fv === 1105) ? '#10B981' : '#94A3B8';
      ctx.textAlign = 'center';
      ctx.fillText(`${fv}`, x, height - 8);
    });

    const yTicks = isAtten ? [0, 3, 10, 20, 30, 40] : [-40, -30, -20, -10, -3, 0];
    yTicks.forEach((yv) => {
      const y = yOf(yv);
      ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(padL + plotW, y); ctx.stroke();
      ctx.fillStyle = Math.abs(yv) === 3 ? '#10B981' : '#94A3B8';
      ctx.textAlign = 'right';
      ctx.fillText(`${yv}dB`, padL - 6, y + 3);
    });

    // ±3.01 dB cutoff reference line
    ctx.save(); ctx.setLineDash([4, 4]);
    ctx.strokeStyle = 'rgba(16,185,129,0.55)';
    const ref3 = isAtten ? 3.01 : -3.01;
    ctx.beginPath(); ctx.moveTo(padL, yOf(ref3)); ctx.lineTo(padL + plotW, yOf(ref3)); ctx.stroke();
    ctx.restore();

    ctx.strokeStyle = isAtten ? '#F59E0B' : '#22D3EE';
    ctx.lineWidth = 2.3; ctx.beginPath();
    f.forEach((fv, i) => {
      const val = isAtten ? -s21[i] : s21[i];
      const x = xOf(fv), y = yOf(val);
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    });
    ctx.stroke();

    ctx.fillStyle = isAtten ? '#FCD34D' : '#22D3EE';
    ctx.textAlign = 'left';
    ctx.fillText(
      isAtten ? '— Atenuación α = -S21 [dB] (forma U invertida, ≥ 0 dB)' : '— Ganancia S21 [dB] (forma ∩, ≤ 0 dB — convención estándar)',
      padL + 8, padT + 14
    );

    ChartInspector.register('canvas-ej2-sim', {
      evaluate(mx) {
        if (mx < padL || mx > padL + plotW) return null;
        const fHover = fMin + ((mx - padL) / plotW) * (fMax - fMin);
        const i = nearestIdx(f, fHover);
        const gVal = s21[i];
        const aVal = -s21[i];
        return {
          snapX: xOf(f[i]),
          snapY: yOf(isAtten ? aVal : gVal),
          bounds: { padL, padT, plotW, plotH },
          title: `Qucs · f = ${f[i].toFixed(1)} Hz`,
          rows: [
            ['Ganancia S21:', `${gVal.toFixed(3)} dB`, 'cyan'],
            ['Atenuación (-S21):', `${aVal.toFixed(3)} dB`, 'amber']
          ]
        };
      }
    });
  }

  // ==================== SLIDE 6: Ejercicio III.3 Interactive Chart ====================
  function drawEj3SimChart() {
    const canvas = document.getElementById('canvas-ej3-sim');
    const setup = setupCanvas(canvas);
    if (!setup || !DATA.ej3) return;
    const { ctx, width, height } = setup;
    const { f, y_db, vout } = DATA.ej3;

    const padL = 54, padR = 18, padT = 20, padB = 28;
    const plotW = width - padL - padR, plotH = height - padT - padB;
    ctx.fillStyle = '#040710';
    ctx.fillRect(0, 0, width, height);

    if (ej3ChartMode === 'db') {
      const fMin = 1000, fMax = 30000, yMin = -90, yMax = 5;
      const logMin = Math.log10(fMin), logMax = Math.log10(fMax);
      const xOf = (fv) => padL + ((Math.log10(fv) - logMin) / (logMax - logMin)) * plotW;
      const yOf = (yv) => padT + plotH - ((Math.max(yMin, Math.min(yMax, yv)) - yMin) / (yMax - yMin)) * plotH;

      // Stopband shaded zone (8.5k - 9.5k, <= -45 dB)
      ctx.fillStyle = 'rgba(239, 68, 68, 0.14)';
      ctx.fillRect(xOf(8500), padT, xOf(9500) - xOf(8500), yOf(-45) - padT);

      ctx.strokeStyle = 'rgba(56,189,248,0.12)'; ctx.lineWidth = 1;
      ctx.font = '10px "JetBrains Mono", monospace';
      [1000, 2000, 4000, 8500, 9500, 12000, 20000, 30000].forEach((fv) => {
        const x = xOf(fv);
        ctx.beginPath(); ctx.moveTo(x, padT); ctx.lineTo(x, padT + plotH); ctx.stroke();
        ctx.fillStyle = (fv === 8500 || fv === 9500) ? '#FCA5A5' : '#94A3B8';
        ctx.textAlign = 'center';
        ctx.fillText(`${(fv / 1000).toFixed(fv % 1000 === 0 ? 0 : 1)}k`, x, height - 8);
      });
      [-80, -60, -45, -20, -3, 0].forEach((yv) => {
        const y = yOf(yv);
        ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(padL + plotW, y); ctx.stroke();
        ctx.fillStyle = yv === -45 ? '#FCA5A5' : '#94A3B8';
        ctx.textAlign = 'right';
        ctx.fillText(`${yv}dB`, padL - 6, y + 3);
      });

      ctx.strokeStyle = '#C084FC'; ctx.lineWidth = 2.1; ctx.beginPath();
      f.forEach((fv, i) => { const x = xOf(fv), y = yOf(y_db[i]); i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); });
      ctx.stroke();

      ctx.fillStyle = '#E9D5FF'; ctx.textAlign = 'left'; ctx.fillText('— y = 20log10|Vout/Vin| [dB] (Muesca -191.4 dB @ 8.99 kHz)', padL + 8, padT + 14);

      ChartInspector.register('canvas-ej3-sim', {
        evaluate(mx) {
          if (mx < padL || mx > padL + plotW) return null;
          const fHover = Math.pow(10, logMin + ((mx - padL) / plotW) * (logMax - logMin));
          const i = nearestIdx(f, fHover);
          return {
            snapX: xOf(f[i]),
            snapY: yOf(y_db[i]),
            bounds: { padL, padT, plotW, plotH },
            title: `TEST1.dat · f = ${(f[i] / 1000).toFixed(3)} kHz`,
            rows: [
              ['Ganancia y:', `${y_db[i].toFixed(2)} dB`, y_db[i] <= -45 ? 'red' : 'cyan'],
              ['|Vout|:', `${vout[i].toFixed(4)} V`, 'green']
            ]
          };
        }
      });
    } else {
      const fMin = 1000, fMax = 30000, yMin = 0, yMax = 0.55;
      const xOf = (fv) => padL + ((fv - fMin) / (fMax - fMin)) * plotW;
      const yOf = (vv) => padT + plotH - ((vv - yMin) / (yMax - yMin)) * plotH;

      ctx.strokeStyle = 'rgba(56,189,248,0.12)'; ctx.lineWidth = 1;
      ctx.font = '10px "JetBrains Mono", monospace';
      [5000, 10000, 15000, 20000, 25000, 30000].forEach((fv) => {
        const x = xOf(fv);
        ctx.beginPath(); ctx.moveTo(x, padT); ctx.lineTo(x, padT + plotH); ctx.stroke();
        ctx.fillStyle = '#94A3B8'; ctx.textAlign = 'center';
        ctx.fillText(`${fv / 1000}k`, x, height - 8);
      });
      [0, 0.1, 0.2, 0.3, 0.4, 0.5].forEach((vv) => {
        const y = yOf(vv);
        ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(padL + plotW, y); ctx.stroke();
        ctx.fillStyle = '#94A3B8'; ctx.textAlign = 'right';
        ctx.fillText(`${vv.toFixed(1)}V`, padL - 6, y + 3);
      });

      ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 2.1; ctx.beginPath();
      f.forEach((fv, i) => { const x = xOf(fv), y = yOf(vout[i]); i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); });
      ctx.stroke();

      ctx.fillStyle = '#67E8F9'; ctx.textAlign = 'left'; ctx.fillText('— |Vout.v| [V] en escala lineal (idéntico a TEST1.dpl)', padL + 8, padT + 14);

      ChartInspector.register('canvas-ej3-sim', {
        evaluate(mx) {
          if (mx < padL || mx > padL + plotW) return null;
          const fHover = fMin + ((mx - padL) / plotW) * (fMax - fMin);
          const i = nearestIdx(f, fHover);
          return {
            snapX: xOf(f[i]),
            snapY: yOf(vout[i]),
            bounds: { padL, padT, plotW, plotH },
            title: `TEST1.dat · f = ${(f[i] / 1000).toFixed(3)} kHz`,
            rows: [
              ['|Vout|:', `${vout[i].toFixed(4)} V`, 'cyan'],
              ['Ganancia y:', `${y_db[i].toFixed(2)} dB`, 'green']
            ]
          };
        }
      });
    }
  }

  // ==================== SLIDE 7: Práctica 2 Parte A (Sistemas y Filtros) ====================
  const P2A_CONTENT = {
    ex1: {
      title: 'Ejemplo 1: Sistema LTI Ideal de Ganancia 1/3',
      formula: '$$H(s) = \\frac{Y}{X} = \\frac{1}{3}, \\qquad |H(j\\omega)|_{\\text{dB}} = 20\\log_{10}(1/3) = -9.5424\\text{ dB}, \\quad \\angle H(j\\omega) = 0^\\circ$$',
      desc: 'Define un sistema LTI ideal mediante tf(1,3), evaluando su respuesta al escalón, impulsiva y diagrama de Bode.',
      script: 'ficom_pr2_0001_filtro_ganancia',
      terminal: '>> ficom_pr2_0001_filtro_ganancia\nH1 = 0.3333',
      bode: { label: 'Ganancia constante 1/3', wMin: 0.1, wMax: 100, evalDb: () => -9.5424, evalDeg: () => 0 },
      figs: [
        ['figuras/ejemplo_01_escalon.png', 'Respuesta al Escalón'],
        ['figuras/ejemplo_01_impulso.png', 'Respuesta Impulsiva'],
        ['figuras/ejemplo_01_bode.png', 'Diagrama de Bode']
      ]
    },
    ex2: {
      title: 'Ejemplo 2: Filtro Paso Bajo Ideal Simbólico (fc = 1001 Hz)',
      formula: '$$H_{pb}(j\\omega) = u(\\omega+\\omega_c) - u(\\omega-\\omega_c) = \\begin{cases}1, & |f|\\le 1001\\text{ Hz}\\\\0, & |f|>1001\\text{ Hz}\\end{cases}$$',
      desc: 'Evalúa mediante transformada de Fourier simbólica dos sinusoides: 1000 Hz (pasa) y 1100 Hz (rechazada).',
      script: 'ficom_pr2_0002_filtro_ideal_simbolico',
      terminal: '>> ficom_pr2_0002_filtro_ideal_simbolico\nSalida: cos(2000*pi*t) conservada; componente 1100 Hz anulada.',
      bode: { label: 'Filtro Ideal fc = 1001 Hz', wMin: 200, wMax: 3000, isHz: true, evalDb: (f) => (f <= 1001 ? 0 : -60), evalDeg: () => 0 },
      figs: [
        ['figuras/ejemplo_02_salidas_filtro_ideal.png', 'Salidas 1000 Hz vs 1100 Hz']
      ]
    },
    ex3: {
      title: 'Ejemplo 3: Filtro RC de Primer Orden (R = 10 kΩ, C = 10 pF)',
      formula: '$$H(s) = \\frac{1}{1 + sRC} = \\frac{1}{1 + 10^{-7}s}, \\qquad \\omega_c = \\frac{1}{RC} = 10^7\\text{ rad/s}$$',
      desc: 'Filtro paso bajo realizable de primer orden con pendiente asintótica de −20 dB/década.',
      script: 'ficom_pr2_0003_filtro_rc_1er_orden',
      terminal: '>> ficom_pr2_0003_filtro_rc_1er_orden\nConstante de tiempo RC = 1e-7 s -> fc = 1.5915 MHz.',
      bode: { label: 'RC 1er Orden (wc = 1e7 rad/s)', wMin: 1e5, wMax: 1e9, evalDb: (w) => -10 * Math.log10(1 + Math.pow(w / 1e7, 2)), evalDeg: (w) => -Math.atan(w / 1e7) * 180 / Math.PI },
      figs: [
        ['figuras/ejemplo_03_escalon.png', 'Escalón Filtro RC'],
        ['figuras/ejemplo_03_impulso.png', 'Impulso Filtro RC'],
        ['figuras/ejemplo_03_bode.png', 'Bode Filtro RC']
      ]
    },
    rlc: {
      title: 'Modelos RLC de Segundo Orden (R = 100 Ω, L = 10 mH, C = 1 µF)',
      formula: '$$H_{PB}(s) = \\frac{10^4 s}{s^2 + 10^4 s + 10^8}, \\qquad H_{PL}(s) = \\frac{10^8}{s^2 + 10^4 s + 10^8} \\quad (\\omega_0 = 10^4\\text{ rad/s},\\ Q = 1)$$',
      desc: 'Funciones de transferencia solicitadas en la guía para circuito RLC serie con parámetros ilustrativos.',
      rawCode: '% Modelos RLC de segundo orden (guia Practica 2)\nR = 100; L = 10e-3; C = 1e-6;\nw0 = 1/sqrt(L*C); Q = w0*L/R; k = R/L;\nH_PB = tf([k 0], [1 w0/Q w0^2]);\nH_PL = tf([1/(L*C)], [1 R/L 1/(L*C)]);',
      terminal: 'Parámetros adoptados: w0 = 10^4 rad/s, Q = 1, k = 10^4.',
      bode: { label: 'RLC Paso Banda (w0 = 1e4 rad/s, Q=1)', wMin: 1e2, wMax: 1e6, evalDb: (w) => 20 * Math.log10((1e4 * w) / Math.hypot(1e8 - w * w, 1e4 * w)), evalDeg: (w) => 90 - Math.atan2(1e4 * w, 1e8 - w * w) * 180 / Math.PI },
      figs: []
    },
    ex4: {
      title: 'Ejemplo 4: Filtro Butterworth Analógico de Orden 3',
      formula: '$$\\text{[Y, X] = butter(3, 1000, \'s\')} \\implies |H(j\\omega)|_{\\text{dB}} = -10\\log_{10}\\!\\left(1 + \\left(\\frac{\\omega}{1000}\\right)^6\\right)$$',
      desc: 'Filtro paso bajo Butterworth de orden 3 con frecuencia de corte ωc = 1000 rad/s y caída de −60 dB/década.',
      script: 'ficom_pr2_0004_filtro_butterworth1',
      terminal: '>> ficom_pr2_0004_filtro_butterworth1\nOrden = 3, wc = 1000 rad/s (atenuación -3.01 dB).',
      bode: { label: 'Butterworth Orden 3 (wc = 1000)', wMin: 100, wMax: 10000, evalDb: (w) => -10 * Math.log10(1 + Math.pow(w / 1000, 6)), evalDeg: (w) => -Math.atan2(2 * Math.pow(w / 1000, 1) - Math.pow(w / 1000, 3), 1 - 2 * Math.pow(w / 1000, 2)) * 180 / Math.PI },
      figs: [
        ['figuras/ejemplo_04_escalon.png', 'Escalón Butterworth n=3'],
        ['figuras/ejemplo_04_impulso.png', 'Impulso Butterworth n=3'],
        ['figuras/ejemplo_04_bode.png', 'Bode Butterworth n=3']
      ]
    },
    ex5: {
      title: 'Ejemplo 5: Diseño Butterworth con Bandas Especificadas (buttord)',
      formula: '$$\\omega_p = 5\\pi\\cdot 10^3,\\ \\omega_s = 25\\pi\\cdot 10^3,\\ A_p = 2\\text{ dB},\\ A_s = 30\\text{ dB} \\implies \\boxed{n = 3,\\ \\omega_c = 2.4841\\times 10^4\\text{ rad/s}}$$',
      desc: 'Cálculo automático del orden mínimo y frecuencia de corte mediante buttord y síntesis con butter.',
      script: 'ficom_pr2_0005_filtro_butterworth2',
      terminal: '>> ficom_pr2_0005_filtro_butterworth2\nn = 3\nw_corte = 2.4841e+04 rad/s',
      bode: { label: 'Butterworth buttord (n=3, wc=24841)', wMin: 1e3, wMax: 2e5, evalDb: (w) => -10 * Math.log10(1 + Math.pow(w / 24841, 6)), evalDeg: (w) => -Math.atan2(2 * (w / 24841) - Math.pow(w / 24841, 3), 1 - 2 * Math.pow(w / 24841, 2)) * 180 / Math.PI },
      figs: [
        ['figuras/ejemplo_05_escalon.png', 'Escalón buttord'],
        ['figuras/ejemplo_05_impulso.png', 'Impulso buttord'],
        ['figuras/ejemplo_05_bode.png', 'Bode buttord']
      ]
    }
  };

  function renderP2A(key) {
    p2aCurrent = key;
    const item = P2A_CONTENT[key];
    if (!item) return;
    document.getElementById('p2a-title').textContent = item.title;
    const fBox = document.getElementById('p2a-formula');
    fBox.innerHTML = item.formula;
    renderKatex(fBox);
    document.getElementById('p2a-desc').textContent = item.desc;

    const codeEl = document.getElementById('p2a-code');
    codeEl.textContent = item.rawCode || (DATA.matlab && DATA.matlab[item.script]) || '';
    highlightMatlab(codeEl);

    document.getElementById('p2a-terminal').textContent = item.terminal;
    document.getElementById('p2a-bode-chip').textContent = item.bode.label;

    const gal = document.getElementById('p2a-gallery');
    if (item.figs.length === 0) {
      gal.innerHTML = '<div class="importance-card" style="grid-column:1/-1;"><h4>Modelos Analíticos RLC</h4><p>Definición simbólica/LTI de segundo orden según guía; las gráficas corresponden a los 10 scripts numerados.</p></div>';
    } else {
      gal.innerHTML = item.figs.map(([src, cap]) => `
        <div class="zoom-card" data-zoom-src="${src}" data-zoom-title="${item.title} — ${cap}">
          <img src="${src}" alt="${cap}" />
          <div class="zoom-card-caption"><span>${cap}</span><span class="zoom-badge">Zoom</span></div>
        </div>
      `).join('');
    }
    drawP2BodeChart();
  }

  function drawP2BodeChart() {
    const canvas = document.getElementById('canvas-p2-bode');
    const setup = setupCanvas(canvas);
    const item = P2A_CONTENT[p2aCurrent];
    if (!setup || !item) return;
    const { ctx, width, height } = setup;
    const { wMin, wMax, evalDb, evalDeg, isHz } = item.bode;

    const padL = 50, padR = 16, padT = 18, padB = 26;
    const plotW = width - padL - padR, plotH = height - padT - padB;
    const logMin = Math.log10(wMin), logMax = Math.log10(wMax);
    const yMin = -65, yMax = 5;
    const xOf = (w) => padL + ((Math.log10(w) - logMin) / (logMax - logMin)) * plotW;
    const yOf = (d) => padT + plotH - ((Math.max(yMin, Math.min(yMax, d)) - yMin) / (yMax - yMin)) * plotH;

    ctx.fillStyle = '#040710';
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = 'rgba(56,189,248,0.12)'; ctx.lineWidth = 1;
    ctx.font = '10px "JetBrains Mono", monospace';
    for (let i = 0; i <= 4; i++) {
      const wv = Math.pow(10, logMin + (i / 4) * (logMax - logMin));
      const x = xOf(wv);
      ctx.beginPath(); ctx.moveTo(x, padT); ctx.lineTo(x, padT + plotH); ctx.stroke();
      ctx.fillStyle = '#94A3B8'; ctx.textAlign = 'center';
      ctx.fillText(wv >= 1000 ? `${(wv / 1000).toFixed(1)}k` : `${wv.toFixed(1)}`, x, height - 7);
    }
    [-60, -40, -20, -3, 0].forEach((d) => {
      const y = yOf(d);
      ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(padL + plotW, y); ctx.stroke();
      ctx.fillStyle = '#94A3B8'; ctx.textAlign = 'right';
      ctx.fillText(`${d}dB`, padL - 6, y + 3);
    });

    ctx.strokeStyle = '#C084FC'; ctx.lineWidth = 2.2; ctx.beginPath();
    const N = 220;
    for (let i = 0; i <= N; i++) {
      const wv = Math.pow(10, logMin + (i / N) * (logMax - logMin));
      const x = xOf(wv), y = yOf(evalDb(wv));
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();

    ChartInspector.register('canvas-p2-bode', {
      evaluate(mx) {
        if (mx < padL || mx > padL + plotW) return null;
        const wv = Math.pow(10, logMin + ((mx - padL) / plotW) * (logMax - logMin));
        const db = evalDb(wv);
        const deg = evalDeg(wv);
        return {
          snapX: xOf(wv),
          snapY: yOf(db),
          bounds: { padL, padT, plotW, plotH },
          title: isHz ? `f = ${wv.toFixed(1)} Hz` : `ω = ${wv >= 1000 ? (wv / 1000).toFixed(2) + 'k' : wv.toFixed(2)} rad/s`,
          rows: [
            ['Magnitud:', `${db.toFixed(2)} dB`, 'cyan'],
            ['Fase:', `${deg.toFixed(1)}°`, 'green']
          ]
        };
      }
    });
  }

  // ==================== SLIDE 8: Práctica 2 Parte B (Ruido y PSD) ====================
  const P2B_CONTENT = {
    ex6: {
      title: 'Ejemplo 6: Añadir ruido normal mediante randn',
      formula: '$$g(t) = \\sin(2\\pi\\cdot 2t), \\qquad g_{\\text{ruido}}(t) = g(t) + 0.25\\,n(t), \\quad n(t)\\sim\\mathcal{N}(0,1)$$',
      desc: 'Usa rng(0,\'twister\') para reproducibilidad y suma ruido gaussiano de desviación típica σ = 0.25.',
      script: 'ficom_pr2_0006_ruido_randn',
      terminal: '<div class="terminal-box">>> ficom_pr2_0006_ruido_randn\nSemilla fija rng(0,\'twister\') · Desviación típica σ = 0.25.</div>',
      figs: [['figuras/ejemplo_06_ruido_randn.png', 'Sinusoide Original vs Con Ruido']]
    },
    ex7: {
      title: 'Ejemplo 7: Vector de ruido blanco gaussiano (wgn en dBm)',
      formula: '$$\\text{ruido} = \\texttt{wgn}(1000, 1, 2, \\text{\'dBm\'}) \\implies P_{\\text{nom}} = 10^{(2-30)/10} = 1.585\\text{ mW}$$',
      desc: 'Genera 1000 muestras con potencia nominal de 2 dBm sobre carga unitaria de 1 Ω.',
      script: 'ficom_pr2_0007_ruido_wgn',
      terminal: '<table class="rf-table"><thead><tr><th>Magnitud</th><th>Ejecución 1</th><th>Ejecución 2</th></tr></thead><tbody><tr><td>Media muestral</td><td>$-8.8333\\times 10^{-4}$</td><td>$-8.4809\\times 10^{-4}$</td></tr><tr><td>Potencia media</td><td>$0.0015\\text{ W}$</td><td>$0.0016\\text{ W}$</td></tr></tbody></table>',
      figs: []
    },
    ex8: {
      title: 'Ejemplo 8: Ruido blanco con impedancia de carga (100 Ω)',
      formula: '$$\\text{ruido} = \\texttt{wgn}(1000, 1, 0.5, 100, \\text{\'linear\'}) \\implies P = \\frac{\\text{mean}(v^2)}{R_L} \\approx 0.5\\text{ W}$$',
      desc: 'Genera 1000 muestras de 0.5 W lineales referidas a una impedancia de carga de 100 Ω.',
      script: 'ficom_pr2_0008_ruido_wgn_impedancia_carga',
      terminal: '<table class="rf-table"><thead><tr><th>Magnitud</th><th>Ejecución 1</th><th>Ejecución 2</th></tr></thead><tbody><tr><td>Media muestral</td><td>$-0.0741\\text{ V}$</td><td>$0.0136\\text{ V}$</td></tr><tr><td>Potencia media</td><td>$0.4701\\text{ W}$</td><td>$0.4773\\text{ W}$</td></tr></tbody></table>',
      figs: []
    },
    ex9: {
      title: 'Ejemplo 9: Ruido AWGN sobre señal cuadrada (SNR = 15 dB)',
      formula: '$$g_{\\text{ruido}} = \\texttt{awgn}(\\text{square}(t), 15), \\qquad P_{\\text{xx}}(f) = \\texttt{periodogram}(\\cdot)$$',
      desc: 'Contamina una onda cuadrada con SNR = 15 dB y compara sus densidades espectrales de potencia.',
      script: 'ficom_pr2_0009_ruido_awgn',
      terminal: '<div class="terminal-box">>> ficom_pr2_0009_ruido_awgn\nFs = 100 Hz · SNR = 15 dB · PSD calculada con periodogram.</div>',
      figs: [
        ['figuras/ejemplo_09_senal_y_ruido.png', 'Señal Cuadrada y Ruido'],
        ['figuras/ejemplo_09_psd.png', 'PSD Señal Cuadrada']
      ]
    },
    ex10: {
      title: 'Ejemplo 10: Ruido AWGN sobre sinusoide de 2 Hz (SNR = 20 dB)',
      formula: '$$g(t) = \\sin(2\\pi\\cdot 2t), \\qquad g_{\\text{ruido}} = \\texttt{awgn}(g, 20)$$',
      desc: 'Compara la señal limpia, la señal con SNR = 20 dB y sus respectivos periodogramas PSD.',
      script: 'ficom_pr2_0010_ruido_awgn_sinusoide',
      terminal: '<div class="terminal-box">>> ficom_pr2_0010_ruido_awgn_sinusoide\nFs = 100 Hz · f0 = 2 Hz · SNR = 20 dB.</div>',
      figs: [
        ['figuras/ejemplo_10_senales.png', 'Comparativa Temporal 2 Hz'],
        ['figuras/ejemplo_10_psd.png', 'PSD Sinusoide 2 Hz']
      ]
    }
  };

  function renderP2B(key) {
    p2bCurrent = key;
    const item = P2B_CONTENT[key];
    if (!item) return;
    document.getElementById('p2b-title').textContent = item.title;
    const fBox = document.getElementById('p2b-formula');
    fBox.innerHTML = item.formula;
    renderKatex(fBox);
    document.getElementById('p2b-desc').textContent = item.desc;

    const codeEl = document.getElementById('p2b-code');
    codeEl.textContent = (DATA.matlab && DATA.matlab[item.script]) || '';
    highlightMatlab(codeEl);

    const termArea = document.getElementById('p2b-terminal-area');
    termArea.innerHTML = item.terminal;
    renderKatex(termArea);

    const gal = document.getElementById('p2b-gallery');
    if (item.figs.length === 0) {
      gal.innerHTML = '<div class="importance-card" style="grid-column:1/-1;"><h4>Salida Numérica en Terminal</h4><p>Los Ejemplos 7 y 8 de la guía evalúan valores estadísticos en la ventana de comandos de MATLAB sin generar figuras.</p></div>';
    } else {
      gal.innerHTML = item.figs.map(([src, cap]) => `
        <div class="zoom-card" data-zoom-src="${src}" data-zoom-title="${item.title} — ${cap}">
          <img src="${src}" alt="${cap}" />
          <div class="zoom-card-caption"><span>${cap}</span><span class="zoom-badge">Zoom</span></div>
        </div>
      `).join('');
    }
  }

  function drawP2NoiseChart() {
    const canvas = document.getElementById('canvas-p2-noise');
    const setup = setupCanvas(canvas);
    if (!setup) return;
    const { ctx, width, height } = setup;

    const snrDb = Number(document.getElementById('slider-live-snr')?.value ?? 15);
    const waveType = document.getElementById('sel-live-wave')?.value || 'sine';
    const lbl = document.getElementById('lbl-live-snr');
    if (lbl) lbl.textContent = `${snrDb} dB`;

    // Signal power: sine = 0.5, square = 1.0
    const pSig = waveType === 'square' ? 1.0 : 0.5;
    const sigma = Math.sqrt(pSig / Math.pow(10, snrDb / 10));

    const N = 260, tMax = 2.0;
    const cleanArr = new Float64Array(N);
    const noisyArr = new Float64Array(N);
    for (let i = 0; i < N; i++) {
      const t = (i / (N - 1)) * tMax;
      const clean = waveType === 'square' ? (Math.sin(2 * Math.PI * 2 * t) >= 0 ? 1 : -1) : Math.sin(2 * Math.PI * 2 * t);
      // Deterministic Box-Muller pseudo-Gaussian noise for smooth slider response
      const u1 = Math.max(1e-4, ((Math.sin(i * 12.9898 + 1.3) * 43758.5453) % 1 + 1) % 1);
      const u2 = ((Math.sin(i * 78.233 + 2.7) * 43758.5453) % 1 + 1) % 1;
      const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
      cleanArr[i] = clean;
      noisyArr[i] = clean + sigma * z;
    }

    const padL = 44, padR = 14, padT = 18, padB = 26;
    const plotW = width - padL - padR, plotH = height - padT - padB;
    const yMin = -2.2, yMax = 2.2;
    const xOf = (i) => padL + (i / (N - 1)) * plotW;
    const yOf = (v) => padT + plotH - ((Math.max(yMin, Math.min(yMax, v)) - yMin) / (yMax - yMin)) * plotH;

    ctx.fillStyle = '#040710';
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = 'rgba(56,189,248,0.12)'; ctx.lineWidth = 1;
    ctx.font = '10px "JetBrains Mono", monospace';
    [0, 0.5, 1.0, 1.5, 2.0].forEach((tv) => {
      const x = padL + (tv / tMax) * plotW;
      ctx.beginPath(); ctx.moveTo(x, padT); ctx.lineTo(x, padT + plotH); ctx.stroke();
      ctx.fillStyle = '#94A3B8'; ctx.textAlign = 'center';
      ctx.fillText(`${tv.toFixed(1)}s`, x, height - 7);
    });
    [-2, -1, 0, 1, 2].forEach((vv) => {
      const y = yOf(vv);
      ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(padL + plotW, y); ctx.stroke();
      ctx.fillStyle = '#94A3B8'; ctx.textAlign = 'right';
      ctx.fillText(`${vv}`, padL - 6, y + 3);
    });

    // Noisy signal
    ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 1.4; ctx.beginPath();
    for (let i = 0; i < N; i++) { const x = xOf(i), y = yOf(noisyArr[i]); i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
    ctx.stroke();

    // Clean signal
    ctx.strokeStyle = '#10B981'; ctx.lineWidth = 2.0; ctx.beginPath();
    for (let i = 0; i < N; i++) { const x = xOf(i), y = yOf(cleanArr[i]); i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
    ctx.stroke();

    ctx.fillStyle = '#10B981'; ctx.textAlign = 'left'; ctx.fillText('— Señal limpia', padL + 8, padT + 12);
    ctx.fillStyle = '#38BDF8'; ctx.fillText(`— Con AWGN (σ=${sigma.toFixed(3)})`, padL + 110, padT + 12);

    ChartInspector.register('canvas-p2-noise', {
      evaluate(mx) {
        if (mx < padL || mx > padL + plotW) return null;
        const i = Math.max(0, Math.min(N - 1, Math.round(((mx - padL) / plotW) * (N - 1))));
        const tv = (i / (N - 1)) * tMax;
        return {
          snapX: xOf(i),
          snapY: yOf(noisyArr[i]),
          extraDots: [{ y: yOf(cleanArr[i]), color: '#10B981' }],
          bounds: { padL, padT, plotW, plotH },
          title: `t = ${tv.toFixed(3)} s`,
          rows: [
            ['Señal limpia:', `${cleanArr[i].toFixed(3)}`, 'green'],
            ['Con ruido:', `${noisyArr[i].toFixed(3)}`, 'cyan'],
            ['Error n(t):', `${(noisyArr[i] - cleanArr[i]).toFixed(3)}`, 'amber']
          ]
        };
      }
    });
  }

  // ==================== Copy Buttons & Interactive Switchers ====================
  function initInteractiveControls() {
    document.querySelectorAll('[data-ej1-chart]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-ej1-chart]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        ej1ChartMode = btn.dataset.ej1Chart;
        const tMap = {
          bode: 'Gráfica Interactiva: Respuesta AC Qucs (100 Hz – 10 kHz)',
          osc1k: 'Gráfica Interactiva: Transitorio Qucs a fp = 1 kHz',
          osc3k: 'Gráfica Interactiva: Transitorio Qucs a fs = 3 kHz'
        };
        document.getElementById('ej1-chart-title').textContent = tMap[ej1ChartMode];
        drawEj1SimChart();
      });
    });

    document.querySelectorAll('[data-ej2-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-ej2-mode]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        ej2ChartMode = btn.dataset.ej2Mode;
        const titleEl = document.getElementById('ej2-chart-title');
        if (titleEl) {
          titleEl.textContent = ej2ChartMode === 'atten'
            ? 'Gráfica Invertida: Atenuación -S21 [dB] (ejer_2.dat)'
            : 'Gráfica Interactiva: Ganancia S21 [dB] (ejer_2.dat)';
        }
        drawEj2SimChart();
      });
    });

    document.querySelectorAll('[data-ej3-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-ej3-mode]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        ej3ChartMode = btn.dataset.ej3Mode;
        drawEj3SimChart();
      });
    });

    document.querySelectorAll('[data-p2-ex]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-p2-ex]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        renderP2A(btn.dataset.p2Ex);
      });
    });

    document.querySelectorAll('[data-p2n-ex]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-p2n-ex]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        renderP2B(btn.dataset.p2nEx);
      });
    });

    document.getElementById('slider-live-snr')?.addEventListener('input', drawP2NoiseChart);
    document.getElementById('sel-live-wave')?.addEventListener('change', drawP2NoiseChart);

    const bindCopy = (btnId, codeId) => {
      const btn = document.getElementById(btnId);
      btn?.addEventListener('click', () => {
        const text = document.getElementById(codeId)?.textContent || '';
        navigator.clipboard?.writeText(text).catch(() => {});
        btn.classList.add('copied');
        const old = btn.textContent;
        btn.textContent = '¡Copiado!';
        setTimeout(() => { btn.classList.remove('copied'); btn.textContent = old; }, 1400);
      });
    };
    bindCopy('btn-copy-p2a', 'p2a-code');
    bindCopy('btn-copy-p2b', 'p2b-code');
  }

  // ==================== Boot ====================
  function boot() {
    initBackgroundCanvas();
    initNavigation();
    initStepTabs();
    Lightbox.init();
    initInteractiveControls();

    renderP2A('ex1');
    renderP2B('ex6');

    const applyLibs = () => {
      renderKatex(document.body);
      highlightMatlab(document.getElementById('p2a-code'));
      highlightMatlab(document.getElementById('p2b-code'));
    };
    applyLibs();
    let resizeTimer = null;
    window.addEventListener('load', applyLibs);
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => renderActiveVisuals(currentSlide), 120);
    });

    goToSlide(0);
  }

  document.addEventListener('DOMContentLoaded', boot);
})();
