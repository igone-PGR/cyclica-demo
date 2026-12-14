/* CYCLICA · Modo recorrido: 8 pasos por la historia de Paula. Flechas ← → y Esc. */
(function () {
  const STEPS = [
    { hash: '#/bienvenida', sel: '[data-tour=welcome]', title: 'Esto es Cyclica.', text: 'La ciencia del ciclo aplicada al rendimiento deportivo femenino. Hoy seguimos a Paula, mediofondista de 1500 m.' },
    { hash: '#/inicio', sel: '[data-tour=ring]', title: 'Paula abre la app.', text: 'Está en el día 9 de su ciclo. De un vistazo ve su fase, su carga, su recuperación y su estado REDs.' },
    { hash: '#/registro', sel: '[data-tour=registro]', title: 'Menos de 30 segundos al día.', text: 'Fatiga, sueño, esfuerzo, energía, ánimo y síntomas. Con esto, sus datos empiezan a hablar.' },
    { hash: '#/calendario', sel: '[data-tour=cal]', title: 'Un único calendario.', text: 'Sus sesiones llegan desde TrainingPeaks e Intervals.icu y conviven con su ciclo y sus síntomas.' },
    { hash: '#/evolucion', sel: '[data-tour=pattern]', title: 'Un patrón propio, no una regla general.', text: 'En sus últimos 4 ciclos, su esfuerzo percibido sube 1,2 puntos los días 1 a 3. Es su dato, no una recomendación por fase.' },
    { hash: '#/nutricion', sel: '[data-tour=ea]', title: 'La energía disponible, sin calorías.', text: 'Paula no ve kcal. Ve que su disponibilidad energética está en «Vigilar», y su nutricionista ya está avisada.' },
    { hash: '#/reds', sel: '[data-tour=traffic]', title: 'El semáforo se pone en naranja.', text: 'Ciclos que se alargan, ferritina baja y energía disponible baja. Riesgo moderado-alto, inspirado en IOC REDs CAT2.' },
    { hash: '#/deportista/paula/notas', profile: 'entrenador', sel: '[data-tour=notes]', title: 'Y el equipo se coordina.', text: 'Su entrenadora ajusta la carga, su nutricionista el plan y la ginecóloga propone consulta. Cyclica no sustituye a nadie: les ayuda a decidir mejor.' },
  ];
  let i = -1, hole, card;

  function ensure() {
    if (hole) return;
    hole = document.createElement('div'); hole.className = 'tour-hole';
    card = document.createElement('div'); card.className = 'tour-card';
    document.body.append(hole, card);
    card.addEventListener('click', (e) => {
      const b = e.target.closest('[data-t]'); if (!b) return;
      if (b.dataset.t === 'next') go(i + 1); else if (b.dataset.t === 'prev') go(i - 1); else stop();
    });
  }
  function place() {
    const s = STEPS[i];
    const el = document.querySelector(s.sel);
    if (!el) return;
    el.scrollIntoView({ block: 'center', behavior: 'instant' });
    const r = el.getBoundingClientRect();
    const pad = 8;
    const top = Math.max(r.top - pad, 50), bottom = Math.min(r.bottom + pad, innerHeight - 8);
    Object.assign(hole.style, { left: r.left - pad + 'px', top: top + 'px', width: r.width + pad * 2 + 'px', height: bottom - top + 'px' });
    const cw = 340;
    let left = r.right + 28, ctop = Math.max(60, Math.min(top, innerHeight - 260));
    if (left + cw > innerWidth - 12) left = r.left - cw - 28;
    if (left < 12) { left = Math.max(12, Math.min(innerWidth - cw - 12, r.left)); ctop = Math.min(bottom + 16, innerHeight - 250); }
    Object.assign(card.style, { left: left + 'px', top: ctop + 'px' });
  }
  function go(n) {
    if (n < 0) return;
    if (n >= STEPS.length) return stop();
    ensure();
    i = n;
    const s = STEPS[i];
    card.innerHTML = `<div class="step">${String(i + 1).padStart(2, '0')} / ${String(STEPS.length).padStart(2, '0')}</div>
      <div class="serif">${s.title}</div><p>${s.text}</p>
      <div class="dots" style="margin-bottom:12px">${STEPS.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div><div class="ctrl"><span class="tiny muted">← → para avanzar</span>
      <div class="row" style="gap:6px"><button class="btn ghost sm" data-t="stop">Salir</button>${i ? '<button class="btn ghost sm" data-t="prev">Anterior</button>' : ''}<button class="btn sm" data-t="next">${i === STEPS.length - 1 ? 'Terminar' : 'Siguiente'}</button></div></div>`;
    if (s.profile) window.CycApp.state.profile = s.profile;
    const delay = s.hash === '#/bienvenida' ? 2300 : 350;
    if (location.hash !== s.hash) location.hash = s.hash; else window.CycApp.route();
    card.style.opacity = '0'; hole.style.opacity = '0';
    setTimeout(() => { place(); card.style.opacity = '1'; hole.style.opacity = '1'; }, delay);
  }
  function stop() { i = -1; hole?.remove(); card?.remove(); hole = card = null; }
  document.addEventListener('keydown', (e) => {
    if (i < 0) return;
    if (e.key === 'ArrowRight') go(i + 1);
    else if (e.key === 'ArrowLeft') go(i - 1);
    else if (e.key === 'Escape') stop();
  });
  addEventListener('resize', () => i >= 0 && place());
  window.CycTour = { start: () => go(0), stop };
})();
