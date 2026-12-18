  /* =====================================================================
     Modo Leyenda: creas un solo jugador y lo llevas de novato al retiro.
     En el partido solo lo controlas a él; la IA mueve al resto del equipo.
     Diseño: documento "Modo Leyenda: diseño en papel" (dic 2026).
     ===================================================================== */
  const LG_KEY = 'bbLeyenda', LG_CAP = 1300;
  // Para pruebas: ?monedas=N en la dirección deja a la leyenda con al menos N monedas.
  const LG_TESTGOLD = +(new URLSearchParams(location.search).get('monedas') || 0);
  const lgLoad = () => { let s; try { s = JSON.parse(localStorage.getItem(LG_KEY)) || { cur: null, hof: [] }; } catch (e) { s = { cur: null, hof: [] }; }
    if (LG_TESTGOLD > 0 && s.cur && s.cur.L && (s.cur.L.gold || 0) < LG_TESTGOLD) s.cur.L.gold = LG_TESTGOLD; return s; };
  const lgStore = s => { try { localStorage.setItem(LG_KEY, JSON.stringify(s)); } catch (e) { } };
  const LG_LV = {
    weak: { name: 'Débil', rr: 2, vets: 0, mins: 'Juegas seguro', star: 1 },
    mid: { name: 'Medio', rr: 3, vets: 1, mins: 'Titular si rindes', star: 2 },
    strong: { name: 'Fuerte', rr: 4, vets: 3, mins: 'Te costará entrar', star: 3 }
  };
  const LG_LVS = ['weak', 'mid', 'strong'];
  const LG_CITY = ['Lima', 'Rosario', 'Montevideo', 'La Paz', 'Asunción', 'Mendoza', 'Arequipa', 'Córdoba', 'Cusco', 'Bogotá', 'Quito', 'Salta'];
  /* habilidades que el motor ya tiene programadas, por categoría 2025 (G general, A agilidad, S fuerza, P pase, M mutación, D tramposo) */
  const LG_SK = {
    G: ['Block', 'Dauntless', 'Fend', 'Frenzy', 'Steady Footing', 'Strip Ball', 'Sure Hands', 'Tackle', 'Taunt', 'Wrestle'],
    A: ['Catch', 'Defensive', 'Diving Catch', 'Diving Tackle', 'Dodge', 'Hit and Run', 'Jump Up', 'Leap', 'Safe Pair of Hands', 'Sidestep', 'Sprint', 'Sure Feet'],
    S: ['Arm Bar', 'Brawler', 'Break Tackle', 'Grab', 'Guard', 'Juggernaut', 'Mighty Blow', 'Stand Firm', 'Strong Arm', 'Thick Skull'],
    P: ['Accurate', 'Cannoneer', 'Cloud Burster', 'Dump-off', 'Give and Go', 'Hail Mary Pass', 'Leader', 'Nerves of Steel', 'On the Ball', 'Pass', 'Punt', 'Safe Pass'],
    M: ['Claws', 'Disturbing Presence', 'Foul Appearance', 'Horns', 'Iron Hard Skin', 'Prehensile Tail', 'Tentacles', 'Very Long Legs'],
    D: ['Dirty Player', 'Eye Gouge', 'Fumblerooski', 'Lethal Flight', 'Shadowing', 'Sneaky Git']
  };
  const LG_CATN = { G: 'General', A: 'Agilidad', S: 'Fuerza', P: 'Pase', M: 'Mutación', D: 'Tramposo' };
  /* categorías de habilidades por posición (reglas 2025), de dadidimerda.it/teams.php?ruleset=bb25: "primarias/secundarias" */
  const LG_CAT = {"human": {"Ogro": "S/AG", "Blitzer": "GS/AD", "Receptor": "AG/DPS", "Lanzador": "GP/ADS", "Línea": "G/ADS", "Halfling": "A/DGS"}, "orc": {"Troll": "S/AGP", "Blitzer orco": "GS/AD", "Big Un": "S/ADG", "Lanzador orco": "GP/ADS", "Línea orco": "GS/AD", "Goblin": "AD/GPS"}, "amazon": {"Guerrera Jaguar": "GS/A", "Guerrera Piraña": "AG/S", "Guerrera Pitón": "GP/AS", "Guerrera Águila": "G/AS"}, "undead": {"Momia": "S/AG", "Tumulario": "GS/AD", "Necrófago": "AG/DPS", "Zombi": "DG/AS", "Esqueleto": "G/ADS"}, "darkelf": {"Elfa Bruja": "AG/DS", "Blitzer elfo oscuro": "AG/DPS", "Corredor": "AGP/DS", "Asesino": "AD/GS", "Línea elfo oscuro": "AG/DS"}, "halfling": {"Hombre Árbol": "S/AGP", "Halfling Robusto": "AP/DGS", "Halfling Receptor": "A/DGS", "Halfling": "A/DGS"}, "necro": {"Gólem de Carne": "GS/AD", "Hombre Lobo": "AG/DPS", "Espectro": "GS/AD", "Necrófago": "AG/DPS", "Zombi": "DG/AS"}, "owa": {"Ogro": "S/AG", "Matatrolls": "GS/A", "Blitzer enano": "GS/P", "Blitzer humano": "GS/A", "Línea enano": "DG/S", "Corredor enano": "GP/AS", "Receptor humano": "AG/PS", "Lanzador humano": "GP/AS", "Línea humano": "G/AS", "Halfling": "A/GS", "Hombre Árbol": "S/AGP"}, "lizard": {"Kroxigor": "S/AG", "Saurio": "GS/A", "Eslizón Camaleón": "AP/DGS", "Eslizón": "A/DGPS"}, "highelf": {"Príncipe Dragón": "AG/S", "León Blanco": "AG/PS", "Guerrero Fénix": "AGP/S", "Línea alto elfo": "AG/S"}, "bret": {"Caballero del Grial": "GS/A", "Caballero Receptor": "AG/S", "Caballero Lanzador": "GP/AS", "Escudero": "G/AS"}, "slann": {"Kroxigor": "S/AG", "Blitzer slann": "AGS/P", "Receptor slann": "AG/PS", "Línea slann": "G/AS"}, "blackorc": {"Troll adiestrado": "S/AGP", "Orco Negro": "GS/AD", "Goblin Pendenciero": "AD/GPS"}, "chaoschosen": {"Minotauro": "MS/AG", "Elegido del Caos": "GMS/AD", "Hombre Bestia": "GM/ADPS"}, "chaosdwarf": {"Minotauro esclavo": "MS/AG", "Centauro Toro": "GS/ADM", "Bloqueador Enano del Caos": "GS/ADM", "Herrero de Fuego": "GS/ADM", "Hobgoblin Apuñalador": "DG/AS", "Hobgoblin": "D/AGS"}, "chaosrenegade": {"Ogro": "S/AGM", "Minotauro": "S/AGM", "Lanzador humano renegado": "DGMP/AS", "Elfo oscuro renegado": "ADGM/S", "Skaven renegado": "DGM/AS", "Orco renegado": "DGM/AS", "Goblin renegado": "ADM/GP", "Humano renegado": "DGM/AS"}, "dwarf": {"Atropellador": "DS/G", "Blitzer enano": "GS/P", "Matatrolls": "GS/D", "Corredor enano": "GP/AS", "Línea enano": "DG/S"}, "elvenunion": {"Blitzer elfo": "AG/PS", "Receptor elfo": "AG/S", "Lanzador elfo": "AGP/S", "Línea elfo": "AG/S"}, "gnome": {"Hombre Árbol de Altern": "S/AGP", "Domador gnomo": "A/DGS", "Ilusionista gnomo": "AP/DG", "Zorro del bosque": "A/", "Gnomo": "A/DGS"}, "goblin": {"Troll adiestrado": "S/AGP", "Fanático": "DS/AG", "Loco": "D/AGS", "Bomma": "DP/AGS", "'Ooligan": "AD/GS", "Clavadista": "A/DGS", "Saltarín": "A/DGS", "Goblin": "AD/GPS"}, "imperial": {"Ogro": "S/AG", "Guardaespaldas": "GS/A", "Blitzer noble": "AG/PS", "Lanzador imperial": "GP/AS", "Sirviente imperial": "G/AS"}, "khorne": {"Engendro de sangre": "MS/AG", "Buscasangre": "GMS/AD", "Khorngor": "GMS/ADP", "Merodeador de sangre": "GM/ADS"}, "nightgoblin": {"Troll adiestrado": "S/AGP", "Pastor de squigs": "AD/GPS", "Squig saltarín": "AD/GPS", "Domador de squigs": "DS/AG", "Squig de cueva": "/ADGS", "Goblin nocturno": "AD/GPS"}, "norse": {"Yhetee": "S/AG", "Ulfwerener": "GS/A", "Berserker nórdico": "GS/AP", "Valquiria": "AGP/S", "Jabalí de cerveza": "A/", "Invasor nórdico": "G/APS"}, "nurgle": {"Engendro pútrido": "S/DGM", "Hinchado": "GMS/AD", "Pestígor": "GMS/ADP", "Podrido": "DGM/S"}, "ogre": {"Ogro Lanzador": "PS/ADG", "Ogro Bloqueador": "S/ADGP", "Gnoblar": "AD/G"}, "skaven": {"Rata Ogro": "S/AGM", "Blitzer skaven": "GS/ADM", "Corredor de alcantarilla": "ADG/MS", "Lanzador skaven": "GP/ADMS", "Rata de clan": "DG/AMS"}, "snotling": {"Troll adiestrado": "S/AGP", "Carro bomba": "DS/AG", "Lanzahongos": "ADP/G", "Zancudo": "AD/G", "Saltarín divertido": "AD/G", "Snotling": "AD/G"}, "tombkings": {"Guardián de la Tumba": "S/AG", "Blitzer ungido": "GS/AD", "Lanzador ungido": "GP/ADS", "Esqueleto": "G/ADS"}, "underworld": {"Troll": "MS/AGP", "Blitzer skaven": "GMS/AD", "Corredor de alcantarilla": "ADGM/S", "Lanzador skaven": "GMP/ADS", "Rata de clan": "DGM/AS", "Goblin": "ADM/GPS"}, "vampire": {"Vargheist": "S/AG", "Vampiro Blitzer": "AGS/", "Vampiro Corredor": "AG/PS", "Vampiro Lanzador": "AGP/S", "Esclavo": "G/AS"}, "woodelf": {"Hombre Árbol de Loren": "S/AGP", "Bailarín de guerra": "AG/PS", "Receptor elfo silvano": "AG/PS", "Lanzador elfo silvano": "AGP/S", "Línea elfo silvano": "AG/S"}};
  function lgCats(L) {
    const v = (LG_CAT[L.race] || {})[L.pos] || 'G/AS', [a, b] = v.split('/');
    return { pri: a.split('').filter(Boolean), sec: b.split('').filter(Boolean) };
  }
  /* costos en SPP (reglas 2025): fila = tipo, columna = mejora número n; desde la 7ª, +10 por cada una */
  const LG_COST = { rp: [3, 4, 6, 8, 10, 15], cp: [6, 8, 12, 16, 20, 30], cs: [10, 12, 16, 20, 24, 34], st: [14, 16, 20, 24, 28, 38] };
  const lgCost = (L, k) => { const n = L.nAdv || 0; return LG_COST[k][Math.min(n, 5)] + Math.max(0, n - 5) * 10; };
  const LG_STV = { ma: 20, st: 60, ag: 30, pa: 20, av: 10 };
  const lgValue = L => L.cost + (L.addVal || 0);
  const lgExpect = L => 1 + 0.5 * (L.nAdv || 0);
  const lgFireAt = L => 50 + 5 * Math.floor((L.addVal || 0) / 50);
  const lgSeq = L => (L.niggle || 0) + (L.lost || []).length;
  const lgRace = r => ROSTERS[r].name;
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = d(i + 1) - 1; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const spr = (sheet, v, z) => `<canvas data-s="${sheet}" data-var="${v || 0}" data-z="${z}"></canvas>`;

  /* ---------- equipo de la leyenda: se rearma cada temporada con tope de 1.300.000 ---------- */
  function lgDef(L) {
    return { name: L.name, pos: L.pos, ab: L.ab, sheet: L.sheet, variant: L.variant, role: L.role, kw: L.kw || '', ma: L.ma, st: L.st, ag: L.ag, pa: L.pa, av: L.av, sk: L.sk.slice(), ex: (L.ex || []).slice(), big: !!L.big };
  }
  /* todos los equipos parten con la plantilla base de su raza y evolucionan con el tiempo: dev[equipo] = [[posición, n-ésimo, habilidad], ...] */
  const lgRaceKey = name => Object.keys(ROSTERS).find(k => ROSTERS[k].name === name);
  function lgRoster(race) {
    const R = ROSTERS[race], pl = [];
    for (const d0 of R.players) for (let k = 1; k <= d0.q; k++) pl.push(Object.assign({}, d0, { name: d0.q > 1 ? `${d0.pos} ${k}` : d0.pos, variant: k - 1 + (d0.vo || 0), sk: d0.sk.slice(), ex: [], nth: k }));
    return pl;
  }
  function lgApplyDev(pl, dev) {
    for (const [pos, n, sk] of dev || []) { const x = pl.find(q => q.pos === pos && q.nth === n); if (x && !x.sk.includes(sk)) { x.sk.push(sk); x.ex.push(sk); } }
    return pl;
  }
  /* después de cada fecha, un equipo puede sumar una mejora a un jugador (habilidad primaria de su posición) */
  function lgGrow(c, name, race, chance) {
    if (Math.random() >= chance) return null;
    const dev = (c.dev = c.dev || {})[name] = (c.dev[name] || []), pl = lgRoster(race).filter(q => !q.big || d(3) === 1);
    lgApplyDev(pl, dev);
    const x = pl[d(pl.length) - 1]; if (!x || x.ex.length >= 3) return null;
    const v = (LG_CAT[race] || {})[x.pos] || 'G/AS', cats = v.split('/')[0].split('').filter(Boolean);
    const own = k => x.sk.some(s => s.replace(/ \(.*\)/, '') === k);
    const opts = cats.flatMap(k => LG_SK[k] || []).filter(k => !own(k)); if (!opts.length) return null;
    const sk = opts[d(opts.length) - 1]; dev.push([x.pos, x.nth, sk]); return [x.name, sk];
  }
  const lgDevN = (c, name) => ((c.dev || {})[name] || []).length;
  function lgOppDef(c, t) {
    const race = t.rk || lgRaceKey(t.race), R = ROSTERS[race];
    return { race, name: t.name, rr: R.rr, apo: R.apo, rules: R.rules || [], players: lgApplyDev(lgRoster(race), (c.dev || {})[t.name]) };
  }
  function lgBuild(L, team, c) {
    const R = ROSTERS[L.race], lv = LG_LV[team.level];
    let pl = lgApplyDev(lgRoster(L.race), c && c.dev ? c.dev[team.name] : null);
    let i = pl.findIndex(x => x.pos === L.pos); if (i < 0) i = pl.findIndex(x => x.role === 'line'); if (i < 0) i = pl.length - 1;
    pl.splice(i, 1);
    const cost = () => pl.reduce((a, x) => a + x.cost, 0) + lgValue(L);
    while (pl.length > 10 && LG_CAP - cost() < 2 * R.rrCost) { let j = 0; pl.forEach((x, k) => { if (x.cost > pl[j].cost) j = k; }); pl.splice(j, 1); }
    let rem = LG_CAP - cost();
    const rr = Math.max(0, Math.min(lv.rr, Math.floor(rem / R.rrCost))); rem -= rr * R.rrCost;
    const apo = R.apo && rem >= 50 ? 1 : 0; if (apo) rem -= 50;
    return { def: { race: L.race, name: team.name, rr, apo, rules: R.rules || [], players: [lgDef(L)].concat(pl) }, rr, apo, ok: rr >= 2 && pl.length >= 10, left: rem };
  }
  /* ofertas: equipos de la misma raza (los del Torneo de Campeones y otros países), solo si les alcanza para 11 jugadores y 2 rerolls */
  function lgOffers(L, n, levels, exclude) {
    const rn = lgRace(L.race), names = [];
    for (const T of TORNEOS) for (const t of T.teams) if (t.race === rn && !names.includes(t.name)) names.push(t.name);
    for (const c of shuffle(LG_CITY.slice())) names.push(`${rn} de ${c}`);
    const pool = shuffle(names.filter(x => !(exclude || []).includes(x)).slice(0, Math.max(4, names.length)));
    const out = [];
    for (const lv of levels) {
      if (out.length >= n) break;
      const name = pool.find(x => !out.some(o => o.name === x)); if (!name) break;
      const team = { name, level: lv, chile: !/ de (Lima|Rosario|Montevideo|La Paz|Asunción|Mendoza|Arequipa|Córdoba|Cusco|Bogotá|Quito|Salta)$/.test(name) };
      if (lgBuild(L, team).ok) out.push(team);
    }
    return out;
  }

  /* ---------- liga de la temporada: tu equipo y 5 equipos de los Torneos de Campeones ---------- */
  function lgNewLeague(c) {
    const seen = new Set([c.team.name]), pool = [];
    for (const T of TORNEOS) T.teams.forEach((t, i) => { if (!seen.has(t.name)) { seen.add(t.name); pool.push({ name: t.name, race: t.race, rk: lgRaceKey(t.race) }); } });
    const teams = [{ me: true, name: c.team.name, race: lgRace(c.L.race), rk: c.L.race }].concat(shuffle(pool.filter(t => t.rk)).slice(0, 5));
    const ids = [0, 1, 2, 3, 4, 5], fx = [];
    for (let r = 0; r < 5; r++) { const rd = []; for (let k = 0; k < 3; k++) rd.push(r % 2 ? [ids[5 - k], ids[k]] : [ids[k], ids[5 - k]]); fx.push(rd); ids.splice(1, 0, ids.pop()); }
    return { teams, fx, res: [], round: 0, po: null };
  }
  function lgSimScore(ta, tb, c) {
    const g = adv => { const r = Math.random() + adv; return r < 0.22 ? 0 : r < 0.55 ? 1 : r < 0.85 ? 2 : 3; };
    const tv = t => (ROSTERS[t.rk] ? 4 - ROSTERS[t.rk].tier : 1) * 40 + lgDevN(c, t.name) * 20;
    const adv = (tv(ta) - tv(tb)) * 0.0012;
    return [g(adv), g(-adv)];
  }
  function lgTable(lg) {
    const rows = lg.teams.map((t, i) => ({ i, pj: 0, g: 0, e: 0, p: 0, tf: 0, tc: 0, pts: 0 }));
    for (const rd of lg.res) for (const [a, b, sa, sb] of rd) {
      const A = rows[a], B = rows[b]; A.pj++; B.pj++; A.tf += sa; A.tc += sb; B.tf += sb; B.tc += sa;
      if (sa > sb) { A.g++; B.p++; A.pts += 3; } else if (sb > sa) { B.g++; A.p++; B.pts += 3; } else { A.e++; B.e++; A.pts++; B.pts++; }
    }
    return rows.sort((x, y) => (y.pts - x.pts) || ((y.tf - y.tc) - (x.tf - x.tc)) || (y.tf - x.tf) || (x.i - y.i));
  }
  const lgTableHtml = lg => `<table class="lg-tab"><tr><th class="n">#</th><th>Equipo</th><th class="n">PJ</th><th class="n">G-E-P</th><th class="n">TD</th><th class="n">Pts</th></tr>${lgTable(lg).map((r, k) => { const t = lg.teams[r.i]; return `<tr class="${t.me ? 'me' : ''}${k === 3 ? ' cut' : ''}"><td class="n">${k + 1}</td><td>${esc(t.name)}<small>${esc(t.race)}</small></td><td class="n">${r.pj}</td><td class="n">${r.g}-${r.e}-${r.p}</td><td class="n">${r.tf}-${r.tc}</td><td class="n"><b>${r.pts}</b></td></tr>`; }).join('')}</table>`;
  /* próximo partido de la leyenda: { a, b, kind } con a = 0 (tu equipo) o null si ya no juegas */
  function lgNext(c) {
    const lg = c.lg;
    if (lg.round < 5) { const m = lg.fx[lg.round].find(f => f[0] === 0 || f[1] === 0); return { opp: m[0] === 0 ? m[1] : m[0], kind: 'liga', label: `Fecha ${lg.round + 1} de 5` }; }
    if (!lg.po) return null;
    if (!lg.po.semiRes) { const m = lg.po.semi.find(f => f.includes(0)); return m ? { opp: m[0] === 0 ? m[1] : m[0], kind: 'semi', label: 'Semifinal' } : { opp: null, kind: 'semi', label: 'Semifinal' }; }
    if (!lg.po.finalRes) { const m = lg.po.final; return m.includes(0) ? { opp: m[0] === 0 ? m[1] : m[0], kind: 'final', label: 'Final' } : { opp: null, kind: 'final', label: 'Final' }; }
    return null;
  }
  /* cierra una fecha: tu resultado (o null si no jugaste) y simula el resto */
  function lgCloseRound(c, mine) {
    const lg = c.lg, T = lg.teams, news = [];
    const play = (a, b) => { if (mine && ((a === 0) || (b === 0))) return a === 0 ? [a, b, mine[0], mine[1]] : [a, b, mine[1], mine[0]]; const [x, y] = lgSimScore(T[a], T[b], c); return [a, b, x, y]; };
    const nameR = r => `${T[r[0]].name} ${r[2]}, ${T[r[1]].name} ${r[3]}`;
    const grow = ids => { for (const i of ids) { const g = lgGrow(c, T[i].name, T[i].rk || lgRaceKey(T[i].race), 0.6); if (g && T[i].me) news.push(`En tu equipo, ${g[0]} aprende ${g[1]}.`); } };
    grow(lg.round < 5 ? T.map((t, i) => i) : !lg.po.semiRes ? lg.po.semi.flat() : lg.po.final);
    if (lg.round < 5) {
      const rd = lg.fx[lg.round].map(([a, b]) => play(a, b)); lg.res.push(rd); lg.round++;
      rd.forEach(r => { if (!(mine && (r[0] === 0 || r[1] === 0))) news.push(nameR(r)); });
      if (lg.round === 5) { const t = lgTable(lg).map(r => r.i); lg.po = { semi: [[t[0], t[3]], [t[1], t[2]]], semiRes: null, final: null, finalRes: null }; news.push(`Termina la fase regular. Semifinales: ${T[t[0]].name} contra ${T[t[3]].name}, y ${T[t[1]].name} contra ${T[t[2]].name}.`); }
      return news;
    }
    const ko = (a, b) => { const r = play(a, b); if (r[2] === r[3]) { if (d(2) === 1) r[2]++; else r[3]++; r.ot = true; } return r; };
    if (!lg.po.semiRes) {
      lg.po.semiRes = lg.po.semi.map(([a, b]) => ko(a, b));
      lg.po.final = lg.po.semiRes.map(r => r[2] > r[3] ? r[0] : r[1]);
      lg.po.semiRes.forEach(r => news.push('Semifinal: ' + nameR(r) + (r.ot ? ' (en la definición)' : '')));
      return news;
    }
    lg.po.finalRes = ko(lg.po.final[0], lg.po.final[1]);
    const r = lg.po.finalRes; lg.champ = r[2] > r[3] ? r[0] : r[1];
    news.push(`Final: ${nameR(r)}${r.ot ? ' (en la definición)' : ''}. ¡${T[lg.champ].name} campeón!`);
    return news;
  }

  /* ---------- dinero y tienda cosmética (no cambia nada en la cancha) ---------- */
  const LG_PAY = [['td', 'Touchdown', 30], ['cas', 'Baja causada', 20], ['comp', 'Pase completo', 10], ['int', 'Intercepción', 20], ['surf', 'Rival sacado al público', 15], ['tank', 'Aguantaste el golpe de uno más fuerte', 10], ['mvp', 'MVP del partido', 30]];
  const LG_RING = { gold: '#ffd23f', silver: '#d9dee5', red: '#e0503c', blue: '#4f8cff', green: '#3fbf5f', purple: '#b06cff', black: '#121417' };
  const LG_RINGN = { gold: 'Dorado', silver: 'Plateado', red: 'Rojo', blue: 'Azul', green: 'Verde', purple: 'Morado', black: 'Negro' };
  const LG_SHOP = [
    ...Object.keys(LG_RING).filter(k => k !== 'gold').map(k => ({ id: 'ring_' + k, name: `Anillo ${LG_RINGN[k].toLowerCase()}`, price: 40, txt: 'Cambia el color del círculo que marca a tu jugador en la cancha.' })),
    { id: 'aura', name: 'Aura', price: 120, txt: 'Un brillo del color de tu anillo detrás de tu jugador.' },
    { id: 'star', name: 'Estrella', price: 80, txt: 'Una estrellita sobre la cabeza.' },
    { id: 'cap', name: 'Brazalete de capitán', price: 60, txt: 'Una "C" en la esquina de tu casilla.' },
    { id: 'shL', name: 'Hombrera izquierda', price: 60, txt: 'Pinta tu hombrera izquierda del color que elijas.' },
    { id: 'shR', name: 'Hombrera derecha', price: 60, txt: 'Pinta tu hombrera derecha del color que elijas.' },
    { id: 'chest', name: 'Emblema del pecho', price: 80, txt: 'Pinta el emblema o la parte del pecho con el color de tu equipo.' },
    { id: 'nick', name: 'Apodo', price: 50, txt: 'Un sobrenombre que aparece en la ficha y en el registro del partido.' },
    { id: 'cele', name: 'Celebración de touchdown', price: 70, txt: 'Tu propia frase en el cartel cuando anotas.' }
  ];
  /* colores para hombreras y emblema: se repinta el color de equipo (azul) del sprite solo en esa zona */
  const LG_PAINT = { red: [224, 60, 50], gold: [255, 200, 40], silver: [215, 222, 230], green: [60, 190, 80], purple: [170, 100, 255], black: [40, 40, 44], white: [250, 250, 250], orange: [255, 130, 30], pink: [255, 105, 180] };
  const LG_PAINTN = { red: 'Rojo', gold: 'Dorado', silver: 'Plateado', green: 'Verde', purple: 'Morado', black: 'Negro', white: 'Blanco', orange: 'Naranja', pink: 'Rosado' };
  const LG_FR = new Map();
  function lgFrame(sh, key, col, row, cos) {
    const k = [key, col, row, cos.shL, cos.shR, cos.chest].join('|'); if (LG_FR.has(k)) return LG_FR.get(k);
    const cw = sh.width / 4, cv = document.createElement('canvas'); cv.width = cv.height = cw;
    const g = cv.getContext('2d'); g.drawImage(sh, col * cw, row * cw, cw, cw, 0, 0, cw, cw);
    const im = g.getImageData(0, 0, cw, cw), D = im.data;
    for (let y = 0; y < cw; y++) for (let x = 0; x < cw; x++) {
      const i = (y * cw + x) * 4, r = D[i], gg = D[i + 1], b = D[i + 2]; if (D[i + 3] < 128 || !(b > r + 30 && b > gg + 20)) continue;
      const fx = x / cw, fy = y / cw;
      const part = fy < 0.5 && fx < 0.4 ? cos.shL : fy < 0.5 && fx > 0.6 ? cos.shR : fy >= 0.4 && fy < 0.8 && fx >= 0.3 && fx <= 0.7 ? cos.chest : '';
      const t = LG_PAINT[part]; if (!t) continue;
      const v = Math.min(1.25, b / 200);
      D[i] = Math.min(255, t[0] * v); D[i + 1] = Math.min(255, t[1] * v); D[i + 2] = Math.min(255, t[2] * v);
    }
    g.putImageData(im, 0, 0); LG_FR.set(k, cv); return cv;
  }
  function lgPaintPrev(L) {
    const c = document.getElementById('lgPrev'), sh = IMG[L.sheet]; if (!c || !sh || !sh.ok) { if (c) setTimeout(() => lgPaintPrev(L), 150); return; }
    const cw = sh.width / 4, rows = Math.max(1, Math.round(sh.height / cw)), co = lgCos(L), fr = lgFrame(sh, L.sheet, 2, L.variant % rows, { shL: co.shL, shR: co.shR, chest: co.chest });
    c.width = c.height = cw * 4; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(fr, 0, 0, cw, cw, 0, 0, cw * 4, cw * 4);
  }
  const lgCos = L => (L.cos = L.cos || { owned: [], ring: 'gold', aura: false, star: false, cap: false, nick: '', cele: '' });
  const lgFull = L => { const c = lgCos(L); return c.nick ? `${L.name} «${c.nick}»` : L.name; };
  /* adornos dibujados alrededor del sprite (hay pocos píxeles: estrella arriba, C de capitán abajo a la izquierda) */
  function lgDecor(p, x0, y0) {
    const c = p.cos; if (!c) return;
    if (c.star) {
      const cx = x0 + S * 0.82, cy = y0 + S * 0.16, R = S * 0.17; ctx.beginPath();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? R * 0.45 : R; ctx.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a)); }
      ctx.closePath(); ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = '#121417'; ctx.lineWidth = Math.max(1, S / 30); ctx.fill(); ctx.stroke();
    }
    if (c.cap) {
      const w = S * 0.36; ctx.fillStyle = '#121417'; ctx.fillRect(x0 + 1, y0 + S - w - 1, w, w);
      ctx.fillStyle = LG_RING[c.ring] || '#ffd23f'; ctx.font = `900 ${Math.round(w * 0.9)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('C', x0 + 1 + w / 2, y0 + S - w / 2 - 1); ctx.textAlign = 'start'; ctx.textBaseline = 'alphabetic';
    }
  }
  function lgDress(P, L) { const c = lgCos(L); P.cos = { ring: c.ring, aura: c.aura, star: c.star, cap: c.cap, shL: c.shL || '', shR: c.shR || '', chest: c.chest || '' }; P.cele = c.cele || ''; P.name = lgFull(L); }
  async function lgShop(S) {
    const L = S.cur.L, c = lgCos(L);
    for (;;) {
      const it = LG_SHOP.map((x, i) => { const own = c.owned.includes(x.id), on = x.id.startsWith('ring_') ? c.ring === x.id.slice(5) : x.id === 'nick' ? !!c.nick : x.id === 'cele' ? !!c.cele : !!c[x.id], paint = ['shL', 'shR', 'chest'].includes(x.id);
        return `<button data-v="${i}"${!own && (L.gold || 0) < x.price ? ' disabled' : ''}><b>${x.name}${x.id.startsWith('ring_') ? ` <i class="lg-dot" style="background:${LG_RING[x.id.slice(5)]}"></i>` : ''}</b><small>${x.txt}</small><span>${own ? (paint ? (c[x.id] ? `${LG_PAINTN[c[x.id]]} · cambiar` : 'Elegir color') : x.id === 'nick' || x.id === 'cele' ? 'Cambiar' : on ? 'Puesto · quitar' : 'Ponerse') : x.price + ' monedas'}</span></button>`; }).join('');
      const v = await ask(`<h2>Tienda</h2><div class="lg-shopt"><canvas id="lgPrev"></canvas><p>Tienes <b>${L.gold || 0} monedas</b>. Lo que compras es solo para verse distinto: no cambia nada en la cancha.</p></div><div class="lg-ups lg-shop">${it}</div>${c.owned.includes('ring_' + c.ring) || c.ring === 'gold' ? '' : ''}<p class="sub">El anillo dorado es el de siempre. Lo que ya compraste lo puedes poner y sacar gratis.</p>`, [{ label: 'Volver', value: -1, primary: true }].concat(c.ring !== 'gold' ? [{ label: 'Volver al anillo dorado', value: -2 }] : []), true, '', () => lgPaintPrev(L));
      if (v === -1) return;
      if (v === -2) { c.ring = 'gold'; lgStore(S); continue; }
      const x = LG_SHOP[v], own = c.owned.includes(x.id);
      if (!own) { L.gold -= x.price; c.owned.push(x.id); }
      if (x.id.startsWith('ring_')) c.ring = c.ring === x.id.slice(5) && own ? 'gold' : x.id.slice(5);
      else if (['shL', 'shR', 'chest'].includes(x.id)) {
        const ks = Object.keys(LG_PAINT);
        const i = await ask(`<h2>${x.name}</h2><p>Elige el color. Se pinta la parte que tiene el color de tu equipo.</p><div class="lg-skl">${ks.map((k, j) => `<button data-v="${j}"><b><i class="lg-dot" style="background:rgb(${LG_PAINT[k]})"></i> ${LG_PAINTN[k]}</b></button>`).join('')}</div>`, [{ label: 'Sin color', value: -2 }, { label: 'Volver', value: -1, primary: true }], true);
        if (i === -2) c[x.id] = ''; else if (i >= 0) c[x.id] = ks[i];
      }
      else if (x.id === 'nick' || x.id === 'cele') {
        const ok = await ask(`<h2>${x.name}</h2><label>${x.id === 'nick' ? 'Apodo (por ejemplo: el Martillo)' : 'Frase (por ejemplo: ¡Waaagh!)'}<input id="lgTxt" maxlength="${x.id === 'nick' ? 18 : 28}" value="${esc(c[x.id] || '')}"></label>`, [{ label: 'Guardar', value: 1, primary: true }, { label: 'Quitar', value: 2 }], false, '', () => { const n = $('lgTxt'); n.focus(); n.select(); });
        c[x.id] = ok === 2 ? '' : ($('lgTxt').value || '').trim();
      } else c[x.id] = !c[x.id];
      lgStore(S);
    }
  }

  /* ---------- el partido ---------- */
  let LM = null;   /* estado del partido de leyenda en curso: { c, P, conf, last, sent, skip } */
  function lgStatusHtml() {
    if (!LM) return '';
    const L = LM.c.L, P = LM.P, sp = P ? sppOf(P) : 0, cf = Math.round(LM.conf), col = cf >= 75 ? '#3fbf5f' : cf > lgFireAt(L) ? '#e0b800' : '#e04a3a';
    return `<div class="lg-st"><span class="lg-me">${spr(L.sheet, L.variant, 30)}<b>#${L.num} ${esc(L.name)}</b></span><span>Confianza</span><span class="lg-bar"><i style="width:${cf}%;background:${col}"></i></span><b>${cf}</b><span>SPP del partido <b>${sp}</b> · se esperan ${lgExpect(L)}</span></div>`;
  }
  function lgCartel(title, html) {
    if (!LM) return;
    const cart = $('cartel'); cart.hidden = false; cart.classList.remove('tip', 'chal', 'xmin');
    $('ctK').textContent = `Modo Leyenda · ${LM.c.team.name}`;
    $('ctT').textContent = title; $('ctX').innerHTML = lgStatusHtml() + (html || ''); paintTrio($('ctX'));
    $('ctStep').innerHTML = ''; $('ctStep').hidden = true; $('ctStep').onclick = null;
  }
  /* la pregunta aparece al centro de la cancha, sobre el tablero, para que no se pierda */
  function lgAsk(title, html, btns) {
    lgCartel(title, html);
    let q = $('lgQ'); if (!q) { q = document.createElement('div'); q.id = 'lgQ'; $('boardWrap').appendChild(q); }
    const cf = Math.round(LM ? LM.conf : 0);
    q.innerHTML = `<div class="lgq-h">${esc(title)}</div>${html ? `<div class="lgq-x">${html}</div>` : ''}<div class="lgq-s">Confianza <b>${cf}</b> · SPP del partido <b>${LM && LM.P ? sppOf(LM.P) : 0}</b></div><div class="lg-btns">` + btns.map((b, i) => `<button data-i="${i}" class="${b.primary ? 'primary' : ''}"${b.dis ? ' disabled' : ''}${b.tip ? ` title="${esc(b.tip)}"` : ''}>${b.label}</button>`).join('') + '</div>';
    q.hidden = false;
    return new Promise(res => { q.onclick = e => { const b = e.target.closest('button[data-i]'); if (!b || b.disabled) return; q.onclick = null; q.hidden = true; res(btns[+b.dataset.i].v); }; });
  }
  function lgConf(dv, why) {
    if (!LM || !dv) return;
    LM.conf = Math.max(0, Math.min(100, LM.conf + dv));
    onLog(`Confianza del entrenador ${dv > 0 ? '+' : ''}${dv} (${why}): ${Math.round(LM.conf)}`, dv > 0 ? 'good' : 'bad');
    LM.log.push([dv, why]);
  }
  /* después de cada turno (tuyo o del rival): touchdowns, bajas, pases e intercepciones de tu jugador mueven la confianza */
  function lgAfterTurn() {
    if (!LM || !LM.P) return;
    const P = LM.P, sp = P.sp || {}, l = LM.last, D = k => (sp[k] || 0) - (l[k] || 0);
    if (D('td')) lgConf(5 * D('td'), 'touchdown');
    if (D('cas')) lgConf(3 * D('cas'), 'baja causada');
    if (D('comp')) lgConf(2 * D('comp'), 'pase completo');
    if (D('int')) lgConf(3 * D('int'), 'intercepción');
    LM.last = Object.assign({}, sp);
    if (P.loc === 'sent' && !LM.sent) { LM.sent = true; lgConf(-5, 'expulsión'); }
    if (!SIM) lgCartel(G.active === 0 ? 'Turno de tu equipo' : 'Turno del rival');
  }
  const lgCanAct = P => P && P.loc === 'pitch' && !P.used && !P.started && P.state !== 'stunned' && !has(P, 'Ball & Chain');
  const lgOut = P => !P || P.loc === 'cas' || P.loc === 'sent' || P.loc === 'ko' || P.loc === 'reserve';

  /* rival: sus turnos se ven al doble de velocidad */
  class LgRival extends AI2 {
    async playTurn() { const k = DELAY; DELAY = k * 0.5; try { await super.playTurn(); } finally { DELAY = k; } lgAfterTurn(); }
  }
  /* tu equipo: la IA mueve a los compañeros y te pregunta antes de cada activación */
  class LegendCtrl extends AI2 {
    constructor(t) { super(t); this.h = new Human(t); this.stepBase = null; }
    get P() { return LM && LM.P; }
    over() { return G.turnover || G.td != null || (this.stepBase != null && this.nUsed() > this.stepBase); }
    nUsed() { return this.team.players.filter(p => !p.legend && p.used).length; }
    /* deja que la IA juegue con tu jugador marcado como ya usado */
    async aiRun(step) {
      const P = this.P, keep = P ? P.used : false;
      if (P) P.used = true;
      this.stepBase = step ? this.nUsed() : null;
      const before = this.nUsed();
      try { await super.playTurn(); } finally { if (P && P.legend) P.used = keep; this.stepBase = null; }
      return this.nUsed() > before;
    }
    async setup(kicking) {
      await super.setup(kicking);
      const P = this.P; if (!P) return;
      if (LM.benchHalf && G.half === 1 && P.loc === 'pitch') {
        const r = this.team.players.find(q => q.loc === 'reserve' && !q.heat && !q.legend);
        if (r) { r.loc = 'pitch'; r.x = P.x; r.y = P.y; r.state = 'standing'; P.loc = 'reserve'; P.x = P.y = -1; onLog(`${nm(P)} empieza en la banca`, 't0'); }
      } else if (P.loc === 'reserve' && !P.heat) {   /* si no está en la banca, la leyenda siempre juega: entra por un compañero */
        const on = this.team.players.filter(q => q.loc === 'pitch' && !q.legend);
        const q = on.find(x => x.pos === P.pos) || on.find(x => x.role === 'line') || on[on.length - 1];
        if (q) { P.loc = 'pitch'; P.x = q.x; P.y = q.y; P.state = 'standing'; q.loc = 'reserve'; q.x = q.y = -1; }
      }
      if (P.loc === 'pitch' && LM.skip) { LM.skip = false; SIM = false; dugSig = ['', '']; refresh(); onLog(`${nm(P)} vuelve a la cancha`, 'hd'); }
      if (P.loc !== 'pitch' && !LM.skip && !SIM) {
        const why = P.loc === 'cas' ? 'Estás lesionado' : P.loc === 'sent' ? 'Te expulsaron' : P.loc === 'ko' ? 'Estás KO' : 'Estás en la banca';
        const v = await lgAsk(`${why}: el equipo juega sin ti`, '<p>Puedes mirar la jugada a velocidad rápida o saltar hasta que vuelvas a la cancha.</p>', [{ label: 'Mirar', v: 'watch', primary: true }, { label: P.loc === 'cas' || P.loc === 'sent' ? 'Saltar al final' : 'Saltar hasta que vuelva', v: 'skip' }]);
        if (v === 'skip') { LM.skip = true; SIM = true; }
        lgCartel('El equipo juega sin ti');
      }
    }
    async playTurn() {
      const P = this.P, k = DELAY;
      this.asked = false;
      try {
        if (!lgCanAct(P)) { if (lgOut(P)) DELAY = k * 0.35; await this.aiRun(false); return; }
        let teamDone = false, askedBall = false;
        for (;;) {
          if (G.turnover || G.td != null) return;
          if (!lgCanAct(P)) { await this.aiRun(false); return; }
          const c = G.ball.carrier, canBall = !askedBall && c && c.team === this.t && c !== P && !c.used && !c.started && c.state === 'standing' && P.state === 'standing';
          const v = await lgAsk('¿Mueves tú o tu equipo?', teamDone ? '<p>Tus compañeros ya terminaron. Solo quedas tú.</p>' : '', [
            { label: 'Muevo yo', v: 'me', primary: true },
            { label: 'Que mueva el equipo', v: 'team', dis: teamDone, tip: 'La IA activa a un compañero y vuelve a preguntarte' },
            { label: 'Pedir el balón', v: 'ball', dis: !canBall, tip: 'El portador intenta entregarte o pasarte el balón. El entrenador decide según su confianza' },
            { label: teamDone ? 'Terminar turno' : 'Que el equipo termine', v: 'end', tip: 'Tu jugador no se mueve en este turno' }]);
          if (v === 'me') { await this.humanAct(P); if (!(G.turnover || G.td != null)) await this.aiRun(false); return; }
          if (v === 'end') { await this.aiRun(false); return; }
          if (v === 'ball') { askedBall = true; await this.askBall(P); continue; }
          lgCartel('Mueve tu equipo');
          if (!(await this.aiRun(true))) teamDone = true;
        }
      } finally { DELAY = k; lgAfterTurn(); }
    }
    humanAct(P) {
      lgCartel('Tu acción', `<p>Mueve a <b>${esc(nm(P))}</b>: clic en una casilla para moverte, en un rival adyacente para bloquear, o usa Blitz, Pase, Entrega o Falta. "Terminar activación" cierra tu acción y el equipo sigue solo.</p>`);
      $('bEndTurn').textContent = 'Terminar mi acción';
      return new Promise(res => {
        ui.turnRes = () => { ui.only = null; $('bEndTurn').textContent = 'Terminar turno'; if (G.turnover && G.td == null) lgConf(-4, 'provocaste un turnover'); res(); };
        ui.phase = 'turn'; ui.only = P; select(P); msg(hint()); refresh();
      });
    }
    /* pedido: el portador intenta entregarte el balón en mano o pasártelo */
    async askBall(P) {
      const chance = Math.max(0.15, Math.min(0.95, LM.conf / 100));
      if (Math.random() >= chance) { lgConf(-2, 'pedido rechazado'); await fxBanner('say', null, { title: 'El entrenador dice que no', text: `Confianza ${Math.round(LM.conf)}`, c: '#d52b1e', ms: 1200 }); return; }
      const c = G.ball.carrier;
      await fxBanner('say', null, { title: 'Pedido aceptado', text: `${nm(c)} va a buscarte`, c: '#3f8a86', ms: 1000 });
      if (!G.handUsed) {
        const mv = computeMoves(c, { action: 'handoff' }); let best = cheb(c.x, c.y, P.x, P.y) === 1 ? { prob: 1, here: true } : null;
        if (!best) for (const [dx, dy] of DIRS) { const n = mv.get(idx(P.x + dx, P.y + dy)); if (n && (!best || n.prob > best.prob)) best = n; }
        if (best && best.prob >= 0.8) {
          if (await begin(c, 'handoff')) {
            if (!best.here) await moveAlong(c, pathOf(best));
            if (!(G.turnover || G.td != null) && c.loc === 'pitch' && c.state === 'standing' && G.ball.carrier === c && cheb(c.x, c.y, P.x, P.y) === 1) { await handoff(c, P); render(); return; }
          }
          finish(c); render(); return;
        }
      }
      const band = rangeBand(c.x, c.y, P.x, P.y);
      if (!G.passUsed && !c.noPA && !has(c, 'My Ball') && band >= 0 && band <= 2 && !(wx('blizzard') && band > 1)) {
        if (await begin(c, 'pass')) { await pass(c, P.x, P.y); render(); return; }
        finish(c); render(); return;
      }
      onLog(`${nm(c)} no tiene cómo hacerte llegar el balón este turno`, 't0');
      await fxBanner('say', null, { title: 'Sin línea de pase', text: 'Muévete a un hueco y vuelve a pedirlo el próximo turno', c: '#d9a21b', ms: 1300 });
    }
    async coachRR(P, label) {
      if (rrLeft(this.team) <= 0) return false;
      const chance = Math.max(0.15, Math.min(0.95, LM.conf / 100));
      const go = await ask(`<h2>Fallaste: ${esc(label)}</h2><p>Puedes pedirle un reroll al entrenador. Quedan ${rrLeft(this.team)}. Con confianza ${Math.round(LM.conf)}, lo acepta en un ${Math.round(chance * 100)}% de los casos.</p>`, [{ label: 'Pedir reroll', value: true, primary: true }, { label: 'No', value: false }]);
      if (!go) return false;
      if (Math.random() < chance) { onLog('El entrenador acepta el reroll', 'good'); return true; }
      lgConf(-1, 'reroll negado'); await fxBanner('say', null, { title: 'Reroll negado', text: 'El entrenador lo guarda', c: '#d52b1e', ms: 1000 }); return false;
    }
    async askReroll(p, label) { if (p && p.legend) return this.coachRR(p, label); return super.askReroll(p, label); }
    async blockDecision(dice, att, def, attChooses, canRR) {
      if (!att.legend) return super.blockDecision(dice, att, def, attChooses, canRR);
      let v = await this.h.blockDecision(dice, att, def, attChooses, canRR);
      if (v === 'reroll' && !(await this.coachRR(att, 'bloqueo'))) v = await this.h.blockDecision(dice, att, def, attChooses, false);
      return v;
    }
    async chooseDefDie(dice, att, def) { return def.legend ? this.h.chooseDefDie(dice, att, def) : super.chooseDefDie(dice, att, def); }
    async askFollow(att, def, x, y) { return att.legend ? this.h.askFollow(att, def, x, y) : super.askFollow(att, def, x, y); }
    async choosePush(q, sq, own) { return (own ? q.legend : (G.cur && G.cur.legend)) ? this.h.choosePush(q, sq, own) : super.choosePush(q, sq, own); }
    async chooseHitRun(p, sq) { return p.legend ? this.h.chooseHitRun(p, sq) : super.chooseHitRun(p, sq); }
    async confirm(kind, text, p) { return (p && p.legend) ? this.h.confirm(kind, text, p) : super.confirm(kind, text, p); }
  }
  async function lgMatch(c, oppDef, label) {
    const L = c.L, b = lgBuild(L, c.team, c);
    curMode = 'legend'; hist = []; lastSnap = null;
    newGame(b.def, JSON.parse(JSON.stringify(oppDef))); ulog = [];
    const P = G.teams[0].players[0]; P.legend = true; P.niggle = L.niggle || 0; lgDress(P, L);
    LM = { c, P, conf: c.conf, last: {}, sent: false, skip: false, log: [], benchHalf: c.bench || (c.team.level === 'strong' && c.conf < 65) };
    G.teams[0].ctrl = new LegendCtrl(0); G.teams[1].ctrl = new LgRival(1);
    ui.phase = 'idle'; ui.sel = null; ui.busy = false; ui.pick = null; ui.moves = new Map(); ui.mode = 'move'; ui.hl = null; ui.only = null;
    document.body.classList.add('lgm');
    $('log').innerHTML = ''; dugSig = ['', '']; card(null); resize(); refresh();
    lgCartel(label, LM.benchHalf ? '<p>El entrenador te deja en la banca el primer tiempo. Entras en el segundo.</p>' : '');
    onLog(`${label}: ${G.teams[0].name} contra ${G.teams[1].name}`, 'hd');
    try { await runMatch(); } finally { SIM = false; }
    ui.phase = 'idle'; ui.only = null; refresh();
    document.body.classList.remove('lgm'); $('cartel').hidden = true; $('ctStep').onclick = null; $('ctStep').hidden = false; if ($('lgQ')) $('lgQ').hidden = true;
    /* MVP: uno al azar entre los que jugaron de tu equipo */
    const pl = G.teams[0].players.filter(q => q.played), mvp = pl.length ? pl[d(pl.length) - 1] : null;
    if (mvp) addSPP(mvp, 'mvp');
    const res = { sa: G.teams[0].score, sb: G.teams[1].score, played: !!P.played, sp: Object.assign({}, P.sp || {}), xs: Object.assign({}, P.xs || {}), spp: sppOf(P), mvp: mvp === P, cas: P.loc === 'cas' ? (P.casR || 9) : 0, conf: LM.conf, log: LM.log.slice(), opp: G.teams[1].name };
    LM = null;
    return res;
  }

  /* ---------- lesiones, exigencia y revisión del club ---------- */
  const LG_LOSE = [['av', 'Lesión en la cabeza: −1 AR'], ['av', 'Lesión en la cabeza: −1 AR'], ['ma', 'Rodilla destrozada: −1 MA'], ['pa', 'Brazo roto: +1 a PA'], ['ag', 'Lesión de cuello: +1 a AG'], ['st', 'Hombro dislocado: −1 FU']];
  function lgInjury(c, r) {
    const L = c.L, out = [];
    if (r <= 8) { out.push('Malherido: te perdiste el resto del partido, pero estás listo para el próximo.'); return { out }; }
    if (r >= 15) { L.dead = true; out.push('<b>Muerte en la cancha.</b> Tu carrera termina aquí.'); return { out, end: 'muerte' }; }
    L.miss = 1;
    if (r <= 10) { out.push('Herida seria: te pierdes el próximo partido.'); return { out }; }
    if (r <= 12) { L.niggle = (L.niggle || 0) + 1; out.push('Lesión grave: te pierdes el próximo partido y queda una lesión molesta (+1 a las heridas en tu contra).'); return { out, review: true }; }
    const [k, txt] = LG_LOSE[d(6) - 1];
    if (k === 'pa') { if (L.pa && L.pa < 6) L.pa++; } else if (k === 'ag') { if (L.ag < 6) L.ag++; } else L[k] = Math.max(1, L[k] - 1);
    (L.lost = L.lost || []).push(txt);
    out.push(`Lesión permanente. ${txt}. Te pierdes el próximo partido.`);
    return { out, review: true };
  }
  /* revisión del club: 75+ sigues, entre el límite y 74 a la banca, en el límite o menos te despiden */
  function lgReview(c) {
    const L = c.L, lim = lgFireAt(L);
    if (c.conf <= lim) return { fired: true, txt: `Con confianza ${Math.round(c.conf)} (el límite para ti es ${lim}), el club te despide.` };
    if (c.conf < 75) { c.bench = true; return { txt: `Con confianza ${Math.round(c.conf)}, sigues en el club pero empiezas en la banca hasta volver a 75.` }; }
    c.bench = false; return { txt: `Con confianza ${Math.round(c.conf)}, sigues sin cambios.` };
  }

  /* ---------- pantallas ---------- */
  const statHtml = L => `<div class="lg-stats"><span>MA<b>${L.ma}</b></span><span>FU<b>${L.st}</b></span><span>AG<b>${L.ag}+</b></span><span>PA<b>${L.pa ? L.pa + '+' : '-'}</b></span><span>AR<b>${L.av}+</b></span></div>`;
  const skillsHtml = L => (L.sk.length ? L.sk.map(k => (L.ex || []).includes(k) ? `<b class="xs">${esc(k)} ★</b>` : esc(k)).join(', ') : 'Sin habilidades');
  function cardHtml(c) {
    const L = c.L, cf = Math.round(c.conf), col = cf >= 75 ? '#3fbf5f' : cf > lgFireAt(L) ? '#e0b800' : '#e04a3a';
    return `<div class="lg-card"><div class="lg-pic" style="--rc:${LG_RING[lgCos(L).ring]}">${spr(L.sheet, L.variant, 96)}${lgCos(L).star ? '<i class="lg-st">★</i>' : ''}<span class="lg-num">${L.num}</span></div><div class="lg-info"><h3>${esc(lgFull(L))}</h3><div class="lg-meta">${esc(L.pos)} · ${esc(lgRace(L.race))} · temporada ${c.season}</div>${statHtml(L)}<p class="lg-sk">${skillsHtml(L)}</p>
      <div class="lg-kv"><span>SPP para gastar <b>${L.spp}</b></span><span>Valor <b>${lgValue(L)}.000</b></span><span>Mejoras <b>${L.nAdv || 0}</b></span><span>Monedas <b>${L.gold || 0}</b></span></div>
      <div class="lg-cf"><span>Confianza del entrenador</span><span class="lg-bar"><i style="width:${cf}%;background:${col}"></i></span><b>${cf}</b></div>
      <p class="sub">Se esperan ${lgExpect(L)} SPP por partido. Te despiden con ${lgFireAt(L)} o menos.${c.bench ? ' <b>Empiezas en la banca</b> hasta volver a 75.' : ''}${L.niggle ? ` Lesiones molestas: ${L.niggle}.` : ''}${(L.lost || []).length ? ' Secuelas: ' + L.lost.map(esc).join('; ') + '.' : ''}</p></div></div>`;
  }
  async function lgCreate(S) {
    const names = RACE_ORDER.slice().sort((x, y) => ROSTERS[x].name.localeCompare(ROSTERS[y].name, 'es'));
    const rc = await ask(`<h2>Nueva leyenda · 1 de 4: raza</h2><p class="sub">Tu jugador parte con el perfil base de su posición, sin mejoras.</p><div class="tp-grid lg-grid">${names.map((r, i) => { const R = ROSTERS[r], p = R.players.find(x => x.role !== 'big') || R.players[0]; return `<button class="tc" data-v="${i}"><div class="tc-art">${spr(p.sheet, 0, 64)}</div><b>${R.name}</b><i>Tier ${R.tier}</i></button>`; }).join('')}</div>`, [{ label: 'Volver', value: -1 }], true, 'teams', () => paintTrio($('modalBody')));
    if (rc < 0) return null;
    const race = names[rc], R = ROSTERS[race];
    const pc = await ask(`<h2>Nueva leyenda · 2 de 4: posición</h2><p class="sub">${R.name}. Cualquier posición, también un Big Guy.</p><div class="lg-pos">${R.players.map((p, i) => `<button data-v="${i}">${spr(p.sheet, 0, 48)}<span><b>${esc(p.pos)}</b><small>MA ${p.ma} · FU ${p.st} · AG ${p.ag}+ · PA ${p.pa ? p.pa + '+' : '-'} · AR ${p.av}+ · ${p.cost}.000</small><small>${esc(p.sk.join(', ') || 'Sin habilidades')}</small></span></button>`).join('')}</div>`, [{ label: 'Volver', value: -1 }], true, '', () => paintTrio($('modalBody')));
    if (pc < 0) return null;
    const p = R.players[pc];
    const rows = (() => { const im = IMG[p.sheet]; if (!im || !im.ok) return 4; const cw = im.width / 4; return Math.max(1, Math.round(im.height / cw)); })();
    let vr = 0;
    const ok = await ask(`<h2>Nueva leyenda · 3 de 4: identidad</h2><div class="lg-id"><div class="lg-aspect">${Array.from({ length: Math.min(rows, 8) }, (_, k) => `<button class="lg-asp${k === 0 ? ' on' : ''}" data-a="${k}">${spr(p.sheet, k, 56)}</button>`).join('')}</div>
      <label>Nombre<input id="lgName" maxlength="24" value="${esc(p.pos)} novato"></label><label>Número<input id="lgNum" type="number" min="1" max="99" value="${d(16)}"></label></div>`,
      [{ label: 'Siguiente', value: 1, primary: true }, { label: 'Volver', value: 0 }], false, '', () => {
        const box = $('modalBody'); paintTrio(box);
        box.querySelectorAll('.lg-asp').forEach(el => { el.onclick = () => { vr = +el.dataset.a; box.querySelectorAll('.lg-asp').forEach(x => x.classList.toggle('on', x === el)); }; });
        const n = $('lgName'); n.focus(); n.select();
      });
    if (!ok) return null;
    const nm0 = ($('lgName').value || '').trim() || p.pos, num = Math.max(1, Math.min(99, parseInt($('lgNum').value) || 1));
    const L = { name: nm0, num, race, pos: p.pos, ab: p.ab, sheet: p.sheet, variant: vr, role: p.role, kw: p.kw || '', big: !!p.big, cost: p.cost, ma: p.ma, st: p.st, ag: p.ag, pa: p.pa, av: p.av, sk: p.sk.slice(), ex: [], spp: 0, nAdv: 0, addVal: 0, niggle: 0, lost: [], miss: 0, stats: { games: 0, td: 0, cas: 0, comp: 0, int: 0, mvp: 0, titles: 0, spp: 0 } };
    const offers = lgOffers(L, 3, ['weak', 'mid', 'strong']);
    if (!offers.length) { await ask('<h2>Sin contrato</h2><p>Con ese jugador ningún equipo puede armarse dentro del tope de 1.300.000. Prueba otra posición.</p>', [{ label: 'Volver', value: 0, primary: true }]); return null; }
    const team = await lgPickOffer(L, offers, '<h2>Nueva leyenda · 4 de 4: primer contrato</h2><p class="sub">Tres equipos de tu raza te quieren. En uno débil juegas seguro; en uno fuerte el equipo es mejor, pero te costará entrar en la formación.</p>', false);
    if (!team) return null;
    const c = { L, season: 1, team, conf: 75, bench: false, trained: false, out: false, news: [`${L.name} firma su primer contrato con ${team.name}.`], sppSeason: 0, gamesSeason: 0, hist: [] };
    c.lg = lgNewLeague(c);
    S.cur = c; lgStore(S); return c;
  }
  function offerHtml(L, o, i) {
    const b = lgBuild(L, o), lv = LG_LV[o.level];
    return `<button class="lg-off" data-v="${i}"><b>${esc(o.name)}</b><span class="lg-lv l-${o.level}">${'★'.repeat(lv.star)}${'☆'.repeat(3 - lv.star)} ${lv.name}</span><small>${lv.mins}</small><small>${b.rr} rerolls${b.apo ? ' · apotecario' : ''} · ${b.def.players.length} jugadores</small><small>${o.chile ? 'Chile' : 'Extranjero'}</small></button>`;
  }
  async function lgPickOffer(L, offers, head, stay) {
    const v = await ask(`${head}<div class="lg-offs">${offers.map((o, i) => offerHtml(L, o, i)).join('')}</div><p class="sub">Tu valor (${lgValue(L)}.000) se descuenta del tope de 1.300.000 con que el equipo se arma cada temporada. Con lo que queda paga compañeros y rerolls.</p>`,
      stay ? [{ label: stay, value: -1, primary: true }] : [{ label: 'Volver', value: -2 }], true);
    return v >= 0 ? offers[v] : (v === -1 ? 'stay' : null);
  }
  /* mejoras: las cuatro opciones de 2025 con su costo */
  async function lgUpgrade(S) {
    const c = S.cur, L = c.L, { pri, sec } = lgCats(L);
    const own = k => L.sk.some(s => s.replace(/ \(.*\)/, '') === k);
    const list = cats => cats.flatMap(k => LG_SK[k].filter(s => !own(s)).map(s => [s, k]));
    for (;;) {
      const opts = [['rp', 'Habilidad primaria al azar', pri.length ? `De ${pri.map(k => LG_CATN[k]).join(' o ')}. +20.000 a tu valor.` : 'Tu posición no tiene categorías primarias.'], ['cp', 'Habilidad primaria elegida', `${pri.map(k => LG_CATN[k]).join(', ')}. +20.000.`], ['cs', 'Habilidad secundaria elegida', sec.length ? `${sec.map(k => LG_CATN[k]).join(', ')}. +40.000.` : 'Tu posición no tiene categorías secundarias.'], ['st', 'Mejora de característica', '+1 MA, FU o AR, o −1 a AG o PA. +10.000 a +60.000.']];
      const v = await ask(`<h2>Mejoras</h2>${cardHtml(c)}<div class="lg-ups">${opts.map(([k, t, x], i) => { const cost = lgCost(L, k), okk = L.spp >= cost && (k === 'st' || list(k === 'cs' ? sec : pri).length > 0); return `<button data-v="${i}"${okk ? '' : ' disabled'}><b>${t}</b><span>${cost} SPP</span><small>${x}</small></button>`; }).join('')}</div><p class="sub">Cada mejora sube lo que el club espera de ti (medio SPP más por partido) y tu valor. Las habilidades primarias son más baratas y alargan la carrera.</p>`, [{ label: 'Listo', value: -1, primary: true }], true, '', () => paintTrio($('modalBody')));
      if (v < 0) return;
      const k = opts[v][0], cost = lgCost(L, k);
      let skill = null, stat = null;
      if (k === 'rp') { const l = list(pri); if (!l.length) continue; skill = l[d(l.length) - 1]; }
      else if (k === 'cp' || k === 'cs') {
        const l = list(k === 'cp' ? pri : sec); if (!l.length) continue;
        const i = await ask(`<h2>${opts[v][1]}</h2><div class="lg-skl">${l.map(([s, ct], i) => `<button data-v="${i}"><b>${esc(s)}</b><small>${LG_CATN[ct]}</small></button>`).join('')}</div>`, [{ label: 'Volver', value: -1 }], true);
        if (i < 0) continue; skill = l[i];
      } else {
        const sts = [['ma', `+1 MA (${L.ma} → ${L.ma + 1})`, L.ma < 9], ['st', `+1 FU (${L.st} → ${L.st + 1})`, L.st < 7], ['ag', `AG ${L.ag}+ → ${L.ag - 1}+`, L.ag > 1], ['pa', L.pa ? `PA ${L.pa}+ → ${L.pa - 1}+` : 'PA (no pasa)', L.pa > 1], ['av', `+1 AR (${L.av}+ → ${L.av + 1}+)`, L.av < 11]];
        const i = await ask(`<h2>Mejora de característica</h2><div class="lg-skl">${sts.map(([s, t, en], i) => `<button data-v="${i}"${en ? '' : ' disabled'}><b>${t}</b><small>+${LG_STV[s]}.000 a tu valor</small></button>`).join('')}</div>`, [{ label: 'Volver', value: -1 }], true);
        if (i < 0) continue; stat = sts[i][0];
      }
      L.spp -= cost; L.nAdv = (L.nAdv || 0) + 1;
      if (skill) { L.sk.push(skill[0]); L.ex.push(skill[0]); L.addVal += k === 'cs' ? 40 : 20; c.news.unshift(`${L.name} aprende ${skill[0]}.`); }
      else { if (stat === 'ag' || stat === 'pa') L[stat]--; else L[stat]++; L.addVal += LG_STV[stat]; c.news.unshift(`${L.name} mejora su ${stat.toUpperCase()}.`); }
      lgStore(S);
      await ask(`<h2>¡Mejora lista!</h2><p>${skill ? `${esc(L.name)} aprende <b>${esc(skill[0])}</b>.` : `${esc(L.name)} mejora su ${stat.toUpperCase()}.`}</p><p>Ahora se esperan ${lgExpect(L)} SPP por partido y te despiden con ${lgFireAt(L)} de confianza o menos.</p>`, [{ label: 'Seguir', value: 1, primary: true }]);
    }
  }
  /* entrenamiento: una jugada corta de un solo turno, sin dados de castigo. 2 SPP sin reroll, 1 con reroll, 0 si fallas */
  async function lgTraining(S) {
    const c = S.cur, L = c.L, kinds = ['run', 'hit', 'hands'], k = kinds[d(3) - 1];
    const TT = { run: ['Carrera', 'Sal de la marca esquivando y llega a la casilla marcada.'], hit: ['Contacto', 'Usa el botón Blitz y derriba al muñeco marcado.'], hands: ['Manos', 'Recoge el balón y entrégalo en mano (o pásalo) al compañero.'] }[k];
    const go = await ask(`<h2>Entrenamiento: ${TT[0]}</h2><p>${TT[1]}</p><p>Tienes un turno y un reroll. Si cumples sin reroll ganas <b>2 SPP</b>, con reroll <b>1 SPP</b>, y si fallas no ganas nada. Estos SPP sirven para mejoras, pero no cuentan para la exigencia del club.</p>`, [{ label: 'Entrenar', value: 1, primary: true }, { label: 'Saltar el entrenamiento', value: 2 }, { label: 'Volver', value: 0 }]);
    if (!go) return;
    c.trained = true; lgStore(S);
    if (go === 2) return;
    const R = ROSTERS[L.race], line = R.players.find(p => p.role === 'line') || R.players[R.players.length - 1];
    const mate = Object.assign({}, line, { name: 'Compañero', variant: 1, sk: line.sk.slice(), ex: [] });
    newGame({ race: L.race, name: c.team.name, rr: 1, apo: 0, players: [lgDef(L), mate] }, 'human');
    const P = G.teams[0].players[0], M = G.teams[0].players[1]; P.legend = true; lgDress(P, L);
    G.teams[0].ctrl = new Human(0); G.teams[1].ctrl = new AI2(1);
    G.teams.forEach(t => { t.rerolls = t.rrMax = t.i === 0 ? 1 : 0; t.ff = 3; });
    G.phase = 'turn'; G.active = 0; G.turn = [1, 0]; G.half = 1; G.halfStart = false; G.first = 0; G.kicker = 1;
    const put = (p, x, y) => { p.loc = 'pitch'; p.x = x; p.y = y; p.state = 'standing'; };
    const dum = G.teams[1].players.filter(q => !q.big && !has(q, 'Ball & Chain'));
    put(P, 6, 7);
    let goal = null, target = null;
    if (k === 'run') { put(dum[0], 7, 6); target = [6 + Math.max(1, Math.min(P.ma - 1, 5)), 9]; goal = () => P.loc === 'pitch' && P.state === 'standing' && P.x === target[0] && P.y === target[1]; }
    else if (k === 'hit') { const x = 6 + Math.max(2, Math.min(P.ma, 4)); put(dum[0], x, 7); target = [x, 7]; const D = dum[0]; goal = () => D.loc !== 'pitch' || D.state !== 'standing'; }
    else { G.ball.x = 7; G.ball.y = 7; const mx = 7 + Math.max(1, Math.min(P.ma - 1, 3)) + 1; put(M, mx, 7); target = [mx, 7]; goal = () => G.ball.carrier === M; }
    curMode = 'legend'; LM = null;
    ui.phase = 'idle'; ui.sel = null; ui.busy = false; ui.pick = null; ui.moves = new Map(); ui.mode = 'move'; ui.only = null;
    ui.hl = { squares: [target], color: '#ffd23f88', mark: target };
    document.body.classList.add('lgm');
    $('log').innerHTML = ''; ulog = []; dugSig = ['', '']; card(null); resize(); refresh();
    const cart = $('cartel'); cart.hidden = false; cart.classList.remove('tip', 'chal', 'xmin');
    $('ctK').textContent = `Entrenamiento · ${c.team.name}`; $('ctT').textContent = TT[0]; $('ctX').innerHTML = `<p>${TT[1]} La casilla objetivo está marcada en amarillo.</p>`; $('ctStep').hidden = true;
    $('bEndTurn').textContent = 'Terminar ejercicio';
    await new Promise(res => { ui.turnRes = res; ui.phase = 'turn'; ui.only = P; select(P); msg(hint()); refresh(); });
    ui.only = null; ui.hl = null; $('bEndTurn').textContent = 'Terminar turno';
    const ok = goal(), usedRR = G.teams[0].rerolls < 1, gain = ok ? (usedRR ? 1 : 2) : 0;
    document.body.classList.remove('lgm'); cart.hidden = true; $('ctStep').hidden = false; ui.phase = 'idle'; draw();
    L.spp += gain; c.news.unshift(`Entrenamiento de ${TT[0].toLowerCase()}: ${ok ? `cumplido${usedRR ? ' con reroll' : ''}, +${gain} SPP` : 'no cumplido'}.`); lgStore(S);
    await ask(`<h2>${ok ? '¡Ejercicio cumplido!' : 'Ejercicio no cumplido'}</h2><p>${ok ? `Ganas <b>${gain} SPP</b>${usedRR ? ' (usaste el reroll)' : ''}.` : 'Esta vez no sumas SPP. El próximo entrenamiento será otro ejercicio.'}</p>`, [{ label: 'Volver al centro de carrera', value: 1, primary: true }]);
  }
  /* el club no te quiere más: solo te llaman equipos de menor nivel; si nadie llama, la carrera termina */
  async function lgFreeAgent(S, why) {
    const c = S.cur, L = c.L, lvi = LG_LVS.indexOf(c.team.level);
    const lows = LG_LVS.slice(0, Math.max(1, lvi));
    let p = 0.75 - 0.15 * lgSeq(L) - (c.gamesSeason && c.sppSeason < lgExpect(L) * c.gamesSeason ? 0.2 : 0);
    const levels = []; for (let i = 0; i < 2; i++) if (Math.random() < p) levels.push(lows[d(lows.length) - 1]);
    const offers = lgOffers(L, 2, levels, [c.team.name]);
    if (!offers.length) { await lgEnd(S, 'sin club', `${why} Ningún equipo te llama.`); return false; }
    const o = await lgPickOffer(L, offers, `<h2>Agente libre</h2><p>${why} Te llaman ${offers.length === 1 ? 'un equipo' : 'dos equipos'} de menor nivel. Empiezas con confianza 50.</p>`, 'Colgar los botines');
    if (o === 'stay' || !o) { await lgEnd(S, 'retiro', 'Decides colgar los botines.'); return false; }
    c.team = o; c.conf = 50; c.bench = false; c.news.unshift(`${L.name} ficha por ${o.name} como agente libre.`);
    return true;
  }
  async function lgEnd(S, how, txt) {
    const c = S.cur, L = c.L;
    const e = { name: L.name, num: L.num, race: L.race, pos: L.pos, sheet: L.sheet, variant: L.variant, seasons: c.season, how, games: L.stats.games, td: L.stats.td, cas: L.stats.cas, comp: L.stats.comp, int: L.stats.int, mvp: L.stats.mvp, titles: L.stats.titles || 0, spp: L.stats.spp, sk: L.sk.slice(), team: c.team.name, medals: lgMedals(L) };
    S.hof = [e].concat(S.hof || []).slice(0, 40); S.cur = null; lgStore(S);
    await ask(`<h2>Fin de la carrera</h2><p>${txt}</p>${hofCard(e)}<p class="sub">La leyenda queda en el Salón de la Fama. Puedes crear una nueva desde el menú del Modo Leyenda.</p>`, [{ label: 'Volver al Modo Leyenda', value: 1, primary: true }], true, '', () => paintTrio($('modalBody')));
  }
  const lgMedals = L => [L.stats.td >= 10 ? '10 touchdowns' : '', L.stats.cas >= 10 ? '10 bajas' : '', L.stats.games >= 25 ? '25 partidos' : ''].filter(Boolean);
  const HOW = { muerte: 'Murió en la cancha', retiro: 'Se retiró', 'sin club': 'Sin club' };
  const hofCard = e => `<div class="lg-hof"><div class="lg-pic">${spr(e.sheet, e.variant, 64)}<span class="lg-num">${e.num}</span></div><div><b>${esc(e.name)}</b><small>${esc(e.pos)} · ${esc(lgRace(e.race))} · ${e.seasons} temporada${e.seasons > 1 ? 's' : ''} · ${HOW[e.how] || e.how} (${esc(e.team)})</small><small>${e.games} partidos · ${e.td} TD · ${e.cas} bajas · ${e.comp} pases · ${e.int} intercepciones · ${e.mvp} MVP · ${e.titles} título${e.titles === 1 ? '' : 's'}</small>${e.medals.length ? `<small class="lg-med">🏅 ${e.medals.join(' · ')}</small>` : ''}</div></div>`;
  async function lgHof(S) {
    const l = S.hof || [];
    await ask(`<h2>Salón de la Fama</h2>${l.length ? l.map(hofCard).join('') : '<p>Todavía no hay leyendas. Crea una y llévala hasta el retiro.</p>'}`, [{ label: 'Volver', value: 1, primary: true }], true, '', () => paintTrio($('modalBody')));
  }
  /* fin de temporada: premios, revisión del club, ofertas y retiro */
  async function lgSeasonEnd(S) {
    const c = S.cur, L = c.L, lg = c.lg, champ = lg.teams[lg.champ], won = lg.champ === 0;
    if (won && !c.out) L.stats.titles = (L.stats.titles || 0) + 1;
    const rank = lgTable(lg).findIndex(r => r.i === 0) + 1;
    let fired = c.out, revTxt = '';
    if (!c.out) { const rv = lgReview(c); fired = !!rv.fired; revTxt = rv.txt; }
    const sum = `<h2>Fin de la temporada ${c.season}</h2><p>${won ? `<b>¡${esc(c.team.name)} es campeón!</b>` : `${esc(champ.name)} se lleva el título.`} Tu equipo terminó ${rank}º en la fase regular.</p>
      <div class="lg-kv"><span>Partidos <b>${c.gamesSeason}</b></span><span>SPP en partidos <b>${c.sppSeason}</b></span><span>Se esperaban <b>${Math.round(lgExpect(L) * c.gamesSeason * 10) / 10}</b></span></div>
      ${lgTableHtml(lg)}<h3>Revisión del club</h3><p>${c.out ? 'Terminaste la temporada sin club.' : esc(revTxt)}</p>`;
    c.hist.push({ season: c.season, team: c.team.name, games: c.gamesSeason, spp: c.sppSeason, champ: won });
    if (fired) {
      await ask(sum, [{ label: 'Seguir', value: 1, primary: true }], true);
      if (!(await lgFreeAgent(S, c.out ? 'Estás sin club.' : 'El club te despidió.'))) return;
    } else {
      const n = d(4) - 1, levels = shuffle(LG_LVS.slice()).slice(0, n);
      const offers = lgOffers(L, 3, levels, [c.team.name]);
      const v = await ask(sum + (offers.length ? `<h3>Ofertas de otros equipos</h3><div class="lg-offs">${offers.map((o, i) => offerHtml(L, o, i)).join('')}</div>` : '<p>Esta vez no llegaron ofertas de otros equipos.</p>'),
        [{ label: `Seguir en ${c.team.name}`, value: -1, primary: true }, { label: 'Colgar los botines', value: -2 }], true);
      if (v === -2) { await lgEnd(S, 'retiro', `${L.name} cuelga los botines después de ${c.season} temporada${c.season > 1 ? 's' : ''}.`); return; }
      if (v >= 0) { c.team = offers[v]; c.conf = Math.max(c.conf, 60); c.bench = false; c.news.unshift(`${L.name} ficha por ${offers[v].name}.`); }
    }
    c.season++; c.out = false; c.sppSeason = 0; c.gamesSeason = 0; c.trained = false; c.lg = lgNewLeague(c);
    c.news.unshift(`Empieza la temporada ${c.season} con ${c.team.name}.`); c.news = c.news.slice(0, 12);
    lgStore(S);
  }
  /* juega (o simula) la próxima fecha */
  async function lgRound(S) {
    const c = S.cur, L = c.L, nx = lgNext(c), lg = c.lg;
    if (!nx) return;
    let mine = null, out = [];
    if (nx.opp != null && !c.out && !L.miss) {
      const ot = lg.teams[nx.opp], oppDef = lgOppDef(c, ot);
      const r = await lgMatch(c, oppDef, `${nx.label} · ${c.team.name} contra ${ot.name}`);
      mine = [r.sa, r.sb]; c.conf = r.conf;
      const sp = r.sp, exp = lgExpect(L);
      L.stats.games += r.played ? 1 : 0; for (const k of ['td', 'cas', 'comp', 'int', 'mvp']) L.stats[k] += sp[k] || 0;
      L.spp += r.spp; L.stats.spp += r.spp;
      if (r.played) {
        c.gamesSeason++; c.sppSeason += r.spp;
        const dv = Math.round(3 * (r.spp - exp)); if (dv) c.conf = Math.max(0, Math.min(100, c.conf + dv));
        out.push(`Hiciste <b>${r.spp} SPP</b> y se esperaban ${exp}: confianza ${dv >= 0 ? '+' : ''}${dv}.`);
      } else out.push('No alcanzaste a jugar este partido.');
      const lines = [['td', 'Touchdowns', 3], ['cas', 'Bajas causadas', 2], ['comp', 'Pases completos', 1], ['int', 'Intercepciones', 2], ['mvp', 'MVP del partido', 4]].filter(([k]) => sp[k]).map(([k, t, v]) => `<tr><td>${t}</td><td class="n">${sp[k]}</td><td class="n">${sp[k] * v}</td></tr>`).join('');
      const cnt = Object.assign({}, sp, r.xs), pay = LG_PAY.filter(([k]) => cnt[k]).map(([k, t, v]) => [t, cnt[k], cnt[k] * v]);
      if (r.played) pay.push([r.sa > r.sb ? 'Victoria' : r.sa === r.sb ? 'Empate' : 'Por jugar', 1, r.sa > r.sb ? 15 : 5]);
      const gold = pay.reduce((a, x) => a + x[2], 0); L.gold = (L.gold || 0) + gold;
      const inj = r.cas ? lgInjury(c, r.cas) : { out: [] };
      if (r.mvp) out.push('¡Fuiste elegido MVP del partido!');
      let rev = null;
      if (c.conf <= 0) rev = { fired: true, txt: 'La confianza del entrenador llegó a 0.' };
      else if (inj.review) rev = lgReview(c);
      else if (c.bench && c.conf >= 75) { c.bench = false; out.push('Volviste a 75 de confianza: vuelves a ser titular.'); }
      const res = r.sa > r.sb ? 'Ganaron' : r.sa < r.sb ? 'Perdieron' : 'Empataron';
      c.news.unshift(`${nx.label}: ${c.team.name} ${r.sa}, ${r.opp} ${r.sb}. ${L.name}: ${r.spp} SPP.`);
      await ask(`<h2>${res} ${r.sa} a ${r.sb}</h2><p>${esc(c.team.name)} contra ${esc(r.opp)} · ${nx.label}</p>
        ${lines ? `<table class="lg-tab"><tr><th>Logro</th><th class="n">Cant.</th><th class="n">SPP</th></tr>${lines}<tr><td><b>Total</b></td><td></td><td class="n"><b>${r.spp}</b></td></tr></table>` : '<p>No sumaste SPP en este partido.</p>'}
        ${gold ? `<h3>Premio: ${gold} monedas</h3><p class="sub">${pay.map(([t, n, v]) => `${t}${n > 1 ? ' ×' + n : ''} ${v}`).join(' · ')}. Tienes ${L.gold} monedas para la tienda.</p>` : ''}
        <p>${out.join(' ')}</p>${r.log.length ? `<p class="sub">Durante el partido: ${r.log.map(([v, w]) => `${w} ${v > 0 ? '+' : ''}${v}`).join(' · ')}.</p>` : ''}
        ${inj.out.length ? `<h3>Lesión</h3><p>${inj.out.join(' ')}</p>` : ''}${rev ? `<h3>Revisión del club</h3><p>${esc(rev.txt)}</p>` : ''}
        <p>Confianza del entrenador: <b>${Math.round(c.conf)}</b></p>`, [{ label: 'Seguir', value: 1, primary: true }], true);
      if (inj.end) { lgCloseRound(c, mine); await lgEnd(S, inj.end, `${L.name} murió en la cancha jugando por ${c.team.name}.`); return; }
      if (rev && rev.fired) { c.out = true; c.news.unshift(`${L.name} queda sin club hasta fin de temporada.`); }
    } else if (L.miss && !c.out && nx.opp != null) { L.miss--; c.news.unshift(`${L.name} se pierde la fecha por lesión.`); }
    else if (L.miss) L.miss--;
    const news = lgCloseRound(c, nx.opp != null && mine ? mine : null);
    c.news = news.concat(c.news).slice(0, 12);
    c.trained = false;
    if (lg.po && lg.po.finalRes) { lgStore(S); await lgSeasonEnd(S); return; }
    lgStore(S);
  }
  /* centro de carrera: ficha, confianza, próximo rival, tabla y noticias */
  async function lgHub(S) {
    for (;;) {
      const c = S.cur; if (!c) return;
      const L = c.L, nx = lgNext(c);
      if (!nx) { await lgSeasonEnd(S); continue; }
      const opp = nx.opp != null ? c.lg.teams[nx.opp] : null;
      const minUp = Math.min(...['rp', 'cp', 'cs', 'st'].map(k => lgCost(L, k)));
      const nextTxt = c.out ? 'Estás sin club hasta fin de temporada.' : nx.opp == null ? `${nx.label}: tu equipo quedó eliminado.` : L.miss ? `${nx.label} contra <b>${esc(opp.name)}</b> (${esc(opp.race)}). Te lo pierdes por lesión.` : `${nx.label} contra <b>${esc(opp.name)}</b> (${esc(opp.race)}, ${lgDevN(c, opp.name) ? lgDevN(c, opp.name) + ' mejoras en su plantilla' : 'plantilla base'}).`;
      const canPlay = nx.opp != null && !c.out && !L.miss;
      const v = await ask(`<h2>Centro de carrera</h2><div class="lg-hub"><div>${cardHtml(c)}<div class="lg-next"><b>Próximo partido</b><p>${nextTxt}</p></div><div class="lg-news"><b>Noticias</b>${c.news.slice(0, 6).map(n => `<p>${esc(n)}</p>`).join('')}</div></div><div><b>${esc(c.team.name)} · temporada ${c.season}</b><small class="sub"> equipo ${LG_LV[c.team.level].name.toLowerCase()}</small>${lgTableHtml(c.lg)}<p class="sub">Los 4 primeros juegan semifinal y final.</p></div></div>`,
        [{ label: canPlay ? 'Jugar partido' : 'Simular fecha', value: 'play', primary: true }, { label: 'Entrenar', value: 'train', soon: false }, { label: `Mejoras (${L.spp} SPP)`, value: 'up' }, { label: `Tienda (${L.gold || 0} monedas)`, value: 'shop' }, { label: 'Salir al menú', value: 'menu' }].filter(b => (b.value !== 'train' || (!c.trained && !L.miss && !c.out)) && (b.value !== 'up' || L.spp >= minUp)), true, 'lgbox', () => paintTrio($('modalBody')));
      if (v === 'menu') return;
      if (v === 'up') await lgUpgrade(S);
      else if (v === 'shop') await lgShop(S);
      else if (v === 'train') await lgTraining(S);
      else await lgRound(S);
    }
  }
  async function legendMode() {
    for (;;) {
      const S = lgLoad(), c = S.cur;
      const btn = [];
      if (c) btn.push({ label: `Continuar carrera (${c.L.name}, temporada ${c.season})`, value: 'cont', primary: true });
      btn.push({ label: 'Nueva leyenda', value: 'new', primary: !c }, { label: 'Salón de la Fama', value: 'hof' }, { label: 'Volver', value: 'back' });
      const v = await ask(`<h2>Modo Leyenda</h2><p>Creas un solo jugador y lo llevas desde novato hasta el retiro. En el partido solo lo controlas a él: antes de cada activación eliges si te mueves tú o un compañero, y puedes pedir el balón. Ganas SPP, los gastas en mejoras y tu carrera depende de la confianza del entrenador.</p>${c ? cardHtml(c) : ''}`, btn, true, '', () => paintTrio($('modalBody')));
      if (v === 'back') return;
      if (v === 'hof') { await lgHof(S); continue; }
      if (v === 'new') {
        if (c && !(await ask('<h2>Carrera en curso</h2><p>Si creas una leyenda nueva, la carrera actual termina y pasa al Salón de la Fama como retiro.</p>', [{ label: 'Crear una nueva', value: 1, primary: true }, { label: 'Volver', value: 0 }]))) continue;
        if (c) { S.cur = c; await lgEnd(S, 'retiro', `${c.L.name} cuelga los botines.`); }
        const S2 = lgLoad(); if (!(await lgCreate(S2))) continue;
        await lgHub(S2); continue;
      }
      await lgHub(S);
    }
  }
