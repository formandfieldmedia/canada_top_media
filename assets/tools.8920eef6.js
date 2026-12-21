/* Planning tools. Each form[data-tool] recalculates on input; results are written to its output region.
   All calculations run in the browser. Nothing is stored or sent unless the user chooses to send a brief. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const fr = /^fr\b/i.test(document.documentElement.lang || '');
  const nf = (n, d = 0) => Number(n).toLocaleString(fr ? 'fr-CA' : 'en-CA', { maximumFractionDigits: d, minimumFractionDigits: d });
  const F = { 'Capture days': 'Jours de prise de vues', 'Images per day': 'Images par jour', 'Total images': 'Nombre total d’images', 'Film length using every image': 'Durée du film avec toutes les images', 'Storage for all images': 'Stockage pour toutes les images', 'Largest width for that viewing distance': 'Largeur maximale à cette distance d’observation', 'This image': 'Cette image', 'Enough pixels for the planned print': 'Assez de pixels pour l’imprimé prévu', 'Data rate': 'Débit de données', 'Footage recorded': 'Durée enregistrée', 'Storage for one copy': 'Stockage pour une copie', 'Per shooting day, one copy': 'Par jour de tournage, une copie', Schedule: 'Calendrier', 'Enter a start date and a later completion date.': 'Entrez une date de début et une date d’achèvement ultérieure.', 'Scheduled visits': 'Visites planifiées', 'Milestone visits': 'Visites de jalons', 'Total visits': 'Nombre total de visites', 'Visit dates': 'Dates des visites', Organization: 'Organisation', 'Type of work': 'Type de mandat', Objective: 'Objectif', Audience: 'Public', Locations: 'Lieux', Timing: 'Échéancier', Deliverables: 'Livrables', Languages: 'Langues', Usage: 'Utilisation', 'Budget range': 'Fourchette budgétaire', Confidential: 'Confidentiel', Yes: 'Oui', No: 'Non', 'PRODUCTION BRIEF': 'MANDAT DE PRODUCTION', Brief: 'Mandat', 'People per day': 'Personnes par jour', 'Days needed': 'Jours requis', 'Photography time': 'Temps de photographie', 'First slots each day': 'Premières plages de chaque jour', 'Increase the available hours or reduce the set-up time.': 'Augmentez les heures disponibles ou réduisez le temps d’installation.', Area: 'Superficie', 'Estimated capture positions': 'Positions de numérisation estimées', 'Estimated capture time': 'Temps de numérisation estimé', 'Per floor': 'Par étage', Route: 'Itinéraire', 'Choose at least two cities.': 'Choisissez au moins deux villes.', Stops: 'Arrêts', 'Total straight-line distance': 'Distance totale en ligne droite', 'Suggested order': 'Ordre suggéré', Recommendation: 'Recommandation', 'Choose a goal and a sector.': 'Choisissez un objectif et un secteur.', 'Recommended engagement': 'Mode de collaboration recommandé', 'How it works': 'Fonctionnement', 'Programs that fit': 'Programmes adaptés', 'Services involved': 'Services concernés', 'Your sector': 'Votre secteur', 'Planning note': 'Note de planification', Recommendations: 'Recommandations', 'Choose a goal.': 'Choisissez un objectif.', 'Deliverables that fit': 'Livrables adaptés', 'To be defined together': 'À définir ensemble', Copied: 'Copié', 'Copy from the result': 'Copiez à partir du résultat',
    'Short lead time: confirm locations, access and approvals first.': 'Délai court : confirmez d’abord les lieux, les accès et les approbations.', 'Time to plan properly: treatment, crew, schedule and approvals.': 'Le temps de bien planifier : traitement, équipe, calendrier et approbations.', 'Plan it as a program: visits and deliverables scheduled against milestones.': 'À planifier comme un programme : visites et livrables arrimés aux jalons du projet.', 'Plan it as a multi-year program, with an agreed archive, naming and handover.': 'À planifier comme un programme pluriannuel, avec des archives, une nomenclature et une remise convenues.',
    'A single assignment': 'Un mandat unique', 'A project': 'Un projet', 'A recurring or multi-site program': 'Un programme récurrent ou multisite', 'A major capital or multinational program': 'Un grand programme d’immobilisations ou multinational', 'One city': 'Une ville', 'Several Canadian cities': 'Plusieurs villes canadiennes', 'Across Canada': 'Partout au Canada', 'Canada and other countries': 'Le Canada et d’autres pays' };
  const t = (k) => (fr && F[k]) || k;
  /* On French pages a choice is reported by its visible label, not by its stored English value. */
  const shown = (f, name, v) => { if (!fr) return v; const el = f.elements[name]; if (el && el.tagName === 'SELECT' && el.selectedOptions[0]) return el.selectedOptions[0].textContent.trim(); return v; };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const row = (k, v, strong) => `<div${strong ? ' class="k"' : ''}><dt>${t(k)}</dt><dd>${t(v)}</dd></div>`;
  const dur = (sec) => { sec = Math.round(sec); const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60; return h ? `${h} h ${m} min` : m ? `${m} min ${s} s` : `${s} s`; };
  const size = (gb) => (gb >= 1000 ? `${nf(gb / 1000, 2)} ${fr ? 'To' : 'TB'}` : `${nf(gb, gb < 10 ? 1 : 0)} ${fr ? 'Go' : 'GB'}`);

  const calc = {
    'timelapse-calculator'(v) {
      const days = v.months * 4.345 * v.days, perDay = Math.floor((v.hours * 60) / v.interval), total = Math.round(days * perDay);
      const film = total / v.fps, gb = (total * v.mb) / 1000;
      const need = v.target * 60 * v.fps, iv = need > 0 ? (days * v.hours * 60) / need : 0;
      return [row('Capture days', nf(days)), row('Images per day', nf(perDay)), row('Total images', nf(total), 1), row('Film length using every image', dur(film), 1), row('Storage for all images', size(gb)), row(fr ? `Intervalle pour un film de ${nf(v.target, 2)} min` : `Interval for a ${nf(v.target, 2)} min film`, iv >= 1 ? `${fr ? 'environ' : 'about'} ${nf(iv, 0)} min` : fr ? 'moins de 1 min : augmentez la fréquence des prises de vues ou prévoyez un film plus long' : 'under 1 min: capture more often or plan a longer film')];
    },
    'print-calculator'(v) {
      const wi = v.pw / v.ppi, hi = v.ph / v.ppi, din = (v.dist * 100) / 2.54, need = Math.min(300, 3438 / din);
      const wwIn = v.ww / 2.54, needPx = Math.round(wwIn * need), maxW = (v.pw / need) * 2.54;
      return [row(fr ? `Format d’impression à ${nf(v.ppi)} ppp` : `Print size at ${nf(v.ppi)} ppi`, `${nf(wi, 1)} × ${nf(hi, 1)} ${fr ? 'po' : 'in'} · ${nf(wi * 2.54, 1)} × ${nf(hi * 2.54, 1)} cm`, 1), row(fr ? `Résolution requise à ${nf(v.dist, 1)} m` : `Resolution needed at ${nf(v.dist, 1)} m`, fr ? `environ ${nf(need)} ppp` : `about ${nf(need)} ppi`), row(fr ? `Pixels requis pour un imprimé de ${nf(v.ww)} cm de largeur` : `Pixels needed for a ${nf(v.ww)} cm wide print`, fr ? `${nf(needPx)} px de largeur` : `${nf(needPx)} px wide`), row('Largest width for that viewing distance', `${nf(maxW)} cm`, 1), row('This image', v.pw >= needPx ? 'Enough pixels for the planned print' : fr ? `Il manque ${nf(needPx - v.pw)} px pour la largeur prévue` : `Short by ${nf(needPx - v.pw)} px for the planned width`)];
    },
    'storage-calculator'(v) {
      const base = v.codec === 'custom' ? v.custom : Number(v.codec) * (v.codec === 'custom' ? 1 : v.fps / 29.97);
      const secs = v.hours * 3600 * v.cams * v.days, gb = (base * secs) / 8 / 1000;
      return [row('Data rate', `${nf(base)} Mb/s`), row('Footage recorded', dur(secs)), row('Storage for one copy', size(gb), 1), row(fr ? `Stockage pour ${nf(v.copies)} copies` : `Storage for ${nf(v.copies)} copies`, size(gb * v.copies), 1), row('Per shooting day, one copy', size(gb / v.days))];
    },
    'documentation-schedule'(v, f) {
      const s = v.start ? new Date(v.start + 'T12:00:00') : null, e = v.end ? new Date(v.end + 'T12:00:00') : null;
      if (!s || !e || e <= s) return [row('Schedule', 'Enter a start date and a later completion date.')];
      const out = [], step = Number(v.freq);
      if (step === 30) { const day = s.getDate(); for (let i = 0; ; i++) { const d = new Date(s.getFullYear(), s.getMonth() + i, 1, 12); const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); d.setDate(Math.min(day, last)); if (d > e) break; out.push(d); } }
      else for (let d = new Date(s); d <= e; d = new Date(d.getTime() + step * 864e5)) out.push(d);
      const fmt = (d) => d.toLocaleDateString(fr ? 'fr-CA' : 'en-CA', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' });
      f._brief = `${fr ? `Calendrier de documentation de chantier\nDébut : ${v.start}\nAchèvement : ${v.end}\nVisites planifiées : ${out.length}\nVisites de jalons : ${v.ms}` : `Construction documentation schedule\nStart: ${v.start}\nCompletion: ${v.end}\nScheduled visits: ${out.length}\nMilestone visits: ${v.ms}`}\n\n${out.map((d, i) => `${String(i + 1).padStart(2, '0')}  ${fmt(d)}`).join('\n')}`;
      return [row('Scheduled visits', nf(out.length), 1), row('Milestone visits', nf(v.ms)), row('Total visits', nf(out.length + Number(v.ms)), 1), `<div class="tl-l"><dt>${t('Visit dates')}</dt><dd><ol tabindex="0" aria-label="${t('Visit dates')}">${out.slice(0, 120).map((d) => `<li>${fmt(d)}</li>`).join('')}</ol></dd></div>`];
    },
    'brief-builder'(v, f) {
      const del = $$('input[name="del"]:checked', f).map((x) => (fr ? x.closest('label').textContent.trim() : x.value));
      const lines = [['Organization', v.org], ['Type of work', shown(f, 'kind', v.kind)], ['Objective', v.goal], ['Audience', v.aud], ['Locations', v.loc], ['Timing', v.when], ['Deliverables', del.join(', ')], ['Languages', shown(f, 'lang', v.lang)], ['Usage', v.use], ['Budget range', v.budget], ['Confidential', f.elements.conf.checked ? 'Yes' : 'No']].filter(([, x]) => x);
      f._brief = `${t('PRODUCTION BRIEF')}\n${'-'.repeat(fr ? 20 : 16)}\n${lines.map(([k, x]) => `${t(k)}${fr ? ' ' : ''}: ${t(x)}`).join('\n')}\n`;
      return [`<div class="tl-l"><dt>${t('Brief')}</dt><dd><pre class="tl-pre" tabindex="0">${esc(f._brief)}</pre></dd></div>`];
    },
    'headshot-planner'(v) {
      const perDay = Math.max(0, Math.floor(((v.day * 60 - v.setup) / v.per) * v.stations));
      if (!perDay) return [row('Schedule', 'Increase the available hours or reduce the set-up time.')];
      const days = Math.ceil(v.people / perDay), [h, m] = (v.start || '09:00').split(':').map(Number);
      const slots = []; let t = h * 60 + m + v.setup; for (let i = 0; i < Math.min(8, Math.ceil(perDay / v.stations)); i++, t += v.per) slots.push(`${String(Math.floor(t / 60) % 24).padStart(2, '0')}${fr ? ' h ' : ':'}${String(t % 60).padStart(2, '0')}`);
      return [row('People per day', nf(perDay), 1), row('Days needed', nf(days), 1), row('Photography time', dur((v.people * v.per * 60) / v.stations)), row('First slots each day', slots.join(' · ') + ' …')];
    },
    'virtual-tour-planner'(v) {
      const m2 = v.unit === 'ft2' ? v.area * 0.092903 : v.area, r = { open: [9, 16], mixed: [6, 9], rooms: [4, 6] }[v.layout];
      const lo = Math.ceil(m2 / r[1]), hi = Math.ceil(m2 / r[0]);
      return [row('Area', fr ? `${nf(m2)} m² sur ${nf(v.floors)} étage${v.floors > 1 ? 's' : ''}` : `${nf(m2)} m² across ${nf(v.floors)} floor${v.floors > 1 ? 's' : ''}`), row('Estimated capture positions', `${nf(lo)} – ${nf(hi)}`, 1), row('Estimated capture time', `${dur(lo * 90)} – ${dur(hi * 180)}`, 1), row('Per floor', `${nf(lo / v.floors)} – ${nf(hi / v.floors)} positions`)];
    },
    'route-planner'(v, f) {
      const all = JSON.parse(f.dataset.cities), picked = $$('input[name="city"]:checked', f).map((x) => all.find((c) => c.slug === x.value)).filter(Boolean).sort((a, b) => a.lng - b.lng);
      if (picked.length < 2) return [row('Route', 'Choose at least two cities.')];
      const R = 6371, rad = Math.PI / 180, km = (a, b) => { const dl = (b.lat - a.lat) * rad, dn = (b.lng - a.lng) * rad, h = Math.sin(dl / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
      const left = picked.slice(1), legs = []; let at = picked[0], tot = 0;
      while (left.length) { left.sort((a, b) => km(at, a) - km(at, b)); const nx = left.shift(), d = km(at, nx); legs.push([at, nx, d]); tot += d; at = nx; }
      return [row('Stops', nf(picked.length)), row('Total straight-line distance', `${nf(tot)} km`, 1), `<div class="tl-l"><dt>${t('Suggested order')}</dt><dd><ol tabindex="0" aria-label="${t('Suggested order')}">${legs.map(([a, b, d]) => `<li><a href="${esc(b.url)}">${esc(b.name)}</a> <span class="mono">${fr ? `à ${nf(d)} km ${/^[AEIOUYÉÈÎ]/i.test(a.name) ? 'd’' : 'de '}${esc(a.name)}${d > 700 ? ' · trajet généralement fait en avion' : ''}` : `${nf(d)} km from ${esc(a.name)}${d > 700 ? ' · usually flown' : ''}`}</span></li>`).join('')}</ol></dd></div>`];
    },
    'project-planner'(v, f) {
      const D = JSON.parse(f.dataset.plan), g = D.goals[Number(v.goal)], sec = D.sec[v.sector], sc = Number(v.scale), rc = Number(v.reach), tm = Number(v.timing);
      if (!g || !sec) return [row('Recommendation', 'Choose a goal and a sector.')];
      const e = sc === 3 ? D.eng.rfp : sc === 2 ? (rc >= 2 ? D.eng.national : D.eng.program) : rc === 3 ? D.eng.intl : D.eng.project;
      const keys = g.items.map((x) => x.k);
      const so = D.so.map((x) => [x, (x.i.includes(v.sector) ? 2 : 0) + x.d.filter((d) => keys.includes(d)).length * 3 + (sc >= 2 && x.b ? 3 : 0)]).filter(([, n]) => n >= 3).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([x]) => x);
      const sv = []; g.items.forEach((d) => d.s.forEach((s) => { if (!sv.some((y) => y.n === s.n)) sv.push(s); }));
      const note = ['Short lead time: confirm locations, access and approvals first.', 'Time to plan properly: treatment, crew, schedule and approvals.', 'Plan it as a program: visits and deliverables scheduled against milestones.', 'Plan it as a multi-year program, with an agreed archive, naming and handover.'][tm];
      const scales = ['A single assignment', 'A project', 'A recurring or multi-site program', 'A major capital or multinational program'].map(t), reach = ['One city', 'Several Canadian cities', 'Across Canada', 'Canada and other countries'].map(t);
      { const P = fr ? ['PLAN DE PROJET', 'Envergure', 'Secteur', 'Objectif', 'Territoire', 'Mode de collaboration recommandé', 'Programmes', 'Livrables', 'Services', 'Note de planification', ' :'] : ['PROJECT PLAN', 'Scale', 'Sector', 'Goal', 'Where', 'Recommended engagement', 'Programs', 'Deliverables', 'Services', 'Planning note', ':']; const c = P[10]; f._brief = `${P[0]}\n${'-'.repeat(P[0].length)}\n${P[1]}${c} ${scales[sc]}\n${P[2]}${c} ${sec.n}\n${P[3]}${c} ${g.g}\n${P[4]}${c} ${reach[rc]}\n${P[5]}${c} ${e[0]}\n${P[6]}${c} ${so.map((x) => x.n).join(', ') || t('To be defined together')}\n${P[7]}${c} ${g.items.map((x) => x.n).join(', ')}\n${P[8]}${c} ${sv.slice(0, 6).map((x) => x.n).join(', ')}\n${P[9]}${c} ${t(note)}\n`; }
      const send = $('[data-send]', f.parentElement); if (send) send.setAttribute('href', e[2]);
      const li = (l) => `<ul class="tl-c">${l.map((x) => `<li><a href="${esc(x.u)}"><b>${esc(x.n)}</b>${x.l ? `<span>${esc(x.l)}</span>` : ''}</a></li>`).join('')}</ul>`;
      return [`<div class="k"><dt>${t('Recommended engagement')}</dt><dd><a href="${esc(e[2])}">${esc(e[0])}</a></dd></div>`, row('How it works', esc(e[1])), so.length ? `<div class="tl-l"><dt>${t('Programs that fit')}</dt><dd>${li(so)}</dd></div>` : '', `<div class="tl-l"><dt>${t('Deliverables')}</dt><dd>${li(g.items)}</dd></div>`, row('Services involved', sv.slice(0, 6).map((x) => `<a href="${esc(x.u)}">${esc(x.n)}</a>`).join(' · ')), row('Your sector', `<a href="${esc(sec.u)}">${esc(sec.n)}</a>`), row('Planning note', esc(note))];
    },
    'deliverable-finder'(v, f) {
      const g = JSON.parse(f.dataset.goals)[Number(v.goal)];
      if (!g) return [row('Recommendations', 'Choose a goal.')];
      return [`<div class="tl-l"><dt>${t('Deliverables that fit')}</dt><dd><ul class="tl-c">${g.items.map((d) => `<li><a href="${esc(d.url)}"><b>${esc(d.name)}</b><span>${esc(d.lede)}</span></a><p class="mono">${d.services.map((s) => `<a href="${esc(s.url)}">${esc(s.name)}</a>`).join(' · ')}</p></li>`).join('')}</ul></dd></div>`];
    },
  };

  $$('form[data-tool]').forEach((f) => {
    const fn = calc[f.dataset.tool], out = $('.tl-o', f.parentElement) || $('.tl-o');
    if (!fn) return;
    const today = new Date(); const iso = (d) => d.toISOString().slice(0, 10);
    if (f.elements.start && f.elements.start.type === 'date' && !f.elements.start.value) { f.elements.start.value = iso(today); f.elements.end.value = iso(new Date(today.getFullYear() + 1, today.getMonth() + 6, today.getDate())); }
    const run = () => {
      const v = {};
      for (const el of f.elements) if (el.name && el.type !== 'checkbox' && el.type !== 'radio') v[el.name] = el.type === 'number' ? Number(el.value) || 0 : el.value;
      if (f.elements.custom) f.elements.custom.closest('.fd').hidden = v.codec !== 'custom';
      try { out.innerHTML = `<dl class="tl-r">${fn(v, f).join('')}</dl>`; } catch (e) { out.textContent = ''; }
    };
    f.addEventListener('input', run); f.addEventListener('change', run); f.addEventListener('submit', (e) => e.preventDefault()); run();
    $$('[data-copy]', f.parentElement).forEach((b) => b.addEventListener('click', async () => { try { await navigator.clipboard.writeText(f._brief || out.innerText); b.textContent = fr ? 'Copié' : 'Copied'; } catch (e) { b.textContent = fr ? 'Copie impossible' : 'Copy not available'; } }));
    $$('[data-download]', f.parentElement).forEach((b) => b.addEventListener('click', () => { if (window.__preview) { const t0 = b.textContent; const done = (m) => { b.textContent = m; setTimeout(() => (b.textContent = t0), 1800); }; (navigator.clipboard ? navigator.clipboard.writeText(f._brief || out.innerText) : Promise.reject()).then(() => done(t('Copied')), () => done(t('Copy from the result'))); return; } const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([f._brief || out.innerText], { type: 'text/plain' })); a.download = b.dataset.download; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }));
    $$('[data-send]', f.parentElement).forEach((a) => a.addEventListener('click', () => { try { sessionStorage.setItem('ctm-brief', f._brief || out.innerText); } catch (e) { /* storage unavailable: the form opens empty */ } }));
  });
})();
