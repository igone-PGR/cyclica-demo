/* CYCLICA · Demo navegable (sin backend). Enrutado por hash. */
(function () {
  const C = window.CYC;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const fmt = (n, d = 0) => Number(n).toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d });
  const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const MSHORT = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const DOW = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
  const DOWL = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

  /* ---------- Iconos: primero los de la marca, después lucide ---------- */
  const BRAND_MAP = {
    inicio: 'inicio', calendario: 'calendario', evolucion: 'evolucion', entreno: 'entreno', nutricion: 'nutricion', sueno: 'sueno',
    ciclo: 'ciclo', reds: 'REDs', profesional: 'profesional', salud: 'salud', energia: 'energia', 'salud-osea': 'salud-osea',
    animo: 'estado-emocional', bienestar: 'bienestar', analitica: 'analitica', privacidad: 'privacidad', gota: 'ciclo-02',
    'disp-energetica': 'disponibilidad-energetica', esfuerzo: 'esfuerzo', fatiga: 'fatiga', alertas: 'alertas',
    recuperacion: 'recuperacion', registro: 'registro', patrones: 'patrones', composicion: 'peso-composicion',
  };
  function ic(name, cls = '') {
    const b = window.BRAND_ICONS[BRAND_MAP[name]];
    if (b) return `<svg class="ic ${cls}" viewBox="${b.vb}" aria-hidden="true">${b.b}</svg>`;
    const l = window.ICONS[name] || window.ICONS.info;
    return `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${l}</svg>`;
  }

  /* ---------- Estado ---------- */
  const PROFILES = [
    { id: 'deportista', label: 'Deportista', home: '#/inicio' },
    { id: 'entrenador', label: 'Entrenador/a', home: '#/equipo' },
    { id: 'nutricionista', label: 'Nutricionista', home: '#/equipo' },
    { id: 'sanitario', label: 'Profesional sanitario', home: '#/equipo' },
    { id: 'club', label: 'Federaciones y/o servicios médicos', home: '#/federacion' },
  ];
  const PRO_USER = {
    entrenador: { name: 'Itziar Gómez', role: 'Entrenadora · mediofondo', initials: 'IG' },
    nutricionista: { name: 'Laura Benítez', role: 'Nutricionista deportiva', initials: 'LB' },
    sanitario: { name: 'Dra. Elena Prieto', role: 'Ginecóloga deportiva', initials: 'EP' },
    club: { name: 'Servicio médico federativo', role: 'Federación de Atletismo', initials: 'SM' },
  };
  const state = {
    profile: 'deportista',
    evo: { vars: ['load', 'rpe', 'hrv'], period: 28, cycleVar: 'rpeRel' },
    cal: { mode: 'mes', month: 11, year: 2026, sel: null },
    sort: 'risk',
    modal: null, newSession: null, newPlan: null, photo: null, logged: [],
    privacy: {
      Entrenamiento: [true, true, true], Ciclo: [true, true, true], Síntomas: [true, false, true],
      Recuperación: [true, true, true], Nutrición: [false, true, true], Analíticas: [false, false, true],
    },
  };

  /* ---------- Acceso por perfil (simulado en el frontend) ---------- */
  const ACCESS = {
    deportista: ['training', 'cycle', 'recovery', 'redsStatus', 'nutritionSummary', 'clinical', 'bone', 'individual'],
    entrenador: ['training', 'cycle', 'recovery', 'redsStatus', 'nutritionSummary', 'notes', 'individual'],
    nutricionista: ['training', 'cycle', 'recovery', 'redsStatus', 'nutritionSummary', 'kcal', 'planEdit', 'notes', 'individual'],
    sanitario: ['training', 'cycle', 'recovery', 'redsStatus', 'nutritionSummary', 'clinical', 'bone', 'notes', 'individual'],
    club: ['aggregate'],
  };
  const can = (area) => ACCESS[state.profile].includes(area);
  const lockBox = (inner, why = '') => `<div class="locked"><div class="inner">${inner}</div><div class="lockmsg">${ic('lock')}Sin acceso para este perfil${why ? `<small>${why}</small>` : ''}</div></div>`;

  /* ---------- Datos derivados ---------- */
  const P = C.paula;
  const today = C.paulaToday;
  const past = P.days.filter((d) => !d.future);
  const lastN = (n) => past.slice(-n);
  const weekLoad = (days) => days.reduce((a, d) => a + (d.training ? d.training.load : 0), 0);
  const avg = (arr) => arr.reduce((a, b) => a + b, 0) / (arr.length || 1);

  const OTHER_OPTS = {
    lucia: { seed: 11, currentDay: 21, currentLen: 28, cycleLens: [28, 27, 29, 28, 28], hrv: 78, rhr: 44, ffm: 46, carb: 56, eaBase: 46, eaDropWeeks: 0, eaDropPerWeek: 0 },
    ane: { seed: 23, currentDay: 4, currentLen: 29, cycleLens: [29, 30, 28, 29], hrv: 85, rhr: 46, ffm: 50, carb: 58, eaBase: 47, eaDropWeeks: 0, eaDropPerWeek: 0 },
    marta: { seed: 31, currentDay: 16, currentLen: 30, cycleLens: [30, 29, 31, 30], hrv: 66, rhr: 50, ffm: 49, carb: 50, eaBase: 41, eaDropWeeks: 3, eaDropPerWeek: 1.5 },
    irene: { seed: 41, currentDay: 38, currentLen: 44, cycleLens: [31, 36, 41], hrv: 70, rhr: 52, ffm: 41, carb: 48, eaBase: 37, eaDropWeeks: 5, eaDropPerWeek: 1.8 },
    carla: { seed: 53, currentDay: 112, currentLen: 130, cycleLens: [], hrv: 58, rhr: 55, ffm: 43, carb: 44, eaBase: 33, eaDropWeeks: 6, eaDropPerWeek: 1.2 },
  };
  const dataCache = { paula: P };
  function dataFor(id) {
    if (!dataCache[id]) dataCache[id] = C.build({ ...OTHER_OPTS[id], week: C.WEEK_MEDIOFONDO });
    return dataCache[id];
  }
  const athlete = (id) => C.ATHLETES.find((a) => a.id === id);

  function redsFor(a) {
    if (a.id === 'paula') return C.REDS;
    const base = JSON.parse(JSON.stringify(C.REDS));
    base.level = a.risk;
    const setAll = (s) => base.areas.forEach((ar) => ar.items.forEach((it) => (it.s = s)));
    if (a.risk === 'green') {
      setAll('ok');
      base.areas[0].items[0].v = 'Ciclos regulares (28 ± 1 días)';
      base.areas[1].items[0].v = 'Adecuada';
      base.signals = [{ date: '02 dic', text: 'Sin señales de alerta en los últimos 60 días', s: 'ok' }];
      base.history = base.history.map((h) => ({ ...h, l: 'green' }));
    } else if (a.risk === 'yellow') {
      setAll('ok');
      base.areas[1].items[0] = { k: 'Disponibilidad energética (media 14 días)', v: 'Vigilar · algo por debajo de su rango', s: 'warn', date: '16 dic' };
      base.signals = [{ date: '14 dic', text: 'Carga +11 % en 3 semanas con ingesta estable', s: 'warn' }];
      base.history = base.history.map((h, i) => ({ ...h, l: i > 3 ? 'yellow' : 'green' }));
    } else if (a.risk === 'red') {
      base.areas[0].items[0] = { k: 'Regularidad del ciclo', v: 'Amenorrea: 112 días sin regla', s: 'alert', date: '18 dic' };
      base.areas[0].items[1] = { k: 'Días desde la última regla', v: '112 días', s: 'alert', date: '18 dic' };
      base.areas[2].items[0] = { k: 'Densitometría (DXA)', v: 'Z-score −1,4 (lumbar)', s: 'alert', date: 'oct 2026' };
      base.signals = [
        { date: '18 dic', text: 'Más de 90 días sin menstruación', s: 'alert' },
        { date: '30 nov', text: 'Disponibilidad energética baja 11 de 14 días', s: 'alert' },
        { date: '15 oct', text: 'Densitometría por debajo de lo esperado', s: 'alert' },
      ];
      base.history = base.history.map((h, i) => ({ ...h, l: ['yellow', 'orange', 'orange', 'red', 'red', 'red'][i] }));
    } else {
      base.areas[0].items[0].v = 'Ciclos irregulares: 31 → 44 días';
      base.signals = base.signals.slice(0, 3);
    }
    return base;
  }

  /* ---------- Piezas comunes ---------- */
  const srcLabel = (t) => (t.source === 'Cyclica' ? `Creada en Cyclica${t.by ? ' por ' + t.by.split(' ')[0] : ''}` : `Desde ${t.source}`);
  const riskPill = (lvl, long) => { const r = C.RISK[lvl]; return `<span class="risk ${lvl}"><span class="dot"></span>${r.label} · ${long ? r.text : r.short}</span>`; };
  const phaseInk = (p) => `var(--phase-${p}-ink)`;
  const phaseFill = (p) => `var(--phase-${p}-fill)`;
  const avatar = (a, lg) => `<span class="avatar ${lg ? 'lg' : ''}" style="background:${avColor(a.id)}">${a.initials}</span>`;
  function avColor(id) { return { paula: '#7A1631', lucia: '#726F97', ane: '#56650F', marta: '#5B5884', irene: '#9A5A6E', carla: '#4A4350' }[id] || '#726F97'; }

  function cycleRing(day, len, size = 132, days) {
    const cx = size / 2, cy = size / 2, R = size / 2 - 10;
    let dots = '';
    for (let i = 1; i <= len; i++) {
      const a = -Math.PI / 2 + ((i - 1) / len) * Math.PI * 2;
      const x = cx + R * Math.cos(a), y = cy + R * Math.sin(a);
      const ph = phaseOfDay(i, len);
      const isToday = i === day;
      const past = i < day;
      const bleeding = i <= 5;
      let fill = phaseFill(ph);
      const r = isToday ? 6.5 : bleeding ? 3.6 : 2.8;
      const op = isToday ? 1 : past ? 1 : 0.6;
      dots += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="${fill}" opacity="${op}"/>`;
      if (isToday) dots += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="10" fill="none" stroke="var(--brand-lima)" stroke-width="2"/>`;
    }
    const ph = phaseOfDay(day, len);
    return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${dots}
      <text x="${cx}" y="${cy - 6}" text-anchor="middle" style="font-family:var(--font-mono);font-size:10px;fill:var(--ink-3)">DÍA</text>
      <text x="${cx}" y="${cy + 18}" text-anchor="middle" style="font-family:var(--font-title);font-weight:700;font-size:30px;fill:var(--ink)">${day}</text></svg>`;
  }
  function phaseLegend() { return ['menstrual', 'folicular', 'ovulatoria', 'lutea'].map((p) => `<span><i style="background:var(--phase-${p}-fill)"></i>${C.PHASES[p].label}</span>`).join(''); }
  function phaseOfDay(day, len) { const ov = len - 14; if (day <= 5) return 'menstrual'; if (day < ov - 1) return 'folicular'; if (day <= ov + 1) return 'ovulatoria'; return 'lutea'; }

  function sparkBars(vals, h = 34, color = 'var(--brand-violeta)') {
    const max = Math.max(...vals, 1), w = 100 / vals.length;
    return `<svg viewBox="0 0 100 ${h}" preserveAspectRatio="none" style="width:100%;height:${h}px">${vals.map((v, i) => `<rect x="${i * w + 1.5}" y="${h - (v / max) * h}" width="${w - 3}" height="${Math.max((v / max) * h, 1.5)}" rx="1.5" fill="${v ? color : 'var(--line-2)'}" opacity="${i === vals.length - 1 ? 1 : 0.55}"/>`).join('')}</svg>`;
  }

  /* =========================================================
     PANTALLAS DE LA DEPORTISTA
     ========================================================= */
  const SIDE_NOTES = {
    inicio: ['Una visión global', 'Entrenamiento, salud menstrual, recuperación y alertas en una sola pantalla. Nada de consejos genéricos: solo patrones de Paula.'],
    calendario: ['Un único calendario', 'Entrenamientos (importados o creados en Cyclica), pautas de alimentación, ciclo y síntomas, todo en el mismo sitio.'],
    registro: ['Menos de 30 segundos', 'Un registro diario rápido: sensaciones, fatiga, descanso, esfuerzo, síntomas y sangrado.'],
    evolucion: ['Cruzar variables', 'Carga, esfuerzo, recuperación y ciclo sobre la misma línea de tiempo, para descubrir patrones individuales.'],
    nutricion: ['Su pauta, en un solo sitio', 'La deportista sigue la pauta de su nutricionista y registra comidas con una foto. Nunca ve calorías: la estimación la revisa la profesional.'],
    reds: ['Prevención REDs', 'Semáforo inspirado en IOC REDs CAT2 (2023). Detectar señales a tiempo y coordinar al equipo.'],
    mas: ['Todo conectado', 'Nutrición, prevención, conexiones y control de la privacidad.'],
    conexiones: ['Sin duplicar', 'Cyclica se conecta con las herramientas que el equipo ya usa.'],
    privacidad: ['Ella decide', 'La deportista elige qué comparte con cada profesional.'],
  };

  function phoneShell(route, body) {
    const tabs = [
      ['inicio', 'Inicio', 'inicio'], ['calendario', 'Calendario', 'calendario'], ['registro', 'Registro', 'registro'],
      ['evolucion', 'Evolución', 'evolucion'], ['mas', 'Más', 'ellipsis'],
    ];
    const inMas = ['mas', 'nutricion', 'reds', 'conexiones', 'privacidad'].includes(route);
    const note = SIDE_NOTES[route] || SIDE_NOTES.inicio;
    return `<div class="phone-stage">
      <div class="side-note"><div class="eyebrow">Vista deportista</div><div class="serif-i" style="margin-top:10px">${note[0]}</div><p>${note[1]}</p></div>
      <div class="phone" id="phone">
        <div class="notch"></div>
        <div class="status"><span class="mono" style="font-weight:600">9:41</span><span class="row" style="gap:5px">${ic('activity')}</span></div>
        <div class="screen" id="screen">${body}</div>
        <nav class="tabbar">${tabs.map(([r, l, i]) => `<a href="#/${r}" class="${route === r || (r === 'mas' && inMas) ? 'on' : ''}">${ic(i)}<span>${l}</span></a>`).join('')}</nav>
      </div>
      <div class="side-note" style="visibility:hidden"></div>
    </div>`;
  }

  function scrDashboard() {
    const d = today;
    const last7 = lastN(7);
    const recent = lastN(4).flatMap((x) => x.symptoms);
    const uniqSym = [...new Set(recent)];
    const next = P.days.find((x) => x.future && x.training);
    return `
      <div class="row between" style="margin-top:6px">
        <img src="img/logos/logo-principal-cyclica.svg" alt="cyclica" style="height:28px">
        <span class="avatar" style="background:${avColor('paula')};width:32px;height:32px">PR</span>
      </div>
      <h1 class="screen-title" style="margin-top:18px">Hola, Paula</h1>
      <div class="screen-sub">Viernes, 18 de diciembre</div>
      ${newSessionNotice()}${newPlanNotice()}

      <div class="card" data-tour="ring">
        <div class="ring-wrap">
          ${cycleRing(d.cycleDay, d.cycleLen, 128)}
          <div>
            <div class="eyebrow">Fase actual</div>
            <div class="big" style="color:${phaseInk(d.phase)}">${C.PHASES[d.phase].label}</div>
            <div class="small muted" style="margin:4px 0 10px">Ciclo previsto: <span class="mono">${d.cycleLen} días</span></div>
            <div class="legend">${phaseLegend()}</div>
          </div>
        </div>
      </div>

      <div class="grid2" style="margin-top:12px">
        <a href="#/evolucion" class="card" style="text-decoration:none">
          <h3>${ic('entreno')}Entreno</h3>
          <div class="big" style="margin-top:8px"><span class="mono" style="font-weight:400">${weekLoad(last7)}</span></div>
          <div class="tiny muted">Carga 7 días · <span style="color:var(--risk-orange)">+6 %</span></div>
          <div style="margin-top:8px">${sparkBars(last7.map((x) => (x.training ? x.training.load : 0)))}</div>
        </a>
        <div class="card">
          <h3>${ic('recuperacion')}Recuperación</h3>
          <div class="kv"><span>${ic('sueno', 'muted')} Sueño</span><b>${fmt(d.sleepH, 1)} h</b></div>
          <div class="kv"><span>HRV</span><b>${d.hrv} ms</b></div>
          <div class="kv"><span>Fatiga</span><b>${d.fatigue}/10</b></div>
        </div>
      </div>

      <div class="grid2" style="margin-top:10px">
        <div class="card">
          <h3>${ic('gota')}Salud menstrual</h3>
          <div class="big" style="margin-top:8px">Día ${d.cycleDay}</div>
          <div class="tiny muted" style="margin-bottom:8px">Última regla: 10 dic</div>
          <div class="chips">${(uniqSym.length ? uniqSym : ['Sin síntomas']).slice(0, 2).map((s) => `<span class="pill ghost">${s}</span>`).join('')}</div>
        </div>
        <a href="#/nutricion" class="card" style="text-decoration:none">
          <h3>${ic('disp-energetica')}Energía disponible</h3>
          <div class="big" style="margin-top:8px;color:var(--brand-burdeos)">Vigilar</div>
          <div class="tiny muted">Por debajo de tu rango habitual los últimos días</div>
        </a>
      </div>

      <a href="#/reds" class="card" style="display:flex;align-items:center;gap:12px;margin-top:10px;text-decoration:none">
        <span style="color:var(--brand-burdeos)">${ic('reds')}</span>
        <div style="flex:1"><b>Prevención REDs</b><div style="margin-top:4px">${riskPill('orange', true)}</div></div>
        ${ic('chevron-right', 'muted')}
      </a>

      <div class="section-title"><h2>Patrón detectado</h2><a class="small muted" href="#/evolucion">Ver evolución</a></div>
      <div class="pattern">
        <div class="eyebrow">${ic('patrones')} En tus datos</div>
        <div class="serif">${C.PATTERNS[0].title}</div>
        <p>${C.PATTERNS[0].text}</p>
        <div class="arc"></div>
      </div>

      <div class="section-title"><h2>Próxima sesión</h2><span class="pill">${srcLabel(next.training)}</span></div>
      <div class="card row">
        <span style="color:var(--brand-burdeos)">${ic(next.training.icon)}</span>
        <div style="flex:1"><b>${next.training.title || next.training.type}</b><div class="tiny muted"><span style="text-transform:capitalize">${DOWL[next.d.getDay()]}</span> ${next.d.getDate()} · <span class="mono">${next.training.dur} min</span></div></div>
      </div>`;
  }

  /* ---------- Calendario ---------- */
  function scrCalendar() {
    const { mode, month, year } = state.cal;
    const byDate = Object.fromEntries(P.days.map((d) => [d.date, d]));
    let body = '';
    if (mode === 'mes') {
      const first = new Date(year, month, 1);
      const offset = (first.getDay() + 6) % 7;
      const start = C.addDays(first, -offset);
      let cells = DOW.map((x) => `<div class="dow">${x}</div>`).join('');
      for (let i = 0; i < 42; i++) {
        const dt = C.addDays(start, i);
        const key = C.iso(dt);
        const d = byDate[key];
        const out = dt.getMonth() !== month;
        if (i >= 35 && out) break;
        cells += dayCell(dt, d, out);
      }
      body = `<div class="cal-grid" data-tour="cal">${cells}</div>`;
    } else {
      const idx = P.days.findIndex((d) => d.date === C.iso(C.TODAY));
      const mondayIdx = idx - ((C.TODAY.getDay() + 6) % 7);
      const week = P.days.slice(mondayIdx, mondayIdx + 7);
      body = `<div class="week-list" data-tour="cal">${week.map((d) => `
        <button class="wd" data-day="${d.date}" style="width:100%;text-align:left;border:1px solid var(--line)">
          <span class="band" style="background:${phaseFill(d.phase)}"></span>
          <div><div class="eyebrow">${DOWL[d.d.getDay()].slice(0, 3)}</div><div class="big">${d.d.getDate()}</div></div>
          <div>
            <div class="row" style="gap:6px;flex-wrap:wrap"><span class="pill" style="color:${phaseInk(d.phase)}">${C.PHASES[d.phase].label} · día ${d.cycleDay}</span>${d.bleeding ? '<span class="pill burdeos">Sangrado</span>' : ''}${d.date === C.iso(C.TODAY) ? '<span class="pill lima">Hoy</span>' : ''}</div>
            ${d.training ? `<div class="row small" style="margin-top:6px;gap:6px;color:${d.future ? 'var(--brand-violeta)' : 'var(--ink)'}">${ic(d.training.icon)}<b>${d.training.type}</b><span class="mono">${d.training.dur}′</span><span class="tiny muted">· ${d.future ? 'Planificada · ' : ''}${d.training.source}</span></div>` : '<div class="small muted" style="margin-top:6px">Descanso</div>'}
            ${d.symptoms.length ? `<div class="tiny muted" style="margin-top:4px">${d.symptoms.join(' · ')}</div>` : ''}
          </div>
        </button>`).join('')}</div>`;
    }
    return `
      <h1 class="screen-title">Calendario</h1>
      <div class="screen-sub">Entrenamientos, ciclo y síntomas en una sola vista</div>
      <div class="cal-head">
        <div class="row" style="gap:4px">
          ${mode === 'mes' ? `<button class="btn ghost sm" data-act="cal-prev" style="padding:6px 9px">${ic('chevron-left')}</button><b style="min-width:110px;text-align:center;text-transform:capitalize">${MONTHS[month]} ${year}</b><button class="btn ghost sm" data-act="cal-next" style="padding:6px 9px">${ic('chevron-right')}</button>` : '<b>Esta semana</b>'}
        </div>
        <div class="period"><button data-act="cal-mode" data-v="mes" class="${mode === 'mes' ? 'on' : ''}">Mes</button><button data-act="cal-mode" data-v="semana" class="${mode === 'semana' ? 'on' : ''}">Semana</button></div>
      </div>
      ${body}
      <div class="card" style="margin-top:12px">
        <div class="eyebrow" style="margin-bottom:8px">Leyenda</div>
        <div class="legend">
          <span><i style="background:var(--phase-menstrual-fill)"></i>Menstrual</span>
          <span><i style="background:var(--phase-folicular-fill)"></i>Folicular</span>
          <span><i style="background:var(--phase-ovulatoria-fill)"></i>Ovulatoria</span>
          <span><i style="background:var(--phase-lutea-fill)"></i>Lútea</span>
          <span><i style="background:var(--brand-burdeos);border-radius:50%"></i>Sangrado</span>
          <span><i style="background:var(--brand-violeta);border-radius:50%;width:6px;height:6px"></i>Síntoma</span>
          <span style="color:var(--brand-burdeos)">${ic('entreno')} Sesión hecha</span>
          <span style="color:var(--brand-violeta)">${ic('entreno')} Planificada</span>
        </div>
      </div>
      <div class="small muted" style="margin:12px 2px">${ic('link')} Sesiones de TrainingPeaks, Intervals.icu o creadas por tu entrenadora en Cyclica</div>`;
  }
  function dayCell(dt, d, out) {
    if (!d) return `<div class="cal-day out"><span class="n">${dt.getDate()}</span></div>`;
    const isToday = d.date === C.iso(C.TODAY);
    const sel = state.cal.sel === d.date;
    const isNew = (d.training && d.training.isNew) || (C.PLANS[d.date] && C.PLANS[d.date].isNew);
    return `<button class="cal-day ${out ? 'out' : ''} ${isToday ? 'today' : ''} ${sel ? 'sel' : ''} ${isNew ? 'new' : ''}" data-day="${d.date}">${isNew || (C.PLANS[d.date] && C.PLANS[d.date].isNew) ? '<span class="new-dot"></span>' : ''}${C.PLANS[d.date] ? '<span class="plan-mark" title="Pauta de alimentación">' + ic('nutricion') + '</span>' : ''}
      <span class="n">${dt.getDate()}</span>
      ${d.training ? `<span class="tr ${d.future ? 'planned' : ''}">${ic(d.training.icon)}<span>${d.training.dur}′</span></span>` : '<span class="tr" style="height:22px"></span>'}
      <span class="dots">${d.bleeding ? Array.from({ length: Math.min(d.bleeding, 3) }, () => '<i class="blood"></i>').join('') : ''}${d.symptoms.map(() => '<i class="sym"></i>').join('')}</span>
      <span class="band" style="background:${phaseFill(d.phase)}"></span>
    </button>`;
  }
  function daySheet(date) {
    const d = P.days.find((x) => x.date === date);
    if (!d) return '';
    const t = d.training;
    return `<div class="sheet" id="sheet"><div class="grab"></div>
      <div class="row between"><div><div class="eyebrow">${DOWL[d.d.getDay()]}</div><h2 style="font-size:20px">${d.d.getDate()} de ${MONTHS[d.d.getMonth()]}</h2></div><button class="btn ghost sm" data-act="close-sheet">${ic('x')}</button></div>
      <div class="row" style="gap:6px;margin:10px 0 4px;flex-wrap:wrap"><span class="pill" style="color:${phaseInk(d.phase)}">${ic('ciclo')} ${C.PHASES[d.phase].label} · día ${d.cycleDay}</span>${d.bleeding ? `<span class="pill burdeos">Sangrado ${d.bleeding}/4</span>` : ''}</div>
      <div class="card" style="margin-top:10px">
        <h3>${ic('entreno')}Entrenamiento</h3>
        ${t ? `${t.isNew ? `<div class="pill lima" style="margin:8px 0 4px">${ic('bell')} Nueva · añadida por ${t.by}</div>` : ''}${t.title ? `<div style="font-weight:700;margin:6px 0 2px">${t.title}</div>` : ''}<div class="kv"><span>${t.type}</span><b>${t.dur} min</b></div>${t.rpeTarget ? `<div class="kv"><span>RPE objetivo</span><b>${t.rpeTarget}/10</b></div>` : `<div class="kv"><span>Carga</span><b>${t.load}</b></div><div class="kv"><span>RPE</span><b>${t.rpe ?? '—'}</b></div>`}${t.structure ? `<div class="structure">${t.structure}</div>` : ''}${t.note ? `<div class="coach-note">${ic('message-square')}<span><b>${t.by.split(' ')[0]}:</b> ${t.note}</span></div>` : ''}<div class="tiny muted" style="margin-top:6px">${t.planned ? 'Planificada' : 'Completada'} · ${srcLabel(t)}</div>` : '<div class="small muted" style="margin-top:6px">Día de descanso</div>'}
      </div>
      ${C.PLANS[d.date] ? `<div class="card"><h3>${ic('nutricion')}Pauta de alimentación</h3>${C.PLANS[d.date].isNew ? `<div class="pill lima" style="margin:8px 0 4px">${ic('bell')} Nueva · de ${C.PLANS[d.date].by}</div>` : ''}<div class="small" style="margin:6px 0 2px"><b>${C.PLANS[d.date].title}</b></div>${C.PLANS[d.date].meals.map((m) => `<div class="kv"><span>${m.t}</span><span class="small muted" style="text-align:right;max-width:60%">${m.items}</span></div>`).join('')}</div>` : ''}
      ${d.future ? '' : `<div class="card">
        <h3>${ic('recuperacion')}Recuperación y sensaciones</h3>
        <div class="kv"><span>Sueño</span><b>${fmt(d.sleepH, 1)} h · ${d.sleepQ}/10</b></div>
        <div class="kv"><span>HRV / FC reposo</span><b>${d.hrv} ms · ${d.rhr} ppm</b></div>
        <div class="kv"><span>Fatiga</span><b>${d.fatigue}/10</b></div>
        <div class="kv"><span>Ánimo</span><b>${d.mood}/10</b></div>
      </div>
      <div class="card"><h3>${ic('gota')}Síntomas</h3><div class="chips" style="margin-top:8px">${d.symptoms.length ? d.symptoms.map((s) => `<span class="pill ghost">${s}</span>`).join('') : '<span class="small muted">Sin síntomas registrados</span>'}</div></div>`}
    </div>`;
  }

  /* ---------- Registro diario ---------- */
  const REG = [
    ['general', 'Sensaciones generales', 'bienestar', 7], ['fatiga', 'Fatiga', 'fatiga', 6], ['sueno', 'Calidad del sueño', 'sueno', 7],
    ['recup', 'Recuperación percibida', 'recuperacion', 6], ['rpe', 'Esfuerzo de la sesión (RPE)', 'esfuerzo', 8], ['energia', 'Energía', 'energia', 6], ['animo', 'Ánimo', 'animo', 7],
  ];
  const SYMS = ['Dolor abdominal', 'Cefalea', 'Hinchazón', 'Sensibilidad mamaria', 'Irritabilidad', 'Otro'];
  function scrRegistro() {
    return `
      <h1 class="screen-title">Registro de hoy</h1>
      <div class="screen-sub">Viernes 18 · menos de 30 segundos</div>
      <div class="card" data-tour="registro">
        ${REG.map(([k, l, i, v]) => `<div class="field"><div class="lab"><span>${ic(i)}${l}</span><b id="v-${k}">${v}/10</b></div><input type="range" min="1" max="10" value="${v}" data-reg="${k}"></div>`).join('')}
        <div class="field"><div class="lab"><span>${ic('sueno')}Horas de sueño</span><b id="v-horas">7,5 h</b></div><input type="range" min="4" max="10" step="0.5" value="7.5" data-reg="horas"></div>
      </div>
      <div class="card">
        <div class="field"><div class="lab"><span>${ic('salud')}Síntomas</span></div><div class="chips">${SYMS.map((s) => `<button class="chip" data-chip>${s}</button>`).join('')}</div></div>
        <div class="field"><div class="lab"><span>${ic('gota')}Sangrado</span><b id="v-bleed">Nada</b></div>
          <div class="bleed">${[0, 1, 2, 3, 4].map((n) => `<button data-bleed="${n}" class="${n === 0 ? 'on' : ''}" title="${n}">${n === 0 ? '<span class="tiny muted">0</span>' : `<i style="width:${6 + n * 3}px;height:${6 + n * 3}px"></i>`}</button>`).join('')}</div></div>
        <div class="field"><div class="lab"><span>${ic('registro')}Notas</span></div><textarea rows="2" placeholder="¿Algo que quieras contar a tu equipo?"></textarea></div>
      </div>
      <button class="btn block" style="margin-top:14px" data-act="save-reg">${ic('check')}Guardar registro</button>
      <div class="tiny muted" style="text-align:center;margin-top:8px">${ic('privacidad')} Tú decides qué ve cada profesional · <a href="#/privacidad">Privacidad</a></div>`;
  }

  /* ---------- Evolución ---------- */
  const SERIES = {
    load: { label: 'Carga', unit: '', color: 'var(--brand-violeta)', get: (d) => (d.training ? d.training.load : 0), bars: true },
    rpe: { label: 'RPE', unit: '/10', color: 'var(--brand-burdeos)', get: (d) => (d.training ? d.training.rpe : null) },
    rpeRel: { label: 'Esfuerzo (RPE)', unit: '', color: 'var(--brand-burdeos)', get: (d) => (d.training && d.training.rpeRaw != null ? d.training.rpeRaw - d.training.int : null), overlayOnly: true },
    fatigue: { label: 'Fatiga', unit: '/10', color: '#9C8FB8', get: (d) => d.fatigue },
    hrv: { label: 'HRV', unit: ' ms', color: 'var(--brand-lima-oscuro)', get: (d) => d.hrv },
    sleep: { label: 'Sueño', unit: ' h', color: '#3D5A80', get: (d) => d.sleepH },
    symptoms: { label: 'Síntomas', unit: '', color: '#B26B7F', get: (d) => d.symptoms.length, bars: true },
    ea: { label: 'Disp. energética', unit: '', color: '#C79A2E', get: (d) => d.ea, hideValue: true },
  };

  function timeChart(days, vars, opts = {}) {
    const W = opts.w || 340, H = opts.h || 190, padL = 4, padR = 4, padT = 10, padB = 28;
    const n = days.length, iw = (W - padL - padR) / n;
    const x = (i) => padL + i * iw + iw / 2;
    // Bandas de fase
    let bands = '', i0 = 0;
    for (let i = 1; i <= n; i++) {
      if (i === n || days[i].phase !== days[i0].phase) {
        bands += `<rect x="${padL + i0 * iw + 0.5}" y="${H - padB + 3}" width="${Math.max((i - i0) * iw - 1, 1)}" height="6" rx="2" fill="var(--phase-${days[i0].phase}-fill)"/>`;
        i0 = i;
      }
    }
    let lines = '';
    vars.forEach((k, si) => {
      const s = SERIES[k];
      const vals = days.map(s.get);
      const nums = vals.filter((v) => v != null);
      let min = Math.min(...nums), max = Math.max(...nums);
      if (s.bars) min = 0;
      if (max === min) max = min + 1;
      const y = (v) => padT + (H - padT - padB) * (1 - (v - min) / (max - min)) * 0.92 + (H - padT - padB) * 0.04;
      if (s.bars) {
        lines += vals.map((v, i) => (v ? `<rect x="${x(i) - iw * 0.32}" y="${y(v)}" width="${iw * 0.64}" height="${H - padB - y(v)}" fill="${s.color}" opacity=".45" rx="1"/>` : '')).join('');
      } else {
        // media móvil suave para leer tendencias
        const pts = [];
        vals.forEach((v, i) => { if (v != null) pts.push([x(i), y(v)]); });
        const k = n > 40 ? 3 : 1; const sm = pts.map((p, i) => { const w = pts.slice(Math.max(0, i - k), i + k + 1); return [p[0], avg(w.map((q) => q[1]))]; });
        lines += `<path d="${sm.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('')}" fill="none" stroke="${s.color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
      }
    });
    // Eje de fechas
    let ticks = '';
    const step = Math.ceil(n / 5);
    for (let i = 0; i < n; i += step) ticks += `<text x="${x(i)}" y="${H - 4}" text-anchor="middle">${days[i].d.getDate()} ${MSHORT[days[i].d.getMonth()]}</text>`;
    const id = 'ch' + Math.random().toString(36).slice(2, 7);
    setTimeout(() => bindChartHover(id, days, vars, { padL, iw, H, padT, padB, W }), 0);
    return `<svg class="chart" id="${id}" viewBox="0 0 ${W} ${H}"><line x1="${padL}" x2="${W - padR}" y1="${H - padB}" y2="${H - padB}" stroke="var(--line-2)"/>${bands}${lines}${ticks}<line class="hover-line" x1="0" x2="0" y1="${padT}" y2="${H - padB}" stroke="var(--ink)" stroke-width="1" opacity="0"/><rect x="0" y="0" width="${W}" height="${H}" fill="transparent" class="hit"/></svg>`;
  }
  function bindChartHover(id, days, vars, g) {
    const svg = document.getElementById(id);
    if (!svg) return;
    const tip = $('#tooltip'), line = svg.querySelector('.hover-line');
    svg.addEventListener('mousemove', (e) => {
      const r = svg.getBoundingClientRect();
      const vx = ((e.clientX - r.left) / r.width) * g.W;
      const i = Math.max(0, Math.min(days.length - 1, Math.floor((vx - g.padL) / g.iw)));
      const d = days[i];
      const lx = g.padL + i * g.iw + g.iw / 2;
      line.setAttribute('x1', lx); line.setAttribute('x2', lx); line.setAttribute('opacity', '.4');
      tip.style.display = 'block';
      tip.style.left = Math.min(e.clientX + 14, window.innerWidth - 180) + 'px';
      tip.style.top = e.clientY - 10 + 'px';
      tip.innerHTML = `<b>${d.d.getDate()} ${MSHORT[d.d.getMonth()]}</b> · ${C.PHASES[d.phase].label} día ${d.cycleDay}<br>${vars.map((k) => { const s = SERIES[k]; const v = s.get(d); return `<span style="color:${s.color.startsWith('var') ? '#fff' : s.color}">●</span> ${s.label}: <span class="mono">${v == null ? '—' : s.hideValue ? (v < 30 ? 'Baja' : v < 40 ? 'Vigilar' : 'Adecuada') : fmt(v, k === 'sleep' ? 1 : 0) + s.unit}</span>`; }).join('<br>')}`;
    });
    svg.addEventListener('mouseleave', () => { tip.style.display = 'none'; line.setAttribute('opacity', '0'); });
  }

  const smoothPts = (pts) => pts.map((p, i) => { const w = pts.slice(Math.max(0, i - 2), i + 3); return [p[0], avg(w.map((q) => q[1]))]; });
  function cycleOverlay(varKey, opts = {}) {
    const W = opts.w || 340, H = opts.h || 170, padL = 22, padR = 6, padT = 8, padB = 28;
    const s = SERIES[varKey];
    const cycles = P.cycles.filter((c) => !c.current).slice(-4);
    const maxLen = 34;
    const x = (cd) => padL + ((cd - 1) / (maxLen - 1)) * (W - padL - padR);
    const all = [];
    const perCycle = cycles.map((c) => {
      const ds = P.days.filter((d) => d.date >= c.start).slice(0, c.len);
      const pts = ds.map((d) => [d.cycleDay, s.get(d)]).filter((p) => p[1] != null);
      all.push(...smoothPts(pts).map((p) => p[1]));
      return { c, pts };
    });
    let min = Math.min(...all), max = Math.max(...all);
    if (max === min) max++;
    const y = (v) => padT + (H - padT - padB) * (1 - (v - min) / (max - min));
    const smooth = (pts) => pts.map((p, i) => { const w = pts.slice(Math.max(0, i - 2), i + 3); return [p[0], avg(w.map((q) => q[1]))]; });
    const opac = [0.25, 0.4, 0.6, 1];
    let paths = perCycle.map((pc, i) => `<path d="${smooth(pc.pts).map((p, j) => (j ? 'L' : 'M') + x(p[0]).toFixed(1) + ',' + y(p[1]).toFixed(1)).join('')}" fill="none" stroke="${i === 3 ? 'var(--brand-burdeos)' : 'var(--brand-violeta)'}" stroke-width="${i === 3 ? 2.2 : 1.5}" opacity="${opac[i]}"/>`).join('');
    const bleed = `<line x1="${padL}" x2="${W - padR}" y1="${H - padB}" y2="${H - padB}" stroke="var(--line-2)"/><rect x="${x(1)}" y="${H - padB + 3}" width="${x(5) - x(1)}" height="5" rx="2" fill="var(--phase-menstrual-fill)"/>`;
    const early = `<rect x="${x(1) - 2}" y="${padT}" width="${x(3) - x(1) + 4}" height="${H - padT - padB}" fill="none" stroke="var(--brand-burdeos)" stroke-dasharray="3 3" rx="4"/>`;
    let ticks = [1, 5, 10, 15, 20, 25, 30].map((cd) => `<text x="${x(cd)}" y="${H - 6}" text-anchor="middle">${cd}</text>`).map((t) => t.replace(`y="${H - 6}"`, `y="${H - 4}"`)).join('');
    ticks += varKey === 'rpeRel' ? `<text x="2" y="${padT + 8}">+</text><text x="2" y="${H - padB}">−</text>` : `<text x="2" y="${padT + 8}">${fmt(max, 0)}</text><text x="2" y="${H - padB}">${fmt(min, 0)}</text>`;
    return `<svg class="chart" viewBox="0 0 ${W} ${H}">${bleed}${varKey === 'rpeRel' ? early : ''}${paths}${ticks}</svg>
      <div class="legend" style="margin-top:6px">${perCycle.map((pc, i) => `<span><i style="background:${i === 3 ? 'var(--brand-burdeos)' : 'var(--brand-violeta)'};opacity:${opac[i]}"></i>Ciclo ${new Date(pc.c.start).getDate()} ${MSHORT[new Date(pc.c.start).getMonth()]} · ${pc.c.len} d</span>`).join('')}</div>`;
  }

  function evolutionBlock(wide) {
    const { vars, period, cycleVar } = state.evo;
    const days = past.slice(-period);
    const w = wide ? 760 : 340;
    return `
      <div class="card" data-tour="evo">
        <div class="row between" style="margin-bottom:10px;flex-wrap:wrap;gap:8px">
          <h3>${ic('evolucion')}Variables cruzadas</h3>
          <div class="period">${[[28, '4 sem'], [90, '3 meses'], [180, '6 meses']].map(([v, l]) => `<button data-act="evo-period" data-v="${v}" class="${period === v ? 'on' : ''}">${l}</button>`).join('')}</div>
        </div>
        <div class="var-chips">${Object.entries(SERIES).filter(([, s]) => !s.overlayOnly).map(([k, s]) => `<button class="var-chip ${vars.includes(k) ? 'on' : ''}" data-act="evo-var" data-v="${k}"><i style="background:${s.color}"></i>${s.label}</button>`).join('')}</div>
        ${timeChart(days, vars, { w, h: wide ? 230 : 190 })}
        <div class="legend" style="margin-top:8px"><span class="muted">Franja inferior · fase:</span>${phaseLegend()}</div>
        <div class="tiny muted" style="margin-top:6px">Elige hasta 3 variables. Cada serie usa su propia escala${period > 28 ? ' y se muestra como media semanal' : ''}. ${period === 180 ? 'Datos disponibles desde agosto.' : ''}</div>
      </div>
      <div class="card">
        <div class="row between" style="margin-bottom:10px;flex-wrap:wrap;gap:8px">
          <h3>${ic('ciclo')}Ciclo a ciclo</h3>
          <div class="period">${['rpeRel', 'hrv', 'fatigue', 'sleep'].map((k) => `<button data-act="cycle-var" data-v="${k}" class="${cycleVar === k ? 'on' : ''}">${SERIES[k].label}</button>`).join('')}</div>
        </div>
        ${cycleOverlay(cycleVar, { w, h: wide ? 200 : 170 })}
        <div class="tiny muted" style="margin-top:6px">Eje horizontal: día del ciclo. Se superponen tus últimos 4 ciclos.${cycleVar === 'rpeRel' ? ' El esfuerzo se compara con lo habitual en cada tipo de sesión.' : ''}</div>
      </div>`;
  }
  function patternsBlock() {
    return `<div data-tour="pattern">${C.PATTERNS.map((p) => `<div class="pattern-light" style="margin-bottom:8px"><h4>${ic('patrones')}${p.title}</h4><p>${p.text}</p><div class="tiny muted" style="margin-top:6px">Basado en ${p.conf} de tus datos</div></div>`).join('')}</div>`;
  }
  function scrEvolucion() {
    return `<h1 class="screen-title">Evolución</h1><div class="screen-sub">Cruza variables y descubre tus patrones</div>
      ${evolutionBlock(false)}
      <div class="section-title"><h2>Patrones detectados</h2><span class="pill">${ic('patrones')} 3</span></div>
      ${patternsBlock()}
      <div class="tiny muted" style="margin:10px 2px">Son observaciones sobre tus datos, no recomendaciones generales por fase.</div>`;
  }

  /* ---------- Nutrición ---------- */
  function mealArt(seed) {
    const pal = { m1: ['#E9DCC3', '#C9A46A', '#F4EDE0', '#7A1631'], m2: ['#EFE3E7', '#8C5A4B', '#D98C9A', '#F7F1F3'], m3: ['#EDEAE0', '#F5F1E6', '#B9C77A', '#D7A35C'], m4: ['#EFE8DA', '#B78B57', '#E2D6B5', '#7E8C3A'], m5: ['#EDE6DA', '#C49A5C', '#7E9A3A', '#F2C230'] }[seed];
    return `<svg viewBox="0 0 64 64"><rect width="64" height="64" fill="${pal[0]}"/><circle cx="32" cy="34" r="22" fill="#fff" opacity=".9"/><circle cx="32" cy="34" r="16" fill="${pal[2]}"/><circle cx="26" cy="30" r="6" fill="${pal[1]}"/><circle cx="38" cy="38" r="5" fill="${pal[3]}"/><circle cx="36" cy="27" r="3" fill="${pal[1]}" opacity=".7"/></svg>`;
  }
  function macroRows(m, plan) {
    return [['Hidratos', m.c, plan.c, 'var(--brand-violeta)'], ['Proteína', m.p, plan.p, 'var(--brand-burdeos)'], ['Grasas', m.f, plan.f, 'var(--brand-lila)']]
      .map(([l, v, t, c]) => `<div class="macro-row"><span>${l}</span><div class="track"><div class="fill" style="width:${v}%;background:${c}"></div><div class="target" style="left:${t}%"></div></div><span class="mono" style="text-align:right">${v}% <span class="muted">/ ${t}%</span></span></div>`).join('');
  }
  function scrNutricion() {
    const m = { p: 23, c: 49, f: 28 };
    return `<a href="#/mas" class="backlink">${ic('chevron-left')}Más</a>
      <h1 class="screen-title">Nutrición</h1><div class="screen-sub">Hoy · sesión de series por la mañana</div>${newPlanNotice(true)}
      <div class="card" data-tour="ea">
        <h3>${ic('disp-energetica')}Disponibilidad energética</h3>
        <div class="ea-scale"><div>Adecuada</div><div class="on">Vigilar</div><div>Baja</div></div>
        <p class="small" style="margin:12px 0 0">Los días de series estás comiendo menos hidratos de los que marca tu plan. Tu nutricionista ya lo sabe.</p>
        <div class="formula">DE = (energía ingerida − energía del ejercicio) / masa libre de grasa</div>
      </div>
      <div class="card">
        <div class="card-head"><h3>${ic('nutricion')}Reparto de hoy</h3><span class="tiny muted">vs. plan</span></div>
        ${macroRows(m, C.PLAN)}
        <div class="tiny muted" style="margin-top:8px">La línea negra marca el objetivo de tu plan.</div>
      </div>
      ${state.newPlan ? mealPlanCard(false, C.PLANS[state.newPlan], 'Pauta del ' + dayName(state.newPlan)) : ''}${state.newPlan ? '<div style="height:12px"></div>' : ''}
      ${mealPlanCard(false)}
      <div class="section-title"><h2>Comidas registradas</h2><button class="btn sm" data-act="photo" data-tour="photo">${ic('camera')}Registrar con foto</button></div>
      <div class="card">${[...state.logged, ...C.REVIEW.filter((r) => r.who === 'paula').slice().reverse()].map((ml) => `<div class="meal"><div class="ph">${mealArt(ml.img)}</div><div><div class="row between"><b>${ml.t}</b><span class="mono tiny muted">${ml.time.replace('hoy · ', '')}</span></div><div class="small muted">${ml.name}</div><div class="macro-bar" style="margin-top:6px"><span style="width:${ml.c}%;background:var(--brand-violeta)"></span><span style="width:${ml.p}%;background:var(--brand-burdeos)"></span><span style="width:${ml.f}%;background:var(--brand-lila)"></span></div><div style="margin-top:6px">${ml.status === 'pending' ? '<span class="pill ghost">Pendiente de revisión</span>' : `<span class="pill" style="color:var(--risk-green)">${ic('check')} Revisada por Laura</span>`}</div></div></div>`).join('')}</div>
      <div class="pill ghost" style="margin-top:12px">${ic('nutricion')} Pautas creadas por tu nutricionista en Cyclica</div>`;
  }


  /* =========================================================
     RECORRIDO 1 · La entrenadora crea una sesión en Cyclica
     ========================================================= */
  const SESSION_TYPES = [
    ['Series en pista', 'esfuerzo', 8], ['Rodaje suave', 'entreno', 4], ['Tempo', 'activity', 7],
    ['Cuestas', 'activity', 8], ['Fuerza en gimnasio', 'dumbbell', 6], ['Tirada larga', 'footprints', 5],
  ];
  const draft = { date: '2026-12-22', type: 'Series en pista', title: '6 × 400 m a ritmo de 1500', dur: 70, rpe: 8,
    structure: '20′ de calentamiento + técnica de carrera\n6 × 400 m a ritmo de 1500 (rec. 1′30″)\n15′ de vuelta a la calma', note: 'Desayuna con hidratos: es día de series.' };

  function newSessionNotice() {
    if (!state.newSession) return '';
    const d = P.days.find((x) => x.date === state.newSession);
    return `<button class="notice" data-act="open-day" data-v="${d.date}">
      <span class="notice-ic">${ic('bell')}</span>
      <span style="flex:1;text-align:left"><b>Itziar ha añadido una sesión</b><span class="tiny" style="display:block;opacity:.8"><span style="text-transform:capitalize">${DOWL[d.d.getDay()]}</span> ${d.d.getDate()} · ${d.training.title}</span></span>
      ${ic('chevron-right')}</button>`;
  }

  function coachCalendar(a, data) {
    const isCoach = state.profile === 'entrenador' && a.id === 'paula';
    const first = new Date(2026, 11, 1);
    const start = C.addDays(first, -((first.getDay() + 6) % 7));
    const by = Object.fromEntries(data.days.map((d) => [d.date, d]));
    let h = DOW.map((x) => `<div class="dow">${x}</div>`).join('');
    for (let i = 0; i < 35; i++) {
      const dt = C.addDays(start, i);
      const d = by[C.iso(dt)];
      let cell = dayCell(dt, d, dt.getMonth() !== 11).replace(/ data-day="[^"]*"/, '');
      if (isCoach && d && d.future) cell = cell.replace('<button class="cal-day', `<button data-act="new-session" data-v="${d.date}" title="Añadir sesión" class="cal-day can-add`);
      else cell = cell.replace('<button', '<div').replace(/<\/button>$/, '</div>');
      h += cell;
    }
    const week = data.days.filter((d) => d.date >= '2026-12-21' && d.date <= '2026-12-27');
    return `<div class="pro-grid">
      <div class="card span-8" data-tour="coachcal">
        <div class="card-head"><h3>${ic('calendario')}Diciembre de 2026</h3>${isCoach ? `<button class="btn sm" data-act="new-session" data-v="${draft.date}">${ic('plus')}Nueva sesión</button>` : ''}</div>
        <div class="cal-grid">${h}</div>
        <div class="legend" style="margin-top:12px">${phaseLegend()}<span><i style="background:var(--brand-lima);border-radius:50%"></i>Sesión nueva</span></div>
      </div>
      <div class="card span-4">
        <h3>${ic('registro')}Semana que viene</h3>
        ${week.map((d) => `<div class="wk-row"><span class="wk-day"><span style="text-transform:capitalize">${DOWL[d.d.getDay()].slice(0, 3)}</span> ${d.d.getDate()}</span><span class="wk-ph" style="background:${phaseFill(d.phase)}" title="${C.PHASES[d.phase].label}"></span><span style="flex:1">${d.training ? `<b>${d.training.title || d.training.type}</b><span class="tiny muted" style="display:block">${d.training.dur}′ · ${srcLabel(d.training)}</span>` : '<span class="muted">Descanso</span>'}</span></div>`).join('')}
        <div class="tiny muted" style="margin-top:10px">Cada entrenadora elige: importar de TrainingPeaks o Intervals.icu, o planificar directamente en Cyclica.</div>
      </div>
    </div>`;
  }

  function sessionModal() {
    const d = P.days.find((x) => x.date === draft.date);
    const early = d.cycleDay <= 3;
    const dates = P.days.filter((x) => x.future).slice(0, 14);
    return `<div class="modal-back" data-act="close-modal"></div>
    <div class="modal" role="dialog" aria-label="Nueva sesión">
      <div class="row between"><div><div class="eyebrow">Planificación · Paula Ruiz</div><h2 style="font-size:22px;margin-top:4px">Nueva sesión</h2></div><button class="btn ghost sm" data-act="close-modal">${ic('x')}</button></div>
      <div class="modal-grid">
        <div>
          <label class="flabel">Fecha</label>
          <div class="date-strip">${dates.map((x) => `<button class="date-chip ${x.date === draft.date ? 'on' : ''}" data-act="draft-date" data-v="${x.date}"><span>${DOWL[x.d.getDay()].slice(0, 2)}</span><b>${x.d.getDate()}</b><i style="background:${phaseFill(x.phase)}"></i></button>`).join('')}</div>
          <label class="flabel">Tipo de sesión</label>
          <div class="chips">${SESSION_TYPES.map(([t]) => `<button class="chip ${draft.type === t ? 'on' : ''}" data-act="draft-type" data-v="${t}">${t}</button>`).join('')}</div>
          <label class="flabel">Título</label><input class="finput" data-draft="title" value="${draft.title}">
          <div class="row" style="gap:12px">
            <div style="flex:1"><label class="flabel">Duración (min)</label><input class="finput" type="number" data-draft="dur" value="${draft.dur}"></div>
            <div style="flex:1"><label class="flabel">RPE objetivo <b class="mono" id="rpe-v">${draft.rpe}/10</b></label><input type="range" min="1" max="10" value="${draft.rpe}" data-draft="rpe" style="margin-top:12px"></div>
          </div>
          <label class="flabel">Estructura</label><textarea rows="3" data-draft="structure">${draft.structure}</textarea>
          <label class="flabel">Nota para Paula</label><input class="finput" data-draft="note" value="${draft.note}">
        </div>
        <aside class="ctx">
          <div class="eyebrow">Contexto de Paula ese día</div>
          <div class="ctx-row"><span class="wk-ph" style="background:${phaseFill(d.phase)}"></span><span><b>Día ${d.cycleDay} · fase ${C.PHASES[d.phase].label.toLowerCase()}</b><span class="tiny muted" style="display:block">Según su ciclo previsto</span></span></div>
          <div class="ctx-row">${ic('patrones')}<span>${early ? '<b>Ojo:</b> en sus últimos 4 ciclos, su RPE sube unos 1,2 puntos los días 1 a 3.' : 'Sin patrones de esfuerzo destacados en sus datos para esos días.'}</span></div>
          <div class="ctx-row">${ic('reds')}<span>Estado REDs ${riskPill('orange')}<span class="tiny muted" style="display:block;margin-top:4px">Laura está ajustando su pauta: coordina la carga con ella.</span></span></div>
          <div class="ctx-row">${ic('entreno')}<span>${d.training ? `Sustituye a <b>${d.training.type}</b> · ${srcLabel(d.training)}` : 'Día libre en su planificación'}</span></div>
          <div class="tiny muted" style="margin-top:8px">Cyclica da contexto, pero la decisión es siempre de la entrenadora.</div>
        </aside>
      </div>
      <div class="row" style="justify-content:flex-end;gap:8px;margin-top:16px"><button class="btn ghost" data-act="close-modal">Cancelar</button><button class="btn" data-act="save-session">${ic('send')}Guardar y enviar a Paula</button></div>
    </div>`;
  }

  /* =========================================================
     RECORRIDO 2 · Pauta de la nutricionista y foto de comida
     ========================================================= */
  function mealPlanCard(pro, plan, heading) {
    const P2 = plan || C.MEAL_PLAN;
    const showK = pro && can('kcal');
    return `<div class="card ${P2.isNew ? 'plan-new' : ''}" ${pro ? '' : 'data-tour="pauta"'}>
      <div class="card-head"><h3>${ic('nutricion')}${heading || (pro ? 'Pauta de alimentación' : 'Tu pauta de hoy')}</h3><span class="pill">${P2.title}</span></div>
      ${P2.meals.map((m) => `<div class="plan-row ${m.done && !pro ? 'done' : ''}">
        <span class="mono tiny muted" style="width:42px">${m.time}</span>
        <span style="flex:1"><b class="small">${m.t}</b><span class="small muted" style="display:block">${m.items}</span></span>
        ${showK ? `<span class="mono small">${m.kcal} kcal</span>` : pro ? '' : `<span class="check">${m.done ? ic('check') : ''}</span>`}
      </div>`).join('')}
      ${P2.note ? `<div class="coach-note">${ic('message-square')}<span><b>${P2.by.split(' ')[0]}:</b> ${P2.note}</span></div>` : ''}
      <div class="row between" style="margin-top:10px"><span class="tiny muted">Creada en Cyclica por ${P2.by} · ${P2.updated}${showK ? ` · total <b class="mono">${fmt(P2.kcal)} kcal</b>` : ''}</span>${pro && can('planEdit') ? `<button class="btn ghost sm" data-act="new-plan">${ic('pencil')}Editar pauta</button>` : ''}</div>
    </div>`;
  }
  function reviewCard(r, showWho) {
    const a = athlete(r.who);
    const st = r.status === 'ok' ? `<span class="pill" style="color:var(--risk-green)">${ic('check')} Validada</span>` : r.status === 'adj' ? `<span class="pill burdeos">Ajustada · ${r.kcal} kcal</span>` : `<div class="row" style="gap:6px"><button class="btn sm" data-act="review-ok" data-v="${r.id}">${ic('check')}Validar</button><button class="btn ghost sm" data-act="review-adj" data-v="${r.id}">${ic('pencil')}Ajustar</button></div>`;
    return `<div class="review ${r.fresh ? 'fresh' : ''}">
      <div class="ph">${mealArt(r.img)}</div>
      <div style="flex:1">
        <div class="row between"><b class="small">${showWho ? a.name.split(' ')[0] + ' · ' : ''}${r.t}</b><span class="mono tiny muted">${r.time}</span></div>
        <div class="small">${r.name}</div>
        <div class="tiny muted" style="margin:2px 0 6px">${r.items.join(' · ')}</div>
        <div class="est">${ic('sparkles')}<span>Estimación orientativa: <b class="mono">${r.kcal} kcal</b> <span class="muted">(${r.range}) · confianza ${r.conf}</span></span></div>
        <div class="macro-bar" style="margin:8px 0"><span style="width:${r.c}%;background:var(--brand-violeta)"></span><span style="width:${r.p}%;background:var(--brand-burdeos)"></span><span style="width:${r.f}%;background:var(--brand-lila)"></span></div>
        ${st}
      </div></div>`;
  }
  function reviewList(id, staticOnly, grid) {
    const list = C.REVIEW.filter((r) => !id || r.who === id);
    const pend = list.filter((r) => r.status === 'pending').length;
    return `<div class="card" data-tour="review"><div class="card-head"><h3>${ic('camera')}Comidas por revisar</h3><span class="pill ${pend ? 'burdeos' : ''}">${pend} ${pend === 1 ? 'pendiente' : 'pendientes'}</span></div>
      <div class="${grid ? 'review-grid' : ''}">${list.map((r) => reviewCard(r, !id)).join('')}</div>
      <div class="tiny muted" style="margin-top:8px">La estimación por foto es orientativa. La nutricionista la valida o la ajusta; la deportista solo ve el reparto, nunca las calorías.</div></div>`;
  }
  function scrEquipoNutri() {
    const T = C.NUTRI_TEAM;
    const pend = C.REVIEW.filter((r) => r.status === 'pending').length;
    const eaCount = (v) => Object.values(T).filter((x) => x.ea === v).length;
    const adh = Math.round(avg(Object.values(T).map((x) => x.adherence)));
    const eaColor = { Adecuada: 'var(--risk-green)', Vigilar: 'var(--risk-orange)', Baja: 'var(--risk-red)' };
    return `<div class="eyebrow">Panel de nutrición · ${PRO_USER.nutricionista.name}</div>
      <div class="row between"><h1 style="margin-top:6px">Nutrición del grupo</h1><button class="btn" data-act="new-plan">${ic('plus')}Nueva pauta</button></div><div class="sub">6 deportistas · pautas, disponibilidad energética y comidas por revisar</div>
      <div class="summary-row">
        <div class="sum-card"><span style="color:var(--brand-burdeos)">${ic('camera')}</span><div><div class="n">${pend}</div><div class="small">Comidas por revisar</div></div></div>
        <div class="sum-card"><div class="light" style="background:var(--risk-red)"></div><div><div class="n">${eaCount('Baja')}</div><div class="small">Disponibilidad <b>baja</b></div></div></div>
        <div class="sum-card"><div class="light" style="background:var(--risk-orange)"></div><div><div class="n">${eaCount('Vigilar')}</div><div class="small">Disponibilidad a <b>vigilar</b></div></div></div>
        <div class="sum-card"><span style="color:var(--brand-violeta)">${ic('registro')}</span><div><div class="n">${adh} %</div><div class="small">Adherencia media a la pauta</div></div></div>
      </div>
      <div class="pro-grid">
        <div class="span-12"><table class="team">
          <thead><tr><th>Deportista</th><th>Pauta vigente</th><th>Adherencia</th><th>Ingesta / objetivo</th><th>Disp. energética</th><th>REDs</th></tr></thead>
          <tbody>${C.ATHLETES.map((a) => { const n = T[a.id]; const pct = Math.round((n.kcalIn / n.kcalTarget) * 100); return `<tr data-go="#/deportista/${a.id}/nutricion">
            <td><div class="row">${avatar(a)}<div><b>${a.name}</b><div class="tiny muted">${a.sport}</div></div></div></td>
            <td class="small">${n.plan}</td>
            <td><div class="mini-track"><span style="width:${n.adherence}%"></span></div><span class="mono tiny">${n.adherence} %</span></td>
            <td><span class="mono small">${fmt(n.kcalIn)} / ${fmt(n.kcalTarget)}</span><div class="tiny ${pct < 85 ? 'trend-down' : 'muted'}">${pct} % del objetivo</div></td>
            <td><span class="row small" style="gap:6px"><span class="status-dot" style="background:${eaColor[n.ea]}"></span><b>${n.ea}</b></span><span class="mono tiny muted">${n.eaVal} kcal/kg MLG</span></td>
            <td>${riskPill(a.risk)}</td></tr>`; }).join('')}</tbody></table>
          <div class="tiny muted" style="margin-top:10px">Pulsa una deportista para ver o crear su pauta. Las pautas se crean en Cyclica; INDYA se puede vincular de forma opcional.</div></div>
        <div class="span-12">${reviewList(null, false, true)}</div>
      </div>`;
  }

  function photoSheet() {
    const ph = state.photo;
    if (!ph) return '';
    const body = ph === 'scan'
      ? `<div class="scan"><div class="scan-img">${mealArt('m5')}<div class="scan-line"></div></div><b>Analizando la foto…</b><div class="small muted">Identificando alimentos y raciones</div></div>`
      : `<div class="row" style="gap:12px;align-items:flex-start"><div class="ph" style="width:76px;height:76px;border-radius:16px;overflow:hidden;flex:none">${mealArt('m5')}</div>
          <div><div class="eyebrow">Merienda · 17:35</div><b>Tostada con aguacate y huevo</b><div class="small muted">Comprueba los alimentos detectados</div></div></div>
         <div class="chips" style="margin:14px 0">${['Pan integral ≈ 60 g', 'Aguacate ≈ ½', 'Huevo (1)', 'Tomate'].map((x) => `<button class="chip on" data-chip>${x}</button>`).join('')}<button class="chip">+ Añadir</button></div>
         <div class="eyebrow" style="margin-bottom:4px">Reparto estimado</div>
         ${macroRows({ c: 40, p: 22, f: 38 }, { c: 35, p: 30, f: 35 }).replace(/<span class="muted">\/ \d+%<\/span>/g, '').replace(/<div class="target"[^>]*><\/div>/g, '')}
         <div class="disclaimer" style="margin-top:12px">${ic('info')}<span>Es una estimación orientativa. Laura la revisará y te avisará si hay que ajustar algo.</span></div>
         <button class="btn block" style="margin-top:14px" data-act="photo-save">${ic('check')}Guardar comida</button>`;
    return `<div class="sheet" id="sheet"><div class="grab"></div><div class="row between" style="margin-bottom:10px"><h2 style="font-size:18px">Registrar comida</h2><button class="btn ghost sm" data-act="photo-close">${ic('x')}</button></div>${body}</div>`;
  }


  /* =========================================================
     RECORRIDO 3 · La nutricionista crea una pauta en Cyclica
     ========================================================= */
  C.PLANS = C.PLANS || {};
  const dayName = (iso) => { const d = P.days.find((x) => x.date === iso); return `${DOWL[d.d.getDay()]} ${d.d.getDate()}`; };
  const planDraft = {
    date: '2026-12-22', title: 'Día de series · más hidratos', kcal: 2850, c: 58, p: 20, f: 22, repeat: true,
    note: 'Prioriza los hidratos antes y después de las series. Si tienes poco apetito, toma el batido igualmente.',
    meals: [
      { t: 'Desayuno', time: '07:30', items: 'Avena (70 g) con leche, plátano y miel', kcal: 560 },
      { t: 'Antes de entrenar', time: '09:15', items: 'Tostada blanca con mermelada y zumo', kcal: 260 },
      { t: 'Recuperación', time: '11:00', items: 'Batido de leche, cacao y plátano + barrita de cereales', kcal: 420 },
      { t: 'Comida', time: '14:00', items: 'Arroz (110 g) con pollo, verduras y aceite de oliva', kcal: 800 },
      { t: 'Merienda', time: '17:30', items: 'Bocadillo de pavo y queso fresco + fruta', kcal: 330 },
      { t: 'Cena', time: '21:00', items: 'Salmón, patata cocida y ensalada', kcal: 480 },
    ],
  };
  function newPlanNotice(inNutrition) {
    if (!state.newPlan) return '';
    return `<button class="notice" data-act="${inNutrition ? 'open-day' : 'go-nutri'}" data-v="${state.newPlan}">
      <span class="notice-ic">${ic('nutricion')}</span>
      <span style="flex:1;text-align:left"><b>Laura ha creado tu pauta</b><span class="tiny" style="display:block;opacity:.8">Para el ${dayName(state.newPlan)} · ${C.PLANS[state.newPlan].title}</span></span>
      ${ic('chevron-right')}</button>`;
  }
  function planModal() {
    const d = P.days.find((x) => x.date === planDraft.date);
    const dates = P.days.filter((x) => x.future).slice(0, 14);
    const tot = planDraft.meals.reduce((a, m) => a + (+m.kcal || 0), 0);
    const exK = d.training ? Math.round(d.training.dur * 11) : 0;
    const series = d.training && /Series|Cuestas/.test(d.training.type);
    return `<div class="modal-back" data-act="close-modal"></div>
    <div class="modal" role="dialog" aria-label="Nueva pauta">
      <div class="row between"><div><div class="eyebrow">Nutrición · Paula Ruiz</div><h2 style="font-size:22px;margin-top:4px">Nueva pauta de alimentación</h2></div><button class="btn ghost sm" data-act="close-modal">${ic('x')}</button></div>
      <div class="modal-grid">
        <div>
          <label class="flabel">Día</label>
          <div class="date-strip">${dates.map((x) => `<button class="date-chip ${x.date === planDraft.date ? 'on' : ''}" data-act="plan-date" data-v="${x.date}"><span>${DOWL[x.d.getDay()].slice(0, 2)}</span><b>${x.d.getDate()}</b><i style="background:${phaseFill(x.phase)}"></i><em class="dc-tr">${x.training ? ic(x.training.icon) : '·'}</em></button>`).join('')}</div>
          <label class="check-row"><button class="switch ${planDraft.repeat ? 'on' : ''}" data-act="plan-repeat"></button><span class="small">Repetir en todos los días de series de las próximas 2 semanas</span></label>
          <label class="flabel">Nombre de la pauta</label><input class="finput" data-plan="title" value="${planDraft.title}">
          <div class="row" style="gap:10px">
            <div style="flex:1.3"><label class="flabel">Energía objetivo</label><div class="row" style="gap:6px"><input class="finput" type="number" data-plan="kcal" value="${planDraft.kcal}"><span class="small muted">kcal</span></div></div>
            ${[['c', 'Hidratos'], ['p', 'Proteína'], ['f', 'Grasas']].map(([k, l]) => `<div style="flex:1"><label class="flabel">${l}</label><div class="row" style="gap:4px"><input class="finput" type="number" data-plan="${k}" value="${planDraft[k]}"><span class="small muted">%</span></div></div>`).join('')}
          </div>
          <label class="flabel">Comidas</label>
          <div class="meal-editor">${planDraft.meals.map((m, i) => `<div class="me-row">
            <input class="finput mono" data-meal="${i}" data-k="time" value="${m.time}" style="width:68px">
            <input class="finput" data-meal="${i}" data-k="t" value="${m.t}" style="width:140px;font-weight:700">
            <input class="finput" data-meal="${i}" data-k="items" value="${m.items}" style="flex:1">
            <input class="finput mono" type="number" data-meal="${i}" data-k="kcal" value="${m.kcal}" style="width:78px">
            <button class="btn ghost sm" data-act="meal-del" data-v="${i}" aria-label="Quitar">${ic('x')}</button></div>`).join('')}</div>
          <div class="row between" style="margin-top:8px"><button class="btn ghost sm" data-act="meal-add">${ic('plus')}Añadir comida</button><span class="small">Total <b class="mono" id="plan-tot">${fmt(tot)}</b> / <span class="mono">${fmt(planDraft.kcal)} kcal</span></span></div>
          <label class="flabel">Nota para Paula</label><input class="finput" data-plan="note" value="${planDraft.note}">
        </div>
        <aside class="ctx">
          <div class="eyebrow">Contexto de Paula ese día</div>
          <div class="ctx-row">${ic('entreno')}<span>${d.training ? `<b>${d.training.title || d.training.type}</b> · ${d.training.dur}′<span class="tiny muted" style="display:block">${srcLabel(d.training)} · gasto estimado ≈ <span class="mono">${fmt(exK)} kcal</span></span>` : '<b>Descanso</b>'}</span></div>
          <div class="ctx-row"><span class="wk-ph" style="background:${phaseFill(d.phase)}"></span><span><b>Día ${d.cycleDay} · fase ${C.PHASES[d.phase].label.toLowerCase()}</b><span class="tiny muted" style="display:block">Según su ciclo previsto</span></span></div>
          <div class="ctx-row">${ic('disp-energetica')}<span>Disponibilidad energética <b>Vigilar</b><span class="tiny muted" style="display:block">Media 14 días: <span class="mono">28,6 kcal/kg MLG</span>. Ingesta al 71 % del objetivo.</span></span></div>
          <div class="ctx-row">${ic('patrones')}<span>${series ? 'En sus datos, los días de series con menos hidratos de lo planificado, su fatiga del día siguiente es 1,4 puntos mayor.' : 'Sin patrones nutricionales destacados para este tipo de día.'}</span></div>
          <div class="ctx-row">${ic('reds')}<span>Estado REDs ${riskPill('orange')}</span></div>
          <div class="tiny muted" style="margin-top:8px">La pauta se crea y se gestiona en Cyclica. Si la nutricionista usa INDYA, se puede vincular de forma opcional.</div>
        </aside>
      </div>
      <div class="row" style="justify-content:flex-end;gap:8px;margin-top:16px"><button class="btn ghost" data-act="close-modal">Cancelar</button><button class="btn" data-act="save-plan-new">${ic('send')}Guardar y enviar a Paula</button></div>
    </div>`;
  }

  /* ---------- Panel REDs ---------- */
  function redsPanel(a, opts = {}) {
    const R = redsFor(a);
    const showClinical = opts.clinical !== false;
    const lv = R.level;
    const sLabel = { ok: 'OK', warn: 'Señal', alert: 'Alerta' };
    const sColor = { ok: '#1F7A53', warn: '#A54B10', alert: '#A3241B' };
    const area = (ar) => {
      const inner = `<div class="card-head"><h3>${ic(ar.icon === 'droplet' ? 'gota' : ar.icon === 'flame' ? 'disp-energetica' : ar.icon === 'bone' ? 'salud-osea' : ar.icon === 'flask-conical' ? 'analitica' : 'bienestar')}${ar.name}</h3></div>
        ${ar.items.map((it) => `<div class="ind"><div class="k"><span class="status-dot s-${it.s}"></span>${it.k}</div><div class="d">${it.date}<div class="lab" style="color:${sColor[it.s]}">${sLabel[it.s]}</div></div><div class="v">${it.v}</div></div>`).join('')}`;
      const clinicalArea = ['Salud ósea', 'Marcadores clínicos'].includes(ar.name);
      if (clinicalArea && !showClinical) return `<div class="card ${opts.wide ? 'span-6' : ''}">${lockBox(inner, 'Solo el equipo sanitario ve analíticas y salud ósea')}</div>`;
      return `<div class="card ${opts.wide ? 'span-6' : ''}">${inner}</div>`;
    };
    const traffic = `<div class="card" data-tour="traffic" ${opts.wide ? 'style="grid-column:span 12"' : ''}>
        <div class="card-head"><h3>${ic('reds')}Nivel de riesgo REDs</h3><span class="tiny muted mono">act. ${R.updated}</span></div>
        <div class="traffic">${['green', 'yellow', 'orange', 'red'].map((l) => `<div class="lvl ${l} ${l === lv ? 'on' : ''}"><div class="light"></div><b>${C.RISK[l].label}</b><span>${C.RISK[l].text}</span></div>`).join('')}</div>
        <div class="row" style="margin-top:12px;gap:8px">${ic(C.RISK[lv].icon)}<span class="small"><b>${C.RISK[lv].label} · ${C.RISK[lv].text}.</b> Riesgo inspirado en IOC REDs CAT2 (2023).</span></div>
      </div>`;
    const signals = `<div class="card ${opts.wide ? 'span-7' : ''}"><div class="card-head"><h3>${ic('alertas')}Señales de alerta recientes</h3></div>${R.signals.map((s) => `<div class="signal"><span class="date">${s.date}</span><span class="status-dot s-${s.s}"></span><span>${s.text}</span></div>`).join('')}</div>`;
    const hColor = { green: 'var(--risk-green)', yellow: 'var(--risk-yellow)', orange: 'var(--risk-orange)', red: 'var(--risk-red)' };
    const hH = { green: 25, yellow: 50, orange: 75, red: 100 };
    const history = `<div class="card ${opts.wide ? 'span-5' : ''}"><div class="card-head"><h3>${ic('evolucion')}Historial de riesgo</h3><span class="tiny muted">6 meses</span></div>
        <div class="hist">${R.history.map((h) => `<div class="b" style="height:${hH[h.l]}%;background:${hColor[h.l]}" title="${C.RISK[h.l].label}"></div>`).join('')}</div>
        <div class="hist-lab">${R.history.map((h) => `<span>${h.m}</span>`).join('')}</div></div>`;
    const next = `<div class="next-step ${opts.wide ? 'span-12' : ''}" ${opts.wide ? 'style="grid-column:span 12"' : ''}><div class="eyebrow">Siguiente paso sugerido</div><div class="serif">${lv === 'green' ? 'Seguir con el seguimiento habitual.' : lv === 'yellow' ? 'Revisar con tu nutricionista el plan de esta semana.' : 'Valorar con tu equipo sanitario.'}</div><p>${lv === 'green' ? 'No hay señales que requieran acción.' : 'Cyclica no diagnostica: avisa a tiempo para que tu equipo pueda valorarlo contigo.'}</p></div>`;
    const disc = `<div class="disclaimer" ${opts.wide ? 'style="grid-column:span 12"' : ''}>${ic('info')}<span><b>Datos ficticios.</b> Los indicadores, su ponderación y los criterios de alerta se definirán con el equipo científico y sanitario. Cyclica no sustituye el diagnóstico médico.</span></div>`;
    if (opts.wide) return `<div class="pro-grid">${traffic}${R.areas.map(area).join('')}${signals}${history}${next}${disc}</div>`;
    return `${traffic}<div class="stack" style="margin-top:12px">${R.areas.map(area).join('')}</div><div style="margin-top:12px">${signals}</div><div style="margin-top:12px">${history}</div><div style="margin-top:12px">${next}</div><div style="margin-top:12px">${disc}</div>`;
  }
  function scrReds() {
    return `<a href="#/mas" class="backlink">${ic('chevron-left')}Más</a><h1 class="screen-title">Prevención REDs</h1><div class="screen-sub">Tu estado y las señales que vigilamos</div>${redsPanel(athlete('paula'))}`;
  }

  /* ---------- Más, conexiones, privacidad ---------- */
  function scrMas() {
    return `<h1 class="screen-title">Más</h1><div class="screen-sub">Paula Ruiz · Atletismo 1500 m</div>
      <div class="menu-list">
        <a href="#/nutricion">${ic('nutricion')}<span>Nutrición<small>Disponibilidad energética y plan</small></span>${ic('chevron-right', 'muted')}</a>
        <a href="#/reds">${ic('reds')}<span>Prevención REDs<small>Semáforo y señales de alerta</small></span>${riskPill('orange')}</a>
        <a href="#/conexiones">${ic('link')}<span>Conexiones<small>Relojes y plataformas</small></span>${ic('chevron-right', 'muted')}</a>
        <a href="#/privacidad">${ic('privacidad')}<span>Privacidad y permisos<small>Qué compartes con tu equipo</small></span>${ic('chevron-right', 'muted')}</a>
      </div>
      <div class="section-title"><h2>Tu equipo</h2></div>
      <div class="card">${[['IG', 'Itziar Gómez', 'Entrenadora'], ['LB', 'Laura Benítez', 'Nutricionista'], ['EP', 'Dra. Elena Prieto', 'Ginecóloga deportiva']].map(([i, n, r]) => `<div class="row" style="padding:6px 0"><span class="avatar" style="background:var(--brand-violeta)">${i}</span><div><b>${n}</b><div class="tiny muted">${r}</div></div></div>`).join('')}</div>`;
  }
  function connList() {
    return C.CONNECTIONS.map((c) => `<div class="conn"><div class="logo-ph">${c.name.split(/[\s.]/).map((w) => w[0]).join('').slice(0, 2).toUpperCase()}</div><div class="info"><b>${c.name}</b><span>${c.kind}${c.on ? ` · sincronizado ${c.last}` : ''}</span></div>${c.on ? `<span class="state-on">${ic('circle-check')}Conectado</span>` : '<button class="btn ghost sm">Conectar</button>'}</div>`).join('');
  }
  function scrConexiones() {
    return `<a href="#/mas" class="backlink">${ic('chevron-left')}Más</a><h1 class="screen-title">Conexiones</h1><div class="screen-sub">Cyclica reúne lo que ya registran tus herramientas</div>${connList()}<div class="tiny muted" style="margin-top:10px">Conexiones simuladas para la demo.</div>`;
  }
  function scrPrivacidad() {
    const pros = ['Entrenadora', 'Nutricionista', 'Sanitario'];
    return `<a href="#/mas" class="backlink">${ic('chevron-left')}Más</a><h1 class="screen-title">Privacidad y permisos</h1><div class="screen-sub">Tus datos de salud son tuyos. Decide qué ve cada profesional.</div>
      <div class="card"><table class="perm-table"><thead><tr><th>Categoría</th>${pros.map((p) => `<th>${p}</th>`).join('')}</tr></thead><tbody>
      ${Object.entries(state.privacy).map(([k, arr]) => `<tr><td>${k}</td>${arr.map((on, i) => `<td><button class="switch ${on ? 'on' : ''}" data-act="priv" data-k="${k}" data-i="${i}" aria-label="${k} ${pros[i]}"></button></td>`).join('')}</tr>`).join('')}
      </tbody></table></div>
      <div class="disclaimer" style="margin-top:12px">${ic('privacidad')}<span>Los datos menstruales son datos de salud. Puedes retirar el permiso cuando quieras y el profesional dejará de verlos al momento.</span></div>`;
  }

  /* =========================================================
     VISTAS PROFESIONALES
     ========================================================= */
  function activeLink(links, active) {
    const cur = location.hash.slice(2);
    const exact = links.find(([r]) => cur === r);
    if (exact) return exact[0];
    const pref = links.filter(([r]) => cur.startsWith(r.split('/').slice(0, 2).join('/')) && r.includes('/'));
    if (pref.length) return pref[pref.length - 1][0];
    const seg = links.find(([r]) => r.split('/')[0] === active);
    return seg ? seg[0] : '';
  }
  function proShell(active, body) {
    const u = PRO_USER[state.profile];
    const links = state.profile === 'club'
      ? [['federacion', 'Resumen del grupo', 'evolucion'], ['conexiones-pro', 'Conexiones', 'link']]
      : state.profile === 'nutricionista'
        ? [['equipo', 'Panel de nutrición', 'nutricion'], ['deportista/paula/nutricion', 'Pauta de Paula', 'registro'], ['conexiones-pro', 'Conexiones', 'link']]
        : state.profile === 'entrenador'
          ? [['equipo', 'Equipo', 'profesional'], ['deportista/paula/calendario', 'Planificación de Paula', 'calendario'], ['deportista/paula/resumen', 'Ficha de Paula', 'registro'], ['conexiones-pro', 'Conexiones', 'link']]
          : [['equipo', 'Equipo', 'profesional'], ['deportista/paula/resumen', 'Ficha de Paula', 'registro'], ['conexiones-pro', 'Conexiones', 'link']];
    return `<div class="pro">
      <aside class="pro-side">
        <img class="logo" src="img/logos/logo-principal-cyclica.svg" alt="cyclica">
        ${links.map(([r, l, i]) => `<a href="#/${r}" class="${r === activeLink(links, active) ? 'on' : ''}">${ic(i)}${l}</a>`).join('')}
        <div class="who"><span class="avatar" style="background:var(--brand-burdeos)">${u.initials}</span><div><b class="small">${u.name}</b><div class="tiny muted">${u.role}</div></div></div>
      </aside>
      <main class="pro-main fade-in">${body}</main>
    </div>${state.modal === 'session' ? sessionModal() : ''}${state.modal === 'plan' ? planModal() : ''}${state.proToast ? `<div class="pro-toast">${state.proToast}</div>` : ''}`;
  }

  function scrEquipo() {
    if (state.profile === 'nutricionista') return scrEquipoNutri();
    const counts = { green: 0, yellow: 0, orange: 0, red: 0 };
    C.ATHLETES.forEach((a) => counts[a.risk]++);
    let list = [...C.ATHLETES];
    const s = state.sort;
    if (s === 'risk') list.sort((a, b) => C.RISK[b.risk].order - C.RISK[a.risk].order);
    if (s === 'name') list.sort((a, b) => a.name.localeCompare(b.name));
    if (s === 'load') list.sort((a, b) => b.load - a.load);
    if (s === 'alerts') list.sort((a, b) => b.alerts - a.alerts);
    const trend = { up: ['trending-up', 'trend-up', 'Mejora'], down: ['trending-down', 'trend-down', 'Empeora'], flat: ['minus', 'trend-flat', 'Estable'] };
    const th = (k, l) => `<th><button data-act="sort" data-v="${k}">${l}${state.sort === k ? ic('chevron-right', '') : ''}</button></th>`;
    const showNut = state.profile === 'nutricionista';
    return `<div class="eyebrow">Panel de equipo · ${PRO_USER[state.profile].name}</div>
      <h1 style="margin-top:6px">Grupo de resistencia</h1><div class="sub">6 deportistas · datos al 18 de diciembre de 2026</div>
      <div class="summary-row" data-tour="summary">${['green', 'yellow', 'orange', 'red'].map((l) => `<div class="sum-card"><div class="light" style="background:var(--risk-${l})"></div><div><div class="n">${counts[l]}</div><div class="small"><b>${C.RISK[l].label}</b> · ${C.RISK[l].short}</div></div></div>`).join('')}</div>
      <table class="team">
        <thead><tr>${th('name', 'Deportista')}<th>Día y fase</th>${th('load', 'Carga semana')}<th>Recuperación</th>${showNut ? '<th>Disp. energética</th>' : ''}${th('alerts', 'Alertas')}${th('risk', 'Semáforo REDs')}</tr></thead>
        <tbody>${list.map((a) => `<tr data-go="#/deportista/${a.id}/resumen">
          <td><div class="row">${avatar(a)}<div><b>${a.name}</b><div class="tiny muted">${a.sport}</div></div></div></td>
          <td>${a.phase ? `<span class="pill" style="color:${phaseInk(a.phase)}">Día ${a.cycleDay} · ${C.PHASES[a.phase].label}</span>` : `<span class="pill burdeos">Sin regla · ${a.amenorrhea} días</span>`}${a.irregular ? '<div class="tiny muted" style="margin-top:3px">Ciclos irregulares</div>' : ''}</td>
          <td><span class="mono">${a.load}</span> <span class="tiny ${a.loadTrend > 8 ? 'trend-down' : 'muted'}">${a.loadTrend > 0 ? '+' : ''}${a.loadTrend} %</span></td>
          <td><span class="row ${trend[a.recovery][1]}" style="gap:4px">${ic(trend[a.recovery][0])}<span class="small">${trend[a.recovery][2]}</span></span></td>
          ${showNut ? `<td class="small">${{ green: 'Adecuada', yellow: 'Vigilar', orange: 'Vigilar', red: 'Baja' }[a.risk]}</td>` : ''}
          <td>${a.alerts ? `<span class="alert-badge">${ic('alertas')}${a.alerts}</span>` : '<span class="muted small">—</span>'}</td>
          <td>${riskPill(a.risk)}</td>
        </tr>`).join('')}</tbody>
      </table>
      <div class="tiny muted" style="margin-top:10px">Pulsa una deportista para abrir su ficha 360°. Ordenado por ${{ risk: 'nivel de riesgo', name: 'nombre', load: 'carga', alerts: 'alertas' }[state.sort]}.</div>`;
  }

  const ACCESS_TEXT = {
    entrenador: 'Como entrenadora ves entrenamiento, ciclo, recuperación y estado REDs. La nutrición aparece resumida y sin calorías.',
    nutricionista: 'Como nutricionista ves todo lo nutricional, con kcal y macros, y puedes editar el plan. Ciclo y entreno aparecen como contexto.',
    sanitario: 'Como profesional sanitario ves los indicadores clínicos completos del panel REDs, analíticas y salud ósea.',
  };
  const FTABS = [['resumen', 'Resumen', 'inicio'], ['calendario', 'Calendario', 'calendario'], ['evolucion', 'Evolución', 'evolucion'], ['nutricion', 'Nutrición', 'nutricion'], ['reds', 'Prevención REDs', 'reds'], ['notas', 'Notas compartidas', 'profesional']];

  function scrFicha(id, tab) {
    const a = athlete(id) || athlete('paula');
    const data = dataFor(a.id);
    const pastA = data.days.filter((d) => !d.future);
    const tA = pastA[pastA.length - 1];
    let content = '';
    if (tab === 'resumen') {
      const l7 = pastA.slice(-7);
      content = `<div class="pro-grid">
        <div class="card span-4"><h3>${ic('ciclo')}Ciclo</h3><div class="ring-wrap" style="margin-top:10px">${a.phase ? cycleRing(tA.cycleDay, tA.cycleLen, 120) : '<div class="big" style="color:var(--brand-burdeos)">Amenorrea</div>'}<div><div class="eyebrow">Fase</div><div class="big">${a.phase ? C.PHASES[tA.phase].label : '—'}</div><div class="tiny muted">${a.amenorrhea ? a.amenorrhea + ' días sin regla' : 'Duración media: ' + Math.round(avg(data.cycles.filter((c) => !c.current).map((c) => c.len))) + ' días'}</div></div></div></div>
        <div class="card span-4"><h3>${ic('entreno')}Entrenamiento</h3><div class="big mono" style="margin-top:10px;font-weight:400">${weekLoad(l7)}</div><div class="tiny muted">Carga de la semana</div><div style="margin-top:10px">${sparkBars(l7.map((x) => (x.training ? x.training.load : 0)), 44)}</div></div>
        <div class="card span-4"><h3>${ic('recuperacion')}Recuperación (7 días)</h3>
          <div class="kv"><span>Sueño medio</span><b>${fmt(avg(l7.map((x) => x.sleepH)), 1)} h</b></div>
          <div class="kv"><span>HRV media</span><b>${Math.round(avg(l7.map((x) => x.hrv)))} ms</b></div>
          <div class="kv"><span>Fatiga media</span><b>${fmt(avg(l7.map((x) => x.fatigue)), 1)}/10</b></div>
          <div class="kv"><span>Adherencia al registro</span><b>${a.adherence} %</b></div></div>
        <div class="card span-6"><h3>${ic('reds')}Estado REDs</h3><div style="margin:12px 0">${riskPill(a.risk, true)}</div>${redsFor(a).signals.slice(0, 3).map((s) => `<div class="signal"><span class="date">${s.date}</span><span class="status-dot s-${s.s}"></span><span>${s.text}</span></div>`).join('')}</div>
        <div class="span-6">${a.id === 'paula' ? `<div class="pattern" style="height:100%"><div class="eyebrow">${ic('patrones')} Patrón detectado</div><div class="serif">${C.PATTERNS[0].title.replace('Tu', 'Su').replace('tu', 'su')}</div><p>${C.PATTERNS[0].text.replace('tus', 'sus').replace('tu RPE', 'su RPE')}</p><div class="arc"></div></div>` : `<div class="card" style="height:100%"><h3>${ic('patrones')}Patrones</h3><p class="small muted">Se necesitan al menos 3 ciclos completos para detectar patrones individuales fiables.</p></div>`}</div>
      </div>`;
    } else if (tab === 'calendario') {
      content = coachCalendar(a, data);
    } else if (tab === 'evolucion') {
      content = a.id === 'paula' ? `<div class="pro-grid"><div class="span-8">${evolutionBlock(true)}</div><div class="span-4">${patternsBlock()}</div></div>` : `<div class="card"><h3>${ic('evolucion')}Variables cruzadas</h3>${timeChart(pastA.slice(-90), ['load', 'hrv', 'fatigue'], { w: 900, h: 240 })}</div>`;
    } else if (tab === 'nutricion') {
      const m = { p: 23, c: 49, f: 28 };
      const kcalCard = `<div class="card span-6"><h3>${ic('nutricion')}Ingesta y gasto (14 días)</h3>
          <div class="kv"><span>Ingesta media</span><b>${fmt(avg(pastA.slice(-14).map((d) => d.kcalIn)))} kcal</b></div>
          <div class="kv"><span>Gasto del ejercicio</span><b>${fmt(avg(pastA.slice(-14).map((d) => d.exKcal)))} kcal</b></div>
          <div class="kv"><span>Disponibilidad energética</span><b>${fmt(avg(pastA.slice(-14).map((d) => d.ea)), 1)} kcal/kg MLG</b></div>
          <div class="kv"><span>Objetivo del plan</span><b>${fmt(C.PLAN.kcal)} kcal</b></div></div>`;
      const editor = `<div class="card span-6 plan-editor"><div class="card-head"><h3>${ic('registro')}Objetivos del plan</h3><button class="btn sm" data-act="new-plan">${ic('plus')}Nueva pauta</button></div>
          <div class="row between"><span>Energía objetivo</span><span><input type="number" value="${C.PLAN.kcal}"> kcal</span></div>
          <div class="row between"><span>Hidratos</span><span><input type="number" value="${C.PLAN.c}"> %</span></div>
          <div class="row between"><span>Proteína</span><span><input type="number" value="${C.PLAN.p}"> %</span></div>
          <div class="row between"><span>Grasas</span><span><input type="number" value="${C.PLAN.f}"> %</span></div>
          <div class="row" style="gap:8px;margin-top:8px"><button class="btn ghost sm" data-act="save-plan" style="white-space:nowrap">${ic('check')}Guardar</button><span class="tiny muted">Las pautas se crean en Cyclica. INDYA se puede vincular de forma opcional.</span></div></div>`;
      content = `<div class="pro-grid">
        <div class="card span-6"><h3>${ic('disp-energetica')}Disponibilidad energética</h3><div class="ea-scale"><div class="${a.risk === 'green' ? 'on' : ''}">Adecuada</div><div class="${['yellow', 'orange'].includes(a.risk) ? 'on' : ''}">Vigilar</div><div class="${a.risk === 'red' ? 'on' : ''}">Baja</div></div><div class="formula">DE = (energía ingerida − energía del ejercicio) / masa libre de grasa</div></div>
        <div class="card span-6"><h3>${ic('nutricion')}Macros de hoy vs. plan</h3>${macroRows(m, C.PLAN)}</div>
        ${can('kcal') ? kcalCard : `<div class="card span-6">${lockBox(kcalCard.replace('card span-6', ''), 'Las calorías solo las ve la nutricionista')}</div>`}
        ${can('planEdit') ? editor : `<div class="card span-6">${lockBox(editor.replace('card span-6 plan-editor', ''), 'Solo la nutricionista edita el plan')}</div>`}
        <div class="span-7">${state.newPlan ? mealPlanCard(true, C.PLANS[state.newPlan], 'Pauta del ' + dayName(state.newPlan)) : ''}${state.newPlan ? '<div style="height:14px"></div>' : ''}${mealPlanCard(true, null, 'Pauta de hoy')}</div>
        <div class="span-5">${can('kcal') ? reviewList(a.id) : `<div class="card">${lockBox(reviewList(a.id, true), 'Solo la nutricionista revisa las estimaciones de las fotos')}</div>`}</div>
      </div>`;
    } else if (tab === 'reds') {
      content = redsPanel(a, { wide: true, clinical: can('clinical') });
    } else if (tab === 'notas') {
      content = `<div class="card" data-tour="notes" style="max-width:820px"><div class="card-head"><h3>${ic('profesional')}Notas compartidas entre profesionales</h3><span class="tiny muted">Visible para el equipo de ${a.name.split(' ')[0]}</span></div>
        ${(a.id === 'paula' ? C.NOTES : C.NOTES.slice(0, 1)).map((n) => `<div class="note"><span class="avatar" style="background:var(--brand-violeta)">${n.who.replace('Dra. ', '').split(' ').map((w) => w[0]).join('').slice(0, 2)}</span><div><div class="meta"><b>${n.who}</b> · ${n.role} · <span class="mono">${n.when}</span></div><p>${n.text}</p></div></div>`).join('')}
        <div class="compose"><input placeholder="Escribe una nota para el equipo…"><button class="btn sm">${ic('send')}Enviar</button></div></div>`;
    }
    return `<a href="#/equipo" class="backlink">${ic('chevron-left')}Equipo</a>
      <div class="row" style="gap:16px;margin-top:12px">${avatar(a, true)}<div style="flex:1"><h1>${a.name}</h1><div class="muted">${a.sport} · ${a.age || 25} años</div></div>${riskPill(a.risk, true)}</div>
      <div class="tabs">${FTABS.map(([k, l, i]) => `<a href="#/deportista/${a.id}/${k}" class="${tab === k ? 'on' : ''}">${ic(i)}${l}</a>`).join('')}</div>
      <div class="access-banner">${ic('privacidad')}<span>${ACCESS_TEXT[state.profile]} Lo que no puedes ver aparece con un candado.</span></div>
      <div class="fade-in">${content}</div>`;
  }

  function scrClub() {
    const counts = { green: 0, yellow: 0, orange: 0, red: 0 };
    C.ATHLETES.forEach((a) => counts[a.risk]++);
    const months = [['Jul', [5, 1, 0, 0]], ['Ago', [5, 1, 0, 0]], ['Sep', [4, 1, 1, 0]], ['Oct', [3, 2, 1, 0]], ['Nov', [2, 2, 1, 1]], ['Dic', [2, 1, 2, 1]]];
    const lv = ['green', 'yellow', 'orange', 'red'];
    const adh = [91, 89, 86, 88, 84, 87, 85, 84];
    const total = 6;
    let acc = 0;
    const donut = lv.map((l) => { const v = counts[l] / total; const s = `<circle r="15.9" cx="20" cy="20" fill="none" stroke="var(--risk-${l})" stroke-width="6" stroke-dasharray="${v * 100} ${100 - v * 100}" stroke-dashoffset="${25 - acc * 100}"/>`; acc += v; return s; }).join('');
    return `<div class="eyebrow">Federaciones y servicios médicos · vista agregada y anónima</div>
      <h1 style="margin-top:6px">Programa de mujer y deporte</h1><div class="sub">Federación de Atletismo · grupo de resistencia · 6 deportistas</div>
      <div class="access-banner">${ic('privacidad')}<span>Esta vista muestra datos agregados y anónimos del grupo. Los datos individuales de salud solo se comparten con el permiso de cada deportista.</span></div>
      <div class="pro-grid">
        <div class="card span-4"><h3>${ic('reds')}Distribución del riesgo REDs</h3><div class="row" style="gap:20px;margin-top:12px"><svg viewBox="0 0 40 40" width="130" height="130">${donut}<text x="20" y="22" text-anchor="middle" style="font-family:var(--font-title);font-weight:700;font-size:8px;fill:var(--ink)">${total}</text></svg>
          <div>${lv.map((l) => `<div class="row small" style="margin:4px 0"><span class="status-dot" style="background:var(--risk-${l})"></span><b class="mono" style="font-weight:400">${counts[l]}</b> ${C.RISK[l].label}</div>`).join('')}</div></div></div>
        <div class="card span-8"><h3>${ic('evolucion')}Evolución del grupo</h3>
          <div style="display:flex;gap:14px;align-items:flex-end;height:150px;margin-top:14px">${months.map(([m, v]) => `<div style="flex:1;display:flex;flex-direction:column;align-items:stretch"><div style="display:flex;flex-direction:column-reverse;height:130px">${v.map((n, i) => `<div style="height:${(n / total) * 100}%;background:var(--risk-${lv[i]});${n ? 'border-top:2px solid #fff' : ''}"></div>`).join('')}</div><div class="tiny mono muted" style="text-align:center;margin-top:4px">${m}</div></div>`).join('')}</div></div>
        <div class="card span-6"><h3>${ic('registro')}Adherencia al registro diario</h3><div class="big mono" style="font-weight:400;margin-top:10px">86 %</div><div class="tiny muted">Media de las últimas 8 semanas</div><div style="margin-top:10px">${sparkBars(adh, 50, 'var(--brand-burdeos)')}</div></div>
        <div class="card span-6"><h3>${ic('alertas')}Tendencias</h3>
          <div class="kv"><span>Deportistas con alertas activas</span><b>4 de 6</b></div>
          <div class="kv"><span>Carga media del grupo (4 sem.)</span><b>+5 %</b></div>
          <div class="kv"><span>Valoraciones sanitarias este mes</span><b>2</b></div>
          <div class="kv"><span>Conexiones activas</span><b>Garmin · Intervals.icu</b></div></div>
        <div class="card span-12">${lockBox(`<table class="team"><tbody>${C.ATHLETES.slice(0, 3).map((a) => `<tr><td>${a.name}</td><td>${a.sport}</td><td>${riskPill(a.risk)}</td></tr>`).join('')}</tbody></table>`, 'Los datos individuales requieren el permiso de cada deportista')}</div>
      </div>`;
  }

  function scrConexionesPro() {
    return `<h1>Conexiones</h1><div class="sub">Integraciones disponibles para el equipo (simuladas en la demo)</div><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:10px">${connList()}</div>`;
  }

  /* =========================================================
     BIENVENIDA
     ========================================================= */
  function scrWelcome() {
    return `<section class="welcome">
      <div class="orbit orbiting" style="width:900px;height:900px;left:50%;top:50%;margin:-450px 0 0 -450px"></div>
      <div class="orbit" style="width:640px;height:640px;left:50%;top:50%;margin:-320px 0 0 -320px"></div>
      <div class="lima-arc"></div>
      <div style="position:relative" data-tour="welcome">
        <svg class="iso" viewBox="0 0 640.6 302.94" aria-label="Logotipo Cyclica">
          <defs>
            <linearGradient id="wgrad" x1="43.23" y1="69.05" x2="180.39" y2="306.61" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff"/><stop offset=".23" stop-color="#ede0e1"/><stop offset=".57" stop-color="#d7b9bb"/><stop offset=".83" stop-color="#c9a0a3"/><stop offset="1" stop-color="#c4989b"/></linearGradient>
            <mask id="wmask" maskUnits="userSpaceOnUse"><path id="wmaskpath" d="M 30 60 A 128 128 0 1 0 262 248" fill="none" stroke="#fff" stroke-width="110" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/></mask>
          </defs>
          <g style="transform-origin:140px 160px">
            <g class="dot" style="animation-delay:.1s;--dx:60px;--dy:60px"><circle fill="#fff" cx="73.42" cy="50.02" r="20.31"/></g>
            <g class="dot" style="animation-delay:.3s;--dx:40px;--dy:30px"><circle fill="#fff" cx="134.94" cy="18.63" r="18.63"/></g>
            <g class="dot" style="animation-delay:.5s;--dx:-10px;--dy:30px"><path fill="#fff" d="M195.25,46.86c9.15,2.4,18.51-3.07,20.92-12.22,2.4-9.15-3.07-18.51-12.22-20.92-9.15-2.4-18.51,3.07-20.92,12.22-2.4,9.15,3.07,18.51,12.22,20.92Z"/></g>
            <g class="dot" style="animation-delay:.7s;--dx:-30px;--dy:40px"><path fill="#fff" d="M255.48,63.14c-6.34-1.66-12.83,2.13-14.5,8.47s2.13,12.83,8.47,14.5c6.34,1.66,12.83-2.13,14.5-8.47,1.66-6.34-2.13-12.83-8.47-14.5Z"/></g>
          </g>
          <path mask="url(#wmask)" fill="url(#wgrad)" d="M243.46,240.14c-40.640,43.25-110,50.49-157.86,15.26-46.21-32.57-62.18-97.4-35.25-147.18,5.43-10.28,1-23.170-9.61-27.94-10.220-4.630-22.260-.1-26.890,10.12C6.32,107.02,1.700,124.95,.42,143.05c-4.180,53.79,22.92,108.450,68.630,136.970,43.99,28.6,103.31,30.67,148.89,4.89,14.98-8.32,28.38-19.3,39.4-32.2,3.18-3.74,2.95-9.38-.64-12.83-3.73-3.58-9.66-3.46-13.24,.27Z"/>
          <g class="wm"><path fill="#fff" d="M187.48,131.7c3.15-5.8,7.51-10.3,13.08-13.49,5.58-3.19,11.96-4.79,19.16-4.79,9.26,0,16.93,2.32,23,6.95,6.07,4.63,10.14,11.13,12.21,19.49h-20.37c-1.08-3.24-2.9-5.78-5.46-7.62-2.56-1.84-5.73-2.77-9.51-2.77-5.4,0-9.67,1.96-12.82,5.87-3.15,3.91-4.72,9.47-4.72,16.66s1.57,12.61,4.72,16.52c3.15,3.91,7.42,5.87,12.82,5.87,7.64,0,12.63-3.42,14.97-10.25h20.37c-2.07,8.09-6.16,14.52-12.28,19.29-6.12,4.77-13.76,7.15-22.93,7.15-7.2,0-13.58-1.6-19.16-4.79-5.58-3.19-9.94-7.69-13.08-13.49-3.15-5.8-4.72-12.57-4.72-20.3s1.57-14.5,4.72-20.3Z"/> <path fill="#fff" d="M336.95,114.64l-46.27,110.08h-20.1l16.19-37.23-29.95-72.84h21.18l19.29,52.21,19.56-52.21h20.1Z"/> <path fill="#fff" d="M343.56,131.7c3.15-5.8,7.51-10.3,13.09-13.49,5.57-3.19,11.96-4.79,19.16-4.79,9.26,0,16.93,2.32,23,6.95,6.07,4.63,10.14,11.13,12.21,19.49h-20.37c-1.08-3.24-2.9-5.78-5.46-7.62-2.56-1.84-5.73-2.77-9.51-2.77-5.4,0-9.67,1.96-12.82,5.87-3.15,3.91-4.72,9.47-4.72,16.66s1.57,12.61,4.72,16.52c3.15,3.91,7.42,5.87,12.82,5.87,7.64,0,12.63-3.42,14.97-10.25h20.37c-2.07,8.09-6.16,14.52-12.28,19.29-6.12,4.77-13.76,7.15-22.93,7.15-7.2,0-13.58-1.6-19.16-4.79-5.58-3.19-9.94-7.69-13.09-13.49-3.15-5.8-4.72-12.57-4.72-20.3s1.57-14.5,4.72-20.3Z"/> <path fill="#fff" d="M440.41,89.55v99.82h-18.89V89.55h18.89Z"/> <path fill="#fff" d="M456.94,102.57c-2.2-2.11-3.31-4.74-3.31-7.89s1.1-5.78,3.31-7.89c2.2-2.11,4.97-3.17,8.3-3.17s6.09,1.06,8.3,3.17c2.2,2.11,3.31,4.74,3.31,7.89s-1.1,5.78-3.31,7.89c-2.2,2.11-4.97,3.17-8.3,3.17s-6.09-1.06-8.3-3.17Zm17.6,12.07v74.73h-18.89V114.64h18.89Z"/> <path fill="#fff" d="M489.65,131.7c3.15-5.8,7.51-10.3,13.09-13.49,5.57-3.19,11.96-4.79,19.16-4.79,9.26,0,16.93,2.32,23,6.95,6.07,4.63,10.14,11.13,12.21,19.49h-20.37c-1.08-3.24-2.9-5.78-5.46-7.62-2.56-1.84-5.73-2.77-9.51-2.77-5.4,0-9.67,1.96-12.82,5.87-3.15,3.91-4.72,9.47-4.72,16.66s1.57,12.61,4.72,16.52c3.15,3.91,7.42,5.87,12.82,5.87,7.64,0,12.63-3.42,14.97-10.25h20.37c-2.07,8.09-6.16,14.52-12.28,19.29-6.12,4.77-13.76,7.15-22.93,7.15-7.2,0-13.58-1.6-19.16-4.79-5.58-3.19-9.94-7.69-13.09-13.49-3.15-5.8-4.72-12.57-4.72-20.3s1.57-14.5,4.72-20.3Z"/> <path fill="#fff" d="M567.28,131.64c3.01-5.85,7.1-10.34,12.28-13.49,5.17-3.15,10.95-4.72,17.33-4.72,5.57,0,10.45,1.13,14.64,3.37,4.18,2.25,7.53,5.08,10.05,8.5v-10.66h19.02v74.73h-19.02v-10.93c-2.43,3.51-5.78,6.41-10.05,8.7-4.27,2.29-9.2,3.44-14.77,3.44-6.3,0-12.03-1.62-17.2-4.86-5.17-3.24-9.26-7.8-12.28-13.69-3.01-5.89-4.52-12.66-4.52-20.3s1.5-14.25,4.52-20.1Zm51.6,8.57c-1.8-3.28-4.23-5.8-7.28-7.55-3.06-1.75-6.34-2.63-9.85-2.63s-6.74,.86-9.71,2.56c-2.97,1.71-5.37,4.21-7.22,7.49-1.84,3.28-2.77,7.17-2.77,11.67s.92,8.43,2.77,11.8c1.84,3.37,4.27,5.96,7.28,7.76,3.01,1.8,6.23,2.7,9.65,2.7s6.79-.88,9.85-2.63c3.06-1.75,5.48-4.27,7.28-7.55,1.8-3.28,2.7-7.22,2.7-11.8s-.9-8.52-2.7-11.8Z"/></g>
        </svg>
        
        <div class="serif-i claim">Entrenar con el ciclo<br>es entrenar con inteligencia.</div>
        <div class="lema">La ciencia del ciclo aplicada al rendimiento deportivo femenino</div>
        <div class="sports">Atletismo · Ciclismo · Triatlón · Deportes de resistencia</div>
        <a class="btn" href="#/inicio">Entrar en la demo ${ic('arrow-right')}</a>
      </div>
    </section>`;
  }
  function animateWelcome() {
    const p = document.getElementById('wmaskpath');
    if (!p) return;
    const t0 = performance.now(), dur = 1300, delay = 700;
    const step = (t) => {
      const k = Math.min(1, Math.max(0, (t - t0 - delay) / dur));
      const e = 1 - Math.pow(1 - k, 3);
      p.setAttribute('stroke-dashoffset', String(1 - e));
      if (k < 1 && document.body.contains(p)) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /* =========================================================
     ENRUTADO Y BARRA DEMO
     ========================================================= */
  const ATH_ROUTES = { inicio: scrDashboard, calendario: scrCalendar, registro: scrRegistro, evolucion: scrEvolucion, mas: scrMas, nutricion: scrNutricion, reds: scrReds, conexiones: scrConexiones, privacidad: scrPrivacidad };

  function renderBar() {
    $('#demobar').innerHTML = `
      <img class="logo" src="img/logos/logo-cyclica-blanco.svg" alt="cyclica">
      <span class="tag">MODO DEMO · datos ficticios</span>
      <span class="spacer"></span>
      <label>Ver como</label>
      <div class="seg">${PROFILES.map((p) => `<button data-profile="${p.id}" class="${state.profile === p.id ? 'on' : ''}">${p.label}</button>`).join('')}</div>
      <button class="tourbtn" data-act="tour">${ic('play')}Modo recorrido</button>`;
  }

  function route() {
    const h = (location.hash || '#/bienvenida').slice(2);
    const [r, ...rest] = h.split('/');
    const stage = $('#stage');
    $('#tooltip').style.display = 'none';
    if (r === 'bienvenida' || r === '') {
      stage.innerHTML = scrWelcome();
      animateWelcome();
    } else if (ATH_ROUTES[r]) {
      state.profile = 'deportista';
      stage.innerHTML = phoneShell(r, `<div class="fade-in">${ATH_ROUTES[r]()}</div>`);
      if (state.cal.sel && r === 'calendario') $('#phone').insertAdjacentHTML('beforeend', daySheet(state.cal.sel));
      if (state.photo && r === 'nutricion') $('#phone').insertAdjacentHTML('beforeend', photoSheet());
    } else {
      if (state.profile === 'deportista') state.profile = r === 'federacion' ? 'club' : 'entrenador';
      if (state.profile === 'club' && r !== 'federacion' && r !== 'conexiones-pro') state.profile = 'entrenador';
      if (r === 'federacion' && state.profile !== 'club') state.profile = 'club';
      let body = '';
      if (r === 'equipo') body = scrEquipo();
      else if (r === 'deportista') body = scrFicha(rest[0] || 'paula', rest[1] || 'resumen');
      else if (r === 'federacion') body = scrClub();
      else if (r === 'conexiones-pro') body = scrConexionesPro();
      else { location.hash = '#/bienvenida'; return; }
      stage.innerHTML = proShell(r, body);
    }
    renderBar();
    window.scrollTo(0, 0);
    document.dispatchEvent(new Event('cyc:routed'));
  }
  const rerender = () => { const sc = $('#screen'); const top = sc ? sc.scrollTop : window.scrollY; route(); const sc2 = $('#screen'); if (sc2) sc2.scrollTop = top; else window.scrollTo(0, top); };

  /* ---------- Eventos ---------- */
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-profile],[data-act],[data-day],[data-chip],[data-bleed],[data-go]');
    if (!t) return;
    if (t.dataset.profile) {
      state.profile = t.dataset.profile;
      const p = PROFILES.find((x) => x.id === t.dataset.profile);
      if (location.hash === p.home) rerender(); else location.hash = p.home;
      if (state.profile !== 'deportista' && location.hash.startsWith('#/deportista')) rerender();
      return;
    }
    if (t.dataset.go) { location.hash = t.dataset.go; return; }
    if (t.dataset.day) { state.cal.sel = t.dataset.day; rerender(); return; }
    if (t.dataset.chip !== undefined) { t.classList.toggle('on'); return; }
    if (t.dataset.bleed !== undefined) {
      $$('[data-bleed]').forEach((b) => b.classList.toggle('on', b === t));
      $('#v-bleed').textContent = ['Nada', 'Manchado', 'Leve', 'Moderado', 'Abundante'][+t.dataset.bleed];
      return;
    }
    const a = t.dataset.act, v = t.dataset.v;
    if (a === 'cal-prev' || a === 'cal-next') {
      const d = a === 'cal-prev' ? -1 : 1;
      let m = state.cal.month + d, y = state.cal.year;
      if (m < 0) { m = 11; y--; } if (m > 11) { m = 0; y++; }
      if (y * 12 + m < 2026 * 12 + 7 || y * 12 + m > 2027 * 12 + 0) return;
      state.cal.month = m; state.cal.year = y; state.cal.sel = null; rerender();
    } else if (a === 'cal-mode') { state.cal.mode = v; state.cal.sel = null; rerender(); }
    else if (a === 'close-sheet') { state.cal.sel = null; $('#sheet')?.remove(); }
    else if (a === 'evo-period') { state.evo.period = +v; rerender(); }
    else if (a === 'evo-var') {
      const vs = state.evo.vars;
      if (vs.includes(v)) { if (vs.length > 1) vs.splice(vs.indexOf(v), 1); } else { if (vs.length >= 3) vs.shift(); vs.push(v); }
      rerender();
    } else if (a === 'cycle-var') { state.evo.cycleVar = v; rerender(); }
    else if (a === 'save-reg') {
      const ph = $('#phone');
      ph.insertAdjacentHTML('beforeend', `<div class="toast" id="toast">${ic('circle-check')}<div><b>Registro guardado</b><div class="tiny" style="opacity:.7">Completado en 24 s · tu equipo ya lo ve</div></div></div>`);
      setTimeout(() => $('#toast')?.remove(), 2600);
    } else if (a === 'priv') {
      const arr = state.privacy[t.dataset.k]; arr[+t.dataset.i] = !arr[+t.dataset.i]; t.classList.toggle('on');
    } else if (a === 'sort') { state.sort = v; rerender(); }
    else if (a === 'save-plan') { t.innerHTML = `${ic('check')}Objetivos guardados`; }
    else if (a === 'tour') { window.CycTour.start(); }
    else if (a === 'new-plan') { state.modal = 'plan'; rerender(); }
    else if (a === 'plan-date') { planDraft.date = v; rerender(); }
    else if (a === 'plan-repeat') { planDraft.repeat = !planDraft.repeat; t.classList.toggle('on'); }
    else if (a === 'meal-add') { planDraft.meals.push({ t: 'Nueva comida', time: '19:00', items: '', kcal: 0 }); rerender(); }
    else if (a === 'meal-del') { planDraft.meals.splice(+v, 1); rerender(); }
    else if (a === 'save-plan-new') {
      Object.keys(C.PLANS).forEach((k) => { C.PLANS[k].isNew = false; });
      const meals = planDraft.meals.map((m) => ({ ...m, kcal: +m.kcal || 0, done: false }));
      const base = { title: planDraft.title, by: 'Laura Benítez', kcal: +planDraft.kcal, updated: 'hoy', meals, note: planDraft.note };
      C.PLANS[planDraft.date] = { ...base, isNew: true };
      if (planDraft.repeat) P.days.filter((x) => x.future && x.date !== planDraft.date && x.training && /Series/.test(x.training.type)).slice(0, 3).forEach((x) => { C.PLANS[x.date] = { ...base }; });
      state.newPlan = planDraft.date; state.modal = null;
      state.proToast = `${ic('circle-check')}<span><b>Pauta enviada a Paula</b><span class="tiny" style="display:block;opacity:.75">La verá en Nutrición, en su inicio y en su calendario</span></span><button class="btn sm" data-act="see-athlete-nutri">Ver cómo la ve Paula ${ic('arrow-right')}</button>`;
      rerender();
      clearTimeout(window._pt); window._pt = setTimeout(() => { state.proToast = null; $('.pro-toast')?.remove(); }, 9000);
    } else if (a === 'see-athlete-nutri' || a === 'go-nutri') { state.proToast = null; location.hash = '#/nutricion'; }
    else if (a === 'new-session') { draft.date = v; state.modal = 'session'; rerender(); }
    else if (a === 'close-modal') { state.modal = null; rerender(); }
    else if (a === 'draft-date') { draft.date = v; rerender(); }
    else if (a === 'draft-type') { draft.type = v; rerender(); }
    else if (a === 'save-session') {
      const d = P.days.find((x) => x.date === draft.date);
      const tp = SESSION_TYPES.find(([t]) => t === draft.type);
      d.training = { type: draft.type, icon: tp[1], title: draft.title, dur: +draft.dur, int: tp[2], load: Math.round(draft.dur * tp[2] * 0.16), rpe: null, rpeTarget: draft.rpe,
        structure: draft.structure, note: draft.note, source: 'Cyclica', by: 'Itziar Gómez', planned: true, isNew: true };
      P.days.forEach((x) => { if (x !== d && x.training) x.training.isNew = false; });
      state.newSession = d.date; state.modal = null;
      state.proToast = `${ic('circle-check')}<span><b>Sesión enviada a Paula</b><span class="tiny" style="display:block;opacity:.75">La verá en su calendario y en su inicio</span></span><button class="btn sm" data-act="see-athlete">Ver cómo la ve Paula ${ic('arrow-right')}</button>`;
      rerender();
      clearTimeout(window._pt); window._pt = setTimeout(() => { state.proToast = null; $('.pro-toast')?.remove(); }, 9000);
    } else if (a === 'see-athlete') {
      state.proToast = null; state.cal.month = 11; state.cal.year = 2026; state.cal.mode = 'mes';
      location.hash = '#/inicio';
    } else if (a === 'open-day') {
      state.cal.month = +v.slice(5, 7) - 1; state.cal.year = +v.slice(0, 4); state.cal.mode = 'mes';
      location.hash = '#/calendario'; setTimeout(() => { state.cal.sel = v; rerender(); }, 0);
    } else if (a === 'photo') {
      state.photo = 'scan'; rerender();
      setTimeout(() => { if (state.photo === 'scan') { state.photo = 'result'; rerender(); } }, 1600);
    } else if (a === 'photo-close') { state.photo = null; rerender(); }
    else if (a === 'photo-save') {
      const item = { id: 'r' + Date.now(), who: 'paula', t: 'Merienda', time: 'hoy · 17:35', name: 'Tostada con aguacate y huevo', items: ['Pan integral ≈ 60 g', 'Aguacate ≈ ½', 'Huevo (1)', 'Tomate'], kcal: 410, range: '360–470', conf: 'media', c: 40, p: 22, f: 38, img: 'm5', status: 'pending', fresh: true };
      C.REVIEW.unshift(item); state.photo = null; rerender();
      $('#phone').insertAdjacentHTML('beforeend', `<div class="toast" id="toast">${ic('circle-check')}<div><b>Comida registrada</b><div class="tiny" style="opacity:.7">Laura revisará la estimación</div></div></div>`);
      setTimeout(() => $('#toast')?.remove(), 2600);
    } else if (a === 'review-ok' || a === 'review-adj') {
      const r = C.REVIEW.find((x) => x.id === v);
      r.status = a === 'review-ok' ? 'ok' : 'adj'; if (a === 'review-adj') r.kcal = Math.round(r.kcal * 0.93 / 10) * 10; r.fresh = false; rerender();
    }
  });
  document.addEventListener('input', (e) => {
    const pk = e.target.dataset.plan;
    if (pk) { planDraft[pk] = e.target.value; return; }
    if (e.target.dataset.meal !== undefined) {
      planDraft.meals[+e.target.dataset.meal][e.target.dataset.k] = e.target.value;
      const el = $('#plan-tot'); if (el) el.textContent = fmt(planDraft.meals.reduce((a2, m) => a2 + (+m.kcal || 0), 0));
      return;
    }
    const dk = e.target.dataset.draft;
    if (dk) { draft[dk] = e.target.value; if (dk === 'rpe') $('#rpe-v').textContent = e.target.value + '/10'; return; }
    const k = e.target.dataset.reg;
    if (!k) return;
    const el = $('#v-' + k);
    if (el) el.textContent = k === 'horas' ? fmt(+e.target.value, 1) + ' h' : e.target.value + '/10';
  });
  window.addEventListener('hashchange', () => { state.cal.sel = null; state.photo = null; state.modal = null; route(); });

  window.CycApp = { route, state };
  route();
})();
