/* CYCLICA · Datos ficticios de la demo.
   Todo se genera aquí de forma determinista (mismos datos en cada carga).
   Fecha de la demo fija: 18 de diciembre de 2026 (día de la jornada). */
(function () {
  const TODAY = new Date(2026, 11, 18);
  const DAY = 86400000;

  // Generador pseudoaleatorio con semilla, para que la demo sea siempre igual
  function rng(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }
  const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const addDays = (d, n) => new Date(d.getTime() + n * DAY);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const round = (v, n = 0) => Math.round(v * 10 ** n) / 10 ** n;

  const PHASES = {
    menstrual: { label: 'Menstrual', short: 'Menstrual', color: 'var(--phase-menstrual)' },
    folicular: { label: 'Folicular', short: 'Folicular', color: 'var(--phase-folicular)' },
    ovulatoria: { label: 'Ovulatoria', short: 'Ovulatoria', color: 'var(--phase-ovulatoria)' },
    lutea: { label: 'Lútea', short: 'Lútea', color: 'var(--phase-lutea)' },
  };

  function phaseOf(day, len) {
    const ov = len - 14; // la ovulación ocurre ~14 días antes de la siguiente regla
    if (day <= 5) return 'menstrual';
    if (day < ov - 1) return 'folicular';
    if (day <= ov + 1) return 'ovulatoria';
    return 'lutea';
  }

  // Semana tipo de una mediofondista (lunes = 1)
  const WEEK_MEDIOFONDO = {
    1: { type: 'Rodaje suave', icon: 'footprints', dur: 50, int: 4 },
    2: { type: 'Series en pista', icon: 'gauge', dur: 75, int: 8 },
    3: { type: 'Fuerza en gimnasio', icon: 'dumbbell', dur: 60, int: 6 },
    4: { type: 'Tempo', icon: 'activity', dur: 60, int: 7 },
    5: null,
    6: { type: 'Cuestas', icon: 'activity', dur: 70, int: 8 },
    0: { type: 'Tirada larga', icon: 'footprints', dur: 90, int: 5 },
  };

  /* ---------- Paula Ruiz: 4 meses de datos diarios ---------- */
  function buildAthleteDays(opts) {
    const r = rng(opts.seed);
    // Ciclos hacia atrás desde el actual (el actual empezó opts.cycleStartOffset días antes de hoy)
    const lens = opts.cycleLens; // del más antiguo al más reciente (sin contar el actual)
    const currentLen = opts.currentLen;
    const starts = [];
    let start = addDays(TODAY, -(opts.currentDay - 1));
    starts.unshift({ start, len: currentLen, current: true });
    for (let i = lens.length - 1; i >= 0; i--) {
      start = addDays(start, -lens[i]);
      starts.unshift({ start, len: lens[i] });
    }
    const first = starts[0].start;
    const days = [];
    const endPlan = addDays(TODAY, 21);
    let cycleIdx = 0;
    for (let d = new Date(first); d <= endPlan; d = addDays(d, 1)) {
      while (cycleIdx < starts.length - 1 && d >= starts[cycleIdx + 1].start) cycleIdx++;
      const c = starts[cycleIdx];
      let cd = Math.round((d - c.start) / DAY) + 1;
      let len = c.len;
      // Más allá del ciclo actual (planificación futura) seguimos contando como ciclo previsto
      if (cd > len) { cd = ((cd - 1) % len) + 1; }
      const phase = phaseOf(cd, len);
      const future = d > TODAY;
      const dow = d.getDay();
      const plan = opts.week[dow];
      const weeksAgo = Math.round((TODAY - d) / DAY / 7);
      // La disponibilidad energética cae en las últimas semanas (historia de la demo)
      const eaTrend = opts.eaBase - (weeksAgo < opts.eaDropWeeks ? (opts.eaDropWeeks - weeksAgo) * opts.eaDropPerWeek : 0);
      const late = phase === 'lutea' && cd > len - 5;
      const early = cd <= 3;
      const bleeding = cd <= 5 ? [3, 4, 3, 2, 1][cd - 1] : 0;
      const symptoms = [];
      if (cd <= 2) symptoms.push('Dolor abdominal');
      if (cd === 1 && r() > 0.4) symptoms.push('Cefalea');
      if (late && r() > 0.45) symptoms.push('Hinchazón');
      if (late && r() > 0.6) symptoms.push('Sensibilidad mamaria');
      if (late && r() > 0.7) symptoms.push('Irritabilidad');
      let training = null;
      if (plan) {
        const dur = plan.dur + Math.round((r() - 0.5) * 10);
        const rpeBase = plan.int - 0.5 + r();
        const rpe = clamp(round(rpeBase + (early ? 1.2 : 0) + (late ? 0.5 : 0), 0), 1, 10);
        training = {
          type: plan.type, icon: plan.icon, dur, int: plan.int,
          load: Math.round(dur * (plan.int / 10) * 1.6 + r() * 6),
          rpe: future ? null : rpe,
          rpeRaw: future ? null : rpeBase + (early ? 1.2 : 0) + (late ? 0.5 : 0),
          source: dow === 2 || dow === 4 ? 'TrainingPeaks' : 'Intervals.icu',
          planned: future,
        };
      }
      const hrv = round(opts.hrv + (r() - 0.5) * 8 - (late ? 6 : 0) - (early ? 3 : 0) - (weeksAgo < 4 ? 3 : 0), 0);
      const sleepH = round(clamp(7.6 + (r() - 0.5) * 1.2 - (late ? 0.6 : 0), 5.5, 9.2), 1);
      const sleepQ = clamp(Math.round(7.5 + (r() - 0.5) * 2 - (late ? 1.3 : 0)), 3, 10);
      const fatigue = clamp(Math.round(4 + (training ? training.load / 40 : -1) + (early ? 1.5 : 0) + (late ? 1 : 0) + (weeksAgo < 4 ? 1 : 0) + (r() - 0.5) * 2), 1, 10);
      const mood = clamp(Math.round(7.4 - (late ? 1.5 : 0) - (early ? 0.8 : 0) + (r() - 0.5) * 2), 2, 10);
      const energy = clamp(Math.round(7.2 - (early ? 1.3 : 0) - (weeksAgo < 4 ? 1 : 0) + (r() - 0.5) * 2), 2, 10);
      const exKcal = training ? Math.round(training.dur * (8 + training.load / training.dur * 3)) : 0;
      const ea = round(clamp(eaTrend + (r() - 0.5) * 6, 18, 55), 1);
      const kcalIn = Math.round(ea * opts.ffm + exKcal);
      days.push({
        date: iso(d), d: new Date(d), cycleDay: cd, cycleLen: len, cycleIndex: cycleIdx,
        phase, bleeding, symptoms, training, future,
        hrv, rhr: round(opts.rhr + (late ? 2 : 0) + (r() - 0.5) * 3, 0), sleepH, sleepQ,
        fatigue, mood, energy, recovery: clamp(Math.round(10 - fatigue * 0.6 + sleepQ * 0.3 + (r() - 0.5)), 1, 10),
        kcalIn, exKcal, ea,
        macros: { p: Math.round(22 + (r() - 0.5) * 4), c: Math.round(opts.carb + (r() - 0.5) * 6 - (weeksAgo < 5 ? 4 : 0)), f: 0 },
      });
      const last = days[days.length - 1];
      last.macros.f = 100 - last.macros.p - last.macros.c;
    }
    return { days, cycles: starts.map((c) => ({ start: iso(c.start), len: c.len, current: !!c.current })) };
  }

  const paulaData = buildAthleteDays({
    seed: 7, currentDay: 9, currentLen: 33, cycleLens: [29, 30, 32, 34],
    week: WEEK_MEDIOFONDO, hrv: 72, rhr: 48, ffm: 44, carb: 52,
    eaBase: 40, eaDropWeeks: 6, eaDropPerWeek: 2.2,
  });

  const ATHLETES = [
    {
      id: 'paula', name: 'Paula Ruiz', initials: 'PR', age: 26, sport: 'Atletismo · 1500 m', discipline: 'Mediofondo',
      risk: 'orange', cycleDay: 9, phase: 'folicular', load: 412, loadTrend: +6, recovery: 'down', alerts: 3, adherence: 94,
      mass: 54, ffm: 44, coach: 'Itziar Gómez', nutritionist: 'Laura Benítez',
    },
    { id: 'lucia', name: 'Lucía Martín', initials: 'LM', age: 29, sport: 'Atletismo · 10.000 m', discipline: 'Fondo', risk: 'green', cycleDay: 21, phase: 'lutea', load: 468, loadTrend: +2, recovery: 'flat', alerts: 0, adherence: 88 },
    { id: 'ane', name: 'Ane Etxeberria', initials: 'AE', age: 24, sport: 'Ciclismo en ruta', discipline: 'Ciclismo', risk: 'green', cycleDay: 4, phase: 'menstrual', load: 655, loadTrend: -4, recovery: 'up', alerts: 0, adherence: 97 },
    { id: 'marta', name: 'Marta Gil', initials: 'MG', age: 31, sport: 'Triatlón · media distancia', discipline: 'Triatlón', risk: 'yellow', cycleDay: 16, phase: 'ovulatoria', load: 590, loadTrend: +11, recovery: 'down', alerts: 1, adherence: 81 },
    { id: 'irene', name: 'Irene Soto', initials: 'IS', age: 20, sport: 'Atletismo · 800 m', discipline: 'Mediofondo', risk: 'orange', cycleDay: 38, phase: 'lutea', load: 380, loadTrend: +3, recovery: 'down', alerts: 2, adherence: 76, irregular: true },
    { id: 'carla', name: 'Carla Romero', initials: 'CR', age: 27, sport: 'Atletismo · maratón', discipline: 'Fondo', risk: 'red', cycleDay: null, phase: null, load: 520, loadTrend: +9, recovery: 'down', alerts: 4, adherence: 69, amenorrhea: 112 },
  ];

  const RISK = {
    green: { label: 'Verde', text: 'Riesgo nulo o muy bajo', short: 'Nulo/muy bajo', icon: 'circle-check', order: 0 },
    yellow: { label: 'Amarillo', text: 'Riesgo leve', short: 'Leve', icon: 'info', order: 1 },
    orange: { label: 'Naranja', text: 'Riesgo moderado-alto', short: 'Moderado-alto', icon: 'triangle-alert', order: 2 },
    red: { label: 'Rojo', text: 'Riesgo muy alto o grave', short: 'Muy alto/grave', icon: 'circle-alert', order: 3 },
  };

  /* ---------- Panel REDs de Paula ---------- */
  const REDS = {
    level: 'orange',
    updated: '16 dic 2026',
    history: [
      { m: 'Jul', l: 'green' }, { m: 'Ago', l: 'green' }, { m: 'Sep', l: 'yellow' },
      { m: 'Oct', l: 'yellow' }, { m: 'Nov', l: 'yellow' }, { m: 'Dic', l: 'orange' },
    ],
    areas: [
      {
        name: 'Función menstrual', icon: 'droplet', items: [
          { k: 'Regularidad del ciclo', v: 'Ciclos que se alargan: 29 → 34 días', s: 'warn', date: '10 dic' },
          { k: 'Días desde la última regla', v: '9 días', s: 'ok', date: '18 dic' },
          { k: 'Uso de anticonceptivos hormonales', v: 'No', s: 'ok', date: 'sep' },
        ],
      },
      {
        name: 'Disponibilidad energética', icon: 'flame', items: [
          { k: 'Disponibilidad energética (media 14 días)', v: 'Baja · por debajo de su rango habitual', s: 'alert', date: '17 dic' },
          { k: 'Ingesta de hidratos los días de series', v: 'Por debajo del plan', s: 'warn', date: '17 dic' },
          { k: 'Variación de peso (8 semanas)', v: '−1,6 kg', s: 'warn', date: '15 dic' },
        ],
      },
      {
        name: 'Salud ósea', icon: 'bone', items: [
          { k: 'Densitometría (DXA)', v: 'Z-score −0,8 (lumbar)', s: 'ok', date: 'mar 2026' },
          { k: 'Antecedente de fracturas por estrés', v: '1 (metatarsiano, 2024)', s: 'warn', date: 'historial' },
        ],
      },
      {
        name: 'Marcadores clínicos', icon: 'flask-conical', items: [
          { k: 'T3 libre', v: '2,6 pg/mL · límite bajo', s: 'warn', date: '28 nov' },
          { k: 'Ferritina', v: '22 ng/mL', s: 'alert', date: '28 nov' },
          { k: 'Perfil lipídico (LDL)', v: '118 mg/dL', s: 'ok', date: '28 nov' },
        ],
      },
      {
        name: 'Rendimiento y bienestar', icon: 'heart-pulse', items: [
          { k: 'Fatiga percibida (7 días)', v: 'Al alza: 6,8 / 10', s: 'warn', date: '18 dic' },
          { k: 'Calidad del sueño', v: '7,1 / 10', s: 'ok', date: '18 dic' },
          { k: 'Estado de ánimo', v: 'Estable', s: 'ok', date: '18 dic' },
          { k: 'Lesiones (6 meses)', v: 'Ninguna', s: 'ok', date: '18 dic' },
        ],
      },
    ],
    signals: [
      { date: '17 dic', text: 'Disponibilidad energética baja 9 de los últimos 14 días', s: 'alert' },
      { date: '10 dic', text: 'Ciclo de 34 días: el más largo de sus últimos 5 ciclos', s: 'warn' },
      { date: '28 nov', text: 'Ferritina en 22 ng/mL en la analítica de control', s: 'alert' },
      { date: '21 nov', text: 'HRV por debajo de su media 6 días seguidos', s: 'warn' },
      { date: '03 nov', text: 'Peso −1,2 kg en 4 semanas sin cambio de plan', s: 'warn' },
    ],
  };

  const MEALS = [
    { t: 'Desayuno', time: '07:40', name: 'Avena con yogur, plátano y nueces', p: 18, c: 62, f: 20, kcal: 540, img: 'm1' },
    { t: 'Postentreno', time: '10:15', name: 'Batido de leche, cacao y fresas', p: 30, c: 55, f: 15, kcal: 310, img: 'm2' },
    { t: 'Comida', time: '14:00', name: 'Arroz con pollo, calabacín y aceite de oliva', p: 27, c: 48, f: 25, kcal: 690, img: 'm3' },
    { t: 'Merienda', time: '17:30', name: 'Tostada integral con hummus', p: 14, c: 58, f: 28, kcal: 280, img: 'm4' },
  ];
  const PLAN = { p: 20, c: 55, f: 25, kcal: 2650, label: 'Plan de Laura Benítez · semana de carga' };

  const NOTES = [
    { who: 'Itziar Gómez', role: 'Entrenadora', when: '17 dic · 19:02', text: 'He visto el aviso de disponibilidad energética. Esta semana bajo el volumen del sábado y mantengo las series del martes. ¿Lo veis bien?' },
    { who: 'Laura Benítez', role: 'Nutricionista', when: '17 dic · 20:15', text: 'Sí. Ajusto el plan: más hidratos antes y después de las series y una merienda extra los días dobles. Lo reviso con Paula el viernes.' },
    { who: 'Dra. Elena Prieto', role: 'Ginecóloga deportiva', when: '18 dic · 09:30', text: 'Con la ferritina en 22 y los ciclos alargándose, propongo consulta la semana que viene y repetir analítica en 6 semanas.' },
  ];

  const CONNECTIONS = [
    { name: 'Garmin', kind: 'Reloj y sensores', on: true, last: 'hace 12 min' },
    { name: 'Intervals.icu', kind: 'Carga y planificación', on: true, last: 'hace 1 h' },
    { name: 'TrainingPeaks', kind: 'Planificación de la entrenadora', on: true, last: 'hace 3 h' },
    { name: 'INDYA', kind: 'Plan nutricional', on: true, last: 'hoy, 08:00' },
    { name: 'Polar', kind: 'Reloj y sensores', on: false },
    { name: 'Apple Health', kind: 'Salud del iPhone', on: false },
    { name: 'Google Health Connect', kind: 'Salud de Android', on: false },
  ];

  const PATTERNS = [
    { icon: 'gauge', title: 'Tu esfuerzo percibido sube al inicio del ciclo', text: 'En tus últimos 4 ciclos, tu RPE en sesiones parecidas sube de media <b>1,2 puntos</b> los días 1 a 3.', conf: '4 ciclos' },
    { icon: 'heart-pulse', title: 'Tu HRV baja los últimos días del ciclo', text: 'En tus datos, la HRV cae unos <b>6 ms</b> los 5 días previos a la regla, y el sueño empeora.', conf: '4 ciclos' },
    { icon: 'flame', title: 'Tu energía baja cuando bajan los hidratos', text: 'Parece que los días de series con menos hidratos de los planificados, tu fatiga del día siguiente es <b>1,4 puntos</b> mayor.', conf: '6 semanas' },
  ];

  window.CYC = {
    TODAY, iso, addDays, PHASES, RISK, ATHLETES, REDS, MEALS, PLAN, NOTES, CONNECTIONS, PATTERNS,
    paula: paulaData,
    build: buildAthleteDays, WEEK_MEDIOFONDO,
    paulaToday: paulaData.days.find((x) => x.date === iso(TODAY)),
  };
})();

