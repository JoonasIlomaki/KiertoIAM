const labName = (i) =>
  i < 5 ? 'LAB 01' : i < 9 ? 'LAB 02' : i === 9 ? 'LAB +' : i < 12 ? 'LAB 03' : i < 16 ? 'LAB 04' : i<20?'LAB 05':i>=23?'LAB +':'LAB 06';
const lessonNo = (i) =>
  '0' + (i < 5 ? i + 1 : i < 9 ? i - 4 : i === 9 ? 1 : i < 12 ? i - 9 : i < 16 ? i - 11 : i<20?i-15:i>=23?i-21:i-19);
function labTitle(i, passed) {
  const n = i === 0 ? 5 : i === 5 ? 4 : i === 9 ? 1 : i === 10 ? 2 : i===20?3:i>=23?1:4;
  return (
    '<h3 class="labTitle">' +
    labName(i) +
    ' · ' +
    (i === 0
      ? 'User Management'
      : i === 5
        ? 'Group Management'
        : i === 9
          ? 'License paths'
          : i === 10
            ? 'Password Protection'
            : i === 12
              ? 'Self-Service Password Reset'
              : i===16?'Multifactor Authentication':i===20?'Conditional Access':i===24?'Configuration Review':'Policy design') +
    ' · ' +
    [...passed].filter((j) => j >= i && j < i + n).length +
    ' / ' +
    n +
    '</h3>'
  );
}
function labDirectory(i, list) {
  if ([5, 7, 8].includes(i))
    list.push({ ...newUser('Chris Green', 'chris.green@' + domain), id: 'U151', country: 'Finland' });
  const d = freshGroups(list);
  if (i === 9)
    d.rows.push({
      ...structuredClone(templates[0]),
      id: d.next++,
      name: 'Dispatch Plus',
      members: [],
      owners: ['U127'],
      skus: [3],
    });
  return d;
}
const groupTasks = [
  [
    'Northwest Sales',
    'Microsoft 365',
    'Northwest Sales kokoaa terminaalin ja myynnin yhteyshenkilöt samaan työtilaan. Luo Microsoft 365 -ryhmä (Assigned). Lisää vain Lotta Koivu omistajaksi ja vain Chris Green jäseneksi. Jätä lisenssit tyhjiksi.',
    [['Group email address', 'northwestsales@' + domain]],
    'Microsoft 365 -ryhmällä on yhteinen sähköpostiosoite. Omistaja vastaa ryhmän ylläpidosta.',
  ],
  [
    'Guest Users',
    'Security',
    'Kumppanikuljettajien tunnuksia hallitaan jatkossa yhtenä joukkona. Luo Security-ryhmä, johon kuuluvat automaattisesti kaikki Guest-tilit. Älä liitä ryhmään lisenssejä.',
    [
      ['Membership type', 'Dynamic User'],
      ['Property', 'userType'],
      ['Value', 'Guest'],
    ],
    'Jäsenyys päivittyy automaattisesti käyttäjän ominaisuuden perusteella.',
  ],
  [
    'Route Planning',
    'Security',
    'Reittisuunnittelun pilotti alkaa yhdellä käyttäjällä. Luo Security-ryhmä (Assigned) ja lisää vain Chris Green jäseneksi. Hänellä on jo tili. Jätä ryhmä ilman lisenssiä.',
    [['Member', 'chris.green@' + domain]],
    'Jäsenyys liittää olemassa olevan identiteetin käyttöoikeuksia jakavaan ryhmään.',
  ],
  [
    'Marketing',
    'Security',
    'Markkinointitiimi haluaa hallita palveluja ryhmäjäsenyyden perusteella. Luo Security-ryhmä (Assigned). Aseta itsesi ainoaksi omistajaksi ja Chris Green ainoaksi jäseneksi. Määritä Business Basic ryhmälle ja varmista, että Chris saa sen vain ryhmän kautta.',
    [
      ['Owner', 'Lotta Koivu · U127'],
      ['Member', 'Chris Green'],
      ['Product', products[0]],
    ],
    'Omistaja hallinnoi ryhmää. Lisenssi periytyy jäsenelle. Tarkista lähde käyttäjän tiedoista.',
  ],
  [
    'Dispatch Plus',
    'Security',
    'Kuljetussuunnittelija Dominique Koch aloittaa Suomessa. Luo aktiivinen Member-tili ja määritä käyttömaa. Myönnä Power BI Pro suoraan ja lisää käyttäjä annettuun ryhmään. Tarkista molemmat määrityslähteet. Poista suora lisenssi niin, että ryhmän kautta saatu lisenssi säilyy.',
    [
      ['UPN', 'DominiqueK@' + domain],
      ['Product', products[3]],
    ],
    'Saman tuotteen kaksi lähdettä kuluttavat yhden paikan. Jäsenyys ylläpitää käyttöoikeutta suoran myönnön poistamisen jälkeen.',
  ],
];
groupTasks.forEach(([subject, type, brief, fields, why], n) =>
  lessons.push({
    name: [
      'Create a Microsoft 365 group',
      'Create a security group',
      'Add an existing user',
      'Assign licenses, owners and members',
      'Verify assignment paths',
    ][n],
    subject,
    brief,
    why,
    role: n === 4 ? 0 : 5,
    reason:
      n === 4
        ? 'User Administrator voi luoda tilin, myöntää suoran lisenssin ja lisätä jäsenen.'
        : 'Groups Administrator voi hallita tavallisia ryhmiä ja ryhmälisenssejä. Käyttäjäkohtaiseen lisensointiin tarvitaan erillinen oikeus.',
    facts: [['Group name', subject], ['Group type', type], ...fields],
    proof: [
      'Northwest Sales, sähköposti, jäsen ja omistaja ovat oikein.',
      'Vierassääntö kohdistuu Guest-tileihin.',
      'Chris on Route Planning -ryhmän jäsen.',
      'Chris saa Business Basicin Marketing-ryhmästä.',
      'Dominique säilytti Power BI Pron ryhmän kautta.',
    ][n],
  }),
);
function gradeGroups(i, c) {
  const d = c.directory,
    [name, type] = groupTasks[i - 5],
    g = d.rows.find((x) => x.id >= 16 && norm(x.name) === norm(name));
  if (
    c.users.some((u) => u.id === 'U127' && u.name !== 'Lotta Koivu') ||
    !c.users.some((u) => u.id === 'U127')
  )
    return 'Säilytä harjoituksen ylläpitäjätili ennallaan.';
  if (!g) return 'Tarkista ryhmä ' + name + '.';
  if (g.type !== type || g.protected) return 'Tarkista ryhmätyyppi ja rooliasetus.';
  if (i === 6)
    return g.rule === rules[1] && g.members.length >= 5 && !g.skus.length
      ? ''
      : 'Tarkista vieraskäyttäjien sääntö ja poista ylimääräiset ryhmälisenssit.';
  if (g.rule) return 'Jäsenyyden tulee olla Assigned.';
  if (i === 9) {
    const u = c.users.find((x) => norm(x.upn) === 'dominiquek@' + domain);
    if (
      !u ||
      clean(u.name) !== 'dominique koch' ||
      u.type !== 'Member' ||
      !u.enabled ||
      u.country !== 'Finland'
    )
      return 'Tarkista Dominiquen käyttäjätili ja käyttömaa.';
    if (!g.members.includes(u.id) || !g.skus.includes(3) || !d.paid[3].includes(u.id))
      return 'Tarkista jäsenyys ja periytyvä lisenssi.';
    if (d.overlap !== u.id) return 'Varmista, että molemmat lähteet ovat yhtä aikaa voimassa.';
    return u.licenses.includes(3) ? 'Poista vielä suora Power BI Pro -määritys.' : '';
  }
  if (i === 5 && g.email !== 'northwestsales@' + domain) return 'Tarkista ryhmän sähköpostiosoite.';
  const chris = c.users.find((u) => u.id === 'U151' && u.upn === 'chris.green@' + domain);
  if (!chris || chris.name !== 'Chris Green' || g.members.length !== 1 || !g.members.includes(chris.id))
    return 'Tarkista Chris Greenin jäsenyys ja ylimääräiset jäsenet.';
  if (i !== 7 && (g.owners.length !== 1 || !g.owners.includes('U127')))
    return 'Tarkista Lotta Koivun omistajuus.';
  if (i === 8)
    return g.skus.length === 1 &&
      g.skus.includes(0) &&
      d.paid[0].includes(chris.id) &&
      !chris.licenses.includes(0)
      ? ''
      : 'Tarkista ryhmän Business Basic ja poista mahdollinen suora lisenssi.';
  return g.skus.length ? 'Poista ylimääräiset ryhmälisenssit.' : '';
}
function groupHint() {
  const [name] = groupTasks[active - 5],
    g = directory.rows.find((x) => norm(x.name) === norm(name)),
    go = (id, msg) => [$(id), msg];
  const person = active === 9 ? users.find((u) => u.upn === 'dominiquek@' + domain) : findPerson('U151');
  const direct =
    active === 9 &&
    (!person ||
      (!person.licenses.includes(3) && !directory.overlap) ||
      (directory.overlap && g?.members.includes(person.id)));
  if ($('panel').open) {
    if(active===6 && $('membership')?.value==='Dynamic User') {
      if($('ruleProperty')) {
        if($('ruleProperty').value!=='userType')return go('ruleProperty','Valitse käyttäjätyypin ominaisuus userType.');
        if(!$('ruleOperator').value)return go('ruleOperator','Valitse yhtäsuuruusvertailu (Equals).');
        if(!$('ruleValue').value)return go('ruleValue','Valitse tehtävän käyttäjätyyppi (Value).');
        return go('ruleSave','Tallenna sääntö. Luo sitten ryhmä valitsemalla Create.');
      }
      if($('rule').value!==rules[1])return go('editRule','Avaa dynaamisen jäsenyyden sääntörakentaja.');
      return go('submit','Tarkista ryhmän nimi ja tyyppi. Vahvista ryhmän tiedot.');
    }
    for (const [id, msg] of [
      [
        'gname',
        'Tarkista ryhmän tyyppi, nimi ja jäsenyystapa. Lisää pyydetyt henkilöt oikeisiin luetteloihin.',
      ],
      ['gpick', 'Valitse oikea tuote ja ryhmä.'],
      ['productGroups', 'Valitse Groups ja Assign licenses.'],
      ['assignGroup', 'Valitse Assign licenses.'],
      ['addPeople', 'Valitse lisättävät käyttäjät.'],
      ['lic', 'Avaa Licenses and Apps ja tarkista lähteet.'],
      ['alias', 'Täytä käyttäjätunnus, nimi ja Properties-välilehdellä käyttömaa.'],
      ['submit', 'Tarkista valinta ja vahvista.'],
    ])
      if ($(id)?.getClientRects().length) return go(id, msg);
    const key = active === 8 && !g?.owners.includes('U127') ? 'Owners' : 'Members';
    return [
      document.querySelector('[data-gt="' + key + '"]'),
      'Tarkista jäsenet ja omistajat ryhmän tiedoista.',
    ];
  }
  const billing =
    active === 8 && g?.members.includes('U151') && g.owners.includes('U127') && !g.skus.includes(0);
  if (billing || (direct && person)) {
    if (page !== 'Licenses' && location.hash !== '#Active')
      return go('m365', 'Avaa Licenses & services.');
    if (billing && page === 'Licenses') return go('groupAction', 'Määritä ryhmälle lisenssi.');
    return [document.querySelector('nav a[href="#Active"]'), 'Avaa Active users ja etsi Dominique Koch.'];
  }
  const target = direct ? 'Users' : 'Groups';
  if (!document.querySelector('nav a[href="#Groups"]')) return go('entra', 'Palaa Identity administration -näkymään.');
  if (page !== target)
    return [document.querySelector('nav a[href="#' + target + '"]'), 'Avaa ' + target + '.'];
  if (direct) return go('new', 'Luo Dominique Koch.');
  return g
    ? go('local', 'Etsi ' + name + ' ja avaa ryhmän tiedot.')
    : go('groupAction', 'Valitse New group.');
}
