/* Project planner: a multi-step brief builder. Works as one long form without JavaScript; with it, one step at a time.
   Selections made elsewhere on the site arrive as URL parameters and are carried in. Submission is only reported as
   sent when the form service accepts it; otherwise the visitor gets an email fallback and a downloadable summary. */
{
const d = document, f = d.querySelector('[data-planner]');
if (f) {
  const $ = (q, el = d) => el.querySelector(q), $$ = (q, el = d) => [...el.querySelectorAll(q)];
  const FR = /^fr/i.test(d.documentElement.lang || '');
  const T_FR = {"Enter a valid email address.": "Entrez une adresse courriel valide.", "This field is required.": "Ce champ est obligatoire.", "Reference materials": "Documents de référence", "Project brief · Canada Top Media": "Mandat de projet · Canada Top Media", "Starting point:": "Point de départ :", "Your saved draft has been restored.": "Votre brouillon enregistré a été restauré.", "Start again": "Recommencer", "Starting from": "À partir de", "Everything below can be changed.": "Tout ce qui suit peut être modifié.", "Draft kept for this browser tab.": "Brouillon conservé pour cet onglet du navigateur.", "Sending…": "Envoi en cours…", "This is a preview copy: forms are connected only on the live site. Nothing was sent.": "Ceci est une copie d’aperçu : les formulaires ne sont connectés que sur le site en ligne. Rien n’a été envoyé.", "Project brief: ": "Mandat de projet : ", "new project": "nouveau projet", "Edit": "Modifier", "Nothing entered. That is fine: we will ask.": "Rien d’inscrit. Ce n’est pas un problème : nous vous poserons la question."};
  const t = (k) => (FR && T_FR[k]) || k;
  const P = JSON.parse($('#plan-data').textContent);
  const steps = $$('[data-step]', f), nav = $('.pl-n', f), stat = $('.pl-s', f);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let at = 0, summaryTouched = false;
  f.classList.add('pl-on');
  // Step navigation
  nav.innerHTML = steps.map((s, i) => `<li><button type="button" data-go="${i}"><span class="num">${String(i + 1).padStart(2, '0')}</span>${s.dataset.step}</button></li>`).join('');
  const show = (i, focus = true) => {
    at = Math.max(0, Math.min(steps.length - 1, i));
    steps.forEach((s, k) => { s.hidden = k !== at; });
    $$('button', nav).forEach((b, k) => { b.setAttribute('aria-current', k === at ? 'step' : 'false'); b.classList.toggle('done', k < at); });
    if (steps[at].hasAttribute('data-review')) review();
    if (focus) { const h = $('legend', steps[at]); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } f.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); }
  };
  nav.addEventListener('click', (e) => { const b = e.target.closest('[data-go]'); if (b) show(+b.dataset.go); });
  f.addEventListener('click', (e) => {
    if (e.target.closest('[data-next]')) { if (validStep(steps[at])) show(at + 1); }
    if (e.target.closest('[data-prev]')) show(at - 1);
    const ed = e.target.closest('[data-edit-step]'); if (ed) show(+ed.dataset.editStep);
  });
  // Conditional scope questions follow the selected needs
  const needs = () => $$('input[name="need"]:checked', f).map((x) => x.value);
  const sync = () => {
    const groups = new Set(needs().map((k) => P.needQ[k]).filter(Boolean));
    $$('[data-q]', f).forEach((g) => { g.hidden = !groups.has(g.dataset.q); });
    const none = $('[data-q-none]', f); if (none) none.hidden = groups.size > 0;
  };
  f.addEventListener('change', (e) => { if (e.target.name === 'need') sync(); if (e.target.name === 'summary') summaryTouched = true; save(); });
  // Validation: required fields on the current step only
  const validStep = (s) => {
    let ok = true;
    $$('[required]', s).forEach((el) => {
      const bad = !el.value.trim() || (el.type === 'email' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(el.value));
      el.setAttribute('aria-invalid', bad ? 'true' : 'false');
      const err = $(`#${el.id}-err`); if (err) err.textContent = bad ? (el.type === 'email' && el.value ? t('Enter a valid email address.') : t('This field is required.')) : '';
      if (bad && ok) { el.focus(); ok = false; }
    });
    return ok;
  };
  // Summary
  const labelFor = (el) => { const l = el.id && $(`label[for="${el.id}"]`, f); return l ? l.textContent.replace(/\s+/g, ' ').trim() : el.name; };
  const collect = () => steps.filter((s) => !s.hasAttribute('data-review')).map((s, i) => {
    const rows = [];
    const seen = new Set();
    $$('input, select, textarea', s).forEach((el) => {
      const g = el.closest('[data-q]');
      if (!el.name || el.type === 'hidden' || el.name === 'website' || el.name === 'summary' || (g && g.hidden)) return;
      if (el.type === 'file') { if (el.files && el.files.length) rows.push([t('Reference materials'), [...el.files].map((x) => x.name).join(', ')]); return; }
      if (el.type === 'checkbox' || el.type === 'radio') {
        if (seen.has(el.name)) return; seen.add(el.name);
        const v = $$(`input[name="${el.name}"]:checked`, s).map((x) => x.value); const lg = el.closest('fieldset') && $('legend', el.closest('fieldset'));
        if (v.length) rows.push([lg ? lg.textContent.trim() : el.name, v.join(', ')]); return;
      }
      if (el.value.trim()) rows.push([labelFor(el), el.value.trim()]);
    });
    return { title: s.dataset.step, i, rows };
  });
  const text = () => { const c = collect(), src = $('input[name="ref"]', f).value; return [t('Project brief · Canada Top Media'), src ? `${t('Starting point:')} ${src}` : '', '', ...c.flatMap((g) => g.rows.length ? [g.title.toUpperCase(), ...g.rows.map(([k, v]) => `${k}: ${v}`), ''] : [])].filter((x, i, a) => !(x === '' && a[i - 1] === '')).join('\n'); };
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const review = () => {
    const c = collect();
    $('.pl-rv', f).innerHTML = c.map((g) => `<section><h4><span class="num">${String(g.i + 1).padStart(2, '0')}</span>${esc(g.title)} <button type="button" class="ln" data-edit-step="${g.i}">${t('Edit')}</button></h4>${g.rows.length ? `<dl>${g.rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : `<p class="pl-e">${t('Nothing entered. That is fine: we will ask.')}</p>`}</section>`).join('');
    const ta = $('textarea[name="summary"]', f); if (!summaryTouched) ta.value = text();
  };
  // Drafts are kept for this browser tab only (session storage), so project details are not left behind on the device.
  try { localStorage.removeItem('ctm-planner'); localStorage.removeItem('ctm-planner-fr'); } catch (e) { /* storage unavailable */ }
  const KEY = FR ? 'ctm-planner-fr' : 'ctm-planner';
  const save = () => { try { const o = {}; for (const el of f.elements) { if (!el.name || el.type === 'file' || el.name === 'website') continue; if (el.type === 'checkbox' || el.type === 'radio') { if (el.checked) (o[el.name] ||= []).push(el.value); } else if (el.value) o[el.name] = el.value; } sessionStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* storage unavailable */ } };
  const restore = (o) => { for (const el of f.elements) { if (!el.name || !(el.name in o) || el.type === 'file') continue; if (el.type === 'checkbox' || el.type === 'radio') el.checked = [].concat(o[el.name]).includes(el.value); else el.value = o[el.name]; } };
  const q = new URLSearchParams(window.__pv ? window.__pv.q : location.search);
  if (q.getAll('loc').length && !q.get('location')) q.set('location', q.getAll('loc').join(', '));
  const keys = ['program', 'solution', 'need', 'scope', 'service', 'industry', 'location', 'country', 'ref'].filter((k) => q.get(k));
  if (!keys.length) { try { const o = JSON.parse(sessionStorage.getItem(KEY) || 'null'); if (o) { restore(o); stat.innerHTML = t('Your saved draft has been restored.') + ` <button type="button" class="ln" data-clear>${t('Start again')}</button>`; } } catch (e) { /* storage unavailable */ } }
  f.addEventListener('click', (e) => { if (e.target.closest('[data-clear]')) { try { sessionStorage.removeItem(KEY); } catch (er) { /* */ } f.reset(); stat.textContent = ''; sync(); show(0); } });
  // Carry selections made elsewhere on the site into the planner
  const starts = [];
  for (const k of keys) {
    const v = q.get(k), pre = P.pre[`${k}:${v}`];
    if (k === 'country' || k === 'location') { const el = f.elements[k === 'country' ? 'country' : 'city']; if (el && !el.value) el.value = pre ? pre.title : v.replace(/-/g, ' '); }
    if (!pre) continue;
    starts.push(pre.title);
    (pre.needs || []).forEach((n) => { const c = f.querySelector(`input[name="need"][value="${n}"]`); if (c) c.checked = true; });
    if (pre.industry && f.elements.industry && !f.elements.industry.value) f.elements.industry.value = pre.industry;
    if (pre.how) { const c = f.querySelector(`input[name="commission"][value="${CSS.escape(pre.how)}"]`); if (c) c.checked = true; }
    if (pre.country && f.elements.country && !f.elements.country.value) f.elements.country.value = pre.country;
  }
  { const ab = (q.get('about') || '').trim().slice(0, 120); if (ab && !starts.includes(ab)) starts.push(ab); }
  if (starts.length) { $('input[name="ref"]', f).value = starts.join(' · '); stat.innerHTML = `${t('Starting from')} <b>${esc(starts.join(' · '))}</b>. ${t('Everything below can be changed.')}`; }
  sync(); show(0, false);
  // Downloads
  $('[data-download]', f).addEventListener('click', () => { const b = new Blob([$('textarea[name="summary"]', f).value || text()], { type: 'text/plain' }); const a = d.createElement('a'); a.href = URL.createObjectURL(b); a.download = FR ? 'mandat-de-projet.txt' : 'project-brief.txt'; d.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); });
  $('[data-save]', f).addEventListener('click', () => { save(); const m = $('.pl-sv', f); m.textContent = t('Draft kept for this browser tab.'); });
  // Submission: success is shown only when the form service accepts the request.
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const c = $$('[data-step]', f).find((s) => $$('[required]', s).some((el) => !el.value.trim()));
    if (c) { show(steps.indexOf(c)); validStep(c); return; }
    review();
    const btn = $('button[type=submit]', f), out = $('.pl-o', f); btn.disabled = true; out.className = 'pl-o'; out.textContent = t('Sending…');
    try {
      const r = await fetch(f.getAttribute('action'), { method: 'POST', body: new FormData(f) });
      if (!r.ok) throw new Error(String(r.status));
      try { sessionStorage.removeItem(KEY); } catch (er) { /* */ }
      { const u_ = f.getAttribute('action'); window.__go ? window.__go(u_) : (location.href = u_); }
    } catch (err) {
      btn.disabled = false; out.className = 'pl-o bad';
      if (window.__pv) { out.textContent = t('This is a preview copy: forms are connected only on the live site. Nothing was sent.'); return; }
      const body = encodeURIComponent(($('textarea[name="summary"]', f).value || text()).slice(0, 1800)), subj = encodeURIComponent(t('Project brief: ') + (f.elements.organization.value || t('new project')));
      out.innerHTML = FR ? `<b>Votre mandat n’a pas été envoyé.</b> Le service de demandes ne l’a pas accepté depuis cette page; rien n’a donc été soumis. Vous pouvez <a class="ln" href="mailto:${f.dataset.email}?subject=${subj}&amp;body=${body}">l’envoyer par courriel à ${f.dataset.email}</a> (le résumé est déjà rempli) ou <button type="button" class="ln" data-download2>télécharger le résumé</button> et le joindre.` : `<b>Your brief was not sent.</b> The enquiry service did not accept it from this page, so nothing has been submitted. You can <a class="ln" href="mailto:${f.dataset.email}?subject=${subj}&amp;body=${body}">email it to ${f.dataset.email}</a> (the summary is filled in for you) or <button type="button" class="ln" data-download2>download the summary</button> and attach it.`;
      const dl = $('[data-download2]', out); if (dl) dl.addEventListener('click', () => $('[data-download]', f).click());
    }
  });
}
}
