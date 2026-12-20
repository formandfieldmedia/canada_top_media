/* Canada Top Media: interactive globe. One dot-matrix Earth on a 2D canvas, shown two ways.
   "Across Canada": the globe is turned to Canada and brought close; every Canadian market is marked and the major ones are named,
   while the country sways slowly in three dimensions.
   "From Canada to the world": the globe draws back and turns, with great-circle arcs from Canada to each international market.
   The two buttons above the globe change the view. Until the visitor touches anything, the views also change on their own.
   Drag to turn the globe; press a marker to open its page; hover a market in the list to bring it forward.
   The data loads only when the section approaches the viewport, the drawing pauses off-screen, and visitors who prefer
   reduced motion get a still frame of each view. */
(() => {
  const cv = document.querySelector('canvas[data-globe]');
  if (!cv || !cv.getContext) return;
  const box = cv.parentElement, root = cv.closest('.gb') || document, tip = box.querySelector('.gb-tip'), list = document.querySelectorAll('[data-gk]'), tabs = [...root.querySelectorAll('[data-gv]')];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, coarse = matchMedia('(pointer: coarse)').matches;
  const R2D = Math.PI / 180, ctx = cv.getContext('2d');
  const VIEW = { ca: { lon: -96, lat: 57, zoom: 2.3 }, world: { lon: -52, lat: 30, zoom: 1 } };
  let D, W = 0, H = 0, R = 0, R0 = 0, dpr = 1, mode = cv.dataset.start === 'world' ? 'world' : 'ca';
  let lon0 = VIEW[mode].lon, lat0 = VIEW[mode].lat, zoom = VIEW[mode].zoom, tLon = null, tLat = null, tZoom = null;
  let auto = true, live = false, drag = null, hover = null, focus = null, raf = 0, t = 0, idle = 0, since = 0, sway = 0;

  const vec = (lat, lng) => { const a = lat * R2D, b = lng * R2D; return [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)]; };
  const slerp = (p, q, u) => { const d = Math.acos(Math.max(-1, Math.min(1, p[0] * q[0] + p[1] * q[1] + p[2] * q[2]))); if (d < 1e-6) return p; const s = Math.sin(d), a = Math.sin((1 - u) * d) / s, b = Math.sin(u * d) / s; return [a * p[0] + b * q[0], a * p[1] + b * q[1], a * p[2] + b * q[2]]; };
  // Orthographic projection of a unit vector (optionally lifted above the surface by h).
  const proj = (v, h = 1) => {
    const l = lon0 * R2D, p = lat0 * R2D, x0 = v[0] * h, y0 = v[1] * h, z0 = v[2] * h;
    const x1 = x0 * Math.cos(l) + z0 * Math.sin(l), z1 = -x0 * Math.sin(l) + z0 * Math.cos(l);
    const y2 = y0 * Math.cos(p) - x1 * Math.sin(p), z2 = y0 * Math.sin(p) + x1 * Math.cos(p);
    return [W / 2 + z1 * R, H / 2 - y2 * R, z2];
  };
  const visible = ([, , z]) => z > -0.02;
  const inBox = (p) => p[0] > -20 && p[0] < W + 20 && p[1] > -20 && p[1] < H + 20;

  const size = () => {
    const r = box.getBoundingClientRect(); dpr = Math.min(2, devicePixelRatio || 1);
    W = r.width; H = r.height; R0 = Math.min(W, H) * 0.44; R = R0 * zoom;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const draw = () => {
    R = R0 * zoom;
    const near = Math.max(0, Math.min(1, (zoom - 1) / (VIEW.ca.zoom - 1))); // 0: the whole Earth, 1: Canada up close
    ctx.clearRect(0, 0, W, H);
    // sphere: soft body and rim
    const g = ctx.createRadialGradient(W / 2 - R * 0.35, H / 2 - R * 0.4, R * 0.1, W / 2, H / 2, R);
    g.addColorStop(0, 'rgba(255,255,255,.07)'); g.addColorStop(1, 'rgba(255,255,255,.015)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(W / 2, H / 2, R, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.14)'; ctx.lineWidth = 1; ctx.stroke();
    // land
    const ds = 1.5 + near * 0.7;
    for (const v of D.lv) { const p = proj(v); if (p[2] <= 0 || !inBox(p)) continue; ctx.fillStyle = `rgba(230,230,230,${(0.18 + p[2] * 0.62) * (1 - near * 0.35)})`; ctx.fillRect(p[0] - ds / 2, p[1] - ds / 2, ds, ds); }
    // Canada, in finer grain as the globe comes close
    if (near > 0.05 && D.cv) { for (const v of D.cv) { const p = proj(v); if (p[2] <= 0 || !inBox(p)) continue; ctx.fillStyle = `rgba(255,255,255,${(0.3 + p[2] * 0.6) * near})`; ctx.fillRect(p[0] - 1.1, p[1] - 1.1, 2.2, 2.2); } }
    // arcs from Canada
    const arcA = 1 - near * 0.8;
    D.m.forEach((m, i) => {
      const on = focus === i || hover === m, pts = m.arc.map((a) => proj(a.v, a.h));
      ctx.lineWidth = on ? 1.6 : 1; ctx.strokeStyle = on ? '#ff0000' : `rgba(255,255,255,${0.28 * arcA})`;
      ctx.beginPath(); let pen = false;
      for (const p of pts) { if (visible(p)) { pen ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); pen = true; } else pen = false; }
      ctx.stroke();
      if (!reduce) { // travelling light along each arc
        const u = ((t * 0.00018 + i * 0.137) % 1), k = Math.floor(u * (pts.length - 1)), p = pts[k];
        if (p && visible(p)) { ctx.fillStyle = on ? '#ff0000' : `rgba(255,255,255,${0.85 * arcA})`; ctx.beginPath(); ctx.arc(p[0], p[1], on ? 2.4 : 1.6, 0, 7); ctx.fill(); }
      }
    });
    // Canadian markets: the major ones pulse in red and are named when the globe is close
    ctx.font = '500 10.5px ui-monospace, "IBM Plex Mono", Menlo, monospace'; ctx.textBaseline = 'middle';
    for (const c of D.ca) {
      const p = proj(c.v); c.p = p; if (p[2] <= 0) continue;
      if (c.f === 2) {
        const r = 4 + (reduce ? 0 : (Math.sin(t * 0.003 + c.lng) + 1) * 2.5);
        ctx.fillStyle = 'rgba(255,0,0,.22)'; ctx.beginPath(); ctx.arc(p[0], p[1], r + 4, 0, 7); ctx.fill();
        ctx.fillStyle = '#ff0000'; ctx.beginPath(); ctx.arc(p[0], p[1], hover === c ? 5.5 : 4, 0, 7); ctx.fill();
        if (near > 0.45) { const a = Math.min(1, (near - 0.45) * 2.4), n = c.name.toUpperCase(), w = ctx.measureText(n).width, dx = c.lp === 'l' ? -w - 12 : c.lp === 't' || c.lp === 'b' ? -w / 2 : 12, dy = c.lp === 't' ? -15 : c.lp === 'b' ? 16 : 0; ctx.fillStyle = `rgba(255,255,255,${(hover === c ? 1 : 0.86) * a})`; ctx.fillText(n, p[0] + dx, p[1] + dy); }
        continue;
      }
      ctx.fillStyle = hover === c ? '#ff0000' : `rgba(255,255,255,${0.55 + near * 0.35})`; ctx.beginPath(); ctx.arc(p[0], p[1], hover === c ? 3.4 : 1.6 + near * 0.9, 0, 7); ctx.fill();
    }
    // international markets
    D.m.forEach((m, i) => { const p = proj(m.v); m.p = p; if (p[2] <= 0) return; const on = focus === i || hover === m; ctx.fillStyle = on ? '#ff0000' : '#fff'; ctx.beginPath(); ctx.arc(p[0], p[1], on ? 4 : 2.8, 0, 7); ctx.fill(); if (on) { ctx.strokeStyle = 'rgba(255,0,0,.45)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(p[0], p[1], 9 + Math.sin(t / 260) * 2, 0, 7); ctx.stroke(); } });
    // Canada as origin, when the whole Earth is in view
    const q = proj(D.hq.v); D.hq.p = near < 0.5 ? q : null;
    if (q[2] > 0 && near < 0.5) { const on = hover === D.hq, a = 1 - near * 2; ctx.fillStyle = on ? '#ff0000' : `rgba(255,255,255,${a})`; ctx.beginPath(); ctx.arc(q[0], q[1], on ? 5 : 4, 0, 7); ctx.fill(); ctx.strokeStyle = on ? 'rgba(255,0,0,.6)' : `rgba(255,255,255,${0.4 * a})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(q[0], q[1], on ? 12 : 8, 0, 7); ctx.stroke(); }
    // tooltip
    const h = hover || (focus != null ? D.m[focus] : null);
    if (tip) { if (h && h.p && h.p[2] > 0) { tip.textContent = h.label; tip.style.transform = `translate(${Math.round(Math.min(W - 150, h.p[0] + 14))}px,${Math.round(h.p[1] - 10)}px)`; tip.hidden = false; } else tip.hidden = true; }
  };

  const setMode = (m, byVisitor) => {
    mode = m; since = performance.now(); if (byVisitor) auto = false;
    tZoom = VIEW[m].zoom; tLat = VIEW[m].lat; tLon = m === 'ca' ? VIEW.ca.lon : VIEW.world.lon; sway = 0;
    for (const b of tabs) b.setAttribute('aria-pressed', String(b.dataset.gv === m));
    root.setAttribute && root.setAttribute('data-view', m);
    if (reduce) { zoom = tZoom; lat0 = tLat; lon0 = tLon; tZoom = tLat = tLon = null; draw(); } else start();
  };

  const loop = (now) => {
    raf = 0; if (!live) return;
    const dt = Math.min(64, now - (t || now)); t = now;
    if (tZoom != null) { zoom += (tZoom - zoom) * 0.045; if (Math.abs(tZoom - zoom) < 0.004) { zoom = tZoom; tZoom = null; } }
    if (tLon != null) { const d = ((tLon - lon0 + 540) % 360) - 180; lon0 += d * 0.06; lat0 += (tLat - lat0) * 0.06; if (Math.abs(d) < 0.05 && Math.abs(tLat - lat0) < 0.05) { tLon = tLat = null; } }
    else if (!drag && !hover && focus == null && now > idle) {
      if (mode === 'ca') { sway += dt; lon0 = VIEW.ca.lon + Math.sin(sway * 0.00042) * 15; lat0 = VIEW.ca.lat + Math.sin(sway * 0.0003) * 4.5; } // Canada turning slowly in place
      else lon0 -= dt * 0.006;
    }
    // Left alone, the globe moves between its two views.
    if (auto && !drag && !hover && focus == null && now - since > (mode === 'ca' ? 9000 : 15000)) setMode(mode === 'ca' ? 'world' : 'ca', false);
    draw(); raf = requestAnimationFrame(loop);
  };
  const start = () => { if (!raf && live && !reduce) raf = requestAnimationFrame(loop); };
  const turnTo = (lat, lng) => { tLon = lng; tLat = Math.max(-10, Math.min(60, lat)); if (reduce) { lon0 = tLon; lat0 = tLat; tLon = tLat = null; draw(); } else start(); };

  const pick = (x, y) => { let best = null, bd = coarse ? 676 : 196; for (const o of [D.hq, ...D.ca, ...D.m]) { if (!o.p || o.p[2] <= 0) continue; const d = (o.p[0] - x) ** 2 + (o.p[1] - y) ** 2; if (d < bd) { bd = d; best = o; } } return best; };
  const local = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };

  const init = async () => {
    try { D = await (await fetch(cv.dataset.src)).json(); } catch (e) { return; }
    // Densify the land grid: add midpoints between neighbouring land cells for a finer dot matrix.
    const key = (a, b) => `${a.toFixed(1)},${b.toFixed(1)}`, has = new Set(D.land.map(([a, b]) => key(a, b))), st = D.step || 2.6, pts = [...D.land];
    for (const [a, b] of D.land) { if (has.has(key(a, b + st))) pts.push([a, b + st / 2]); if (has.has(key(a - st, b))) pts.push([a - st / 2, b]); if (has.has(key(a - st, b + st))) pts.push([a - st / 2, b + st / 2]); }
    D.lv = pts.map(([a, b]) => vec(a, b));
    D.cv = (D.lca || []).map(([a, b]) => vec(a, b));
    D.hq.v = vec(D.hq.lat, D.hq.lng); D.hq.label = D.hq.name;
    for (const c of D.ca) { c.v = vec(c.lat, c.lng); c.label = c.name; }
    for (const m of D.m) {
      m.v = vec(m.lat, m.lng); m.label = m.name;
      const d = Math.acos(Math.max(-1, Math.min(1, m.v[0] * D.hq.v[0] + m.v[1] * D.hq.v[1] + m.v[2] * D.hq.v[2])));
      m.arc = Array.from({ length: 49 }, (_, k) => { const u = k / 48; return { v: slerp(D.hq.v, m.v, u), h: 1 + Math.sin(Math.PI * u) * (0.035 + d * 0.06) }; });
    }
    since = performance.now();
    for (const b of tabs) b.setAttribute('aria-pressed', String(b.dataset.gv === mode));
    size(); draw(); cv.classList.add('on');
    new ResizeObserver(() => { size(); draw(); }).observe(box);
    new IntersectionObserver((es) => { live = es[0].isIntersecting; if (live) { since = performance.now(); start(); } }, { threshold: 0.05 }).observe(box);
    document.addEventListener('visibilitychange', () => { live = !document.hidden && live; if (live) start(); });

    for (const b of tabs) b.addEventListener('click', () => setMode(b.dataset.gv, true));
    cv.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, lon: lon0, lat: lat0, moved: false }; tLon = tLat = null; try { cv.setPointerCapture(e.pointerId); } catch (err) {} });
    cv.addEventListener('pointermove', (e) => {
      if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 4) { drag.moved = true; auto = false; } lon0 = drag.lon - (dx * 0.35) / zoom; lat0 = Math.max(-10, Math.min(78, drag.lat + (dy * 0.25) / zoom)); if (reduce) draw(); return; }
      const [x, y] = local(e), o = pick(x, y);
      if (o !== hover) { hover = o; cv.style.cursor = o && o.url ? 'pointer' : 'grab'; if (reduce) draw(); else start(); }
    });
    const end = (e) => { if (!drag) return; const moved = drag.moved; drag = null; idle = performance.now() + 2500; sway = 0; if (moved && mode === 'ca') { VIEW.ca.lon = lon0; VIEW.ca.lat = Math.max(40, Math.min(70, lat0)); } if (!moved) { const [x, y] = local(e), o = pick(x, y); if (o && o.url) { window.__go ? window.__go(o.url) : (location.href = o.url); } } };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', () => { drag = null; });
    cv.addEventListener('pointerleave', () => { if (!drag) { hover = null; if (reduce) draw(); } });

    list.forEach((a) => {
      const i = Number(a.dataset.gk), m = D.m[i]; if (!m) return;
      const mid = slerp(D.hq.v, m.v, 0.55), mLat = Math.asin(mid[1]) / R2D, mLng = Math.atan2(mid[2], mid[0]) / R2D;
      const on = () => { focus = i; if (mode !== 'world') setMode('world', true); turnTo(mLat, mLng); };
      const off = () => { focus = null; idle = performance.now() + 1500; if (reduce) draw(); };
      a.addEventListener('pointerenter', on); a.addEventListener('focus', on); a.addEventListener('pointerleave', off); a.addEventListener('blur', off);
    });
  };

  if ('IntersectionObserver' in window) { const io = new IntersectionObserver((es) => { if (es[0].isIntersecting) { io.disconnect(); init(); } }, { rootMargin: '400px' }); io.observe(box); }
  else init();
})();
