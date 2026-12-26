// Scenario descriptions for the original 20 labs. No menu paths in independent mode.
const introductions = [
  'HR on vahvistanut uuden ajojärjestelijän aloituksen. Valmistele hakemistotili ensimmäistä työvuoroa varten.',
  'Aino tarvitsee sähköpostin ja työryhmäpalvelut ennen perehdytystä. IT on hyväksynyt yhden suoran tuotemäärityksen.',
  'Kuljetuskumppani osallistuu reittisuunnittelun pilottiin. Projektin dokumenttien käyttöoikeudet hyväksytään myöhemmin erikseen.',
  'Tietoturvatiimi tarkastaa attribuuttien määrityksiä. Mira tarvitsee tilapäiseen tarkastukseen rajatun oikeuden.',
  'Yövuoroon tulee kolme uutta työntekijää. HR haluaa varmistaa, että kaikki tilit perustetaan yhtenä eränä samoilla osasto- ja maatiedoilla.',
  '',
  '',
  '',
  '',
  '',
  'Tukipalvelu tarvitsee tietoa arvioidakseen, milloin kirjautumista voi yrittää uudelleen.',
  'Tietoturvatiimi on havainnut arvattavia paikannimiä terminaalin perehdytysmateriaalissa. Päivitä organisaation salasanasuojaus.',
  'Tukipalvelu saa palautuspyyntöjä useilta osastoilta. Rajaa ohjeen kohderyhmä nykyisen pilotin perusteella.',
  'Työntekijä on vaihtanut puhelintaan. Tukitiimi laatii ohjetta palautuksessa käytettävistä vaihtoehdoista.',
  'HR päivittää kuljettajien perehdytystä ennen uusien työntekijöiden aloitusta.',
  'Ylläpitäjä ilmoittaa odottamattomasta salasanamuutoksesta. Palvelupäällikkö haluaa tietää, ketkä saavat tapahtumasta tiedon.',
  'Vuorovastaava vaihtuu ja vanhan MFA-pilotin osallistujat on päivitetty. Toteuta hyväksytty muutos koskematta organisaation muihin käytäntöihin.',
  'Varikolla ei aina näy odotettua MFA-pyyntöä. Verkkoasiantuntija pyytää tarkistamaan mahdollisen poikkeuksen.',
  'Tukipalvelu tutkii toistuvia vahvistuspyyntöjen hylkäyksiä. Selvitä, miten niiden lukitus eroaa virheellisistä salasanoista.',
  'Varikon kannettavat siirtyvät yhteiskäyttöön. Tietoturvatiimi kartoittaa vanhat palveluasetukset ennen muutosta.',
];
introductions.forEach((s,i)=>{ if(s) lessons[i].brief=s+' '+lessons[i].brief; });
const caScenario = {
  uid: 'U106',
  resource: 'Fleet Manager',
  platform: 'Windows',
  client: 'Browser',
  ip: '198.51.100.42',
  country: 'Finland',
  sign: 'Medium',
  risk: 'Low',
  method: 'Password + SMS',
  compliant: 'No',
};
const caBrief = [
  [
    'Review a Conditional Access policy',
    'Varikon ulkopuolinen työ',
    'Kuljettajat käyttävät Fleet Manageria myös varikon ulkopuolella. Tietoturvatiimi haluaa tietää, keitä alla oleva käytäntö koskee ja pakottaako se jo laitevaatimuksen. Tarkasta olemassa oleva käytäntö ja kirjaa sen asetukset sekä poikkeukset. Kirjoita nimet ilman tunnisteita. Tässä tehtävässä ei tarvita What If -analyysiä.',
    [['Policy', 'Require compliant devices']],
    [
      ['Mikä ryhmä kuuluu käytäntöön? (Users and groups · Include)', null, 'text'],
      ['Kuka on rajattu pois? (Users and groups · Exclude)', null, 'text'],
      ['Mitä palvelua suojataan? (Target resources)', null, 'text'],
      ['Mikä verkko on rajattu pois? (Network · Exclude)', null, ['Depot', 'Finland', 'Sweden', 'Ei mitään']],
      ['Mitä käyttöjärjestelmää ehto koskee? (Device platforms)', null, caOptions.platform],
      ['Mitä sovellustyyppiä ehto koskee? (Client apps)', null, caOptions.client],
      ['Mitä pääsy edellyttää? (Grant)', null, ['MFA', 'Compliant device', 'Block access']],
      ['Kuinka monta tuntia on vahvistusten välillä? (Sign-in frequency)', null, null],
      ['Missä tilassa käytäntö on? (Enable policy)', null, caStates],
      ['Onko laitevaatimus nyt pakollinen tämän käytännön perusteella? (Policy state)', null, ['Kyllä', 'Ei']],
    ],
    'Kohdistus ratkaisee, ketä käytäntö koskee. Tila määrää, mitä havainnosta seuraa.',
    'Tunnistit kohderyhmän, poikkeukset, ehdot ja istuntovaatimuksen. Raportointitila ei pakota laitevaatimusta.',
  ],
  [
    'Perform What If analysis',
    'Kuljettaja vaihtaa työasemaa',
    'Arvi Koski yrittää avata Fleet Managerin varikon ulkopuolelta. Selvitä tukipalvelulle, riittävätkö hänen tunnistautumistapansa ja laitteensa. What If arvioi kuvitteelliseen kirjautumiseen soveltuvat käytännöt. Suorita analyysi alla olevilla tiedoilla ja tulkitse KiertoIAMin Control check -tulos.',
    [
      ['User', 'Arvi Koski'],
      ['Target resource', 'Fleet Manager'],
      ['IP / Country', '198.51.100.42 · Finland'],
      ['Platform / Client', 'Windows · Browser'],
      ['Sign-in risk / User risk', 'Medium · Low'],
      ['Authentication method / Device compliant', 'Password + SMS · No'],
    ],
    [
      ['Kuinka monta soveltuvaa käytäntöä on käytössä? (On · lukumäärä)'],
      ['Kuinka monta soveltuvaa käytäntöä on raportointitilassa? (Report-only · lukumäärä)'],
      ['Mitä tunnistautumisvahvuutta vaaditaan? (Authentication strength)', null, ['Ei vaatimusta', ...strength]],
      [
        'Mikä on pakotettujen vaatimusten yhteistulos? (Control check)',
        null,
        ['Block access', 'Requirements not met', 'Requirements met', 'No enforced policy'],
      ],
    ],
    'Käytännön osuminen ja sen vaatimusten täyttyminen ovat eri kysymyksiä. Vertaa tuloksia eri menetelmillä.',
    'Analysoit soveltuvuuden ja pakotetut vaatimukset erikseen. Tavallinen SMS-vahvistus ei täytä tietojenkalastelun kestävää vahvuutta.',
  ],
  [
    'Enable or disable a Conditional Access policy',
    'Taloushallinnon muutosikkuna',
    'Taloushallinnon riskikäytäntö on hyväksytty tuotantoon. Ota olemassa oleva Protect finance käyttöön tilassa On. Säilytä kaikki muut asetukset ja käytännöt ennallaan. Tarkista muutoksen jälkeen lokimerkintä.',
    [],
    null,
    'Pelkkä tilan muutos voi estää kokonaisen ryhmän pääsyn palveluun. Muutospyynnön rajaus suojaa muilta muutoksilta.',
    'Protect finance on käytössä. Muutos näkyy Audit logs -luettelossa.',
  ],
  [
    'Create a Conditional Access policy',
    'Kuljetustietojen suojaus',
    'Kuljetusjohto pilotoi Dispatch Portalin suojausta. Luo alla nimetty käytäntö vain SG-Logistics-ryhmälle ja vain tähän palveluun. Vaadi sekä MFA että vaatimustenmukainen laite kaikissa verkoissa ja tilanteissa. Älä aseta istuntorajoja. Jätä käytäntö Report-only-tilaan. Testaa se What Ifillä Aada Aallolle Windows-selaimella.',
    [
      ['Name', 'Dispatch · Secure routes'],
      ['Target resource', 'Dispatch Portal'],
      ['User', 'Aada Aalto'],
    ],
    null,
    'Testi osoittaa osuuko uusi käytäntö käyttäjään ennen pakottamista. Toinen käytäntö voi silti vaikuttaa pääsyyn.',
    'Ryhmän molemmat kontrollit ovat voimassa raportointitilassa. Testi kohdistui oikeaan käyttäjään ja palveluun.',
  ],
];
caBrief.forEach(([name, subject, brief, facts, questions, why, proof]) =>
  lessons.push({
    name,
    subject,
    brief,
    facts,
    questions,
    why,
    proof,
    role: questions ? 4 : 8,
    views: [],
    reason: questions
      ? 'Harjoitus käyttää lukuroolia. Älä muuta asetuksia.'
      : 'Conditional Access Administrator hallitsee pääsykäytäntöjä.',
  }),
);
const scenarioNames={uid:'User',resource:'Target resource',ip:'IP address',country:'Country / region',platform:'Device platform',client:'Client app',sign:'Sign-in risk',risk:'User risk',method:'Authentication method',compliant:'Device compliant'};
const wrongInputs=x=>Object.keys(caScenario).filter(k=>x[k]!==caScenario[k]);
function gradeCA(i, c, guided=false) {
  const d = c.ca,
    x = d.test,
    p = d.rows.find((p) => p.id === 4),
    a = c.auth;
  const same = (o, t) =>
    Object.keys(t).every((k) =>
      Array.isArray(t[k])
        ? o[k].length === t[k].length && t[k].every((v) => o[k].includes(v))
        : o[k] === t[k],
    );
  if (i === 22) {
    const ref = newCA();
    ref.rows[4].state = 'On';
    return d.rows.length === 6 && ref.rows.every((q) => d.rows.some((r) => same(r, q)))
      ? ''
      : 'Tarkista pyydetyn käytännön tallennettu tila sekä muut asetukset.';
  }
  if (i === 23) {
    const q = d.rows.find((p) => p.id > 6 && clean(p.name) === clean('Dispatch · Secure routes'));
    if (
      !q ||
      !same(
        q,
        caBase(q.id, q.name, { include: ['G1'], resources: ['Dispatch Portal'], mfa: true, device: true }),
      )
    )
      return 'Tarkista uuden käytännön nimi, rajaus, tila ja molempien kontrollien vaatimus.';
    if (
      !x ||
      !same(x, { uid: 'U101', resource: 'Dispatch Portal', platform: 'Windows', client: 'Browser' }) ||
      !c.users.some((u) => u.id === x.uid) ||
      !analyzeCA(c, x).results.some((r) => r.p.id === q.id && r.match)
    )
      return 'Testaa tallennettua käytäntöä pyydetyssä tilanteessa.';
    return '';
  }
  let expected;
  if (i === 20) {
    if (!d.review || !p) return 'Avaa tarkastettava käytäntö ja selvitä sen asetukset.';
    expected = [
      caTarget(p.include[0], c),
      caTarget(p.exclude[0], c),
      p.resources[0],
      p.outside[0].split(' · ')[0],
      p.platform[0],
      p.client[0],
      grantLabel(p),
      p.hours,
      p.state,
      p.state === 'On' ? 'Kyllä' : 'Ei',
    ];
  } else {
    if(!x)return 'Suorita What If toimeksiannon tiedoilla ennen vastaamista.';
    if(guided && wrongInputs(x).length)return 'Tarkista lähtötiedot ('+wrongInputs(x).map(k=>scenarioNames[k]).join(', ')+'). Suorita What If uudelleen.';
    if (!same(x, caScenario))
      return 'Tee analyysi täsmälleen toimeksiannon lähtötiedoilla. Tarkista myös riskitasot ja lisätarkistus.';
    const result = analyzeCA(c, x);
    expected = [
      result.enforced.length,
      result.results.filter((r) => r.match && r.p.state === 'Report-only').length,
      strength[Math.max(-1, ...result.enforced.map((r) => strength.indexOf(r.p.strength)))] ||
        'Ei vaatimusta',
      result.decision,
    ];
  }
  if (!a.submitted || expected.some((_, n) => !a.answers[n]?.trim()))
    return 'Täytä kaikki havainnot ja tarkista tulos.';
  const matches=expected.map((v, n) =>
    typeof v === 'number'
      ? /^\d+$/.test(a.answers[n]) && Number(a.answers[n]) === v
      : clean(a.answers[n]) === clean(String(v)),
  );
  const first=matches.indexOf(false);
  if(first<0)return '';
  return guided?'Tarkista havainto '+(first+1)+'. '+lessons[i].questions[first][0]:'Kaikki havainnot eivät vielä täsmää. Tarkista tulkintasi.';
}
function caHint() {
  const nav = (dest, t) => [document.querySelector('a[href="#' + encodeURIComponent(dest) + '"]'), t];
  if ($('panel').open && $('appSearch')) return [$('appSearch'),'Etsi sovelluksen nimi, valitse tulos ja vahvista valitsemalla Select.'];
  if ($('panel').open) return [null, 'Tarkista ilmoitus ja sulje paneeli.'];
  if ($('m365').className === 'on') return [$('entra'), 'Vaihda Identity administration -näkymään.'];
  if (!canSeeCA() || (active >= 22 && !rights().includes(8)))
    return [$('actor'), 'Valitse ' + roles[lesson().role] + '.'];
  if(page===caTest && (active===20||active===22))return nav(caList,'Palaa Policies-luetteloon. Tässä tehtävässä ei tarvita What If -analyysiä.');
  if(active===20 && $('pName')?.dataset.policy==='4')return [$('responses'),'Lue Assignments ja Access controls sekä Enable policy. Kirjaa havainnot muuttamatta asetuksia.'];
  if(active===21 && page===caTest && ca.test && $('caOutput')?.childElementCount){
    const bad=wrongInputs(ca.test);
    if(bad.length)return [$('sim-'+bad[0]),'Tarkista '+bad.map(k=>scenarioNames[k]).join(', ')+'. Vertaa toimeksiantoon ja suorita What If uudelleen.'];
    return [$('responses'),'Laske Policies that will apply -osion On- ja Report-only-rivit erikseen. Tarkista Grant ja Control check.'];
  }
  if($('pName') && (active===20||active===21||active===22&&$('pName').dataset.policy!=='5'))return [$('pCancel'),'Sulje tämä näkymä valitsemalla Cancel.'];
  if (!caPages.includes(page)) return nav(CA, 'Avaa Conditional Access.');
  if (page === CA) return nav(caList, 'Avaa Policies.');
  if (page === caTest) return [$('runCA'), 'Täytä tilanteen tiedot ja suorita What If.'];
  if ($('pName'))
    return [
      active === 22
        ? document.querySelector('[name=pState][value=On]')
        : document.querySelector('[data-sec="0"]'),
      active === 22
        ? 'Tarkista tila ja valitse Save.'
        : 'Avaa osiot, tarkista rajaukset ja valitse lopuksi Create.',
    ];
  if (active === 21 || (active === 23 && ca.rows.some((p) => p.id > 6)))
    return [$('whatIf'), 'Avaa What If ja testaa kohdistus.'];
  if (active === 23) return [$('newCA'), 'Aloita valitsemalla New policy.'];
  return [
    document.querySelector('[data-edit="' + (active === 20 ? 4 : 5) + '"]'),
    'Avaa tehtävässä mainittu käytäntö.',
  ];
}
