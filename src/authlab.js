const resetDest = (i) => resetPage + ' | ' + resetTabs[i];
const boolQ = (label, key) => [label, (a) => (a[key] ? 'Kyllä' : 'Ei'), ['Kyllä', 'Ei']];
const authLessons = [
  [
    'Review Smart Lockout settings',
    'Yövuoron lukitus',
    'Kuljettajan salasanakirjautuminen lukittui. Selvitä kynnys ja ensimmäisen lukituksen kesto.',
    'Smart Lockout huomioi yritysten taustan. Sama virheellinen salasana ei välttämättä kasvata laskuria joka kerta.',
    [pp],
    [
      ['Montako salasanavirhettä käynnistää lukituksen? (Lockout threshold)', (a) => a.threshold],
      ['Kauanko ensimmäinen lukitus kestää sekunteina? (Lockout duration in seconds)', (a) => a.seconds],
      [
        'Mitä virheitä laskuri seuraa? (Smart Lockout)',
        () => 'Salasanavirheitä',
        ['MFA-hylkäyksiä', 'Salasanavirheitä', 'Palautuspyyntöjä'],
      ],
    ],
    'Tunnistit salasanavirheiden kynnyksen ja lukitusajan sekunteina.',
  ],
  [
    'Manage custom banned passwords',
    'Terminaalin nimistö',
    'Tarkista nykyinen kieltolista. Lisää termit KiertoPiha ja KuormaAuto säilyttäen nykyiset sanat. Ota oma lista käyttöön. Jätä lukitusarvot ennalleen.',
    'Organisaation nimet ovat arvattavia. Oma lista täydentää Microsoftin yleistä suojausta.',
    [pp],
    null,
    'Molemmat termit ovat käytössä ja aiemmat termit sekä lukitusarvot säilyivät.',
  ],
  [
    'Review SSPR properties',
    'Palautuksen pilotti',
    'Selvitä kenelle omatoiminen salasanan palautus on käytössä ja mikä ryhmä on kohteena.',
    'Kohdistus kertoo kenelle toiminto on tarjolla. Myös rekisteröityjen menetelmien pitää riittää.',
    [resetDest(0)],
    [
      ['Kenelle palautus on käytössä? (Self service password reset enabled)', (a) => a.scope, scopes],
      [
        'Mikä ryhmä on valittu? Kirjoita ryhmän nimi ilman tunnusta (Selected group)',
        (a, c) => c.directory.rows.find((g) => g.id === a.group)?.name || '–',
        'text',
      ],
      ['Riittääkö organisaation jäsenyys tähän rajaukseen? (SSPR scope)', () => 'Ei', ['Kyllä', 'Ei']],
    ],
    'Tunnistit pilotin. Ryhmän ulkopuolinen tavallinen käyttäjä ei kuulu valittuun kohderyhmään.',
  ],
  [
    'Review Authentication methods',
    'Palautuskeinot',
    'Selvitä palautukseen vaadittava määrä. Tarkista myös, mitkä menetelmät on sallittu kaikille.',
    'Palautukseen vaadittu määrä ja sallitut menetelmät määritetään erikseen. Käytössä oleva menetelmä ei yksin osoita käyttäjän rekisteröityneen.',
    [resetDest(1), methods],
    [
      ['Kuinka monta menetelmää palautus vaatii? (Number of methods required to reset)', (a) => a.required],
      ...methodsList.map((m, i) => [
        'Onko menetelmä sallittu kaikille? (' + m + ')',
        (a) => (a.methods[i] ? 'Kyllä' : 'Ei'),
        ['Kyllä', 'Ei'],
      ]),
    ],
    'Tarkistit sekä vaaditun määrän että menetelmäkäytännön.',
  ],
  [
    'Review SSPR registration',
    'Uusien kuljettajien perehdytys',
    'Selvitä pyydetäänkö rekisteröitymistä kirjautuessa ja kuinka usein tiedot on vahvistettava uudelleen.',
    'Yhteystietojen tarkistaminen ehkäisee palautusongelmia puhelinnumeron vaihtuessa.',
    [resetDest(2)],
    [
      boolQ('Vaaditaanko rekisteröityminen kirjautuessa? (Require users to register when signing in)', 'register'),
      ['Kuinka monen päivän välein tiedot vahvistetaan? (Number of days before reconfirmation)', (a) => a.days],
      [
        'Mitä aikaväli koskee? (Reconfirmation)',
        () => 'Palautustietoja',
        ['Salasanan vaihtoa', 'Palautustietoja', 'Lukitusta'],
      ],
    ],
    'Tunnistit rekisteröintivaatimuksen ja palautustietojen tarkistusvälin.',
  ],
  [
    'Review SSPR notifications',
    'Poikkeama tukipalvelussa',
    'Tarkista kaksi eri tilannetta. Saako käyttäjä ilmoituksen oman salasanansa palautuksesta? Ilmoitetaanko muille ylläpitäjille ylläpitäjän palautuksesta?',
    'Ilmoitus voi paljastaa palautuksen, jota tilin omistaja ei itse käynnistänyt.',
    [resetDest(3)],
    [boolQ('Saako käyttäjä ilmoituksen palautuksesta? (Notify users on password resets)', 'notify'), boolQ('Saavatko kaikki ylläpitäjät ilmoituksen toisen ylläpitäjän salasanan palautuksesta? (Notify all admins)', 'admin')],
    'Erotit käyttäjälle ja ylläpitäjille lähetettävät ilmoitukset.',
  ],
  [
    'Manage per-user MFA',
    'Vuoronvaihto',
    'Muuta vain legacy-tiloja. Ota per-user MFA käyttöön Aada Aallolle (Enabled) ja poista se Aki Alavalta (Disabled). Säilytä muiden tilat.',
    'Per-user MFA on vanha käyttäjäkohtainen asetus. Disabled ei yksin osoita, ettei MFA:ta vaadita muilla keinoilla.',
    [per],
    null,
    'Aada on Enabled ja Aki Disabled. Enabled ei vielä osoita rekisteröinnin valmistuneen.',
  ],
  [
    'Review trusted IPs for MFA',
    'Varikon verkko',
    'Selvitä perinteisen MFA-palvelun luotettu IPv4-verkko ja intranet-poikkeus. Arvioi kuuluuko osoite 192.0.2.42 lueteltuun verkkoon.',
    'Verkkopoikkeus voi koskea useita saman ulostulo-osoitteen käyttäjiä. Harjoitus käyttää dokumentointiosoitteita.',
    [service],
    [
      ['Mikä verkko ohittaa MFA:n? Kirjoita IPv4-verkko CIDR-muodossa (Trusted IPs)', (a) => a.network, 'text'],
      boolQ('Ohitetaanko MFA intranetin federoiduilta käyttäjiltä? (Skip multifactor authentication for federated users)', 'federated'),
      [
        'Kuuluuko 192.0.2.42 luotettuun verkkoon? (Trusted IPs)',
        (a) => (a.network.startsWith('192.') ? 'Kyllä' : 'Ei'),
        ['Kyllä', 'Ei'],
      ],
    ],
    'Tunnistit verkon, intranet-asetuksen ja osoitteen kuulumisen verkkoon.',
  ],
  [
    'Review MFA account lockout',
    'Hylätyt vahvistukset',
    'Selvitä vanhan MFA-lukituksen kynnys, laskurin nollautumisaika ja automaattisen vapautumisen aika.',
    'Eri lukitukset suojaavat eri tapahtumilta. Tarkista erityisesti mitä lasketaan ja missä aikayksikössä.',
    [lockPage],
    [
      ['Mikä on vanhan asetuksen hylkäysraja? (Number of MFA denials)', (a) => a.denials],
      ['Montako minuuttia laskurin nollaukseen kuluu? (Account lockout counter reset)', (a) => a.counter],
      ['Montako minuuttia lukitus kestää? (Account automatically unblocked)', (a) => a.unblock],
      [
        'Mikä kasvattaa tätä laskuria? (MFA account lockout)',
        () => 'MFA-hylkäys',
        ['Salasanavirhe', 'MFA-hylkäys', 'Salasanan vaihto'],
      ],
    ],
    'MFA-hylkäykset lasketaan kappaleina. Molemmat ajastimet ovat minuutteja. Smart Lockout koskee salasanavirheitä.',
  ],
  [
    'Review additional cloud-based MFA settings',
    'Luotetun laitteen asetukset',
    'Tarkista salliiko vanha MFA-palvelu sovellussalasanojen luomisen ja MFA:n muistamisen. Selvitä myös asetettu muistamisaika.',
    'Vanhan palvelun muistamisasetus ei kerro laitteen vaatimustenmukaisuudesta.',
    [service],
    [
      boolQ('Voiko käyttäjä luoda sovellussalasanoja? (App passwords)', 'apps'),
      boolQ('Voiko laite muistaa vahvistuksen? (Remember MFA)', 'remember'),
      ['Montako päivää vahvistus muistetaan? (Days to remember MFA)', (a) => a.period],
    ],
    'Tunnistit sovellussalasanojen ja MFA:n muistamisen asetukset.',
  ],
];
for (const [name, subject, brief, why, views, questions, proof] of authLessons)
  lessons.push({
    name,
    subject,
    brief,
    why,
    views,
    questions,
    proof,
    role: questions ? 4 : 7,
    facts: [],
    reason: questions
      ? 'Tarkastelutehtävän harjoituskopio on vain lukua varten. Vastaa kenttiin ja valitse Tarkista tulos.'
      : 'Roolilla hallitaan tunnistautumiskäytäntöjä ja käyttäjäkohtaista MFA:ta.',
  });
