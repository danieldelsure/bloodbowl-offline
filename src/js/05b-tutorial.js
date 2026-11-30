  /* =====================================================================
     Modo "Aprender a jugar": lecciones guiadas sobre el mismo motor del juego.
     Cada lección arma una situación, muestra un cartel con pasos y objetivos,
     y se resuelve sola cuando el jugador cumple el objetivo.
     ===================================================================== */
  const DONE_KEY = 'bbTutDone';
  const tutDoneGet = () => { try { return JSON.parse(localStorage.getItem(DONE_KEY) || '[]'); } catch (e) { return []; } };
  function tutDoneMark(t) { try { const d = tutDoneGet(); if (!d.includes(t)) { d.push(t); localStorage.setItem(DONE_KEY, JSON.stringify(d)); } } catch (e) { /* sin almacenamiento */ } }
  const STAR_KEY = 'bbChalStars';
  const starsGet = () => { try { return JSON.parse(localStorage.getItem(STAR_KEY) || '{}') || {}; } catch (e) { return {}; } };
  function starsMark(t, n) { try { const d = starsGet(); if ((d[t] || 0) < n) { d[t] = n; localStorage.setItem(STAR_KEY, JSON.stringify(d)); } } catch (e) { /* sin almacenamiento */ } }
  const starsFor = tries => tries <= 1 ? 3 : tries <= 3 ? 2 : 1;
  const starTxt = n => '★'.repeat(n) + '☆'.repeat(3 - n);
  function chalProgressDownload() {
    const o = { app: 'bbchile', v: 1, tipo: 'desafios', t: Date.now(), done: tutDoneGet(), stars: starsGet() };
    const d = new Date(), z = n => String(n).padStart(2, '0');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(o)], { type: 'application/json' }));
    a.download = `bbchile-desafios-${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}.json`;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  async function chalProgressLoad() {
    const txt = await pickFile(); if (txt == null) return;
    let o = null; try { o = JSON.parse(txt); } catch (e) {}
    if (!o || o.app !== 'bbchile' || o.tipo !== 'desafios' || !Array.isArray(o.done) || typeof o.stars !== 'object') { await ask('<h2>Archivo no válido</h2><p>Ese archivo no es un progreso de desafíos de este juego.</p>', [{ label: 'Volver', value: 1, primary: true }]); return; }
    const titles = new Set(LESSONS.map(l => l.title));
    o.done.filter(t => titles.has(t)).forEach(tutDoneMark);
    Object.keys(o.stars).filter(t => titles.has(t)).forEach(t => starsMark(t, Math.max(1, Math.min(3, +o.stars[t] || 0))));
    await ask('<h2>Progreso cargado</h2><p>Se sumó a lo que ya tenías: queda lo mejor de cada desafío.</p>', [{ label: 'Listo', value: 1, primary: true }]);
  }
  const tut = { on: false, L: null, i: 0, state: 'idle', timer: null, res: null, hide: false };
  const TP = (team, sheet, x, y) => {
    const p = G.teams[team].players.find(q => q.sheet === sheet && q.loc === 'reserve');
    p.loc = 'pitch'; p.x = x; p.y = y; p.state = 'standing'; return p;
  };
  const TPx = (team, x, y) => { const p = G.teams[team].players.find(q => q.loc === 'reserve' && !q.big); p.loc = 'pitch'; p.x = x; p.y = y; p.state = 'standing'; return p; };
  const giveBall = p => { G.ball.carrier = p; G.ball.x = p.x; G.ball.y = p.y; };
  const looseBall = (x, y) => { G.ball.carrier = null; G.ball.x = x; G.ball.y = y; };
  const at = (p, x, y) => p.loc === 'pitch' && p.x === x && p.y === y;
  const sq = (...a) => a;

  /* guía de dados de bloqueo (cartel y glosario) */
  const DICE_INFO = [
    ['skull', 'Atacante cae', 'El atacante cae. Es turnover.', '1 de 6'],
    ['both', 'Ambos caen', 'Caen los dos. Es turnover para ti, salvo que tengas <i>Block</i> (entonces no caes). Si el rival tiene <i>Block</i>, tampoco cae.', '1 de 6'],
    ['push', 'Empujón', 'El rival retrocede una casilla. Nadie cae.', '2 de 6'],
    ['stumble', 'Tropiezo', 'Empujón, y el rival cae salvo que tenga <i>Dodge</i>.', '1 de 6'],
    ['pow', '¡POW!', 'El rival es empujado y cae.', '1 de 6']
  ];
  const diceStrip = () => '<div class="dg">' + DICE_INFO.map(d => `<div><img src="${ASSETS['d_' + d[0]]}" alt="">${d[1]}</div>`).join('') + '</div>';
  const diceGlossary = () => '<h2>Los dados de bloqueo</h2><table><tr><th></th><th>Cara</th><th>Qué pasa</th><th class="n">Por dado</th></tr>' + DICE_INFO.map(d => `<tr><td><img src="${ASSETS['d_' + d[0]]}" alt="" width="30" height="30" style="image-rendering:pixelated"></td><td>${d[1]}</td><td>${d[2]}</td><td class="n">${d[3]}</td></tr>`).join('') + '</table>' +
    '<p><b>Cuántos dados se tiran</b> (se comparan las Fuerzas, con las asistencias ya sumadas):</p><table><tr><td>Fuerzas iguales</td><td>1 dado</td><td>eliges tú</td></tr><tr><td>Atacante más fuerte</td><td>2 dados</td><td>eliges tú</td></tr><tr><td>Atacante con más del doble</td><td>3 dados</td><td>eliges tú</td></tr><tr><td>Atacante más débil</td><td>2 dados</td><td>elige el rival</td></tr><tr><td>Atacante con menos de la mitad</td><td>3 dados</td><td>elige el rival</td></tr></table>' +
    '<p><b>Riesgo de turnover</b> por bloqueo (cae el atacante), sin reroll. Primero evita la calavera, después busca derribar:</p><table><tr><th></th><th class="n">Sin Block</th><th class="n">Con Block</th></tr><tr><td>3 dados, eliges tú</td><td class="n">1 de 27</td><td class="n">1 de 200</td></tr><tr><td>2 dados, eliges tú</td><td class="n">1 de 9</td><td class="n">1 de 36</td></tr><tr><td>1 dado</td><td class="n">1 de 3</td><td class="n">1 de 6</td></tr><tr><td>2 dados, elige el rival</td><td class="n">5 de 9</td><td class="n">3 de 10</td></tr><tr><td>3 dados, elige el rival</td><td class="n">7 de 10</td><td class="n">2 de 5</td></tr></table>' +
    '<p class="sub">Esquivar y recoger: tiras un dado de 6 y necesitas tu Agilidad o más. Cada rival que marque la casilla de destino suma 1 al número que necesitas. Un 6 siempre sale bien y un 1 siempre falla.</p>';
  /* formaciones y demostraciones: se ven armadas en la cancha, con un selector en el cartel */
  const FORM_RULES = 'Al armar la formación se exige tener <b>al menos 3 jugadores en la línea de scrimmage</b> (si tienes) y <b>no más de 2 en cada banda lateral</b> (las franjas de arriba y abajo).';
  const clearT = ti => { for (const p of G.teams[ti].players) if (p.loc === 'pitch') { p.loc = 'reserve'; p.x = p.y = -1; p.state = 'standing'; } };
  function showForm(kind, key) {
    const att = kind === 'att'; clearT(0); clearT(1); autoSetup(1, att);   // si yo ataco, los orcos patean
    if (FORMS[kind][key].slots) planSetup(0, !att, key); else autoSetup(0, !att);
    G.ball.carrier = null; G.ball.x = G.ball.y = -1; refresh(); draw();
  }
  /* demostración con posiciones a mano: humanos, orcos (si no se da, los orcos reciben con su formación normal) */
  function demo(hum, orc) {
    clearT(0); clearT(1); if (orc) orc.forEach(([x, y]) => TPx(1, x, y)); else autoSetup(1, false);
    hum.forEach(([x, y]) => TPx(0, x, y)); G.ball.carrier = null; G.ball.x = G.ball.y = -1; refresh(); draw();
  }
  const formItems = (kind, keys, notes) => keys.map(k => ({ k, name: FORMS[kind][k].name, note: notes[k], show: () => showForm(kind, k) }));
  const INFO_ATT = { items: formItems('att', ['front', 'cage', 'spread', 'flank'], {
    front: 'Todos al frente para pegar en el primer turno. Buena si tu equipo pega más fuerte que el rival.',
    cage: 'Cinco al frente y el resto cerca del portador. La más segura para controlar el balón.',
    spread: 'Línea abierta y receptores en las bandas. Para equipos de pase y velocidad, con más riesgo.',
    flank: 'Ocho jugadores cargan por una banda (la del lado con menos rivales). Rápida.' }),
    tip: 'si dudas, <b>Cage lento</b>. Con un equipo veloz y buenos receptores, prueba <b>Abierto</b>. <b>Frente completo</b> solo si te sobra fuerza.' };
  const INFO_DEF = { items: formItems('def', ['std', 'five', 'chev', 'zigg', 'bunk', 'mixed', 'wall', 'wide', 'open', 'deep'], {
    std: 'Tres en la línea, pantalla ancha a dos casillas y los valiosos atrás. Sirve casi siempre.',
    five: 'El "bote": tres al frente, tres en tercera línea y los cinco más valiosos protegidos. Muy sólida, pero cede las bandas.',
    chev: 'Línea corta al centro y una "V" detrás. Mezcla control, protección y reacción. Depende de que la línea aguante.',
    zigg: 'Como el chevron, con más control del medio campo. Deja sin protección al seguro de la tercera columna.',
    bunk: 'Protege varios seguros y deja solo cuatro expuestos, con control de las bandas. Buena en el primer turno.',
    mixed: 'Línea a un lado y fondo asimétrico. Buena si pateas con Kick y el rival no pasa bien. Se puede invertir.',
    wall: 'Todo compacto al centro. Fuerte de frente, débil por las bandas.',
    wide: 'Línea abierta: al rival le cuesta juntar asistencias, pero deja huecos.',
    open: 'Deja huecos para que no armen un cage. Los obliga a arriesgar el balón.',
    deep: 'Todos lejos del rival. Casi no hay bajas, pero cedes campo.' }),
    tip: 'si dudas, <b>Estándar</b> o el <b>bote</b> (Regla de cinco). Contra un equipo que pega mucho, <b>Retaguardia</b> evita regalar bajas. Contra un cage, <b>Medio abierto</b>. Los <b>búnkers</b> y el <b>chevron</b> son los más usados en el primer turno.' };
  /* fases del partido, de la previa al postpartido (orden según el reglamento Season 3 / BB2025), para jugar en mesa */
  const emptyP = () => { clearT(0); clearT(1); G.ball.carrier = null; G.ball.x = G.ball.y = -1; refresh(); draw(); };
  const INFO_FASES = { noteFirst: true, items: [
    { k: 'f1', name: '1. Previa', note: 'Antes de poner nada en la mesa, en este orden: <b>1) Hinchas</b>: cada entrenador tira un D3 y suma sus Hinchas Fieles (da el Factor de Hinchada). <b>2) Clima</b>: entre los dos tiran 2D6 y se mira la tabla. <b>3) Jornaleros</b>: si un equipo no puede poner 11 jugadores, toma jugadores temporales. <b>4) Incentivos</b>: se compran con el Tesoro y/o la Caja Chica (estrellas, sobornos, etc.). <b>5) Quién patea</b>: moneda o dados.', show: emptyP },
    { k: 'f2', name: '2. Sorteo', note: 'El ganador del sorteo elige: <b>patear</b> (defiende) o <b>recibir</b> (ataca). Quien patea arma primero su defensa; luego arma el que recibe. En la segunda mitad se invierten los papeles: patea el equipo que recibió al comienzo.', show: emptyP },
    { k: 'f3', name: '3. Formaciones', note: 'Cada entrada empieza con los 11 jugadores (o los que tengas) puestos en tu mitad. Quien patea arma <b>primero</b>, después el que recibe. Reglas: <b>al menos 3 jugadores en la línea de scrimmage</b> (si tienes) y <b>no más de 2 en cada banda lateral</b>. Aquí ves una defensa estándar frente a una formación de cage.', show: () => { clearT(0); clearT(1); autoSetup(1, true); autoSetup(0, false); G.ball.carrier = null; G.ball.x = G.ball.y = -1; refresh(); draw(); } },
    { k: 'f4', name: '4. La patada', note: 'Quien patea elige una casilla en la mitad rival y tira <b>un D8 (dirección) y un D6 (casillas)</b> para ver dónde se desvía el balón. Si cae fuera de la cancha o en la mitad del pateador, es <b>touchback</b>: el que recibe entrega el balón a uno de sus jugadores. Todavía no cae: primero viene el evento.', show: () => { clearT(0); clearT(1); autoSetup(1, true); autoSetup(0, false); G.ball.carrier = null; G.ball.x = G.ball.y = -1; refresh(); draw(); } },
    { k: 'f5', name: '5. Evento', note: 'Se tiran <b>2D6</b> en la tabla de eventos (2 el árbitro, 3 tiempo muerto, 4 defensa sólida, 5 patada alta, 6 hinchada, 7 entrenamiento, 8 clima, 9 saque rápido, 10 carga, 11 colación, 12 invasión de campo). Se resuelve <b>antes</b> de que el balón caiga. Después el balón aterriza: quien lo recibe en la casilla lo atrapa (tirada de Agilidad) o rebota.', show: emptyP },
    { k: 'f6', name: '6. Los turnos', note: 'Los turnos se alternan y <b>el equipo que recibe juega el primero</b> de cada entrada. En tu turno activas a cada jugador <b>una vez</b>: Mover, Bloquear, Blitz, Pase, Entrega, Falta o Asegurar el balón. Tienes <b>un reroll de equipo por turno</b>. El turno termina cuando terminas, o antes con un <b>turnover</b> (tu jugador cae por un bloqueo o esprint fallido, pierdes el balón, etc.).', show: () => { clearT(0); clearT(1); autoSetup(1, false); autoSetup(0, true); G.ball.carrier = null; G.ball.x = G.ball.y = -1; refresh(); draw(); } },
    { k: 'f7', name: '7. Fin entrada', note: 'Una entrada termina con un <b>touchdown</b> o al jugarse el último turno de la mitad. Después, en orden: <b>1) Armas secretas</b> (se revisa si los jugadores con ellas son expulsados). <b>2) Efectos de fin de entrada</b>. <b>3) Recuperar inconscientes</b>: cada jugador KO tira para volver a la reserva. <b>4) La entrada termina</b> y se arma la siguiente patada. Tras un touchdown, patea el equipo que anotó y recibe el que sufrió el punto.', show: emptyP },
    { k: 'f8', name: '8. Medio tiempo', note: 'Cada mitad tiene <b>8 turnos por entrenador</b>. Al terminar la primera mitad hay medio tiempo: se renuevan los rerolls de equipo y se arma la segunda parte con el patador invertido. Sigue el mismo ciclo: armar, patear, evento, turnos.', show: emptyP },
    { k: 'f9', name: '9. Postpartido', note: 'En liga se sigue este orden: <b>1) Anotar resultado y cobrar</b>. <b>2) Actualizar Hinchas Fieles</b>. <b>3) Mejora de jugadores</b> (SPP). <b>4) Contratar, despedir y retirar</b>. <b>5) Errores caros</b>. <b>6) Preparar el próximo partido</b>. En un torneo de equipos fijos, como el Torneo de Campeones, lo que cuenta es <b>anotar el resultado</b> para los puntos y el desempate.', show: emptyP }],
    tip: 'en mesa, deja siempre a la vista el <b>marcador de turno</b> y el de rerolls, y dile al rival qué evento de patada salió antes de soltar el balón. El orden importa: <b>previa, armar (patea primero el defensor), patada, evento, turnos</b>.' };
  const LOS3 = [[12, 6], [12, 7], [12, 8]];
  const INFO_PRIN = { items: [
    { k: 'line', name: 'Línea y espina', note: 'Todos en la misma fila con dos casillas vacías entre cada uno: sus zonas se tocan y se apoyan con asistencias. Cinco jugadores así (uno al centro, dos a 3 casillas y dos a 6) cubren todo el ancho: es la "espina" de la cancha. En las bandas, no te extiendas si el último jugador se puede empujar fácilmente.', show: () => demo(LOS3.concat([[9, 1], [9, 4], [9, 7], [9, 10], [9, 13]])) },
    { k: 'trap', name: 'Trampa', note: 'Parejas en diagonal. Cubren el mismo ancho que la línea y protegen a quien queda detrás, pero el jugador de adelante está solo si le hacen blitz: nadie lo asiste. Es la base del chevron.', show: () => demo(LOS3.concat([[9, 1], [8, 2], [9, 4], [8, 5], [9, 7], [8, 8], [9, 10], [8, 11]])) },
    { k: 'stack', name: 'Columna', note: 'Parejas una detrás de otra. Es la más difícil de abrir a empujones, pero cubre una casilla menos de ancho, y el de atrás no puede proteger ni vengar al de adelante.', show: () => demo(LOS3.concat([[9, 2], [8, 2], [9, 5], [8, 5], [9, 8], [8, 8], [9, 11], [8, 11]])) },
    { k: 'buddy', name: 'Compañeros', note: 'Que ningún jugador expuesto quede sin un compañero con zona sobre él. Si le hacen blitz y lo sacan, el compañero puede devolver el golpe y el rival se queda con menos opciones. Es una guía, no una regla.', show: () => demo(LOS3.concat([[10, 3], [9, 4], [10, 7], [9, 8], [10, 11], [9, 12]])) }],
    tip: 'una pantalla son dos compañeros con no más de dos casillas vacías entre ellos, de modo que sus zonas se tocan. <b>Un jugador marcado por un rival no cuenta como parte de la pantalla</b>, porque lo pueden tumbar o empujar. Pregúntate siempre: si le hacen blitz a este, ¿qué pasa?' };
  /* maniobras de ataque (basadas en bloodbowlstrategies.com): cada una con su posición de inicio y cómo queda unos turnos después */
  const col = (x, y0, y1) => { const r = []; for (let y = y0; y <= y1; y++) r.push([x, y]); return r; };
  function demoM(hum, orc, ball, down) {
    demo(hum, orc);
    (down || []).forEach(([x, y]) => { const q = playerAt(x, y); if (q) q.state = 'prone'; });
    if (ball) { const c = playerAt(ball[0], ball[1]); if (c) giveBall(c); }
    refresh(); draw();
  }
  const MAN_PACK = [].concat(col(12, 0, 3), col(11, 0, 3), col(10, 0, 2));
  const MAN_COLS = [].concat(...[1, 4, 7, 10, 13].map(y => [[13, y], [14, y]]));
  const INFO_MAN = { items: [
    { k: 'n1', name: 'Novato: el pack', note: 'Todo el equipo en una banda y a avanzar en bloque. Parece lo más lógico, y contra un rival novato puede funcionar.', show: () => demoM(MAN_PACK, col(13, 2, 12), [10, 1]) },
    { k: 'n2', name: 'Novato: te encierran', note: 'Contra un entrenador con experiencia, la defensa manda a sus jugadores libres al punto de ataque y te encierra contra la banda. Encerrado no puedes maniobrar, y si estás inmóvil, estás a la defensiva.', show: () => demoM(MAN_PACK, [].concat(col(13, 0, 5), col(14, 0, 4)), [10, 1]) },
    { k: 'i1', name: 'Intermedio: el plan', note: 'Superioridad numérica en un punto: seis jugadores cargan una banda y cuatro marcan a los defensores de la línea para clavarlos. Esa parte débil de tu línea tiene una misión: retener al máximo de rivales, porque si falla, la defensa solo tiene que debilitar su línea para reforzar el punto de ataque.', show: () => demoM([].concat(col(11, 0, 2), col(12, 0, 2), [[12, 3], [12, 5], [12, 7], [12, 9], [10, 1]]), col(13, 0, 10), [10, 1]) },
    { k: 'i2', name: 'Intermedio: después', note: 'Tras los primeros turnos la línea queda en diagonal: los rivales que marcaste son empujados hacia atrás con POW, Tropiezos y Empujones, y en el punto de ataque la defensa queda superada. Cuando se rompe, puedes anotar o aprovechar la ventaja para cazar al portador rival.', show: () => demoM([[12, 10], [13, 8], [14, 6], [15, 4], [14, 1], [15, 1], [16, 1], [14, 2], [15, 2], [17, 1]], [[13, 10], [14, 8], [15, 6], [16, 4], [18, 0], [18, 2], [20, 5], [20, 7], [20, 9]], [17, 1]) },
    { k: 'v1', name: 'Veterano: columnas', note: 'Una defensa en cinco columnas de dos cubre todo el ancho de la cancha con una sola zona de defensa por columna, y se la considera favorita aunque lances los once jugadores a un punto. Se vence con paciencia.', show: () => demoM([].concat(col(11, 5, 9), col(12, 5, 9), [[10, 7]]), MAN_COLS, [10, 7]) },
    { k: 'v2', name: 'Veterano: desgaste', note: 'Se ataca una sola columna y el desgaste hace el trabajo: tú eliges cuándo comprometer a tus mejores jugadores. Cuando la columna central cae, el grupo entra por el hueco sin dejar al portador solo.', show: () => demoM([].concat(col(11, 6, 8), col(12, 5, 9), [[13, 6], [13, 8], [10, 7]]), [].concat(...[1, 4, 10, 13].map(y => [[13, y], [14, y]])).concat([[13, 7], [14, 7]]), [12, 7], [[13, 7], [14, 7]]) }],
    tip: 'el principio general es <b>comprometer a todo el equipo en el ataque</b>: un equipo a medias pierde. Con una defensa de columnas, no te apures; con una línea completa, mejor un punto de ataque con clavadores que un pack hacia la banda.' };
  /* finta larga (basada en bloodbowlstrategies.com, "Pulling Off a Long Feint"): tres turnos, flancos opuestos */
  const FT_OR = [[15, 4], [16, 5], [16, 6], [16, 7], [16, 8], [16, 9], [15, 7], [15, 10]];
  const INFO_FINTA = { items: [
    { k: 'f1', name: 'El plan', note: 'Objetivo: anotar en <b>tres turnos</b>, ni más ni menos. Con dos, quedas expuesto a la contra; con cuatro, el rival ya se reorganizó. Aquí la defensa carga su peso al flanco superior, así que tu setup insinúa un ataque rápido por ahí. Los dos corredores van atrás: <b>R</b> recoge el balón y <b>L</b> espera para recibirlo.', show: () => demoM([[12, 1], [12, 2], [12, 4], [12, 5], [12, 6], [12, 7], [12, 9], [12, 12], [10, 5], [10, 7], [3, 7]], FT_OR.concat([[13, 6], [13, 7], [13, 8]]), [3, 7]) },
    { k: 'f2', name: 'Saque y entrega', note: 'R recoge el balón y se lo <b>entrega a L</b>. Como tienes que cubrir recoger y recibir con un reroll de equipo, evita gastarlo en esprints: un saque que caiga lejos de la zona sin esprints de entrega deshace o cambia la finta. Los Zombis hacen su trabajo en la línea y empujas a los caídos <b>poco hacia atrás</b>, porque luego correrás profundo y cada casilla cuenta.', show: () => demoM([[12, 1], [12, 2], [12, 4], [12, 5], [12, 6], [12, 7], [12, 9], [12, 12], [10, 5], [9, 6], [10, 7]], FT_OR.concat([[13, 7], [13, 8], [13, 9]]), [10, 7], [[13, 7], [13, 8], [13, 9]]) },
    { k: 'f3', name: 'Turno 1: la carga', note: 'Todo tu peso disponible va al flanco superior: L corre con el balón, y los Ghouls y Golems lo apoyan y hacen pantalla. Hasta mandas un Ghoul de sacrificio: si quieres que el rival muerda, tienes que <b>exponer algo jugoso</b>. Cuida que un solo Blitz no te corte la retaguardia, porque entonces tendrías que anotar en dos turnos.', show: () => demoM([[17, 1], [17, 2], [19, 3], [14, 3], [15, 3], [12, 5], [12, 6], [12, 7], [12, 9], [12, 10], [9, 6]], [[14, 5], [16, 5], [16, 6], [16, 7], [16, 8], [16, 9], [15, 7], [15, 10], [13, 7], [13, 8], [13, 9]], [17, 1], [[14, 5], [13, 7], [13, 8], [13, 9]]) },
    { k: 'f4', name: 'Turno 1: el rival muerde', note: 'Observa cómo reacciona el rival: aquí hace Blitz al Ghoul de sacrificio y mueve su equipo hacia tu finta, dejando pocos jugadores móviles al centro. No marcó a tus jugadores, lo que habría complicado todo. Esto <b>no basta</b> para abandonar la finta: sigue.', show: () => demoM([[17, 1], [17, 2], [20, 2], [14, 3], [15, 3], [12, 5], [12, 6], [12, 7], [12, 9], [12, 10], [9, 6]], [[19, 1], [20, 1], [19, 3], [20, 3], [16, 5], [19, 5], [16, 7], [18, 7], [13, 7], [13, 8], [13, 9]], [17, 1], [[20, 2]]) },
    { k: 'f5', name: 'Turno 2: el cambio de lado', note: 'L vuelve corriendo y <b>entrega el balón a R</b>, que corre por el flanco opuesto. Los Zombis bloquean y empujan las zonas de tackle fuera del camino de los Wights, que pasan a las casillas de apoyo. Esconde a tu segundo jugador móvil: si ven dos móviles a un lado y un lobo al centro, adivinan que harás media jaula por la otra banda.', show: () => demoM([[10, 6], [12, 6], [13, 8], [12, 9], [15, 9], [17, 9], [14, 3], [15, 3], [17, 2], [20, 2], [17, 13]], [[19, 1], [20, 1], [19, 3], [20, 3], [16, 5], [19, 5], [16, 7], [18, 7], [14, 7], [14, 8], [14, 9]], [17, 13], [[20, 2], [14, 7], [14, 8], [14, 9]]) },
    { k: 'f6', name: 'Consolidación', note: 'Antes de terminar el turno, marca primero a los rivales más peligrosos para R: <b>Tackle</b> si R tiene Esquivar, <b>Strip Ball</b> si no tiene Manos Seguras. Y si puedes, haz Blitz para dejarlos "embolsados": rivales caídos o marcados que necesitan dos esquivas o un Blitz para recuperar movilidad. El turno 3 es correr hacia el touchdown con un carril libre.', show: () => demoM([[10, 6], [12, 6], [13, 8], [12, 9], [15, 9], [17, 9], [15, 5], [17, 5], [17, 6], [20, 5], [17, 13]], [[19, 1], [20, 1], [19, 3], [20, 3], [19, 5], [16, 7], [18, 7], [15, 6], [14, 7], [14, 8], [14, 9]], [17, 13], [[15, 6], [14, 7], [14, 8], [14, 9]]) }],
    tip: 'ninguna jugada sale tan limpia como el diagrama: cualquier saque que caiga lejos o una mala tirada puede arruinarla. Estate listo para <b>alterar o abandonar la finta</b> sobre la marcha. Funciona mejor con equipos ágiles (Elfos, Humanos, Skaven) y jugadores con Esquivar y Atrapar, porque necesita entrega y a veces esquivas. Con tiempo de sobra y un rival flojo puedes intentar una <b>doble finta larga</b>.' };
  const ORC_BACK = [[16, 5], [16, 7], [16, 9]];
  const INFO_LOS = { items: [
    { k: '101', name: 'Línea 101', note: 'Los tres pegados al centro: la mejor forma de concentrar fuerza y evitar trucos. Para atacarla: un bloqueador frente a cada uno y un jugador de apoyo en cada extremo. Haz un primer golpe por un costado; cuando cae o es empujado, el que golpeó asiste al del medio.', show: () => demo([[12, 5], [12, 6], [12, 7], [12, 8], [12, 9], [10, 6], [10, 7], [10, 8]], [[13, 6], [13, 7], [13, 8]].concat(ORC_BACK)) },
    { k: '202', name: 'Línea 202', note: 'Dos huecos entre cada uno. La ven mucho los novatos y suele ser un error: le da al atacante el máximo de apoyo en cada bloqueo de línea y no controla más territorio.', show: () => demo([[12, 4], [12, 5], [12, 6], [12, 7], [12, 8], [12, 9], [12, 10], [10, 7]], [[13, 5], [13, 7], [13, 9]].concat(ORC_BACK)) },
    { k: '303', name: 'Línea 303', note: 'La más ancha: cubre más cancha, pero los tres quedan separados. Se puede rodear y bloquear a cada uno por su lado. Cuidado con gastar demasiados jugadores en bloqueos de 3 dados solo porque se puede.', show: () => demo([[12, 4], [12, 5], [12, 7], [12, 8], [12, 9], [12, 10], [10, 7]], [[13, 4], [13, 7], [13, 10]].concat(ORC_BACK)) }],
    tip: 'bloquea a los tres de la línea con <b>2 dados como mínimo</b>, mejor con jugadores con <i>Block</i>. Si hay un rival fuerte que no quieres bloquear, deja un jugador "de sacrificio" marcándolo, por si sale <b>Blitz</b>. En la patada, <b>Defensa sólida</b> y <b>Blitz</b> salen 1 de cada 12 y <b>Saque rápido</b> 1 de cada 9: no dejes un camino directo al centro de tu campo.' };
  const LESSONS = [
    { title: 'Moverte y esprintar',
      intro: 'Tú eres el equipo azul y juegas hacia la derecha. Cada jugador tiene un valor de <b>Movimiento (MA)</b>: cuántas casillas puede avanzar en su activación. Las casillas <b>verdes</b> se alcanzan sin tirar dados.',
      setup(o) { o.A = TP(0, 'human_lineman', 4, 7); },
      steps: [
        { t: 'Haz clic en tu jugador marcado para seleccionarlo. Mira las casillas verdes: llega hasta 6 casillas, su MA.', hl: o => [[o.A.x, o.A.y]], ok: o => ui.sel === o.A || o.A.started },
        { t: 'Haz clic en la última casilla dorada: son las 6 casillas de su Movimiento (MA 6), sin tirar dados.', hl: () => [[5, 7], [6, 7], [7, 7], [8, 7], [9, 7], [10, 7]], ok: o => o.A.x >= 10 },
        { t: '<b>Esprintar.</b> Ya gastó todo su MA, pero aún puede esprintar: 2 casillas extra por activación, y cada una pide un dado. Con 2+ sale bien; con un 1 se cae y <b>termina tu turno</b>. Son las casillas amarillas. Haz clic en la segunda casilla dorada (confirma el riesgo).', hl: () => [[11, 7], [12, 7]], ok: o => o.A.x >= 12 }],
      stuck: o => o.A.started && o.A.x < 12 && o.A.maLeft + 2 - o.A.rushes < 12 - o.A.x,
      done: 'Mover es gratis mientras no salgas de tu MA. Cada casilla extra es un riesgo: esprinta solo cuando valga la pena.' },
    { title: 'Recoger el balón y anotar',
      intro: 'Se anota llevando el balón hasta la <b>última columna</b> del rival (la de la derecha). Al entrar a la casilla del balón se intenta recogerlo con una <b>prueba de Agilidad (AG)</b>.',
      rr: 1,
      stuck: o => o.R.started && o.R.state === 'standing' && o.R.maLeft + 2 - o.R.rushes < 25 - o.R.x,
      setup(o) { o.R = TP(0, 'human_catcher', 17, 7); looseBall(18, 7); },
      steps: [
        { t: 'Mueve a tu Receptor hasta el balón (casilla dorada). Necesita 3+ para recogerlo. Si falla, el juego te ofrece usar un <b>reroll de equipo</b> (tienes 1).', hl: () => [[18, 7]], ok: o => G.ball.carrier === o.R },
        { t: '¡Lo tienes! Ahora lleva el balón a la zona de anotación: cualquier casilla de la última columna.', hl: () => Array.from({ length: 15 }, (_, y) => [25, y]), ok: () => G.td === 0 }],
      done: '¡Touchdown! Si fallas una tirada, es turnover: se acaba tu turno y el rival juega.' },
    { title: 'El bloqueo',
      intro: 'Para bloquear, selecciona un jugador que no se haya movido y haz clic en un rival de pie que esté al lado. Se comparan las <b>Fuerzas (ST)</b>: si son iguales, tiras 1 dado y eliges tú el resultado.',
      rr: 0,
      setup(o) { o.A = TP(0, 'human_lineman', 10, 7); o.E = TP(1, 'orc_lineman', 11, 7); },
      steps: [
        { t: 'Selecciona tu jugador y haz clic en el orco: aparece un menú, elige <b>Bloquear</b>. Fuerza 3 contra 3: 1 dado. Caras: <b>Atacante cae</b> (turnover), <b>Ambos caen</b> (turnover si no tienes Block), <b>Empujón</b>, <b>Tropiezo</b> (cae si no tiene Dodge) y <b>POW</b> (cae).', hl: o => [[o.A.x, o.A.y], [o.E.x, o.E.y]], ok: o => o.A.started }],
      done: 'Cuando alguien cae se tira armadura (2 dados contra su AV) y, si se rompe, una tirada de lesión. Si caes tú o fallas, es turnover.' },
    { title: 'Asistencias',
      intro: 'Los compañeros que marcan al rival suman <b>+1 de Fuerza</b> cada uno (asistencia), siempre que no estén marcados por otro rival. Con más Fuerza que el rival tiras 2 dados y <b>tú eliges</b> el mejor.',
      rr: 0,
      setup(o) { o.A = TP(0, 'human_lineman', 10, 7); o.B = TP(0, 'human_lineman', 11, 6); o.C = TP(0, 'human_lineman', 10, 8); o.E = TP(1, 'orc_lineman', 11, 7); },
      steps: [
        { t: 'Tus compañeros están junto al orco: son 2 asistencias. Selecciona al jugador de la izquierda, haz clic en el orco y elige <b>Bloquear</b>: 5 contra 3, tiras 2 dados (con más del doble de fuerza serían 3) y haces clic en el que prefieras.', hl: o => [[o.A.x, o.A.y], [o.E.x, o.E.y]], ok: o => o.A.started }],
      done: 'Rodear al rival antes de pegarle es la base del juego: más dados, mejores resultados y menos riesgo. Ojo: un compañero tocado por otro rival no asiste. En una piña, los apoyos iniciales son los que tocan a un solo rival, casi siempre en los extremos.' },
    { title: 'Los dados de bloqueo', soft: true, rr: 0,
      intro: () => 'Cada bloqueo tira dados especiales con 5 caras. ' + diceStrip() + 'Dos cosas deciden el resultado: <b>qué cara sale</b> y <b>cuántos dados</b> tiras (según la Fuerza de cada uno, ya con asistencias). Si tiras más de uno, <b>elige quien tenga más Fuerza</b>. Tienes el resumen siempre en el botón <b>Dados</b>.',
      setup(o) {
        o.A1 = TP(0, 'human_lineman', 5, 7); o.E1 = TP(1, 'orc_lineman', 6, 7);
        o.A2 = TP(0, 'human_lineman', 5, 3); TP(0, 'human_lineman', 6, 2); o.E2 = TP(1, 'orc_lineman', 6, 3);
        o.A3 = TP(0, 'human_lineman', 5, 11); o.E3 = TP(1, 'orc_lineman', 6, 11); TP(1, 'orc_lineman', 6, 12);
      },
      steps: [
        { t: '<b>1 dado.</b> Tu Línea (Fuerza 3) contra el orco (Fuerza 3): igualdad, 1 dado y decides tú si te sirve. Selecciónalo, haz clic en el orco y elige <b>Bloquear</b>. (Si el turno se termina por un turnover, aprieta <b>Repetir</b>.)', hl: o => [[o.A1.x, o.A1.y], [o.E1.x, o.E1.y]], ok: o => o.A1.started },
        { t: '<b>2 dados, eliges tú.</b> Arriba, un compañero marca al orco y te da una asistencia: 4 contra 3. Tiras 2 dados y haces clic en el que prefieras: <b>Empujón</b> o <b>POW</b> si puedes, evita <b>Atacante cae</b>.', hl: o => [[o.A2.x, o.A2.y], [o.E2.x, o.E2.y]], ok: o => o.A2.started },
        { t: '<b>2 dados, elige el rival.</b> Abajo, el orco tiene un compañero que te marca: 3 contra 4. Tiras 2 dados, pero <b>el rival elige</b> el peor para ti. Es un bloqueo que normalmente se evita. Hazlo solo para verlo.', hl: o => [[o.A3.x, o.A3.y], [o.E3.x, o.E3.y]], ok: o => o.A3.started }],
      done: 'Antes de bloquear mira cuántos dados tiras y quién elige. Con 2 dados a tu favor, el riesgo baja mucho; con 2 dados en contra, mejor busca otro bloqueo. <b>Regla de oro:</b> primero evita la calavera (Atacante cae y Ambos caen), después busca derribar. Caerte es turnover y pierdes el resto del turno. El botón <b>Dados</b> tiene la tabla de riesgo.' },
    { title: 'Esquivar (dodge)', soft: true, rr: 1,
      intro: 'Un jugador que está al lado de un rival está <b>marcado</b>. Si se mueve a otra casilla, tiene que <b>esquivar</b>: tira un dado y necesita su <b>Agilidad (AG)</b> o más. <b>Cada rival que marque la casilla de destino suma 1</b> al número que necesitas, y se acumulan: con un rival 4+, con dos 5+. Si falla, cae y es turnover. Un 6 siempre sale bien y un 1 siempre falla. El juego te muestra el número en cada casilla.',
      setup(o) {
        o.R = TP(0, 'human_lineman', 10, 3); TP(1, 'orc_lineman', 11, 3);
        o.L2 = TP(0, 'human_lineman', 10, 10); TP(1, 'orc_lineman', 11, 10); TP(1, 'orc_lineman', 8, 10); TP(1, 'orc_lineman', 10, 8);
      },
      steps: [
        { t: 'El orco marca a tu Línea de arriba. Selecciónalo y mira los números: las casillas de atrás (doradas) no están marcadas por nadie más, así que necesitan <b>3+</b> (su AG). Haz clic en una y confirma el riesgo. Si falla, el juego te ofrece un <b>reroll de equipo</b>.', hl: () => [[9, 2], [9, 3], [9, 4]], ok: o => o.R.started && (o.R.x !== 10 || o.R.y !== 3) },
        { t: 'Ahora el Línea de abajo, con <b>tres orcos</b> alrededor. Selecciónalo y mira: las casillas marcadas por <b>un</b> orco piden <b>4+</b> y las que marcan <b>dos</b> piden <b>5+</b> (los números se suman). Las doradas son las más baratas (4+). Elige una de ellas.', hl: () => [[9, 10], [9, 11], [10, 11], [11, 11]], ok: o => o.L2.started && (o.L2.x !== 10 || o.L2.y !== 10) }],
      judge: o => o.L2.y <= 9 ? '<b class="ct-bad">Había casillas más baratas.</b> Te fuiste hacia donde marcan <b>dos</b> orcos (5+). Las casillas doradas de abajo y de la izquierda las marca solo uno (4+). Reintenta y compara los números antes de elegir.' : null,
      done: 'Salir de una marca cuesta una tirada, y cada orco que marca el destino la hace más difícil. Antes de esquivar piensa si hay otra opción: bloquear al marcador, o dejar al jugador donde está y mover a otros. Y siempre elige el destino con el número más bajo.' },
    { title: 'Skills clave', soft: true, rr: 0,
      intro: 'Las <b>habilidades (skills)</b> cambian las reglas para un jugador. Cinco que verás todo el tiempo: <b>Block</b> (no cae con "Ambos caen"), <b>Dodge</b> (repite una esquivada fallida, una vez por turno, y no cae con "Tropiezo"), <b>Sure Hands</b> (repite una recogida fallida), <b>Catch</b> (repite una atrapada fallida) y <b>Pass</b> (repite un pase fallido). Se usan solas, sin gastar reroll de equipo. <b>Block</b> es el rey: 2 dados con Block fallan 1 de cada 36, más seguro que 3 dados sin Block (1 de 27).',
      setup(o) { o.C = TP(0, 'human_catcher', 10, 5); TP(1, 'orc_lineman', 11, 5); o.T = TP(0, 'human_thrower', 8, 7); o.B = TP(0, 'human_blitzer', 8, 9); },
      steps: [
        { t: 'Selecciona al <b>Receptor</b> y mira su ficha: tiene <b>Catch</b> y <b>Dodge</b>. Atrapa mejor los pases y esquiva con un reintento.', hl: o => [[o.C.x, o.C.y]], ok: o => o.seen.has(o.C) },
        { t: 'Ahora el <b>Lanzador</b>: tiene <b>Pass</b> y <b>Sure Hands</b>. Es el que debería llevar el balón y pasar.', hl: o => [[o.T.x, o.T.y]], ok: o => o.seen.has(o.T) },
        { t: 'Y el <b>Blitzer</b>: tiene <b>Block</b> (y Tackle). Es el mejor para el Blitz, porque "Ambos caen" no lo tumba.', hl: o => [[o.B.x, o.B.y]], ok: o => o.seen.has(o.B) },
        { t: 'Ahora pon a prueba el <b>Dodge</b>: mueve al Receptor (marcado por el orco) a cualquier casilla y mira qué pasa si falla la esquivada: <b>repite solo</b>, sin gastar reroll.', hl: o => [[o.C.x, o.C.y]], ok: o => o.C.started && (o.C.x !== 10 || o.C.y !== 5) }],
      done: 'Mira siempre la ficha del jugador antes de decidir. Una habilidad bien aprovechada vale más que un reroll: da una segunda oportunidad gratis.' },
    { title: 'Elegir el bloqueo seguro', soft: true, rr: 0,
      intro: 'Casi nunca tienes un solo bloqueo posible. Antes de tirar, <b>compara</b> y elige el de menor riesgo: más dados a tu favor, menos dados en contra. Aquí hay <b>tres bloqueos posibles</b> contra tres orcos, todos con tus Líneas (sin <i>Block</i>). Haz solo <b>uno</b>: el más seguro.',
      setup(o) {
        o.A1 = TP(0, 'human_lineman', 5, 3); o.E1 = TP(1, 'orc_lineman', 6, 3);
        o.A2 = TP(0, 'human_lineman', 5, 7); TP(0, 'human_lineman', 6, 6); o.E2 = TP(1, 'orc_lineman', 6, 7);
        o.A3 = TP(0, 'human_lineman', 5, 11); o.E3 = TP(1, 'orc_lineman', 6, 11); TP(1, 'orc_lineman', 6, 12);
      },
      steps: [
        { t: 'Mira cuántos dados saldría en cada uno (el juego te lo dice al elegir <b>Bloquear</b>, y también quién decide el dado) y haz el <b>más seguro</b>. Pista: cuenta las asistencias de cada lado.', hl: o => [[o.A1.x, o.A1.y], [o.A2.x, o.A2.y], [o.A3.x, o.A3.y]], ok: o => o.A1.started || o.A2.started || o.A3.started }],
      judge: o => o.A2.started ? null : '<b class="ct-bad">Había uno mejor.</b> ' + (o.A1.started ? 'Arriba era 1 dado (3 contra 3): falla 1 de cada 3.' : 'Abajo eran 2 dados en contra (3 contra 4, elige el rival): falla 5 de cada 9.') + ' El del medio tenía una asistencia a favor: 2 dados que eliges tú, falla 1 de cada 9. Reintenta y compara antes de bloquear.',
      done: 'Eso es leer la cancha: <b>2 dados que eliges tú</b> (1 de 9 de turnover) contra 1 dado (1 de 3) o 2 dados en contra (5 de 9). Antes de cada bloqueo pregúntate: ¿hay otro con más dados o más asistencias? Y si puedes, haz primero los más seguros.' },
    { title: 'Seguir o no seguir', soft: true, rr: 0,
      intro: 'Cuando <b>empujas</b> a un rival, el juego te pregunta si quieres <b>seguirlo</b> (ocupar su casilla). No es gratis: seguir te acerca, pero te deja pegado a sus compañeros. La regla práctica: <b>si lo derribaste, síguelo</b> (puedes bloquearlo otra vez si se levanta); <b>si solo lo empujaste, quédate</b>, salvo que vayas a apoyar otro bloqueo.',
      setup(o) { o.A = TP(0, 'human_lineman', 10, 7); TP(0, 'human_lineman', 11, 6); TP(0, 'human_lineman', 10, 8); o.E = TP(1, 'orc_lineman', 11, 7); TP(1, 'orc_lineman', 13, 6); TP(1, 'orc_lineman', 13, 8); o.followed = undefined; },
      steps: [
        { t: 'Bloquea al orco con tu Línea de la izquierda (2 dados). Si sale <b>Empujón</b>, <b>Tropiezo</b> o <b>POW</b>, el juego te preguntará si seguir: decide con la regla del cartel. (Si el turno se acaba por un turnover, aprieta <b>Repetir</b>.)', hl: o => [[o.A.x, o.A.y], [o.E.x, o.E.y]], ok: o => o.A.started }],
      done: o => {
        const fell = o.E.loc !== 'pitch' || o.E.state !== 'standing', f = o.followed;
        if (f === undefined) return 'No hubo empujón, así que no hubo qué decidir. Aprieta <b>Repetir</b> para probar otra vez. Recuerda: derribado, síguelo; solo empujado, quédate.';
        if (fell) return f ? 'Bien: el orco quedó en el suelo y lo seguiste. Si se levanta, lo bloqueas de nuevo con ventaja, y mientras está tumbado no te puede bloquear.' : 'El orco quedó en el suelo: podías haberlo <b>seguido</b>, es gratis. Así, si se levanta, ya estás pegado para bloquearlo otra vez.';
        return f ? 'Seguiste a un orco que sigue de pie: ahora te puede bloquear a ti, sin tus compañeros cerca. Solo conviene si vas a apoyar a otro bloqueo.' : 'Bien: solo lo empujaste y te quedaste con tus compañeros. Así mantienes las asistencias y no le regalas un bloqueo.';
      } },
    { title: 'Surf: al público',
      intro: 'Si un jugador es empujado fuera del campo cae al público: <b>sale del partido</b>, sufre una tirada de lesión sin armadura y, si tenía el balón, lo suelta. Cerca de la banda, un empujón puede ser mejor que un derribo. Ojo con la regla: el empujado puede ir a <b>3 casillas</b> (la de enfrente y las dos diagonales) y, si alguna está libre dentro de la cancha, tiene que usarla. <b>Solo sale al público cuando ninguna de las 3 queda dentro del campo.</b>',
      rr: 0,
      setup(o) {
        o.A = TP(0, 'human_lineman', 12, 13); o.B = TP(0, 'human_lineman', 13, 13); o.C = TP(0, 'human_lineman', 11, 13); o.E = TP(1, 'orc_lineman', 12, 14);
        o.A2 = TP(0, 'human_blitzer', 24, 13); TP(0, 'human_lineman', 24, 14); TP(0, 'human_lineman', 25, 13); o.E2 = TP(1, 'orc_lineman', 25, 14);
      },
      steps: [
        { t: '<b>Empujón recto.</b> El orco está en la banda de abajo. Selecciona al jugador del medio, haz clic en el orco y elige <b>Bloquear</b>. Tienes 2 asistencias: 2 dados. Elige uno con <b>Empujón</b> (o POW): al empujarlo hacia abajo, las 3 casillas de atrás quedan fuera de la cancha y se va al público.', hl: o => [[o.A.x, o.A.y], [o.E.x, o.E.y]], ok: o => o.E.loc !== 'pitch' },
        { t: '<b>Empujón en diagonal.</b> Ahora el orco está en la esquina de abajo a la derecha y tu jugador lo golpea desde la diagonal. Selecciónalo, haz clic en el orco y elige <b>Bloquear</b> (5 contra 3, 2 dados). Al empujarlo en diagonal, sus 3 casillas posibles (diagonal, derecha y abajo) están fuera de la cancha: no tiene dónde caer dentro, así que sale al público. Si una de ellas estuviera libre dentro del campo, se iría ahí.', hl: o => [[o.A2.x, o.A2.y], [o.E2.x, o.E2.y]], ok: o => o.E2.loc !== 'pitch' }],
      done: 'Las bandas son armas. Un portador cerca de la banda corre el riesgo de perder el balón y el jugador. Recuerda: al empujar, el rival va a una casilla libre dentro del campo si la tiene; solo sale al público cuando no le queda ninguna, como en una esquina o de frente a la banda.' },
    { title: 'Surf con dos jugadores',
      intro: 'Ahora el orco está en la banda y tu jugador A ya está <b>a su lado</b>. Si A lo golpea solo, no pasa nada: el empujón le deja casillas libres dentro del campo (las de la derecha) y se va por ahí. Para mandarlo al público hay que <b>tapar esas casillas</b> con tus propios jugadores. Cuando no le queda ninguna libre, el empujón lo saca. Además, B y C a su lado te dan <b>asistencias</b> (2 dados).',
      rr: 1,
      setup(o) { o.A = TP(0, 'human_lineman', 9, 0); o.B = TP(0, 'human_lineman', 13, 0); o.C = TP(0, 'human_lineman', 13, 2); o.E = TP(1, 'orc_lineman', 10, 0); },
      steps: [
        { t: '<b>Tapa la casilla de arriba.</b> Mueve a B a la casilla dorada, justo a la derecha del orco (sin esquivar: no sale de ninguna zona de defensa).', hl: o => [[o.B.x, o.B.y], [11, 0]], ok: o => o.B.x === 11 && o.B.y === 0 },
        { t: '<b>Tapa la casilla de abajo.</b> Ahora mueve a C a la otra casilla dorada, en diagonal del orco.', hl: o => [[o.C.x, o.C.y], [11, 1]], ok: o => o.C.x === 11 && o.C.y === 1 },
        { t: '<b>Golpea.</b> Selecciona a A, haz clic en el orco y elige <b>Bloquear</b>: con B y C como asistencia tiras 2 dados. Elige <b>Empujón</b> o <b>POW</b>: a la derecha no tiene casilla libre, así que el juego te pregunta y eliges <b>Mandarlo al público</b>.', hl: o => [[o.A.x, o.A.y], [o.E.x, o.E.y]], ok: o => o.E.loc !== 'pitch' }],
      early: o => (o.A.used && o.E.loc === 'pitch') ? '<b class="ct-bad">El orco se salvó.</b> Si bloqueaste antes de tapar las dos casillas de la derecha, tenía donde caer; si ya las habías tapado, el dado no dio Empujón ni POW. Reintenta.' : null,
      done: 'El surf es trabajo de equipo: un jugador golpea y los demás cierran las casillas de escape. Antes de bloquear cerca de la banda, cuenta las casillas libres que le quedan al rival.' },
    { title: 'Empujón en cadena (chain push)',
      intro: 'Cuando empujas a un rival, tiene que ir a una casilla libre. Pero si <b>las 3 casillas de atrás están ocupadas</b>, no se queda donde está: entra en una de ellas y <b>empuja también a quien esté ahí</b>. Tú eliges cuál. Eso es un <b>chain push</b> (empujón en cadena), y la cadena sigue hasta que alguien encuentra una casilla libre.',
      rr: 0,
      setup(o) {
        o.A = TP(0, 'human_lineman', 10, 7); TP(0, 'human_lineman', 10, 6); TP(0, 'human_lineman', 10, 8); o.E = TP(1, 'orc_lineman', 11, 7);
        o.back = [[12, 6], [12, 7], [12, 8]].map(([x, y]) => { const q = TP(1, 'orc_lineman', x, y); q.x0 = x; q.y0 = y; return q; });
      },
      steps: [
        { t: 'El orco de adelante tiene <b>tres orcos pegados detrás</b>: no hay ninguna casilla libre. Selecciona al jugador del medio, haz clic en el orco y elige <b>Bloquear</b> (5 contra 3, 2 dados). Elige un resultado con <b>Empujón</b> (o POW). El juego te pedirá <b>a cuál de los tres orcos de atrás</b> lo mandas: haz clic en una casilla marcada. Ese orco también es empujado, y ahí eliges a qué casilla libre va. Después podrás decidir si sigues al primero.', hl: o => [[o.A.x, o.A.y], [o.E.x, o.E.y]], ok: o => o.back.some(q => q.x !== q.x0 || q.y !== q.y0) }],
      done: 'Un chain push mueve a toda la cadena una casilla, y el que empuja elige hacia quién. Sirve para abrir un hueco en una pantalla cerrada. Y si el último de la cadena está en la banda y no tiene casilla libre, se va al público: así puedes sacar a un jugador sin haberlo tocado.' },
    { title: 'Empujón en cadena y surf',
      intro: 'Juntemos las dos ideas. El orco O <b>tiene el balón</b> y está en la banda, protegido por dos orcos (G y Q) en fila. Si empujas a G y tiene casillas libres a los lados, se va ahí. Primero <b>tapa los costados</b> con tus jugadores; luego, el empujón se transmite en cadena: <b>G empuja a Q, Q empuja a O y O cae al público</b>, soltando el balón. Tú eliges a quién empuja cada uno.',
      rr: 1,
      setup(o) {
        o.O = TP(1, 'orc_lineman', 10, 0); giveBall(o.O); o.Q = TP(1, 'orc_lineman', 10, 1); o.G = TP(1, 'orc_lineman', 10, 2);
        o.A = TP(0, 'human_lineman', 10, 3); TP(0, 'human_lineman', 9, 3); TP(0, 'human_lineman', 11, 3);
        TP(0, 'human_lineman', 11, 1); TP(0, 'human_lineman', 11, 0);
        o.B = TP(0, 'human_blitzer', 7, 1); o.D = TP(0, 'human_blitzer', 7, 0);
      },
      steps: [
        { t: '<b>Tapa la izquierda, primera casilla.</b> Los dos jugadores de la derecha ya cierran ese lado. Mueve a B a la casilla dorada de abajo: pega al orco G.', hl: o => [[o.B.x, o.B.y], [9, 1]], ok: o => o.B.x === 9 && o.B.y === 1 },
        { t: '<b>Tapa la izquierda, segunda casilla.</b> Mueve a D a la casilla dorada de arriba, al lado del orco con balón.', hl: o => [[o.D.x, o.D.y], [9, 0]], ok: o => o.D.x === 9 && o.D.y === 0 },
        { t: '<b>Golpea a G.</b> Selecciona a A, haz clic en G y elige <b>Bloquear</b> (2 dados con los dos asistentes de abajo). Elige <b>Empujón</b> o <b>POW</b>. Te preguntará a cuál orco manda: elige <b>Q</b> (el de en medio). Después, a Q lo mandas contra <b>O</b>, el del balón: eso lo saca al público.', hl: o => [[o.A.x, o.A.y], [o.G.x, o.G.y]], ok: o => o.O.loc !== 'pitch' }],
      early: o => (o.A.used && o.O.loc === 'pitch') ? '<b class="ct-bad">El orco con balón se salvó.</b> Revisa dos cosas: que hayas tapado las casillas de los costados antes de golpear, y que en cada paso de la cadena hayas elegido al orco del medio y luego al del balón (no a uno de tus jugadores). Reintenta.' : null,
      done: 'Un empujón en cadena puede llegar mucho más lejos que el golpe: aquí tocaste a un solo jugador y el que cayó fue el portador. Tapar los costados evita que los empujados escapen hacia ellos, y tú eliges por dónde pasa la cadena.' },
    { title: 'Blitz',
      intro: 'Una vez por turno, un jugador puede hacer <b>Blitz</b>: moverse y bloquear en la misma acción. El bloqueo cuesta 1 de movimiento. Es la mejor forma de llegar a un rival lejano.',
      rr: 0,
      setup(o) { o.A = TP(0, 'human_blitzer', 5, 7); o.E = TP(1, 'orc_lineman', 11, 7); },
      steps: [
        { t: 'Selecciona a tu Blitzer y aprieta el botón <b>Blitz</b> de abajo. Haz clic en el orco para marcarlo y luego en la casilla dorada, justo delante de él: se mueve y bloquea. <b>Después del golpe</b>, si lo empujas, el juego te pregunta si quieres <b>seguirlo</b> (ocupar su casilla): decides tú. Seguir te acerca y puede darte otro golpe, pero te deja más expuesto. (El Blitzer tiene <i>Block</i>: "Ambos caen" no lo tumba a él.)', hl: o => (ui.blitzTarget === o.E ? [[o.E.x - 1, o.E.y]] : [[o.A.x, o.A.y]]), ok: () => G.blitzUsed }],
      done: 'Solo se permite un Blitz por turno, así que úsalo donde más duela: sobre el portador rival o para abrir paso.' },
    { title: 'Avanzar con el balón', turns: 2, rr: 1, easy: true,
      intro: 'Ahora juegas <b>dos turnos seguidos</b> con el balón. Tu objetivo: <b>avanzar sin que te lo quiten</b>. Los orcos juegan entre tus turnos, pero más suaves que en un partido normal. Para pasar: al terminar el turno 2, tu portador debe tener el balón y estar en la <b>columna dorada o más adelante</b>. Si anotas antes, mejor.',
      setup(o) { o.goal = 15; o.C = TP(0, 'human_blitzer', 5, 7); giveBall(o.C); [[4, 6], [4, 8], [6, 5], [6, 9]].forEach(([x, y]) => TP(0, 'human_lineman', x, y)); TPx(0, 3, 7); TPx(0, 7, 7); TPx(1, 12, 5); TPx(1, 12, 9); TPx(1, 14, 7); TPx(1, 17, 6); },
      hl: o => Array.from({ length: 15 }, (_, y) => [o.goal, y]),
      turnText: (o, r) => r === 1 ? 'Avanza con el portador sin dejarlo solo: mueve primero a tus compañeros hacia delante y deja al portador cerca de ellos. No hace falta esprintar. Si un orco se acerca, bloquéalo o ponte entre él y el balón. Al terminar, aprieta <b>Terminar turno</b>.' : 'Sigue avanzando: tienes que llegar a la columna dorada con el balón. Si el camino queda libre, puedes seguir hasta anotar.',
      afterHuman(o, r) {
        const c = G.ball.carrier; if (G.td === 0) return 'won';
        if (!c || c.team !== 0) return ['fail', '<b class="ct-bad">Perdiste el balón.</b> Un portador solo es una presa fácil: mantén a tus compañeros pegados y evita dejarlo al alcance de los orcos. Reintenta.'];
        if (r === 2 && c.x < o.goal) return ['fail', '<b class="ct-bad">No avanzaste lo suficiente.</b> En dos turnos hay que llegar a la columna dorada. Mueve más al portador (puedes esprintar si no tienes orcos cerca) y reintenta.'];
        return r === 2 ? 'won' : null;
      },
      afterAI(o, r) { const c = G.ball.carrier; if (!c || c.team !== 0) return ['fail', '<b class="ct-bad">Los orcos te quitaron el balón.</b> Deja siempre compañeros alrededor del portador y reintenta.']; return null; },
      done: 'Avanzar con el balón es ir de a poco: el portador siempre con compañeros cerca, y bloquear a los rivales que se acercan antes de que lleguen a él.' },
    { title: 'Liberar al portador con un Blitz', rr: 1,
      intro: 'Tu Receptor tiene el balón a 2 casillas del fondo, pero un orco lo <b>marca</b>: si se mueve, tiene que esquivar y puede fallar. Mejor <b>liberarlo</b> con un Blitz. El truco es empujar al orco <b>lejos del portador</b>: golpéalo desde el lado donde está tu portador, así el empujón lo aleja. Tu compañero de abajo tapa la casilla que lo dejaría pegado y además te da una asistencia.',
      setup(o) { o.C = TP(0, 'human_catcher', 23, 7); giveBall(o.C); o.H = TP(0, 'human_lineman', 24, 8); o.B = TP(0, 'human_blitzer', 18, 5); o.E = TP(1, 'orc_lineman', 24, 7); },
      steps: [
        { t: 'Selecciona a tu Blitzer, aprieta <b>Blitz</b>, haz clic en el orco y luego en la casilla dorada: queda del lado de tu portador. Elige <b>Empujón</b>, <b>Tropiezo</b> o <b>POW</b>: el orco retrocede o cae, y tu portador queda sin marcar.', hl: o => (ui.blitzTarget === o.E ? [[23, 6]] : [[o.B.x, o.B.y], [o.E.x, o.E.y]]), ok: o => o.B.started },
        { t: 'Ahora tu Receptor está libre. Muévelo rodeando al orco (sin entrar a sus casillas de defensa) hasta la última columna: sin esquivar, sin tiradas.', hl: () => Array.from({ length: 15 }, (_, y) => [25, y]), ok: () => G.td === 0 }],
      early: o => (o.C.started && !o.B.started) ? '<b class="ct-bad">Moviste primero al portador.</b> Así tenía que esquivar con el orco encima. Primero libéralo con el Blitz y después avanza. Reintenta.' : null,
      done: 'Antes de arriesgar una esquiva con el portador, pregúntate si otro jugador puede sacar al marcador. Un Blitz bien colocado cuesta una tirada de bloqueo; una esquiva fallida cuesta el balón y el turno.' },
    { title: 'Pase',
      intro: 'Una vez por turno, el portador del balón puede <b>pasar</b> a un compañero. Cuanto más lejos, más difícil. Primero se lanza (prueba de Pase, PA) y luego el compañero intenta <b>atrapar</b> (prueba de AG). Al marcar el pase, el campo se pinta por distancia: <span class="bd" style="background:#3fbf5f"></span> <b>rápido</b>, <span class="bd" style="background:#ffd23f"></span> <b>corto</b>, <span class="bd" style="background:#ff9a2f"></span> <b>largo</b> y <span class="bd" style="background:#e04a3a"></span> <b>bomba larga</b>. Más lejos, más difícil.',
      rr: 1, bands: true,
      setup(o) { o.T = TP(0, 'human_thrower', 8, 7); o.R = TP(0, 'human_catcher', 12, 7); giveBall(o.T); },
      steps: [
        { t: 'Selecciona a tu Lanzador (tiene el balón) y aprieta <b>Pase</b>: verás las franjas de distancia. Haz clic en el Receptor. El juego te dice cuánto necesitas según la franja y pide confirmar.', hl: o => [[o.T.x, o.T.y], [o.R.x, o.R.y]], ok: () => G.passUsed },
        { t: 'Si el Receptor lo atrapa, ¡listo!', hl: o => [[o.R.x, o.R.y]], ok: o => G.ball.carrier === o.R }],
      done: 'Pasar es arriesgado: si falla, es turnover. Úsalo cuando el pase sea claro o necesites sorprender.' }    ,
    { title: 'Liberar al receptor y pasar', rr: 2, bands: true,
      intro: 'Para anotar con un pase, el receptor tiene que atrapar bien: <b>cada rival que lo marca resta 1</b> a su prueba de Agilidad. Aquí tu Receptor está marcado por un orco. Primero <b>libéralo</b> bloqueando al orco con tu Línea (sin moverse); después pasa, y cuando lo atrape, llévalo al fondo.',
      setup(o) { o.T = TP(0, 'human_thrower', 17, 6); giveBall(o.T); o.R = TP(0, 'human_catcher', 23, 6); o.L = TP(0, 'human_lineman', 24, 5); o.H = TP(0, 'human_lineman', 24, 7); TP(0, 'human_lineman', 23, 7); o.E = TP(1, 'orc_lineman', 24, 6); },
      steps: [
        { t: '<b>Libera al receptor.</b> Selecciona a tu Línea de arriba, haz clic en el orco y elige <b>Bloquear</b> (2 dados con la asistencia). Con <b>Empujón</b> o <b>POW</b> el orco retrocede a la única casilla libre y deja de marcar al Receptor.', hl: o => [[o.L.x, o.L.y], [o.E.x, o.E.y]], ok: o => o.L.started },
        { t: '<b>Da el pase.</b> Selecciona a tu Lanzador, aprieta <b>Pase</b> y haz clic en el Receptor. Con el receptor libre, atrapa con 3+; marcado le habría pedido 4+.', hl: o => [[o.T.x, o.T.y], [o.R.x, o.R.y]], ok: () => G.passUsed },
        { t: 'El Receptor atrapó y todavía no se ha movido: selecciónalo y llévalo a cualquier casilla de la última columna.', hl: () => Array.from({ length: 15 }, (_, y) => [25, y]), ok: () => G.td === 0 }],
      early: o => (G.passUsed && !o.L.started) ? '<b class="ct-bad">Pasaste con el receptor marcado.</b> Se puede, pero es más difícil: cada marcador resta 1 a la recepción. Primero libéralo con el bloqueo de tu Línea y después pasa. Reintenta.' : null,
      done: 'Un pase es dos tiradas: lanzar y atrapar. Quitar a los marcadores del receptor antes de pasar sube mucho la probabilidad, y como el receptor no se ha movido, aún puede correr al fondo después de atrapar.' },
    { title: 'Avanzar con caja (cage)', turns: 3, rr: 1,
      intro: 'Un <b>cage</b> son 5 jugadores: el portador al centro y 4 en sus <b>diagonales</b>. El rival no puede llegar al balón sin romper una esquina. Se avanza en bloque, de a poco, <b>sin apuro</b>: lo importante es no perder el balón ni desarmar el cage. Tienes <b>3 turnos</b> con la IA jugando entre medio. Para pasar: al terminar el turno 3, el portador debe estar en la <b>columna dorada o más adelante</b> (4 casillas de avance), con el balón y al menos <b>3 de las 4 esquinas</b> ocupadas.',
      setup(o) { o.goal = 8; o.C = TP(0, 'human_lineman', 4, 7); giveBall(o.C); [[3, 6], [3, 8], [5, 6], [5, 8]].forEach(([x, y]) => TP(0, 'human_lineman', x, y)); TPx(0, 2, 6); TPx(0, 2, 8); TPx(1, 11, 5); TPx(1, 11, 9); TPx(1, 13, 7); },
      hl: o => Array.from({ length: 15 }, (_, y) => [o.goal, y]),
      turnText: (o, r) => r === 1 ? 'Arma el cage y avanza con todo el bloque: el portador al centro y los cuatro jugadores en las diagonales. Mueve primero a los de adelante y deja al portador casi al final. No esprintes si no es necesario. Al terminar, aprieta <b>Terminar turno</b>.' : 'Sigue avanzando con el cage cerrado, sin apuro. Si un orco rompe una esquina, tapa el hueco con otro jugador (tienes dos de apoyo) antes de mover al portador. Meta: al terminar el turno 3, portador en la columna dorada o más adelante, con el balón y al menos 3 esquinas.',
      afterHuman(o, r) {
        const c = G.ball.carrier; if (G.td === 0) return 'won';
        if (!c || c.team !== 0) return ['fail', '<b class="ct-bad">Perdiste el balón.</b> Un cage roto deja al portador solo y el rival lo aprovecha. Cierra las esquinas antes de avanzar y reintenta.'];
        if (r === 3) {
          const k = [[-1, -1], [-1, 1], [1, -1], [1, 1]].filter(([dx, dy]) => { const q = playerAt(c.x + dx, c.y + dy); return q && q.team === 0; }).length;
          if (c.x < o.goal) return ['fail', '<b class="ct-bad">No avanzaste lo suficiente.</b> Sin apuro, pero hay que ganar terreno: lleva al portador hasta la columna dorada antes de terminar el turno 3. Reintenta.'];
          if (k < 3) return ['fail', `<b class="ct-bad">El cage quedó roto.</b> Solo tienes ${k} de las 4 esquinas ocupadas. Avanza menos si hace falta, pero no dejes al portador sin escolta. Reintenta.`];
          return 'won';
        }
        return null;
      },
      afterAI(o, r) { const c = G.ball.carrier; if (!c || c.team !== 0) return ['fail', '<b class="ct-bad">Los orcos te quitaron el balón.</b> Cierra las esquinas del cage y reintenta.']; return null; },
      done: 'Un cage no es una carrera: es avanzar sin dejar que te lo rompan. Con las esquinas ocupadas, para llegar al portador el rival tiene que ganarte un bloqueo.' },
    { title: 'Cage: abrir hueco y rellenar', rr: 1,
      intro: 'Un cage no atraviesa una línea rival por sí solo. Primero hay que <b>abrir un hueco</b>: tu Blitzer golpea a un orco con la ayuda de un compañero (2 dados). Cuando el hueco está abierto, <b>el cage avanza a llenarlo</b>, con el portador al final.',
      setup(o) {
        o.C = TP(0, 'human_lineman', 7, 7); giveBall(o.C); [[6, 6], [6, 8], [8, 6], [8, 8]].forEach(([x, y]) => TP(0, 'human_lineman', x, y));
        o.S = TP(0, 'human_blitzer', 10, 6); o.H = TP(0, 'human_thrower', 11, 7);
        o.W1 = TP(1, 'orc_lineman', 12, 5); o.W2 = TP(1, 'orc_lineman', 12, 7); o.W3 = TP(1, 'orc_lineman', 12, 9);
        o.gold = [[10, 7], [9, 6], [9, 8], [11, 6], [11, 8]];
      },
      steps: [
        { t: '<b>Abre el hueco.</b> Selecciona al Blitzer, aprieta <b>Blitz</b>, haz clic en el orco del medio y luego en la casilla dorada de arriba. Tu compañero de adelante da la asistencia (2 dados). Elige <b>Empujón</b>, <b>Tropiezo</b> o <b>POW</b> y <b>no sigas</b> al orco: quédate en la casilla.', hl: o => (ui.blitzTarget === o.W2 ? [[11, 6]] : [[o.S.x, o.S.y], [o.W2.x, o.W2.y]]), ok: o => o.W2.loc !== 'pitch' || o.W2.state !== 'standing' || !(o.W2.x === 12 && o.W2.y === 7) },
        { t: '<b>Rellena el hueco.</b> Avanza el cage a las casillas doradas: el Blitzer ya es la esquina de arriba. Mueve primero las esquinas y deja al portador para el final, en la casilla del centro.', hl: o => o.gold, ok: o => o.C.x === 10 && o.C.y === 7 && [[9, 6], [9, 8], [11, 6], [11, 8]].every(([x, y]) => { const q = playerAt(x, y); return q && q.team === 0; }) }],
      early: o => (o.S.used && o.W2.loc === 'pitch' && o.W2.state === 'standing' && o.W2.x === 12 && o.W2.y === 7) ? '<b class="ct-bad">El hueco no se abrió.</b> El orco sigue en su casilla: el dado no alcanzó o golpeaste sin la asistencia. Reintenta y elige Empujón, Tropiezo o POW.' : null,
      done: 'Para pasar una línea con un cage, primero se rompe la línea y después avanza el cage: dados a favor adelante y el bloque cerrado detrás. Si no abres el hueco, no hay apuro: espera otro turno.' },
    { title: 'Cage: flanco atacado', rr: 1,
      intro: 'Un orco está pegado a una esquina de tu cage y otro viene detrás. No dejes que te lo desarmen por el costado: <b>limpia el flanco</b> con un bloqueo de la esquina pegada, ayudada por un compañero libre. Luego el cage avanza completo.',
      setup(o) {
        o.C = TP(0, 'human_lineman', 8, 7); giveBall(o.C); [[7, 6], [7, 8], [9, 6]].forEach(([x, y]) => TP(0, 'human_lineman', x, y)); o.K = TP(0, 'human_lineman', 9, 8);
        o.X = TP(0, 'human_blitzer', 7, 10);
        o.R = TP(1, 'orc_lineman', 10, 9); TP(1, 'orc_lineman', 11, 10);
        o.gold = [[10, 7], [9, 6], [9, 8], [11, 6], [11, 8]];
      },
      steps: [
        { t: '<b>Trae al ayudante.</b> Mueve al Blitzer a la casilla dorada de abajo: queda pegado al orco y le da una asistencia a tu esquina.', hl: o => [[o.X.x, o.X.y], [9, 10]], ok: o => o.X.x === 9 && o.X.y === 10 },
        { t: '<b>Limpia el flanco.</b> Selecciona a la esquina pegada al orco, haz clic en él y elige <b>Bloquear</b> (2 dados). Elige <b>Empujón</b>, <b>Tropiezo</b> o <b>POW</b> y <b>no sigas</b> al orco.', hl: o => [[o.K.x, o.K.y], [o.R.x, o.R.y]], ok: o => o.R.loc !== 'pitch' || o.R.state !== 'standing' || !(o.R.x === 10 && o.R.y === 9) },
        { t: '<b>Avanza el cage.</b> Con el flanco limpio, lleva el cage a las casillas doradas: esquinas primero, portador al final.', hl: o => o.gold, ok: o => o.C.x === 10 && o.C.y === 7 && [[9, 6], [9, 8], [11, 6], [11, 8]].every(([x, y]) => { const q = playerAt(x, y); return q && q.team === 0; }) }],
      early: o => (o.K.used && o.R.loc === 'pitch' && o.R.state === 'standing' && o.R.x === 10 && o.R.y === 9) ? '<b class="ct-bad">El orco sigue pegado.</b> El bloqueo no lo movió. Reintenta: primero lleva al ayudante a la casilla dorada para tirar 2 dados y elige Empujón, Tropiezo o POW.' : null,
      done: 'Cuando atacan un costado, primero limpia al atacante con un bloqueo asistido y después sigue avanzando. Un cage con un orco pegado se rompe con una sola tirada mala.' },

    { title: 'Defender con pantalla (screen)', turns: 3, rr: 1,
      intro: 'Una <b>pantalla</b> no busca tumbar al rival: busca <b>retrasarlo</b>. Se arma en <b>dos líneas</b> separadas por 2 casillas. La primera tiene un hueco entre cada jugador (las zonas de defensa se tocan). La segunda se coloca <b>justo detrás de esos huecos</b>: si tumban a alguien de adelante, el de atrás sigue tapando el paso. Los 2 jugadores que sobran son <b>cazadores</b>: no forman parte de la pantalla, están libres para presionar o robar el balón. Defiendes <b>3 turnos</b> de la IA: que no anote ni rompa tu línea.',
      setup(o) {
        o.front = [[10, 4], [10, 6], [10, 8], [10, 10]]; o.back = [[8, 5], [8, 7], [8, 9]]; o.gold = o.front.concat(o.back);
        [[5, 4], [5, 5], [5, 6], [5, 7], [5, 8], [5, 9], [5, 10], [6, 2], [6, 12], [4, 6], [4, 8]].forEach(([x, y]) => TPx(0, x, y));
        const e = TPx(1, 17, 7); giveBall(e); TPx(1, 18, 5); TPx(1, 18, 9); TPx(1, 19, 7);
      },
      hl: (o, r) => r === 1 ? o.gold : [],
      turnText: (o, r) => r === 1
        ? 'Arma la pantalla en las <b>7 casillas doradas</b>: 4 jugadores adelante y 3 detrás de los huecos. Los 2 jugadores restantes quedan como <b>cazadores</b>: ponlos donde quieras (por ejemplo cerca de los costados). Al terminar, aprieta <b>Terminar turno</b>.'
        : 'La IA avanzó. Ahora <b>retrocede la pantalla una casilla</b> (o dos si el portador se acercó mucho): mueve las dos líneas hacia tu arco, manteniendo los huecos cubiertos por la segunda línea. Usa a los cazadores para bloquear al portador, mejor con asistencias. Si anota o pasa tu primera línea, repites la lección.',
      afterHuman(o, r) {
        if (r === 1 && !o.gold.every(([x, y]) => { const q = playerAt(x, y); return q && q.team === 0; })) return ['fail', '<b class="ct-bad">La pantalla no estaba armada.</b> Antes de terminar el turno, pon 4 jugadores en la primera línea y 3 detrás de los huecos (casillas doradas): así el rival no tiene por dónde pasar. Reintenta.'];
        return null;
      },
      afterAI(o, r) {
        if (G.td === 1) return ['fail', '<b class="ct-bad">La IA anotó.</b> Se coló por un hueco de la pantalla. Mantén las zonas de defensa solapadas, retrocede las dos líneas a la vez y bloquea al portador cuando se acerque. Reintenta.'];
        const c = G.ball.carrier;
        if (c && c.team === 1 && c.loc === 'pitch' && c.x < 8) return ['fail', '<b class="ct-bad">Rompieron tu pantalla.</b> El portador pasó las dos líneas. Cuando avanza, retrocede la pantalla completa para que siempre haya alguien entre él y tu zona de anotación. Reintenta.'];
        return r === 3 ? 'won' : null;
      },
      done: 'Una pantalla gana tiempo: dos líneas con respaldo, que retroceden juntas al ritmo del portador, y cazadores libres para presionar. No hay que comprometer a todo el equipo en ella.' }
    ,
    { title: 'Último turno: dos amenazas', turns: 1, rr: 1,
      intro: 'Es el <b>último turno</b> de los orcos y están a punto de anotar: su Lanzador tiene el balón y dos <b>receptores</b> esperan cerca de tu zona de anotación (pase o entrega). Pero tus jugadores están <b>trabados</b>: casi todos están marcados por un orco. Primero hay que <b>liberarlos con bloqueos</b>; luego, un Blitz a un receptor y <b>2 marcadores</b> sobre el otro. Si un bloqueo falla se acaba tu turno y la IA juega igual: así es este juego, de dados y probabilidades.',
      setup(o) {
        G.turn = [8, 7];   /* el turno que viene es el 8 de 8: la IA juega como en su último turno */
        o.O1 = TP(1, 'orc_lineman', 8, 4); o.O2 = TP(1, 'orc_bigunblocker', 7, 8);
        o.C = TP(1, 'orc_thrower', 13, 7); giveBall(o.C); TP(1, 'orc_lineman', 12, 6); TP(1, 'orc_lineman', 12, 8); TP(1, 'orc_lineman', 14, 6); TP(1, 'orc_lineman', 14, 8);
        o.R1 = TP(1, 'orc_blitzer', 3, 4); o.R2 = TP(1, 'orc_blitzer', 3, 11);
        o.B1 = TP(0, 'human_blitzer', 7, 3); o.L1 = TP(0, 'human_lineman', 8, 5); o.L6 = TP(0, 'human_lineman', 6, 7); o.L3 = TP(0, 'human_lineman', 5, 6);
        o.L5 = TP(0, 'human_lineman', 7, 9); o.B2 = TP(0, 'human_blitzer', 8, 9); o.L2 = TP(0, 'human_lineman', 6, 9);
      },
      hl: o => [[o.R1.x, o.R1.y], [o.R2.x, o.R2.y], [o.C.x, o.C.y]],
      turnText: o => '<b>1.</b> Libera a tus jugadores: bloquea a los orcos que los marcan (con los compañeros pegados como asistencia). <b>2.</b> Con un Blitzer ya libre, <b>Blitz</b> a uno de los receptores. <b>3.</b> Con los jugadores liberados, <b>pégate al otro receptor</b>: cada receptor que siga de pie necesita <b>2 marcadores</b> tuyos. Si un bloqueo falla, se acaba tu turno y veremos qué pasa. Al terminar, aprieta <b>Terminar turno</b>.',
      aiMsg: o => o.nuffle ? '<b>Nuffle tiene la palabra.</b> Falló una tirada y se acabó tu turno antes de tiempo. Veamos qué hace la IA con tu defensa a medias…' : null,
      afterHuman(o, r) {
        if (G.turnover) { o.nuffle = true; return null; }
        const mk = q => G.teams[0].players.filter(h => h.loc === 'pitch' && h.state === 'standing' && Math.max(Math.abs(h.x - q.x), Math.abs(h.y - q.y)) === 1).length;
        const c = G.ball.carrier;
        if (!c || c.team !== 1 || c.state !== 'standing') return null;
        const open = [o.R1, o.R2].filter(q => q.loc === 'pitch' && q.state === 'standing' && mk(q) < 2);
        if (open.length) return ['fail', `<b class="ct-bad">${open.length > 1 ? 'Los dos receptores quedaron' : 'Un receptor quedó'} con poca marca.</b> Cada receptor en pie necesita al menos 2 jugadores tuyos pegados: así atrapa con -2 y le cuesta mucho más. Libera a tus jugadores con bloqueos, usa un Blitz para tumbar a uno y marca al otro con dos. Reintenta.`];
        return null;
      },
      afterAI(o, r) { if (G.td === 1) return ['fail', (o.nuffle ? '<b>Un bloqueo falló y tu turno se acabó antes de tiempo.</b> ' : '') + '<b>Podemos hacer todo lo posible, pero Nuffle puede tener otros planes.</b> Blood Bowl es un juego de suerte y probabilidades: a veces la defensa bien armada igual pierde. Reintenta para otra tirada.']; return 'won'; },
      done: 'En el último turno no se puede detener todo: se libera a los jugadores, se tumba a un receptor y se marca al otro entre varios. Cada marcador le resta 1 al que recibe. Y si un dado falla, se aprende lo más importante: es un juego de probabilidades.' },
    { title: 'Fases del partido', info: INFO_FASES, intro: 'El orden de un partido de Blood Bowl, <b>de la previa al postpartido</b>: qué se hace primero, qué va después. Toca cada fase.', steps: [], setup() {}, done: '' },
    { title: 'Anotar en cinco turnos', turns: 5, rr: 2, ai: 'mid',
      intro: 'Una mini entrada completa: tienes <b>5 turnos</b> para <b>anotar un touchdown</b> contra una defensa de 7 orcos que juega entre tus turnos. La IA es un poco más agresiva que en la lección anterior: bloquea con ventaja y hace Blitz al portador si puede. Avanza con escoltas, abre el camino con bloqueos y no regales el balón. Si te lo quitan, puedes recuperarlo mientras queden turnos.',
      setup(o) { o.C = TP(0, 'human_blitzer', 4, 7); giveBall(o.C); [[3, 6], [3, 8], [5, 5], [5, 9]].forEach(([x, y]) => TP(0, 'human_lineman', x, y)); TP(0, 'human_catcher', 6, 3); TP(0, 'human_catcher', 6, 11); TPx(0, 2, 7); [[11, 4], [11, 7], [11, 10], [15, 5], [15, 9], [18, 7], [21, 6]].forEach(([x, y]) => TPx(1, x, y)); },
      hl: () => Array.from({ length: 15 }, (_, y) => [25, y]),
      turnText: (o, r) => ['Arma el avance: mueve a tus compañeros hacia delante y deja al portador detrás de ellos. En los primeros turnos no hace falta arriesgar nada.', 'Los orcos ya se acercan. Bloquea a los que amenacen al portador y mantén escoltas pegados a él.', 'A mitad de camino: busca un hueco por una banda y bloquea a los que cierran el paso.', 'Quedan dos turnos. Si el camino está abierto, acelera y esprinta.', 'Último turno: si puedes llegar al fondo, ¡hazlo! Aprovecha esprintar y los rerolls.'][r - 1],
      afterHuman(o, r) {
        if (G.td === 0) return 'won';
        if (r === 5) return ['fail', '<b class="ct-bad">No alcanzaste a anotar en 5 turnos.</b> Avanza más rápido en los primeros turnos y abre camino por una banda. Reintenta.'];
        return null;
      },
      afterAI(o, r) { return G.td === 1 ? ['fail', '<b class="ct-bad">Los orcos anotaron.</b> No dejes el balón suelto: protege al portador. Reintenta.'] : null; },
      done: 'Una entrada se gana con paciencia: escoltas alrededor del portador, bloqueos para abrir el camino y esprint solo cuando el riesgo lo vale.' },
    { title: 'La línea de scrimmage', info: INFO_LOS, intro: 'La <b>línea de scrimmage</b> es la fila pegada al centro. Quien patea debe poner al menos 3 jugadores ahí, y se nombran por su separación: <b>101</b> (pegados), <b>202</b> y <b>303</b> (lo más abiertos posible). Aquí ves cómo se arma tu ataque contra cada una, <b>en la cancha</b>: toca una para verla.', steps: [], setup() {}, done: '' },
    { title: 'Formaciones de ataque', info: INFO_ATT, intro: 'Una formación es cómo ubicas a tus 11 jugadores antes de la patada. Aquí tienes las de ataque que ofrece el juego, <b>armadas en la cancha</b>: toca una para verla. Cuando <b>recibes</b>, la formación decide si podrás armar un cage, pasar o pegar. ' + FORM_RULES, steps: [], setup() {}, done: '' },
    { title: 'Maniobras de ataque', info: INFO_MAN, intro: 'Una <b>maniobra</b> es el plan con el que tu equipo avanza contra una línea defensiva. Aquí tienes tres, de menos a más difícil: <b>Novato</b> (el pack contra la banda, lo que no hay que hacer), <b>Intermedio</b> (superioridad numérica en un punto) y <b>Veterano</b> (desgastar una defensa en columnas). Cada una se ve <b>armada en la cancha</b>, al inicio y unos turnos después: toca una para verla.', steps: [], setup() {}, done: '' },
    { title: 'Finta larga', info: INFO_FINTA, intro: 'Una <b>finta larga</b> engaña al rival para que gaste a sus pantallas y jugadores móviles contra tu portador en un flanco, y cuando se compromete, <b>cambias el balón de lado</b>. Se planea en tres turnos: carga por un flanco, entrega a mitad de cancha y anotas por el otro. Cada fase está <b>armada en la cancha</b>: toca una para verla.', steps: [], setup() {}, done: '' },
    { title: 'Principios de defensa', info: INFO_PRIN, intro: 'Casi toda defensa se basa en la <b>pantalla</b>: dos compañeros con no más de dos casillas vacías entre ellos, de modo que sus zonas de defensa se tocan o se cruzan. Hay tres formas de combinarlas, más la regla de los compañeros. Toca cada una para verla <b>en la cancha</b>.', steps: [], setup() {}, done: '' },
    { title: 'Formaciones de defensa', info: INFO_DEF, intro: 'Aquí ves las defensas que ofrece el juego, <b>armadas en la cancha</b>: toca una para verla. Cuando <b>pateas</b>, la formación decide cuánto campo cedes y qué tan difícil es llegar al portador. ' + FORM_RULES, steps: [], setup() {}, done: '' }
  ];

  /* desafíos: lecciones de un turno armadas desde DESAFIOS (04-desafios.js) */
  DESAFIOS.forEach(D => LESSONS.push({
    title: D.title, chal: true, turns: 1, rr: D.rr, races: D.races, intro: D.intro, done: D.done,
    setup(o) {
      if (D.last) G.turn = [8, 7];
      D.pl.forEach(([t, sh, x, y]) => TP(t, sh, x, y));
      (D.sk || []).forEach(([x, y, sk]) => { const q = allPlayers().find(z => z.loc === 'pitch' && z.x === x && z.y === y); if (q) sk.split(',').forEach(k => { k = k.trim(); const kk = k === 'Side Step' ? 'Sidestep' : k; q.skills.add(kk); if (!q.skList.includes(k)) { q.skList = [...q.skList, k]; q.ex = [...(q.ex || []), k]; } }); });
      (D.prone || []).forEach(([x, y]) => { const q = allPlayers().find(z => z.loc === 'pitch' && z.x === x && z.y === y); if (q) q.state = 'prone'; });
      if (D.rr1 != null) { G.teams[1].rerolls = D.rr1; G.teams[1].rrMax = D.rr1; }
      const c = allPlayers().find(q => q.loc === 'pitch' && q.x === D.ball[0] && q.y === D.ball[1]);
      if (c) giveBall(c); else looseBall(D.ball[0], D.ball[1]);
      o.car = D.ball; o.rivals = G.teams[1].players.filter(q => q.loc === 'pitch');
      if (D.tg) o.tg = allPlayers().find(q => q.loc === 'pitch' && q.x === D.tg[0] && q.y === D.tg[1]);
    },
    hl: o => D.kind === 'td' || D.kind === 'keep' ? [o.car] : D.kind === 'down' || D.kind === 'out' ? [D.tg] : [],
    turnText: () => ({ td: '<b>Anota en este turno.</b> ', def: '<b>Evita que anoten.</b> ', crowd: `<b>Saca a ${D.need} rivales al público.</b> `, down: '<b>Derriba al jugador marcado.</b> ', out: '<b>Saca del campo al jugador marcado.</b> ', keep: '<b>Protege al portador.</b> ' })[D.kind] + (D.tip ? 'Pista: ' + (D.tip ? D.hint : '') : ''),
    aiMsg: () => '<b>Juega la IA…</b> A ver si tu defensa aguanta.',
    afterHuman(o) {
      const no = G.turnover ? 'Hubo turnover y el turno terminó.' : 'Se acabó el turno.';
      if (D.kind === 'td') return G.td === 0 ? 'won' : ['fail', '<b class="ct-bad">No anotaste.</b> ' + no + ' Reintenta con otro plan.' + (D.tip ? ' Pista: ' + D.hint : '')];
      if (D.kind === 'crowd') { const n = o.rivals.filter(q => q.loc !== 'pitch').length; return n >= D.need ? 'won' : ['fail', `<b class="ct-bad">Sacaste ${n} de ${D.need}.</b> ${no} Reintenta.${D.tip ? ' Pista: ' + D.hint : ''}`]; }
      if (D.kind === 'down') return o.tg && (o.tg.loc !== 'pitch' || o.tg.state !== 'standing') ? 'won' : ['fail', '<b class="ct-bad">El jugador sigue en pie.</b> ' + no + ' Reintenta.' + (D.tip ? ' Pista: ' + D.hint : '')];
      if (D.kind === 'out') return o.tg && o.tg.loc !== 'pitch' ? 'won' : ['fail', '<b class="ct-bad">El jugador sigue en el campo.</b> ' + no + ' Reintenta.' + (D.tip ? ' Pista: ' + D.hint : '')];
      if (D.kind === 'keep') { if (G.td === 0) return 'won'; if (!G.ball.carrier || G.ball.carrier.team !== 0) return ['fail', '<b class="ct-bad">Perdiste el balón.</b> ' + no + ' Reintenta.' + (D.tip ? ' Pista: ' + D.hint : '')]; return null; }
      return null;
    },
    afterAI() { if (D.kind === 'keep') return G.td === 1 || !G.ball.carrier || G.ball.carrier.team !== 0 ? ['fail', '<b class="ct-bad">Te quitaron el balón.</b> Protege mejor al portador y reintenta.' + (D.tip ? ' Pista: ' + D.hint : '')] : 'won';
      return G.td === 1 ? ['fail', '<b class="ct-bad">Anotaron.</b> Reordena tu defensa y reintenta.' + (D.tip ? ' Pista: ' + D.hint : '')] : 'won'; }
  }));
  function lessonSteps() { const L = tut.L; return L.steps.map(s => ({ s, ok: !!s.ok(tut.o) })); }
  function tutStatus() {
    if (!tut.on || tut.state !== 'play' || ui.busy) return;
    const L = tut.L;
    if (ui.sel) tut.o.seen.add(ui.sel);
    if (L.info) {
      const I = L.info, k = tut.fKey || I.items[0].k;
      if (tut.fShown !== k) {
        tut.fShown = k; const it = I.items.find(x => x.k === k);
        { const btns = '<div class="fch">' + I.items.map(x => `<button data-f="${x.k}" class="${x.k === k ? 'on' : ''}">${x.name}</button>`).join('') + '</div>', nt = `<div><b>${it.name}.</b> ${it.note}</div>`; $('ctStep').innerHTML = (I.noteFirst ? nt + btns : btns + nt) + `<div style="margin-top:4px"><b>Recomendación:</b> ${I.tip}</div><div class="ct-sub">Cuando termines, aprieta Siguiente.</div>`; }
      }
      $('ctNext').hidden = false; return;
    }
    if (L.turns) {
      if (ui.phase !== 'turn' || tut.aiRun) return;
      $('ctStep').innerHTML = `<b>Turno ${tut.round} de ${L.turns}.</b> ${L.turnText(tut.o, tut.round)}<div class="ct-sub">¿Te trabaste? Aprieta Reiniciar.</div>`;
      const h = L.hl(tut.o, tut.round), k = JSON.stringify(h);
      if (tut.hlKey !== k) { tut.hlKey = k; ui.tutHl = h; draw(); }
      return;
    }
    const st = lessonSteps();
    const em = L.early && L.early(tut.o); if (em) { tutEnd('fail', em); return; }
    const cur = st.findIndex(x => !x.ok);
    if (cur === -1) { const v = L.judge && L.judge(tut.o); if (v) tutEnd('fail', v); else tutEnd('won'); return; }
    if (ui.phase !== 'turn') { tutEnd(L.soft && st.some(x => x.ok) ? 'won' : 'lost'); return; }
    if (L.stuck && L.stuck(tut.o)) { tutEnd('stuck'); return; }
    if (G.teams[0].players.every(q => q.loc !== 'pitch' || q.used)) { tutEnd('stuck'); return; }
    $('ctStep').innerHTML = `<b>Paso ${cur + 1} de ${st.length}.</b> ${L.steps[cur].t}<div class="ct-sub">¿Te trabaste? Aprieta Reiniciar.</div>`;
    const hl = L.steps[cur].hl(tut.o);
    const key = JSON.stringify(hl);
    if (tut.hlKey !== key) { tut.hlKey = key; ui.tutHl = hl; draw(); }
  }
  function tutEnd(r, txt) {
    tut.state = r; ui.tutHl = null; tut.hlKey = null;
    if (ui.phase === 'turn') { ui.phase = 'idle'; ui.sel = null; ui.moves = new Map(); ui.turnRes = null; refresh(); card(null); }
    if (r === 'won') {
      tutDoneMark(tut.L.title);
      const nStar = tut.L.chal ? starsFor(tut.tries || 1) : 0; if (nStar) starsMark(tut.L.title, nStar);
      (async () => {
        if (G.td != null) await fxBanner('say', null, { title: '¡Touchdown!', text: G.teams[G.td].name + ' anota', c: G.teams[G.td].color, ms: 1300 });
        await fxBanner('say', null, { title: tut.L.chal ? '¡Desafío superado!' : '¡Lección superada!', text: tut.L.chal ? tut.L.title + '  ' + starTxt(nStar) : tut.L.title, c: '#ffd23f', ms: 1500 });
      })();
      $('ctStep').innerHTML = `<b class="ct-ok">${G.turnover ? 'Hubo turnover, pero ya viste cómo funciona.' : '¡Muy bien!'}</b>${nStar ? ` <b class="ct-stars">${starTxt(nStar)}</b> ${nStar === 3 ? 'A la primera.' : 'Intentos: ' + tut.tries + '.'}` : ''} ${typeof tut.L.done === 'function' ? tut.L.done(tut.o) : tut.L.done}`;
      $('ctNext').hidden = false; $('ctRetry').textContent = 'Repetir';
      msg(tut.L.chal ? '<b>Desafío superado.</b> Aprieta "Siguiente" en el cartel.' : '<b>Lección completada.</b> Aprieta "Siguiente" en el cartel.');
    } else if (r === 'fail') {
      $('ctStep').innerHTML = txt; $('ctNext').hidden = true; $('ctRetry').textContent = 'Reintentar';
      msg('<b>Lección no superada.</b> Aprieta "Reintentar" en el cartel.');
    } else if (r === 'stuck') {
      $('ctStep').innerHTML = '<b class="ct-bad">Te quedaste sin movimiento para llegar.</b> Cada jugador tiene un máximo por turno (MA, más 2 de esprint). Aprieta <b>Reintentar</b> y avanza de una vez, sin dar pasos de más.';
      $('ctNext').hidden = true; $('ctRetry').textContent = 'Reintentar';
      msg('<b>Sin movimiento.</b> Aprieta "Reintentar" en el cartel.');
    } else {
      $('ctStep').innerHTML = '<b class="ct-bad">Se terminó tu turno sin lograr el objetivo.</b> En Blood Bowl, caerse o fallar una tirada importante es un <b>turnover</b> y el turno termina. Reintenta.';
      $('ctNext').hidden = true; $('ctRetry').textContent = 'Reintentar';
      msg('<b>Turnover.</b> Aprieta "Reintentar" en el cartel.');
    }
    draw();
  }
  async function tutRounds(g) {
    const L = tut.L, fin = v => (v === 'won' ? tutEnd('won') : tutEnd('fail', v[1]));
    let r = tut.round;
    for (;;) {
      let v = L.afterHuman(tut.o, r); if (v) return fin(v);
      tut.aiRun = true; ui.tutHl = null; tut.hlKey = null; $('ctStep').innerHTML = (L.aiMsg && L.aiMsg(tut.o)) || '<b>Juega la IA…</b> Mira cómo responde.'; draw();
      await playTurn(1, false); tut.aiRun = false; if (g !== tut.gen) return;
      v = L.afterAI(tut.o, r); if (v) return fin(v);
      tut.round = ++r;
      await playTurn(0, false); if (g !== tut.gen) return;
    }
  }
  const TIPS = [
    { t: 'Tira los menos dados posibles', x: 'Cada tirada es una chance de fallar y de provocar un turnover. Los buenos entrenadores operan como cirujanos: no hacen ninguna tirada que no sea necesaria.' },
    { t: 'Primero lo que no necesita dados', x: 'Haz antes todos los movimientos sin tirada. Si defiendes, presiona primero al portador. Y supón que cada tirada va a fallar: deja el terreno preparado antes de arriesgarte.' },
    { t: 'Bloquea de más dados a menos', x: 'Primero los bloqueos de 2 dados, luego los de 1. Con <i>Block</i> o <i>Wrestle</i> fallas menos. Un bloqueo de 2 dados sin Block es mejor que uno de 1 dado con Block. Y haz el Blitz con quien tenga Block.' },
    { t: 'Cubre el balón', x: 'Si atacas, imagina qué pasa si fallas la recogida y pon a uno o dos jugadores cerca para cubrirla. Con el receptor igual: rodéalo, así lo proteges de los Blitz.' },
    { t: 'Que maneje el balón quien tiene Agilidad', x: 'Usa a los de AG alta. Si el balón debe llegar a alguien torpe, prefiere una entrega (menos dados). Limpia de rivales la zona antes de mover el balón. Quien tiene Pase, pasa; quien tiene Catch, atrapa.' },
    { t: 'No esprintes, salvo que sea vital', x: 'Si tienes que esprintar, hazlo al final y asume que va a fallar. Un esprint fallido puede costarte a tu mejor jugador y el turno entero.' },
    { t: 'Complícale la vida al rival', x: 'Marca al portador: para escapar tiene que esquivar o bloquear, y cada tirada es una chance de que falle. Cada zona de defensa sobre el balón también le dificulta recogerlo.' },
    { t: 'Controla la cancha', x: 'Cada jugador marca las 8 casillas a su alrededor: tres escalonados cubren más que tres pegados. Evita las bandas (te empujan al público) y empuja al rival que se ponga ahí, pero nunca a costa de dejar de pegarle al portador.' }
  ];
  const TIPS_END = [
    { t: 'Se gana anotando', x: 'No pierdas el objetivo. A veces conviene dejar anotar rápido a un equipo lento y empatar después. Perder tiempo (stalling) también es táctica válida.' },
    { t: 'Arriesga cuando valga la pena', x: 'Conoce las probabilidades (aprox. 1 de 3, 1 de 2) y qué ganas si sale bien. El riesgo es mejor cuando es bajo o cuando es tu último jugador del turno: ya no hay turnover que temer.' },
    { t: 'Disfruta y acepta la mala suerte', x: 'Hasta tu mejor jugador morirá algún día. No te quejes de la suerte ni la presumas: con tantos partidos jugados, cualquier racha ocurre.' }
  ];
  function tutTip() {
    const i = Math.max(0, (G.turn[0] || 1) - 1) % TIPS.length, tip = TIPS[i], c = $('cartel');
    c.hidden = false; c.classList.add('tip'); c.classList.remove('xmin');
    $('ctK').textContent = `Consejo del entrenador ${i + 1} de ${TIPS.length}`;
    $('ctT').textContent = tip.t; $('ctX').innerHTML = tip.x + '<div class="ct-sub">Basado en "The Touch of Blood Bowl", de FUMBBL.</div>'; $('ctStep').innerHTML = '';
    $('ctNext').hidden = false; $('ctNext').textContent = 'Entendido'; $('ctNext').onclick = tutTipHide;
  }
  function tutTipHide() { const c = $('cartel'); c.hidden = true; c.classList.remove('tip'); }
  function tutSetup() {
    const L = tut.L; tut.tries = (tut.tries || 0) + 1;
    newGame(L.races ? L.races[0] : 'human', L.races ? L.races[1] : 'orc');
    G.teams[0].ctrl = new Human(0); G.teams[1].ctrl = L.ai === 'mid' ? new AIMid(1) : L.easy ? new AIEasy(1) : new AI2(1);
    G.teams.forEach(t => { t.rerolls = L.rr || 0; t.rrMax = L.rr || 0; t.ff = 3; });
    G.phase = 'turn'; G.active = 0; G.turn = [1, 0]; G.half = 1; G.halfStart = false; G.first = 0; G.kicker = 1;
    tut.o = { seen: new Set() }; L.setup(tut.o);
    ui.phase = 'turn'; ui.sel = null; ui.mode = 'move'; ui.busy = false; ui.pick = null; ui.moves = new Map(); ui.hl = null; ui.tutHl = null; ui.turnRes = () => {};
    tut.state = 'play'; tut.hlKey = null; tut.gen = (tut.gen || 0) + 1; tut.aiRun = false; tut.round = 1; ui.tutBands = !!L.bands;
    $('ctNext').hidden = true; $('ctRetry').textContent = 'Reiniciar';
    $('log').innerHTML = ''; ulog = []; card(null); resize(); refresh();
    msg('<b>Lección.</b> Sigue las indicaciones del cartel.');
    if (L.turns) { const g = tut.gen; (async () => { await playTurn(0, true); if (g === tut.gen) tutRounds(g); })(); }
    if (L.info) { ui.phase = 'idle'; tut.fShown = null; tut.fKey = L.info.items[0].k; L.info.items[0].show(); msg('<b>Demostración.</b> Toca una opción en el cartel para verla en la cancha.'); }
    tutStatus();
  }
  function tutCartel() {
    const L = tut.L;
    $('ctK').textContent = `${tut.secName ? tut.secName + ' · ' : ''}${L.chal ? 'Desafío' : 'Lección'} ${(tut.pos || 0) + 1} de ${(tut.list || LESSONS).length}${L.level ? ' · ' + L.level : ''}`;
    if (!document.body.classList.contains('mob')) $('cartel').classList.remove('xmin');
    $('cartel').classList.toggle('chal', !!L.chal);
    $('ctT').textContent = L.title; $('ctX').innerHTML = typeof L.intro === 'function' ? L.intro() : L.intro;
  }
  function runLesson(i) {
    tut.i = i; if (!tut.list) { tut.list = LESSONS.map((l, k) => k); tut.pos = i; } tut.L = LESSONS[i]; tut.tries = 0; tutCartel(); tutSetup();
    return new Promise(res => { tut.res = res; });
  }
  /* secciones del menú del tutorial (por título de lección) */
  const SEC_DEF = [
    { name: 'El partido paso a paso', sub: 'De la previa al postpartido, para jugar en mesa', t: ['Fases del partido'] },
    { name: 'Básico', sub: 'Mover, bloquear, asistir y el primer Blitz', t: ['Moverte y esprintar', 'Recoger el balón y anotar', 'El bloqueo', 'Asistencias', 'Los dados de bloqueo', 'Blitz', 'Avanzar con el balón'] },
    { name: 'Intermedio', sub: 'Esquivar, pasar, surf y formaciones', t: ['Esquivar (dodge)', 'Skills clave', 'Elegir el bloqueo seguro', 'Seguir o no seguir', 'Pase', 'Surf: al público', 'Liberar al portador con un Blitz', 'La línea de scrimmage', 'Formaciones de ataque', 'Maniobras de ataque', 'Principios de defensa', 'Formaciones de defensa', 'Anotar en cinco turnos'] },
    { name: 'Avanzado', sub: 'Cadenas, surf de equipo, pases y defensa', t: ['Surf con dos jugadores', 'Empujón en cadena (chain push)', 'Empujón en cadena y surf', 'Liberar al receptor y pasar', 'Avanzar con caja (cage)', 'Cage: abrir hueco y rellenar', 'Cage: flanco atacado', 'Defender con pantalla (screen)', 'Último turno: dos amenazas', 'Finta larga'] }
  ];
  const CHAL_SOON = false; /* desafíos visibles pero aún no jugables: poner en false para abrirlos */
  let tutChal = false;
  const chalIds = () => LESSONS.map((l, i) => l.chal ? i : -1).filter(i => i >= 0);
  /* un desafío se abre al superar el anterior (el primero siempre está abierto) */
  const chalOpen = i => { const ids = chalIds(), k = ids.indexOf(i), done = tutDoneGet(); return k <= 0 || done.includes(LESSONS[ids[k - 1]].title); };
  function tutSections() {
    if (tutChal) { const n = chalIds().filter(i => tutDoneGet().includes(LESSONS[i].title)).length; return [{ name: 'Desafíos', sub: `${n} de ${chalIds().length} superados · se abren de a uno`, ids: chalIds() }]; }
    const used = new Set(), out = SEC_DEF.map(sc => ({ name: sc.name, sub: sc.sub, ids: sc.t.map(t => LESSONS.findIndex(l => l.title === t)).filter(i => i >= 0) }));
    out.forEach(sc => sc.ids.forEach(i => used.add(i)));
    const rest = LESSONS.map((l, i) => i).filter(i => !used.has(i) && !LESSONS[i].chal);
    if (rest.length) out.push({ name: 'Otras lecciones', sub: '', ids: rest });
    return out;
  }
  function tutMenu() {
    const done = tutDoneGet(), secs = tutSections(), stars = starsGet();
    const html = (tutChal ? `<h2>Desafíos</h2><p class="sub" style="margin:0 0 10px">Situaciones de <b>un solo turno</b> con distintas razas: anotar, o evitar que anoten.${CHAL_SOON ? " <b>Se abren pronto.</b>" : ""} Los primeros traen pista en el cartel; puedes reintentar las veces que quieras. Los superados quedan marcados con ✓ y ganas hasta 3 estrellas: ★★★ a la primera, ★★ con 2 o 3 intentos, ★ con más. <b>${chalIds().reduce((a, i) => a + (stars[LESSONS[i].title] || 0), 0)} de ${chalIds().length * 3} ★</b>. Tu progreso queda en este navegador; puedes descargarlo y cargarlo en otro.</p>` : `<h2>Aprender a jugar</h2><p class="sub" style="margin:0 0 10px">Elige una sección o una lección suelta. Con "Curso completo" las ves todas en orden. Las que ya superaste quedan marcadas con ✓.</p>`) +
      '<div class="tm-grid">' + secs.map((sc, k) => `<div class="tm-sec ${tutChal ? 'chal' : ({ 'Básico': 'lv-g', 'Intermedio': 'lv-y', 'Avanzado': 'lv-r' })[sc.name] || ''}"><div class="tm-hd"><b>${sc.name}</b><span>${sc.sub}</span><button ${tutChal && CHAL_SOON ? 'disabled style="opacity:.45;cursor:default"' : `data-v="${1000 + k}"`}>${tutChal && CHAL_SOON ? 'Pronto' : 'Ver sección'}</button></div>` +
        sc.ids.map(i => tutChal && CHAL_SOON ? `<button class="tm-l lock" disabled>${LESSONS[i].title}<i class="lvb soonb">Pronto</i></button>` : tutChal && !chalOpen(i) ? `<button class="tm-l lock" disabled title="Supera el desafío anterior para abrirlo">🔒 ${LESSONS[i].title}${LESSONS[i].level ? `<i class="lvb ${({ 'Fácil': 'lv-g', 'Medio': 'lv-y', 'Difícil': 'lv-r' })[LESSONS[i].level]}">${LESSONS[i].level}</i>` : ''}</button>` : `<button class="tm-l${done.includes(LESSONS[i].title) ? ' ok' : ''}" data-v="${i}">${done.includes(LESSONS[i].title) ? '✓ ' : ''}${LESSONS[i].title}${tutChal && stars[LESSONS[i].title] ? `<i class="stars">${starTxt(stars[LESSONS[i].title])}</i>` : ''}${LESSONS[i].level ? `<i class="lvb ${({ 'Fácil': 'lv-g', 'Medio': 'lv-y', 'Difícil': 'lv-r' })[LESSONS[i].level]}">${LESSONS[i].level}</i>` : ''}</button>`).join('') + '</div>').join('') + '</div>'
    const html2 = html + '<p class="sub" style="margin:10px 0 0">Para ligas y partidas competitivas contra otras personas: <a href="https://fumbbl.com" target="_blank" rel="noopener"><b>fumbbl.com</b></a></p>';
    return ask(html2, [{ label: tutChal ? 'Todos en orden' : 'Curso completo', value: 2000, primary: true, soon: tutChal && CHAL_SOON }, ...(tutChal ? [{ label: 'Descargar progreso', value: 5000 }, { label: 'Cargar progreso', value: 5001 }] : [{ label: 'Partido de medio tiempo', value: 3000 }]), { label: 'Volver al menú', value: 4000 }], true, 'teams' + (tutChal ? ' chalmenu' : ''));
  }
  const FUMBBL_P = '<p>Este juego sirve para aprender y practicar contra la IA. Si quieres <b>ligas, torneos y partidas competitivas</b> contra otras personas, te recomiendo <b>fumbbl.com</b>, la comunidad online gratuita de Blood Bowl.</p>';
  async function tutFumbbl(titulo) {
    $('cartel').hidden = true;
    const r = await ask(`<h2>${titulo || '¿Quieres jugar en serio?'}</h2>${FUMBBL_P}`, [{ label: 'Abrir fumbbl.com', value: 1, primary: true }, { label: 'Seguir aquí', value: 0 }]);
    if (r) window.open('https://fumbbl.com', '_blank', 'noopener');
  }
  async function tutorialCourse(only) {
    tutChal = only === 'chal';
    curMode = 'tutorial'; tut.on = true; hist = []; $('ctNext').textContent = 'Siguiente'; $('cartel').classList.remove('tip');
    document.body.classList.add('tut'); $('cartel').hidden = false;
    clearInterval(tut.timer); tut.timer = setInterval(tutStatus, 250);
    $('ctNext').onclick = () => { const r = tut.res; tut.res = null; if (r) r('next'); };
    $('ctRetry').onclick = () => { if (ui.busy || tut.aiRun) return; tutSetup(); };
    $('ctSkip').hidden = tutChal;
    $('ctSkip').onclick = () => { if (tut.aiRun) return; const r = tut.res; tut.res = null; if (r) r('next'); };
    $('ctExit').onclick = () => { if (tut.aiRun) return; const r = tut.res; tut.res = null; if (r) r('exit'); };
    $('ctStep').onclick = e => { const b = e.target.closest('button[data-f]'); if (b && tut.L && tut.L.info) { const it = tut.L.info.items.find(x => x.k === b.dataset.f); if (it) { tut.fKey = it.k; tut.fShown = null; it.show(); if (!document.body.classList.contains('mob')) $('cartel').classList.add('xmin'); } } };
    $('ctGlos').onclick = () => { if (ui.busy || tut.aiRun) return; ask(diceGlossary(), [{ label: 'Cerrar', value: 1, primary: true }], true); };
    $('ctHide').onclick = () => { $('cartel').classList.toggle('xmin'); };
    $('cartel').classList.toggle('xmin', document.body.classList.contains('mob'));
    let out = 'done', full = false;
    for (;;) {
      /* menú de secciones: cada lección se puede elegir suelta */
      clearInterval(tut.timer); tut.state = 'idle'; ui.tutHl = null; ui.phase = 'idle'; ui.sel = null; tutTipHide(); $('cartel').hidden = true; draw();
      const v = await tutMenu();
      if (v === 4000) { out = 'exit'; break; }
      if (v === 5000) { chalProgressDownload(); continue; }
      if (v === 5001) { await chalProgressLoad(); continue; }
      if (v === 3000) { out = 'done'; full = true; break; }
      let list, name = '';
      if (v === 2000) { list = tutSections().flatMap(sc => sc.ids); name = 'Curso completo'; }
      else if (v >= 1000) { const sc = tutSections()[v - 1000]; list = sc.ids; name = sc.name; }
      else { list = [v]; name = ''; }
      $('cartel').hidden = false; clearInterval(tut.timer); tut.timer = setInterval(tutStatus, 250);
      let pos = 0, ended = false;
      while (pos < list.length) {
        if (tutChal && !chalOpen(list[pos])) { await ask('<h2>Desafío bloqueado</h2><p>Supera el desafío anterior para abrir el siguiente.</p>', [{ label: 'Volver a los desafíos', value: 1, primary: true }]); break; }
        tut.list = list; tut.pos = pos; tut.secName = name;
        const r = await runLesson(list[pos]);
        if (tut.L.info && r === 'next') tutDoneMark(tut.L.title);
        if (r === 'exit') break;
        pos++; if (pos >= list.length) ended = true;
      }
      if (ended && v === 2000) { full = !tutChal; if (tutChal) out = 'exit'; break; }
      if (ended && (v === 1001 || v === 1002)) await tutFumbbl(v === 1001 ? 'Nivel intermedio completo' : '¡Terminaste el avanzado!');
    }
    tut.list = null; tut.secName = '';
    if (out === 'done' && full) {
      clearInterval(tut.timer); tut.on = false; ui.tutHl = null; ui.tutBands = false; document.body.classList.remove('tut'); $('cartel').hidden = true;
      const go = await ask('<h2>¡A jugar medio tiempo!</h2><p>Ya viste lo básico. Ahora juegas <b>una mitad completa</b> (8 turnos) contra la IA: Humanos contra Orcos. Primero elegirás tu formación y se hará la patada inicial. Si dudas, la barra de aviso te dice qué toca.</p>', [{ label: 'Empezar', value: true, primary: true }, { label: 'Volver al menú', value: false }]);
      if (go) {
        curMode = 'tutorial'; await playMatch('human', 'orc', null, false, true); tutTipHide();
        const a = G.teams[0].score, b = G.teams[1].score;
        await ask(`<h2>${a > b ? '¡Buen partido, ganaste!' : a < b ? 'Perdiste, pero así se aprende' : 'Empate'}</h2><p>${G.teams[0].name} ${a}, ${G.teams[1].name} ${b}. Ya puedes jugar el Torneo de Campeones o un partido rápido.</p><p><b>Para llevarte:</b> ${TIPS_END.map(q => `<b>${q.t}.</b> ${q.x}`).join(' ')}</p>${FUMBBL_P}`, [{ label: 'Abrir fumbbl.com', value: 2 }, { label: 'Volver al menú', value: 1, primary: true }]).then(r => { if (r === 2) window.open('https://fumbbl.com', '_blank', 'noopener'); });
      }
      return out;
    }
    clearInterval(tut.timer); tut.on = false; ui.tutHl = null;
    ui.phase = 'idle'; ui.sel = null; ui.tutBands = false; refresh();
    document.body.classList.remove('tut'); $('cartel').hidden = true; $('cartel').classList.remove('chal');
    return out;
  }