/* ---------- Nutrición: pauta y comidas por revisar ---------- */
(function () {
  const C = window.CYC;
  C.MEAL_PLAN = {
    title: 'Pauta · día de series', by: 'Laura Benítez', kcal: 2720, updated: '17 dic',
    meals: [
      { t: 'Desayuno', time: '07:30', items: 'Avena (60 g) con leche, plátano y miel', kcal: 520, c: 62, p: 16, f: 22, done: true },
      { t: 'Antes de entrenar', time: '09:15', items: 'Tostada blanca con mermelada', kcal: 180, c: 80, p: 10, f: 10, done: true },
      { t: 'Recuperación', time: '11:00', items: 'Batido de leche, cacao y plátano', kcal: 330, c: 58, p: 27, f: 15, done: true },
      { t: 'Comida', time: '14:00', items: 'Pasta (100 g) con pollo, verduras y aceite de oliva', kcal: 780, c: 55, p: 25, f: 20, done: false },
      { t: 'Merienda', time: '17:30', items: 'Yogur griego con frutos rojos y nueces', kcal: 290, c: 35, p: 30, f: 35, done: false },
      { t: 'Cena', time: '21:00', items: 'Salmón, patata cocida y ensalada', kcal: 620, c: 40, p: 30, f: 30, done: false },
    ],
  };
  C.REVIEW = [
    { id: 'r1', who: 'paula', t: 'Desayuno', time: 'hoy · 07:40', name: 'Avena con yogur, plátano y nueces', items: ['Avena ≈ 60 g', 'Yogur natural', 'Plátano', 'Nueces ≈ 15 g'], kcal: 540, range: '490–600', conf: 'alta', c: 62, p: 18, f: 20, img: 'm1', status: 'ok' },
    { id: 'r2', who: 'paula', t: 'Postentreno', time: 'hoy · 10:15', name: 'Batido de leche, cacao y fresas', items: ['Leche ≈ 300 ml', 'Cacao', 'Fresas'], kcal: 310, range: '270–350', conf: 'alta', c: 55, p: 30, f: 15, img: 'm2', status: 'pending' },
    { id: 'r3', who: 'irene', t: 'Comida', time: 'hoy · 14:10', name: 'Ensalada de quinoa con atún', items: ['Quinoa ≈ 60 g', 'Atún', 'Tomate y pepino', 'Aceite de oliva'], kcal: 470, range: '400–540', conf: 'media', c: 42, p: 28, f: 30, img: 'm3', status: 'pending' },
    { id: 'r4', who: 'marta', t: 'Cena', time: 'ayer · 21:30', name: 'Tortilla francesa con pan y fruta', items: ['Huevos (2)', 'Pan ≈ 60 g', 'Manzana'], kcal: 450, range: '400–510', conf: 'alta', c: 45, p: 25, f: 30, img: 'm4', status: 'pending' },
  ];
  C.NUTRI_TEAM = {
    paula: { plan: 'Semana de carga', adherence: 82, kcalIn: 1890, kcalTarget: 2650, ea: 'Vigilar', eaVal: '28,6' },
    lucia: { plan: 'Mantenimiento', adherence: 91, kcalIn: 2580, kcalTarget: 2600, ea: 'Adecuada', eaVal: '45,1' },
    ane: { plan: 'Bloque de volumen', adherence: 95, kcalIn: 3150, kcalTarget: 3100, ea: 'Adecuada', eaVal: '46,8' },
    marta: { plan: 'Pretemporada triatlón', adherence: 79, kcalIn: 2420, kcalTarget: 2750, ea: 'Vigilar', eaVal: '38,2' },
    irene: { plan: 'Recuperación de peso', adherence: 70, kcalIn: 1980, kcalTarget: 2400, ea: 'Vigilar', eaVal: '33,4' },
    carla: { plan: 'Aumento de disponibilidad', adherence: 64, kcalIn: 1850, kcalTarget: 2700, ea: 'Baja', eaVal: '24,9' },
  };
  // Una sesión ya creada en Cyclica por la entrenadora (convive con las importadas)
  const d17 = C.paula.days.find((x) => x.date === '2026-12-17');
  if (d17 && d17.training) Object.assign(d17.training, { source: 'Cyclica', by: 'Itziar Gómez', title: 'Tempo 3 × 10′ a ritmo umbral' });
})();