function gradeAuth(i, c, guided=false) {
  const a = c.auth,
    l = lessons[i];
  if (l.questions) {
    if (!l.views.every((p) => a.seen.includes(p)))
      return 'Avaa ensin kaikki tehtävään liittyvät asetusnäkymät.';
    if (!a.submitted || l.questions.some((q, n) => !a.answers[n]?.trim()))
      return 'Vastaa kaikkiin kohtiin ja tarkista tulos.';
    const results = l.questions.map(([, get, type], n) =>
      type
        ? clean(a.answers[n]) === clean(String(get(a, c)))
        : /^\d+$/.test(a.answers[n]) && Number(a.answers[n]) === get(a, c),
    );
    const first=results.indexOf(false);
    if(guided&&first>=0)return 'Tarkista havainto '+(first+1)+'. '+l.questions[first][0];
    return first<0
      ? ''
      : 'Kaikki vastaukset eivät vastaa harjoitusympäristön asetuksia. Tarkista arvot ja yksiköt.';
  }
  const base = freshAuth(seed);
  if (i === 11) {
    const terms = [...base.terms, 'KiertoPiha', 'KuormaAuto'].map(clean);
    if (!a.custom || terms.length !== a.terms.length || !a.terms.every((t) => terms.includes(clean(t))))
      return 'Tarkista listan sisältö ja käyttöönotto. Säilytä alkuperäiset termit.';
    return a.threshold === base.threshold && a.seconds === base.seconds
      ? ''
      : 'Palauta alkuperäiset lukitusarvot.';
  }
  const target = { ...base.mfa, U101: 'Enabled' };
  delete target.U102;
  return ['U101', 'U102'].every((id) =>
    c.users.some((u) => u.id === id && u.upn === seed.find((s) => s.id === id).upn && u.enabled),
  ) &&
    Object.keys(target).length === Object.keys(a.mfa).length &&
    Object.keys(target).every((k) => target[k] === a.mfa[k])
    ? ''
    : 'Tarkista molempien tilien per-user MFA -tilat ja säilytä muiden tilat.';
}
function answerForm(l) {
  return (
    '<div id="responses"><b>Havainnot</b><small>' + (active===21?'Vastaa viimeisimmän analyysin perusteella. Laske vain soveltuvat käytännöt.':'Lue asetukset ja kirjaa havainnot. Älä muuta asetuksia.') + '</small>' +
    l.questions
      .map(([label, _, type], n) => {
        const id = 'response' + n,
          val = auth.answers[n] || '';
        return (
          '<label>' +
          label +
          (Array.isArray(type)
            ? '<select id="' + id + '"><option value="">Valitse…</option>' + authOpt(type, val) + '</select>'
            : '<input id="' +
              id +
              '" maxlength="120" autocomplete="off" ' +
              (type ? '' : 'inputmode="numeric" placeholder="Kirjoita luku" pattern="[0-9]*"') +
              ' value="' +
              esc(val) +
              '">') +
          '</label>'
        );
      })
      .join('') +
    '</div>'
  );
}
function wireAnswers() {
  $('responses').oninput = () => {
    const next = lesson().questions.map((_, n) => $('response' + n).value);
    if (JSON.stringify(next) !== JSON.stringify(auth.answers)) {
      auth.answers = next;
      auth.submitted = false;
      run().counted = false;
      const issue = document.querySelector('#coach .issue');
      if (issue) issue.hidden = true;
      feedback = '';
      $('coach').dataset.key = [active, run().when, run().open, false, '', false].join('|');
      save();
    }
  };
}
function authHint() {
  const l = lesson(),
    dest = l.views.find((v) => !auth.seen.includes(v)) || l.views.at(-1);
  const at = (p, msg) => [document.querySelector('a[href="#' + encodeURIComponent(p) + '"]'), msg];
  if ($('panel').open) return [$('submit'), 'Tarkista kohde ja vahvista muutos.'];
  if (!rights().some((r) => [7, 4].includes(r)) || (!l.questions && !rights().includes(7)))
    return [$('actor'), 'Valitse rooliksi ' + roles[l.role] + '.'];
  if (l.questions && l.views.every((p) => auth.seen.includes(p)))
    return [$('responses'), 'Kirjaa havaintosi tehtäväpaneeliin ja tarkista tulos.'];
  if ($('m365').className === 'on') return [$('entra'), 'Vaihda Identity administration -näkymään.'];
  if (dest === per) {
    if (page === 'Users') return [$('perUser'), 'Avaa Per-user MFA.'];
    if (page !== per) return at('Users', 'Avaa All users.');
    return [
      $('mSearch'),
      'Valitse käyttäjä, tarkista nykytila ja valitse Enable MFA tai Disable MFA. Vahvista muutos.',
    ];
  }
  if (dest === pp && page === pp)
    return [
      $('au-terms'),
      'Säilytä vanhat sanat, lisää termit eri riveille, ota lista käyttöön ja valitse Save.',
    ];
  if (dest === pp && page !== methods) return at(methods, 'Avaa Authentication methods.');
  if (dest.startsWith(resetPage + ' | ') && !page.startsWith(resetPage))
    return at(resetPage, 'Avaa Password reset.');
  if ([service, lockPage].includes(dest) && page !== mfaPage)
    return at(mfaPage, 'Avaa Multifactor authentication.');
  return at(
    dest,
    'Avaa ' + (dest === service ? 'Additional cloud-based MFA settings' : dest.split(' | ').at(-1)) + '.',
  );
}
