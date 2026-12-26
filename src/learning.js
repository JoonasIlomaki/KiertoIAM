// LAB 01 — each exercise receives a fresh tenant and a target state.
const aino = 'aino.saari@' + domain,
  leo = 'leo.virta@kumppani.example';
const batchNames = ['Siiri Havu', 'Tuomas Aho', 'Elmo Salmi'];
const address = (name) => name.toLowerCase().replace(' ', '.') + '@' + domain;
const lessons = [
  {
    name: 'Create a new user',
    role: 0,
    subject: 'Ajojärjestelijä aloittaa',
    brief:
      'Luo Aino Saarelle aktiivinen Member-tili. Aseta myös etu- ja sukunimi. Älä anna rooleja tai lisenssejä.',
    facts: [
      ['UPN', aino],
      ['Job title', 'Transport Coordinator'],
      ['Department', 'Logistics'],
      ['Usage location', 'Finland'],
    ],
    why: 'Nimi voi olla sama usealla käyttäjällä. Yksilöllinen tunnus auttaa kohdistamaan muutokset oikeaan tiliin. Käyttömaata tarvitaan tässä ympäristössä suoran lisenssin myöntämiseen.',
    proof:
      'Aino näkyy käyttäjäluettelossa aktiivisena jäsenenä. Tarkista tehtävänimike ja käyttömaa myös tietopaneelista.',
  },
  {
    name: 'Assign a license',
    role: 1,
    subject: 'Palvelut käyttöön',
    brief:
      'Ainon tili on jo luotu tässä kopiossa. Myönnä hänelle vain alla mainittu lisenssi. Pidä hallintaoikeudet ennallaan.',
    facts: [
      ['User', aino],
      ['Product', products[0]],
      ['Assignment', 'Direct'],
    ],
    why: 'Lisenssi oikeuttaa käyttämään tuotteen palveluita. Hallintarooli myönnetään erikseen.',
    proof: 'Tuotteen 40 paikasta on käytössä 38. Aino sai yhden suoran lisenssin ilman hallintaroolia.',
  },
  {
    name: 'Invite an external user',
    role: 2,
    subject: 'Kuljetuskumppani projektiin',
    brief:
      'Kutsu Leo Virta ulkoiseksi käyttäjäksi. Jätä käyttöoikeudet ja lisenssit myöntämättä. Harjoitus ei lähetä viestejä.',
    facts: [
      ['Email', leo],
      ['Display name', 'Leo Virta'],
      ['User type', 'Guest'],
    ],
    why: 'Kutsu luo vierasobjektin. Kutsun hyväksyminen ja pääsy yksittäiseen resurssiin ovat erillisiä vaiheita. Vieraan osoite esitetään tässä yksinkertaistettuna.',
    proof:
      'Invitation state on Pending acceptance. Leo näkyy kuudentena vieraana ilman lisenssiä tai roolia.',
  },
  {
    name: 'Assign a role',
    role: 3,
    subject: 'Määritysten tarkastusoikeus',
    brief:
      'Anna Mira Kivelle mahdollisuus aktivoida alla oleva lukurooli tarvittaessa. Säilytä hänen nykyinen roolinsa.',
    facts: [
      ['User', 'mira.kivi@' + domain],
      ['Role', roles[9]],
      ['Assignment type', 'Eligible'],
    ],
    why: 'Eligible antaa mahdollisuuden aktivoida rooli myöhemmin. Active antaa oikeuden heti. Malli ei toteuta PIM-aktivointia. Miran ennestään laaja rooli on osa lähtöaineistoa.',
    proof:
      'Miralla on uusi lukurooli Eligible-tilassa. Alkuperäinen Privileged Role Administrator on edelleen Active.',
  },
  {
    name: 'Bulk create users',
    role: 0,
    subject: 'Kolme työntekijää yövuoroon',
    brief:
      (DEMO?'Tuo valmiilla CSV-harjoituserällä ':'Tuo CSV-tiedostolla ')+'Siiri Havu, Tuomas Aho ja Elmo Salmi. Käytä tunnuksia etunimi.sukunimi ja yrityksen toimialuetta. Älä käytä oikeita salasanoja.',
    facts: [
      ['Department', 'Logistics'],
      ['Usage location', 'FI'],
      ['Initial password', 'SIMULATION_ONLY'],
    ],
    why: 'Erätuonnissa sama virhe voi koskea useita tilejä. Tarkista otsikot, jokaisen rivin yksilöllinen UPN ja tuonnin lopputulos. Tässä harjoituksessa virhe estää koko erän.',
    proof:
      'Kolme yksilöllistä tunnusta syntyi massatuonnissa. Hakemistossa on 53 käyttäjää. Tarkista tapahtuma Audit logs -näkymässä.',
  },
];
const starter = () => ({
  ...newUser('Aino Saari', aino),
  id: 'U151',
  first: 'Aino',
  last: 'Saari',
  job: 'Transport Coordinator',
  department: 'Logistics',
  country: 'Finland',
});
function initial(i) {
  const list = structuredClone(seed);
  if (i === 1) list.push(starter());
  return {
    format: 'KiertoIAM',
    version: 3,
    app: '1.0',
    seed: 1,
    reportDoc:emptyReport(),
    events: [],
    users: list,
    ca:newCA(),
    auth: freshAuth(list, undefined, i),
    directory: labDirectory(i, list),
    serial: 101 + list.length,
  };
}
function accountSignature(u) {
  return JSON.stringify([
    u.id,
    u.name,
    u.nickname,
    u.upn.toLowerCase(),
    u.type,
    u.first,
    u.last,
    u.enabled,
    u.department,
    u.job,
    u.country,
    u.invitation,
    [...u.licenses].sort(),
    ...Object.keys(profileFields).map(k=>u[k]||''),
    u.grants.map((g) => g.role + g.kind).sort(),
  ]);
}
const seedSignatures = new Map(seed.map((u) => [u.id, accountSignature(u)]));
const clean = (s) => s.trim().replace(/\s+/g, ' ').toLowerCase();
function grade(i, copy, imported, guided=false) {
  if(i===24)return gradeReview(copy,guided);
  if (i>=20)return gradeCA(i,copy,guided);
  if (i >= 10) return gradeAuth(i, copy, guided);
  if (i >= 5) return gradeGroups(i, copy);
  if (JSON.stringify(copy.directory.rows) !== JSON.stringify(freshGroups(copy.users).rows))
    return 'Palauta ryhmien asetukset ennalleen tai uusi tehtävä.';
  const byId = new Map(copy.users.map((u) => [u.id, u])),
    byLogin = new Map(copy.users.map((u) => [u.upn.toLowerCase(), u]));
  const extra = copy.users.filter((u) => !seedSignatures.has(u.id));
  const required = [1, 1, 1, 0, 3][i];
  for (const [id, sig] of seedSignatures) {
    const u = byId.get(id);
    if (!u) return 'Alkuperäinen tili on poistettu. Aloita tehtävä uudelleen.';
    const compared = i === 3 && id === 'U133' ? { ...u, grants: u.grants.filter((g) => g.role !== 9) } : u;
    if (accountSignature(compared) !== sig)
      return (
        'Palauta myös muut asetukset ennalleen. Muutettu tili on ' +
        seed[Number(id.slice(1)) - 101].name +
        '.'
      );
  }
  if (extra.length > required)
    return 'Hakemistossa on ylimääräisiä tilejä. Poista vain harjoituksen aikana lisätyt tarpeettomat tilit.';
  if (i === 3) {
    const grant = byId.get('U133').grants.find((g) => g.role === 9);
    if (!grant) return 'Mira Kiveltä puuttuu pyydetty lukurooli.';
    if (grant.kind !== 'Eligible')
      return 'Lukurooli on aktiivinen. Poista tämä myöntö ja myönnä lukurooli uudelleen Eligible-tilassa.';
    return '';
  }
  if (i === 1) {
    const u = byId.get('U151');
    if (!u || accountSignature({ ...u, licenses: [] }) !== accountSignature(starter()))
      return 'Säilytä Ainon alkuperäinen tili, ominaisuudet ja käyttöoikeudet.';
    if (!u.licenses.includes(0)) return 'Aino Saarelta puuttuu Microsoft 365 Business Basic.';
    return u.licenses.length === 1 ? '' : 'Poista ylimääräiset lisenssit Ainolta.';
  }
  for (const name of i === 4 ? batchNames : [i === 0 ? 'Aino Saari' : 'Leo Virta']) {
    const login = i === 2 ? leo : address(name),
      u = byLogin.get(login);
    if (!u && i === 2 && extra.some((x) => x.type === 'Guest' && !x.invitation))
      return 'Yrityksen omalle tilille valittu Guest ei luo vieraskutsua. Uusi tehtävä ja kutsu ulkoinen osoite.';
    if (!u) return 'Tili puuttuu hakemistosta. Etsi tunnusta ' + login;
    if (clean(u.name) !== clean(name)) return 'Tarkista tilin ' + login + ' näyttönimi.';
    if (!u.enabled || u.grants.length || u.licenses.length)
      return 'Tarkista tilin ' + login + ' aktiivisuus, roolit ja lisenssit.';
    if (i === 2) {
      if (u.type !== 'Guest' || u.invitation !== 'Pending acceptance')
        return 'Vieraskutsu puuttuu tai sen tila ei ole odottava.';
      continue;
    }
    if (u.type !== 'Member' || u.department !== 'Logistics' || u.country !== 'Finland')
      return 'Tarkista tilin ' + login + ' käyttäjätyyppi, osasto ja käyttömaa.';
    if (
      i === 0 &&
      (clean(u.job) !== 'transport coordinator' || clean(u.first) !== 'aino' || clean(u.last) !== 'saari')
    )
      return 'Tarkista etunimi, sukunimi ja tehtävänimike.';
    if (i === 4 && !imported.includes(u.id))
      return 'Tili ' + login + ' ei syntynyt CSV-tuonnissa. Uusi tehtävä ja käytä massatuontia.';
  }
  return '';
}
// Each slot stores the current attempt. Earlier attempts retain metrics only.
const blankBook = () => ({ slots: Array(25).fill(null), past: [] });
let book = blankBook(),
  active = -1,
  sandbox = initial(-1),
  learning = false,
  feedback = '',
  previousTick = performance.now(),
  lastInput = previousTick;
