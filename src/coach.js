// The coach observes the visible route. No translated instructions are injected into admin forms.
function suggest() {
  if(active===24)return reportHint();
  if(active>=20)return caHint();
  if (active >= 10) return authHint();
  if (active >= 5) return groupHint();
  const visible = (id) => $(id) && $(id).getClientRects().length;
  const to = (id, text) => [$(id), text];
  const modal = $('panel').open,
    text = (id) => $(id)?.value.trim().toLowerCase();
  const nav = (target) => document.querySelector('nav a[href="#' + encodeURIComponent(target) + '"]');
  const find = (key) =>
    [...document.querySelectorAll('button[data-row], button[data-result]')].find((b) =>
      b.textContent.includes(key),
    );
  const pick = (name, action) => {
    if (!$('pick').selectedOptions.length || picked()?.name !== name)
      return to('findUser', 'Etsi ' + name + ' ja valitse oikea käyttäjä luettelosta.');
    return to('submit', action);
  };
  if (modal) {
    if (visible('alias') && active === 0) {
      if (text('alias') !== 'aino.saari')
        return to('alias', 'Täytä käyttäjätunnus. Toimialue tulee automaattisesti.');
      if (text('display') !== 'aino saari') return to('display', 'Tarkista näyttönimi.');
      if (!$('enabled').checked) return to('enabled', 'Aktivoi tili.');
      return to('nextTab', 'Täytä henkilötiedot Properties-välilehdellä.');
    }
    if (visible('first') && active === 0) {
      for (const [id, value] of [
        ['first', 'aino'],
        ['last', 'saari'],
        ['type', 'member'],
        ['job', 'transport coordinator'],
        ['dep', 'logistics'],
        ['country', 'finland'],
      ])
        if (text(id) !== value) return to(id, 'Tarkista korostettu kenttä toimeksiannosta.');
      return to('go', 'Tarkasta yhteenveto ennen tallennusta.');
    }
    if (visible('newRole') && active === 0)
      return to('go', 'Aino ei tarvitse hallintaroolia. Siirry yhteenvetoon.');
    if (visible('summary') && active === 0) {
      if (
        text('type') !== 'member' ||
        text('country') !== 'finland' ||
        text('dep') !== 'logistics' ||
        text('job') !== 'transport coordinator' ||
        text('first') !== 'aino' ||
        text('last') !== 'saari'
      )
        return to('props', 'Täydennä puuttuvat tiedot ennen hyväksymistä.');
      return to('go', 'Varmista tunnus ja käyttömaa. Vahvista muutos.');
    }
    if (visible('email') && active === 2) {
      if (text('email') !== leo) return to('email', 'Anna kumppanin sähköpostiosoite.');
      if (text('guestName') !== 'leo virta') return to('guestName', 'Täytä näyttönimi.');
      return to('submit', 'Tarkista kutsu ennen lähettämistä.');
    }
    if (visible('check') && active === 2) return to('submit', 'Hyväksy simuloitu kutsu.');
    if (active === 1) {
      if (visible('assign') && $('heading').textContent === products[0])
        return to('assign', 'Avaa lisenssin myöntämispaneeli.');
      if (visible('lic')) return to('lic', 'Tarkista tilin tuotteet.');
      if (visible('pick')) return pick('Aino Saari', 'Varmista kohde ja myönnä lisenssi.');
      const sku = document.querySelector('[name=sku][value="0"]');
      if (sku) return sku.checked ? to('submit', 'Tallenna muutos.') : [sku, 'Valitse vain Business Basic.'];
    }
    if (active === 3) {
      if (visible('assigned')) return to('assigned', 'Avaa käyttäjän hallintaroolit.');
      if (visible('addRole')) return to('addRole', 'Lisää uusi roolimääritys.');
      if (visible('pick')) return pick('Mira Kivi', 'Tarkista kohde ja jatka.');
      if (visible('role'))
        return text('role') === '9'
          ? to('submit', 'Jatka määrityksen tyyppiin.')
          : to('role', 'Valitse pyydetty lukurooli.');
      if (visible('kind'))
        return text('kind') === 'eligible'
          ? to('submit', 'Vahvista Eligible-määritys.')
          : to('kind', 'Vältä välitöntä hallintaoikeutta.');
    }
    if (visible('csv') && active === 4)
      return $('submit').disabled
        ? to(
            'csv',
            DEMO?'Valitse harjoituserä ja tarkista sen tiedot. Korjattu CSV sisältää kolme erillistä tunnusta.':'Lataa esimerkit tehtäväpaneelista. Kokeile virheellistä erää ja valitse sen jälkeen korjattu CSV.',
          )
        : to('submit', 'Tarkista rivimäärä ja käynnistä tuonti.');
    if (visible('edit') && active === 0) return to('edit', 'Korjaa tili tarvittaessa sen ominaisuuksissa.');
    return [null, 'Tarkista valinta. Voit sulkea paneelin ja jatkaa tehtävää.'];
  }
  if (
    !rights().includes(lesson().role) &&
    !(active === 1 && rights().includes(0)) &&
    !(active === 2 && rights().includes(0))
  )
    return to('actor', 'Vaihda harjoitusrooliksi ' + roles[lesson().role] + '.');
  if (active === 1) {
    if (visible('local') && location.hash === '#Active')
      return [find('Aino Saari') || $('local'), 'Etsi Aino Saari ja avaa hänen tietonsa.'];
    if (page !== 'Licenses')
      return to('m365', 'Siirry Licenses & services -näkymään ja avaa Billing → Licenses.');
    return [
      find(products[0]) || $('local'),
      'Avaa Microsoft 365 Business Basic. Vaihtoehtoisesti voit käyttää Active users -näkymää.',
    ];
  }
  if (active === 3 && page === 'Roles & admins')
    return [find(roles[9]) || $('local'), 'Etsi Attribute Definition Reader ja avaa rooli.'];
  if (!nav('Users')) return to('entra', 'Siirry Identity administration -näkymään.');
  if (!visible('new')) return [nav('Users'), 'Avaa All users.'];
  if (active === 3)
    return [
      find('Mira Kivi') || $('local'),
      'Etsi Mira Kivi ja avaa hänen tietonsa. Myös Roles & admins -reitti toimii.',
    ];
  if (active === 4)
    return visible('bulk') ? to('bulk', 'Valitse Bulk create.') : to('operations', 'Avaa massatoiminnot.');
  if (active === 0 && users.some((u) => u.upn === aino))
    return [find('Aino Saari') || $('local'), 'Avaa Ainon tili ja tarkista tiedot.'];
  if (visible('create'))
    return active === 0
      ? to('create', 'Valitse Create new user.')
      : to('invite', 'Valitse Invite external user.');
  return to('new', 'Avaa New user -valikko.');
}
function sampleText(valid) {
  const rows=batchNames.map((name,i)=>[name,address(!valid && i===2 ? batchNames[0] : name),
    'SIMULATION_ONLY','Logistics','FI'].join(','));
  return '\uFEFF'+[columns.join(','),...rows].join('\r\n');
}
const roleReason = [
  'Uuden työntekijän tilin luominen kuuluu käyttäjähallintaan. Hallintaroolien jakaminen vaatisi erillisen oikeuden.',
  'Lisenssin myöntämiseen riittää tuotteen käyttöoikeuksien hallinta. Laajempaa käyttäjähallintaa ei tarvita.',
  'Tässä yrityksessä kumppanin voi kutsua ilman laajoja oikeuksia muokata henkilöstön tilejä.',
  'Hallintaroolien myöntäminen voi muuttaa koko hakemiston turvallisuutta. Siksi se on erotettu tavallisesta käyttäjähallinnasta.',
  'Erätuonti luo käyttäjätilejä. Toimijalla täytyy olla oikeus luoda myös yksittäinen tili.',
];
function refreshGuide() {
  syncReportGuide();
  $('openReport').hidden=learning || (active!==-1 && active!==24);
  const r = run(),
    l = lesson(),
    modal = $('panel').open;
  document.querySelectorAll('.target').forEach((el) => el.classList.remove('target'));
  document.body.classList.toggle('learning', learning);
  document.body.classList.toggle('training', !!r && !learning);
  $('sandbox').classList.toggle('current', !r && !learning);
  $('tasks').classList.toggle('current', learning);
  $('mode').textContent = learning
    ? 'Learning dashboard'
    : r
      ? labName(active) + ' · ' + lessonNo(active)
      : 'Sandbox Mode';
  $('actor').disabled = learning;
  const card = $('coach'),
    host = modal ? $('coachDock') : $('rail');
  if (card.parentElement !== host) host.append(card);
  card.hidden = !r || learning;
  if (card.hidden) {
    card.replaceChildren();
    delete card.dataset.key;
    return;
  }
  const key = [active, r.when, r.open, r.passed, feedback, modal].join('|');
  if (card.dataset.key !== key) {
    card.dataset.key = key;
    if (active >= 10) card.scrollTop = 0;
    card.innerHTML =
      '<div class="eyebrow">' +
      labName(active) +
      ' / ' +
      lessonNo(active) +
      ' &nbsp; · &nbsp; ' +
      (r.open ? 'Guided Mode' : r.passed ? 'Tulos' : 'Ilman opastusta') +
      '</div><h2>' +
      l.subject +
      '</h2>' +
      (r.passed
        ? '<div class="success" role="status"><b>✓ Tehtävä hyväksytty</b><p>' + l.proof + '</p></div>'
        : '<p lang="' +
          'fi' +
          '">' +
          l.brief +
          '</p><dl>' +
          l.facts.map(([k, v]) => '<dt>' + k + '</dt><dd>' + v + '</dd>').join('') +
          '</dl>' +
          (active === 4 ? sampleButtons('coach-') : '') +
          (feedback ? '<div class="issue" role="status">' + esc(feedback) + '</div>' : '') +
          (r.open
            ? '<div class="hint"><b>Seuraava vaihe</b><div id="step" aria-live="polite"></div></div>'
            : '') +
          (l.questions ? answerForm(l) : '') +
          '<details id="reasoning"><summary>Miksi tämä tehdään?</summary><p>' +
          l.why +
          '</p><b>Harjoituksen oletusrooli</b><p>' +
          roles[l.role] +
          '</p><p>' +
          (roleReason[active] || l.reason) +
          '</p></details>' +
          '<button class="toggle" id="toggle">' +
          (r.open ? 'Piilota opastus' : 'Näytä opastus') +
          '</button>') +
      (modal
        ? ''
        : '<div class="controls">' +
          (r.passed
            ? '<button class="primary" id="advance">' +
              ([4, 8, 9, 11, 15, 19,22,23,24].includes(active) ? 'Katso tulokset' : 'Seuraava tehtävä →') +
              '</button>'
            : '<button id="verify" class="primary">Tarkista tulos</button>') +
          '<button id="retry">Uusi tehtävä</button></div>') +
      '<div id="receipt" role="status"></div>' +
      '<small>Harjoituskopio · ' +
      (r.hints ? 'Opastusta käytetty' : 'Itsenäinen yritys') +
      '</small>';
    if ($('responses')) wireAnswers();
    if ($('toggle')) $('toggle').onclick = toggleGuide;
    if ($('verify')) $('verify').onclick = active===24 ? verifyReport : evalNow;
    if ($('retry')) $('retry').onclick = () => begin(active, r.guided);
    if ($('advance')) $('advance').onclick = advanceLesson;
    bindSample('coach-');
  }
  if (r.open && !r.passed) {
    const [el, msg] = suggest();
    if (el) el.classList.add('target');
    const step = $('step');
    if (step.textContent !== msg) step.textContent = msg;
  }
}
let scheduled = false;
function queueGuide() {
  if (!scheduled) {
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      refreshGuide();
    });
  }
}
for (const ev of ['click', 'input', 'change', 'keydown'])
  document.addEventListener(
    ev,
    () => {
      lastInput = performance.now();
      queueGuide();
    },
    true,
  );
$('panel').addEventListener('close', queueGuide);
new MutationObserver(queueGuide).observe($('detail'), { childList: true, subtree: true });
window.addEventListener('hashchange', queueGuide);
document.addEventListener('visibilitychange', () => {
  if (run() && !learning) save();
});
window.addEventListener('pagehide', () => {
  if (run() && !learning && !dirty) save();
  if(!DEMO && lastRaw && !locked)markSaved(true);
});
setInterval(() => {
  if (run() && !run().passed && !learning && !document.hidden) tick();
}, 1000);
setInterval(() => {
  if (
    run() &&
    !run().passed &&
    !learning &&
    !document.hidden &&
    performance.now() - lastInput < 120000 &&
    !dirty
  )
    save();
}, 15000);
$('tasks').onclick = dashboard;
$('sandbox').onclick = () => resume(-1);