const run = () => book.slots[active],
  lesson = () => lessons[active],
  clock = (ms) =>
    Math.floor(ms / 60000) + ' min ' + String(Math.floor(ms / 1000) % 60).padStart(2, '0') + ' s';
const finished = (r) => r?.passed === true;
const reportOf = ({ index, when, time, hints, checks, errors, passed }) => ({
  index,
  when,
  time,
  hints,
  checks,
  errors,
  passed,
});
const logs = () =>
  [...book.past, ...book.slots.filter(Boolean).map(reportOf)].sort((a, b) => b.when - a.when);
function tick() {
  const now = performance.now(),
    r = run();
  if (r && !r.passed && !learning && !document.hidden && now - lastInput < 120000)
    r.time += Math.max(0, Math.round(Math.min(5000, now - previousTick)));
  previousTick = now;
}
function cache() {
  tick();
  const state = structuredClone(pack());
  if (run()) run().copy = state;
  else sandbox = state;
}
function gradeChange(manual = false) {
  const r = run();
  if (!r) return;
  tick();
  const problem = grade(active, pack(), r.imported,r.open);
  if (manual || (!problem && !r.passed)) r.checks++;
  if (
    !manual &&
    JSON.stringify([users, directory, auth,ca]) !== JSON.stringify([r.copy.users, r.copy.directory, r.copy.auth,r.copy.ca])
  )
    r.counted = false;
  if (manual && problem && !r.counted) {
    r.errors++;
    r.counted = true;
  }
  feedback = problem;
  r.passed = !problem;
  if (!problem) r.open = false;
}
function loadDirectory(state, index) {
  $('configDialog').close();
  active = index;
  learning = false;
  feedback = '';
  applyState(structuredClone(state));
  $('actor').value = index === 8 ? 'U127' : index === -1 ? profiles[0] : roles[lesson().role];
  previousTick = lastInput = performance.now();
}
function navigateHome() {
  history.replaceState(null, '', '#Home');
  route();
  window.scrollTo(0, 0);
  refreshGuide();
}
function begin(i, guided, replace = false) {
  const old = book.slots[i];
  if (old && !replace) {
    form(
      'Restart exercise?',
      '<p lang="fi">Nykyinen tehtäväkopio nollataan. Yrityksen tiedot jäävät oppimishistoriaan. Sandbox ja muut tehtävät eivät muutu.</p>',
      'Restart',
      () => begin(i, guided, true),
    );
    return;
  }
  cache();
  if (old) {
    book.past.unshift(reportOf(old));
    book.past.length = Math.min(500, book.past.length);
  }
  book.slots[i] = {
    index: i,
    when: Date.now(),
    time: 0,
    hints: guided ? 1 : 0,
    checks: 0,
    errors: 0,
    passed: false,
    guided,
    counted: false,
    open: guided,
    copy: initial(i),
    imported: [],
  };
  loadDirectory(book.slots[i].copy, i);
  save();
  navigateHome();
}
function resume(i) {
  cache();
  loadDirectory(i === -1 ? sandbox : book.slots[i].copy, i);
  save();
  navigateHome();
}
function toggleGuide() {
  const r = run();
  r.open = !r.open;
  if(active>=10 && feedback)feedback=grade(active,pack(),r.imported,r.open);
  if (r.open) r.hints++;
  save();
  refreshGuide();
}
function advanceLesson() {
  const next = active + 1;
  if ([5, 9, 10, 12, 16,20,23,24].includes(next) || next === lessons.length) return dashboard();
  const prior = book.slots[next];
  const guided = run().guided;
  if (!prior) return begin(next, guided);
  show(
    'Seuraava tehtävä',
    '<p>' +
      lessons[next].name +
      '</p><p lang="fi">Tehtävässä on jo ' +
      (prior.passed ? 'hyväksytty' : 'keskeneräinen') +
      ' yritys. Uusi yritys säilyttää vanhan tuloksen historiassa.</p>' +
      '<div class="row"><button id="fresh" class="primary">Aloita uusi ' +
      (guided ? 'ohjattuna' : 'ilman opastusta') +
      '</button><button id="previous">' +
      (prior.passed
        ? 'Näytä aiempi tulos'
        : 'Jatka aiempaa' + (prior.open ? ' opastus päällä' : ' ilman opastusta')) +
      '</button></div>',
  );
  $('fresh').onclick = () => begin(next, guided, true);
  $('previous').onclick = () => resume(next);
}
let receiptTimer;
function evalNow() {
  if (active >= 10 && lesson().questions) auth.submitted = true;
  const repeated = run().counted;
  gradeChange(true);
  save();
  refreshGuide();
  const btn = $('verify'),
    note = $('receipt');
  if (!btn || !note) return;
  btn.textContent = 'Tarkistettu ✓';
  note.textContent = repeated
    ? 'Tiedot ennallaan. Laskuri ei kasvanut.'
    : 'Tulos tarkistettu. Puute kirjattu kerran.';
  const issue = document.querySelector('#coach .issue');
  if (issue && !matchMedia('(prefers-reduced-motion: reduce)').matches)
    issue.animate([{ backgroundColor: '#ffe4ad' }, { backgroundColor: '#fff' }], 1150);
  clearTimeout(receiptTimer);
  receiptTimer = setTimeout(() => {
    btn.textContent = 'Tarkista tulos';
    note.textContent = '';
  }, 2600);
}
function dashboard() {
  $('configDialog').close();
  cache();
  learning = true;
  save();
  $('panel').close();
  $('search').value = '';
  history.replaceState(null, '', '#Learning');
  page = 'Learning';
  $('nav').innerHTML = '';
  $('entra').className = $('m365').className = '';
  const all = logs(),
    completed = new Set(all.filter(finished).map((x) => x.index)),
    solo = new Set(all.filter((r) => r.passed && !r.hints).map((x) => x.index));
  const badges = lessons
    .map((l, i) => {
      const r = book.slots[i],
        history = all.filter((a) => a.index === i),
        best = solo.has(i) ? 'Itsenäisesti' : completed.has(i) ? 'Ohjatusti' : r ? 'Kesken' : 'Aloittamatta';
      return (
        ([0, 5, 9, 10, 12, 16,20,23,24].includes(i) ? labTitle(i, completed) : '') +
        '<article class="lesson"><div class="num ' +
        (completed.has(i) ? 'pass' : '') +
        '">' +
        (completed.has(i) ? '✓' : lessonNo(i)) +
        '</div><div class="desc"><strong>' +
        l.name +
        '</strong> <span class="pill">' +
        best +
        '</span><div>' +
        l.subject +
        '</div><small>' +
        history.length +
        (history.length === 1 ? ' yritys' : ' yritystä') +
        ' · ' +
        clock(history.reduce((a, x) => a + x.time, 0)) +
        (r && !r.passed && r.errors ? ' · Kertaa' : '') +
        '</small></div><div class="row">' +
        (r ? '<button data-resume="' + i + '">' + (r.passed ? 'Avaa tulos' : 'Jatka') + '</button>' : '') +
        '<button class="primary" data-start="' +
        i +
        '">' +
        (r ? 'Uusi ohjattu' : 'Aloita ohjattuna') +
        '</button><button data-solo="' +
        i +
        '">Ilman opastusta</button></div></article>'
      );
    })
    .join('');
  $('view').innerHTML =
    '<div lang="fi" class="learn"><div class="hero"><small>APL-0501 &nbsp; / &nbsp; LAB 01–06 + LAB + &nbsp; / &nbsp; IDENTITIES</small><h1>Learning dashboard</h1><p>Harjoittele identiteettejä, lisenssejä, tunnistautumista ja pääsynhallintaa. Jokaisella tehtävällä on oma harjoituskopio.</p><div class="meter"><i style="width:' +
    completed.size * 100/25 +
    '%"></i></div><b>' +
    completed.size +
    ' / 25 tehtävää suoritettu</b></div><div class="stats">' +
    [
      ['Itsenäisesti', solo.size + ' / 25'],
      ['Yrityksiä', all.length],
      ['Opastuskertoja', all.reduce((a, x) => a + x.hints, 0)],
      ['Harjoitteluaika', clock(all.reduce((a, x) => a + x.time, 0))],
    ]
      .map(([k, v]) => '<div><small>' + k + '</small><b>' + v + '</b></div>')
      .join('') +
    '</div><section class="box"><div class="row"><h2>Harjoitukset</h2><button class="push" id="return">Sandbox →</button></div><p class="sub">Aloita ilman opastusta, jos haluat itsenäisen suorituksen. Voit avata opastuksen myöhemmin. Aiemmin käytetty apu säilyy yrityksen tiedoissa.</p>' +
    badges +
    '</section><section class="box history"><h2>Viimeisimmät yritykset</h2>' +
    (all.length
      ? '<div class="scroll"><table><thead><tr><th>Aloitettu</th><th>Tehtävä</th><th>Tulos</th><th>Aika</th><th>Opastus</th><th>Puutteelliset tarkistustulokset</th></tr></thead><tbody>' +
        all
          .slice(0, 12)
          .map(
            (r) =>
              '<tr><td>' +
              new Date(r.when).toLocaleString('fi-FI') +
              '</td><td>' +
              lessons[r.index].name +
              '</td><td>' +
              (r.passed ? 'Hyväksytty' : r.errors ? 'Kertaa' : 'Kesken') +
              '</td><td>' +
              clock(r.time) +
              '</td><td>' +
              r.hints +
              '</td><td>' +
              r.errors +
              '</td></tr>',
          )
          .join('') +
        '</tbody></table></div>'
      : '<p>Aloita ensimmäinen harjoitus nähdäksesi tulokset.</p>') +
    '<small>Tarkista tulos kirjaa puutteen vain kerran, kunnes muutat hakemiston tietoja. Edistyminen perustuu parhaisiin suorituksiin. KiertoIAMin oma seuranta ei ole Microsoftin pisteytystä.</small></section></div>';
  $('return').onclick = () => resume(-1);
  document.querySelectorAll('[data-start]').forEach((b) => (b.onclick = () => begin(+b.dataset.start, true)));
  document.querySelectorAll('[data-solo]').forEach((b) => (b.onclick = () => begin(+b.dataset.solo, false)));
  document.querySelectorAll('[data-resume]').forEach((b) => (b.onclick = () => resume(+b.dataset.resume)));
  window.scrollTo(0, 0);
  refreshGuide();
}
