'use strict';
const $ = (id) => document.getElementById(id),
  domain = 'kiertologistiikka.example';
const departments = ['Logistics', 'Customer Service', 'IT', 'Security', 'HR', 'Finance', 'Management'];
const jobs = [
  'Driver',
  'Service Advisor',
  'IT Specialist',
  'Security Analyst',
  'HR Specialist',
  'Accountant',
  'Director',
];
const roles = [
  'User Administrator',
  'License Administrator',
  'Guest Inviter',
  'Privileged Role Administrator',
  'Global Reader',
  'Groups Administrator',
  'Helpdesk Administrator',
  'Authentication Policy Administrator',
  'Conditional Access Administrator',
  'Attribute Definition Reader',
  'Attribute Log Reader',
  'Security Reader',
  'Reports Reader', 'Directory Readers', 'Password Administrator', 'Application Administrator',
];
const products = [
  'Microsoft 365 Business Basic',
  'Microsoft 365 Business Premium',
  'Microsoft Entra ID P2',
  'Power BI Pro',
  'Microsoft 365 Business Standard', 'Microsoft Power Automate Free',
];
const names =
  'Aada Aalto,Aki Alava,Aliisa Haapa,Anni Halla,Arto Honka,Arvi Koski,Eero Laakso,Ella Mäki,Emma Niemi,Emil Lehto,Elina Saari,Elsa Harju,Erkki Aro,Heidi Kivi,Ilkka Pelto,Inka Lähde,Jami Laine,Jenna Kuusi,Jesse Salo,Jonna Ranta,Julius Hovi,Kaisa Tammi,Kari Lehto,Katja Kanto,Lauri Ahola,Leena Suomi,Lotta Koivu,Markus Kallio,Matias Linna,Meri Palo,Miia Korpi,Mikko Vuori,Mira Kivi,Nella Virta,Niina Savu,Olli Hauta,Otso Lehti,Paula Järvi,Petra Malmi,Risto Oja,Roosa Noro,Saara Keto,Sami Rinne,Tuuli Luoto,Ville Metsä,Adam Reed,Daniel Frost,Eva Berg,Julia Lind,Noah Park'.split(
    ',',
  );
const norm = (s) =>
  String(s)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
const admins = [25, 27, 34, 32, 42, 26, 28, 30, 31, 33, 29, 44];
const users = names.map((name, i) => {
  const dep = [17, 25, 30, 34, 37, 41, 45].findIndex((x) => i < x),
    guest = i >= 45;
  return {
    id: 'U' + (101 + i),
    name,
    upn: norm(name).replace(' ', '.') + '@' + (guest ? 'kumppani.example' : domain),
    type: guest ? 'Guest' : 'Member',
    department: departments[dep] || 'External',
    job: guest ? 'Consultant' : i < 5 ? 'Transport Coordinator' : jobs[dep],
    licenses: guest
      ? []
      : [i >= 25 && i < 33 ? 1 : 0, ...(i >= 29 && i < 33 ? [2] : []), ...(i >= 37 && i < 43 ? [3] : [])],
  };
});
const groups = [
  ...departments.map((d) => 'SG-' + d),
  'SG-Drivers',
  'SG-External',
  'SG-MFA Pilot',
  'Dispatch',
  'Fleet planning',
  'Service quality',
  'Safety team',
  'Leadership',
].map((name, i) => ({
  name,
  type: i < 10 ? 'Security' : 'Microsoft 365',
  owner: users[[0, 17, 25, 32, 34, 37, 41, 1, 25, 30, 2, 3, 18, 31, 42][i]],
  members: users.filter((u, j) =>
    i < 7
      ? u.department === departments[i]
      : [
          u.job === 'Driver',
          j >= 45,
          j >= 25 && j < 34,
          j < 5,
          j < 10,
          j >= 17 && j < 26,
          [2, 30, 32, 34].includes(j),
          j >= 41 && j < 45,
        ][i - 7],
  ),
}));
const apps = [
  'SharePoint Online',
  'Microsoft Teams',
  'Exchange Online',
  'Power BI',
  'Dispatch Portal',
  'Fleet Manager',
  'HR Portal',
  'Finance Desk',
  'Partner Hub',
  'Safety Reports',
];
const esc = (v) =>
  String(v)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
let events = [],
  serial = 151;
const initialGrants = (id) =>
  admins.flatMap((n, i) => ('U' + (101 + n) === id ? [{ role: i, kind: 'Active' }] : []));
users.forEach((u) => {
  u.grants = initialGrants(u.id);
  u.invitation = u.type === 'Guest' ? 'Accepted' : '';
});
const holders = admins.map((i) => users[i]),
  devices = users.slice(0, 25);
users.forEach((u) => {
  [u.first, u.last] = u.name.split(' ');
  u.country = 'Finland';
  u.enabled = true;
  u.nickname = u.upn.split('@')[0];
});
const owner = (x) => (users.includes(x) ? x.name : 'Unassigned');
/*GROUP_MODEL*/
const profileFields={company:'Company name',employeeId:'Employee ID',office:'Office location',region:'Country or region'};
function snapshot() {
  refreshDirectory();
  return {
    Users: users.map((u) => ({
      'Display name': u.name,
      'User principal name': u.upn,
      'User type': u.type,
      Department: u.department,
      'Job title': u.job,...extraValues(u),
      'Training ID': u.id,
      'Mail nickname': u.nickname,
      'Usage location': u.country || 'Not set',
      'First name': u.first,
      'Last name': u.last,
      'Account enabled': u.enabled ? 'Yes' : 'No',
      Groups: groups
        .filter((g) => g.members.includes(u))
        .map((g) => g.name)
        .join(', '),
      'Assigned roles': [...u.grants,...viaGroups(u,directory)].map((g) => roles[g.role] + ' (' + g.kind + (g.source?' · '+g.source:'') + ')').join(', ') || 'None',
      'Invitation state': u.invitation || '—',
      Licenses: products.filter((p, i) => effective(u, i)).join(', ') || 'None',
      'Assignment paths':
        products.flatMap((p, i) => paths(u, i).map((a) => p + ' · ' + a)).join(' | ') || 'None',
    })),
    Groups: groups.map((g) => ({
      'Group name': g.name,
      'Group type': g.type,
      Members: g.members.length,
      Owner: g.owners.map((id) => users.find((u) => u.id === id).name).join(', ') || 'Unassigned',
      ID: g.id,
      'Member list': g.members.map((u) => u.name).join(', '),
    })),
    'Roles & admins': roles.map((r, i) => {
      const a = [...users,...directory.rows.filter(g=>g.protected)].filter(u=>u.grants?.some(g=>g.role===i));
      return {
        Role: r,
        'Assigned users and groups': a.map((u) => u.name).join(', ') || 'Unassigned',
        Scope: 'Directory',
        Assignments: a.length,
      };
    }),
    Licenses: products.map((p, i) => {
      const a = users.filter((u) => effective(u, i)),
        n = capacities[i];
      return {
        Product: p,
        Purchased: n,
        Assigned: a.length,
        Available: n - a.length,
        Users: a.map((u) => u.name).join(', '),
      };
    }),
    'Audit logs': events.slice(),
    Devices: devices.map((u, i) => ({
      Name: 'KL-' + (101 + i),
      Platform: i % 3 ? 'Windows' : 'Android',
      Owner: owner(u),
      Compliant: i % 8 ? 'Yes' : 'No',
    })),
    'Enterprise applications': apps.map((a, i) => ({
      Name: a,
      Publisher: i < 4 ? 'Microsoft' : 'KiertoLogistiikka Oy',
      'Training ID': 'APP-' + (101 + i),
    })),
    'Conditional Access':ca.rows.map(p=>({Name:p.name,State:p.state,Target:p.include.map(t=>caTarget(t,{users,directory})).join(', '),Resource:p.resources.join(', '),ID:p.id})),
  };
}
let data = snapshot();
const pages = Object.keys(data),
  link = (p, label = p) =>
    '<a href="#' + encodeURIComponent(p) + '" class="' + (page === p ? 'on' : '') + '">' + label + '</a>';
let page = 'Home',
  rows = [],
  sortKey = '',
  direction = 1,
  offset = 0;
function show(title, html) {
  queueGuide();
  $('panel').scrollTop = 0;
  $('detail').innerHTML = '<h2 id="heading">' + title + '</h2>' + html;
  if(active===24&&!learning&&!['Backup & reset','Restore backup','Restart exercise?'].includes(title)){
    const link=document.createElement('button');link.textContent='Configuration Report';link.id='panelReport';link.onclick=()=>openReport();$('detail').prepend(link);
  }
  dockReport($('panel'));
  if (!$('panel').open) $('panel').showModal();
  else $('paneContent').querySelector('button').focus({ preventScroll: true });
}
$('help').onclick = () =>
  show(
    'Harjoittelu',
    '<div lang="fi"><p>Learning dashboard avaa 25 harjoitusta. LAB + 03 ja Sandbox sisältävät Configuration Report -näkymän. Close säilyttää luonnoksen, Save vahvistaa raportin ja Tarkista tulos arvioi sen. LAB 03–06 sisältävät myös tarkastelutehtäviä. Avaa tarvittavat näkymät ja vastaa tehtäväpaneelissa. Voit muokata asetuksia Sandboxissa. Käytä kiellettyjen sanojen kentässä vain keksittyjä termejä. Sandbox on erillinen vapaata harjoittelua varten. '+(DEMO?'Tiedot pysyvät vain tämän sivun muistissa. Sivun uudelleenlataus aloittaa alusta.':'Luonnokset tallentuvat selaimeen jo ennen vahvistusta. JSON-kopio sisältää myös luonnokset ja lokit selväkielisinä. Palautus korvaa nykyisen historian.')+'</p><p>What If arvioi käytäntöjen soveltumista. Control check on KiertoIAMin lisäharjoitus. Se ei simuloi kirjautumista. Valitse maa erikseen ja käytä esimerkkiosoitteita. Riskitasoja ei lasketa automaattisesti. Kaikki tiedot ovat kuvitteellisia.</p><p>Etsi esimerkiksi Mira Kivi. Avaa nimi ja tarkista hänen ryhmänsä, lisenssinsä ja hallintaroolinsa. Sulje paneeli Esc-näppäimellä.</p><p>Ylähaku etsii kaikista luetteloista. Taulukon oma haku rajaa nykyistä listaa. Sarakeotsikko vaihtaa järjestystä.</p><p>'+(DEMO?'Voit aloittaa alusta valitsemalla Reset demo.':'Backup &amp; reset -valikosta voit viedä tai palauttaa tiedot.')+' Käytä vain kuvitteellisia tietoja.</p></div>',
  );
function sandboxChecks() {
  $('view').insertAdjacentHTML('beforeend',`
    <details class="box context sandboxChecks" lang="fi">
      <summary>Sandbox · Kaksi vapaaehtoista tarkistusta</summary>
      <p>Tee muutokset Sandboxissa ja palaa Home-sivulle tarkistamaan tulos. Muutokset tallentuvat Sandboxiin. Nämä tehtävät eivät vaikuta Learning dashboardin tuloksiin.</p>
      <h3>01 · Attribuuttilokin tarkastus</h3>
      <p>Jonna Ranta tarvitsee lokin lukuoikeuden heti. Myönnä hänelle Attribute Log Reader roolityypillä Active. Perustele myöntö kuvitteellisella työtehtävällä.</p>
      <button id="checkRole">Tarkista rooli</button><p id="roleResult" role="status"></p>
      <h3>02 · Projektin raportointi</h3>
      <p>Luo Microsoft 365 -ryhmä Project23, jonka jäsenyys on Assigned. Lisää ainoaksi omistajaksi Lotta Koivu ja ainoaksi jäseneksi Aada Aalto. Anna ryhmälle vain Power BI Pro. Varmista, että Aada saa tuotteen ryhmästä ilman suoraa määritystä.</p>
      <button id="checkProject">Tarkista ryhmä</button><p id="projectResult" role="status"></p>
    </details>`);
  $('checkRole').onclick=()=>{
    const u=users.find(u=>u.upn.toLowerCase()==='jonna.ranta@'+domain);
    const grant=u?.grants.find(g=>roles[g.role]==='Attribute Log Reader');
    $('roleResult').textContent=!u?.enabled?'Tarkista Jonnan tili.':
      grant?.kind!=='Active'?'Tarkista rooli ja Assignment type.':
      !grant.justification?'Myönnöltä puuttuu tallennettu perustelu (Justification).':
      '✓ Oikea aktiivinen rooli ja perustelu löytyvät. Tarkista vielä perustelun sisältö itse.';
  };
  $('checkProject').onclick=()=>{
    const g=directory.rows.find(g=>norm(g.name)==='project23');
    const u=users.find(u=>u.id==='U101');
    $('projectResult').textContent=!g||g.type!=='Microsoft 365'||g.rule||g.protected?'Tarkista ryhmätyyppi ja jäsenyystapa.':
      g.owners.length!==1||g.owners[0]!=='U127'?'Tarkista omistaja.':
      !u?.enabled||g.members.length!==1||g.members[0]!==u.id?'Tarkista jäsen ja hänen tilinsä.':
      g.skus.length!==1||g.skus[0]!==3?'Tarkista ryhmän tuote.':
      u.licenses.includes(3)?'Aadalla on suora määritys.':
      !directory.paid[3].includes(u.id)?'Tarkista vapaat lisenssit.':
      '✓ Omistaja ja jäsen ovat oikein. Aada saa Power BI Pron Project23-ryhmästä.';
  };
}
function home() {
  $('view').innerHTML =
    '<div class="hero"><small>TENANT OVERVIEW</small><h1>KiertoLogistiikka Oy</h1>' +
    domain +
    ' &nbsp; · &nbsp; Finland</div><div class="cards">' +
    ['Users', 'Groups', 'Devices', 'Enterprise applications']
      .map((p, i) =>
        link(
          p,
          p +
            ' &nbsp; ›<b>' +
            data[p].length +
            '</b><small>' +
            [
              users.filter((u) => u.type === 'Member').length +
                ' members · ' +
                users.filter((u) => u.type === 'Guest').length +
                ' guests',
              groups.filter((g) => g.type === 'Security').length +
                ' security · ' +
                groups.filter((g) => g.type === 'Microsoft 365').length +
                ' Microsoft 365',
              '21 compliant · 4 noncompliant',
              '4 Microsoft · 6 internal',
            ][i] +
            '</small>',
        ),
      )
      .join('') +
    '</div><div class="cols"><div class="box"><h2>License usage</h2>' +
    data.Licenses.map(
      (l) =>
        '<div class="item"><span style="width:49%">' +
        l.Product +
        '</span><div class="track"><div style="width:' +
        (100 * l.Assigned) / l.Purchased +
        '%"></div></div>' +
        l.Assigned +
        ' / ' +
        l.Purchased +
        '</div>',
    ).join('') +
    link('Licenses', 'View licenses in Microsoft 365 →') +
    '</div><div class="box"><h2>Directory activity</h2>' +
    (events
      .slice(0, 3)
      .map(
        (e) =>
          '<div class="item"><div style="overflow-wrap:anywhere;min-width:0"><b>' +
          esc(e.Activity) +
          '</b><br><small>' +
          esc(e.Target) +
          '</small></div><span class="push">' +
          esc(e.Result) +
          '</span></div>',
      )
      .join('') || '<p class="sub">No changes recorded.</p>') +
    link('Audit logs', 'View audit logs →') +
    '</div></div>';
}
function route() {
  learning = false;
  queueGuide();
  $('panel').close();
  $('search').value = '';
  let hash;
  try {
    hash = decodeURIComponent(location.hash.slice(1));
  } catch {}
  page = [...pages,...authPages,...caPages].includes(hash) ? hash : 'Home';
  if (hash === 'Learning') return dashboard();
  let ms = page === 'Licenses';
  if (hash === 'Active') {
    page = 'Users';
    ms = true;
  }
  $('entra').className = ms ? '' : 'on';
  $('m365').className = ms ? 'on' : '';
  $('nav').innerHTML = ms
    ? '<strong>Users</strong>' +
      (page === 'Users' ? '<a class="on" href="#Active">Active users</a>' : link('Active', 'Active users')) +
      '<strong>Billing</strong>' +
      link('Licenses')
    : link('Home') +
      '<strong>Entra ID</strong>' +
      pages
        .filter((p) => p !== 'Licenses')
        .map((p) => ['Users','Groups'].includes(p)
          ? '<details open><summary>'+p+'</summary>'+link(p,p==='Users'?'All users':'All groups')+'</details>'
          : link(p))
        .join('');
  if (!ms) $('nav').insertAdjacentHTML('beforeend',authMain.map(k=>link(k)).join('')); if(caPages.includes(page))return caView(); if(authPages.includes(page)) return authView();
  if (page === 'Home') {
    home();
    if (!run()) {
      const count = new Set(
        logs()
          .filter(finished)
          .map((r) => r.index),
      ).size;
      document
        .querySelector('.hero')
        .insertAdjacentHTML(
          'beforeend',
          '<div class="row"><button id="learnLink">Learning dashboard →</button><span>Harjoitukset &nbsp; · &nbsp; ' +
            count +
            ' / 25</span></div>',
        );
      $('learnLink').onclick = dashboard;
      sandboxChecks();
    }
    return;
  }
  const filter = ms
    ? null
    : {
        'Audit logs': 'Result',
        Users: 'User type',
        Groups: 'Group type',
        Devices: 'Platform',
        'Conditional Access': 'State',
      }[page];
  $('view').innerHTML =
    '<div class="sub">' +
    link('Home') +
    ' &nbsp; / &nbsp; ' +
    (ms ? (page === 'Users' ? 'Microsoft 365' : 'Billing') : 'Entra ID') +
    ' &nbsp; / &nbsp; ' +
    page +
    '</div><h1>' +
    (page === 'Users' ? (ms ? 'Active users' : 'All users') : page === 'Groups' ? 'All groups' : page) +
    '</h1><div class="box"><div class="row"><input type="search" id="local" placeholder="Search this list" aria-label="Search this list">' +
    (filter
      ? '<select id="filter" aria-label="' +
        filter +
        '"><option value="">All · ' +
        filter +
        '</option>' +
        [...new Set(data[page].map((r) => r[filter]))]
          .map((x) => '<option>' + esc(x) + '</option>')
          .join('') +
        '</select>'
      : '') +
    '<button id="clear">Clear filters</button></div><div id="grid"></div></div>';
  if (page === 'Groups' || page === 'Licenses') groupTools();
  if (page === 'Users' && !ms) {
    $('grid').parentElement.insertAdjacentHTML(
      'afterbegin',
      '<section class="row" id="toolbar"><button class="primary" id="new" aria-expanded="false">+ New user ▾</button><button id="operations">Bulk operations ▾</button><div id="menu" hidden><button id="create">Create new user</button><button id="invite">Invite external user</button></div><div id="more" style="left:115px" hidden><button id="bulk">Bulk create</button></div></section><div id="notice" role="status"></div>',
    );
    $('toolbar').insertAdjacentHTML('beforeend','<button id="perUser">Per-user MFA</button>');
    $('perUser').onclick=()=>location.hash='Per-user MFA';
    $('new').onclick = () => {
      $('more').hidden = true;
      $('menu').hidden = !$('menu').hidden;
      $('new').setAttribute('aria-expanded', !$('menu').hidden);
    };
    $('operations').onclick = () => {
      $('menu').hidden = true;
      $('more').hidden = !$('more').hidden;
    };
    $('create').onclick = () => {
      $('new').click();
      editor(null);
    };
    $('invite').onclick = () => {
      $('new').click();
      invite();
    };
    $('bulk').onclick = () => {
      $('more').hidden = true;
      bulk();
    };
  }
  sortKey = '';
  function update() {
    offset = 0;
    rows = data[page].filter(
      (r) =>
        (hash !== 'Active' || r['User type'] === 'Member') &&
        (!filter || !$('filter').value || r[filter] === $('filter').value) &&
        Object.values(r)
          .slice(0, Object.hasOwn(r, 'Actor') ? 5 : 4)
          .some((v) => norm(v).includes(norm($('local').value.trim()))),
    );
    draw();
  }
  $('local').oninput = update;
  if (filter) $('filter').onchange = update;
  $('clear').onclick = () => {
    $('local').value = '';
    if (filter) $('filter').value = '';
    update();
  };
  update();
}
function draw() {
  const cols =
    page === 'Audit logs'
      ? ['Time', 'Activity', 'Target', 'Result']
      : Object.keys(
          data[page][0] || { 'Display name': 0, 'User principal name': 0, 'User type': 0, Department: 0 },
        ).slice(0, 4);
  if (sortKey)
    rows.sort(
      (a, b) => direction * String(a[sortKey]).localeCompare(String(b[sortKey]), 'fi', { numeric: true }),
    );
  $('grid').innerHTML =
    '<div class="scroll"><table class="' +
    (page === 'Audit logs' ? 'audit' : '') +
    '"><thead><tr>' +
    cols
      .map(
        (k, i) =>
          '<th><button data-sort="' +
          i +
          '">' +
          k +
          (sortKey === k ? (direction === 1 ? ' ↑' : ' ↓') : ' ↕') +
          '</button></th>',
      )
      .join('') +
    '</tr></thead><tbody>' +
    rows
      .slice(offset, offset + 10)
      .map(
        (r, i) =>
          '<tr>' +
          cols
            .map(
              (k, j) =>
                '<td>' +
                (j
                  ? esc(r[k])
                  : '<button class="link" data-row="' +
                    (offset + i) +
                    '">' +
                    (page === 'Users'
                      ? '<span class="avatar">' +
                        esc(
                          r[k]
                            .split(/\s+/)
                            .slice(0, 2)
                            .map((s) => s[0])
                            .join(''),
                        ) +
                        '</span>'
                      : '') +
                    esc(r[k]) +
                    '</button>') +
                '</td>',
            )
            .join('') +
          '</tr>',
      )
      .join('') +
    '</tbody></table></div><div class="foot"><span aria-live="polite">' +
    (rows.length
      ? offset + 1 + '–' + Math.min(rows.length, offset + 10) + ' of ' + rows.length
      : 'No results') +
    '</span><button class="push" id="prev" ' +
    (!offset ? 'disabled' : '') +
    '>Previous</button><button id="next" ' +
    (offset + 10 >= rows.length ? 'disabled' : '') +
    '>Next</button></div>';
  $('prev').onclick = () => {
    offset -= 10;
    draw();
  };
  $('next').onclick = () => {
    offset += 10;
    draw();
  };
  $('grid').onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const { sort, row } = b.dataset;
    if (sort !== undefined) {
      direction = sortKey === cols[sort] ? -direction : 1;
      sortKey = cols[sort];
      offset = 0;
      draw();
    }
    if (row !== undefined) record(page, rows[row]);
  };
}
function record(p, r) { if(p===CA){history.replaceState(null,'','#Policies');route();return caEditor(r.ID)}
  if (p === 'Roles & admins') return assignments(null, roles.indexOf(r.Role));
  if (p === 'Groups') return groupPage(directory.rows.find((g) => g.id === r.ID));
  if (p === 'Licenses') {
    const i = products.indexOf(r.Product);
    show(
      r.Product,
      '<p>' +
        r.Available +
        ' available of ' +
        r.Purchased +
        '</p><div class="row"><button id="assign" class="primary">+ Assign licenses</button><button id="unassign">Unassign licenses</button></div><div class="row tabs"><button class="selected">Users</button><button id="productGroups">Groups</button></div>' +
        users
          .filter((u) => effective(u, i))
          .map((u) => '<div class="item">' + esc(u.upn + ' · ' + paths(u, i).join(' / ')) + '</div>')
          .join(''),
    );
    $('productGroups').onclick = () => productGroups(i);
    $('assign').onclick = () => licenseProduct(i, true);
    $('unassign').onclick = () => licenseProduct(i, false);
    return;
  }
  const u = p === 'Users' && users.find((x) => x.id === r['Training ID']);
  show(
    p,
    (u
      ? '<div class="row"><button id="edit">Edit properties</button><button class="danger" id="remove">Delete user</button></div>'
      : '') +
      '<dl>' +
      Object.entries(r)
        .map(([k, v]) => '<dt>' + k + '</dt><dd>' + esc(v) + '</dd>')
        .join('') +
      '</dl>',
  );
  if (!u) return;
  if (location.hash === '#Active') {
    $('detail').querySelector('.row').innerHTML = '<button id="lic">Licenses and Apps</button>';
    $('lic').onclick = () => licenseUser(u);
    return;
  }
  $('edit').after(
    Object.assign(document.createElement('button'), {
      id: 'assigned',
      textContent: 'Assigned roles',
      onclick: () => assignments(u),
    }),
  );
  $('assigned').after(
    Object.assign(document.createElement('button'), {
      id: 'userGroups',
      textContent: 'Groups',
      onclick: () => userGroups(u),
    }),
  );
  $('edit').onclick = () => editor(u);
  $('remove').onclick = () => {
    if (!allowed('Delete user', u.upn, [0])) return;
    show(
      'Delete user?',
      '<p><b>' +
        esc(u.name) +
        '</b><br>' +
        esc(u.upn) +
        '</p><p>This removes the account, group memberships and role assignments and releases ' +
        products.filter((p, i) => effective(u, i)).length +
        ' license(s). Devices and groups stay in the directory.</p><div class="row"><button class="danger" id="confirm">Delete</button><button id="cancel">Cancel</button></div>',
    );
    $('cancel').onclick = () => record(p, r);
    $('confirm').onclick = () => {
      if (!allowed('Delete user', u.upn, [0])) return;
      delete auth.mfa[u.id]; users.splice(users.indexOf(u), 1);

      commit('Deleted', u);
    };
  };
}
function commit(action, u) {
  log(action + ' user', u.upn);
  if (run()) run().imported = run().imported.filter((id) => users.some((x) => x.id === id));
  refreshDirectory();
  gradeChange();
  actors();
  data = snapshot();
  save();
  history.replaceState(null, '', '#Users');
  route();
  $('notice').textContent = action + ' user · ' + u.upn;
  if (action !== 'Deleted') {
    $('local').value = u.upn;
    $('local').oninput();
  }
}

const extraInputs=()=>Object.entries(profileFields).map(([k,label])=>'<label>'+label+'<input autocomplete="off" id="'+k+'" maxlength="'+(k==='employeeId'?16:100)+'"></label>').join('');
const readExtras=()=>Object.fromEntries(Object.keys(profileFields).map(k=>[k,$(k).value.trim()]));
function extraValues(u){return Object.fromEntries(Object.entries(profileFields).map(([k,label])=>[label,u[k]||'']))}
function editor(u) {
  if (!allowed(u ? 'Edit user' : 'Create user', u?.upn || 'Directory', [0])) return;
  if (!u && users.length >= 2000)
    return show(
      'Training limit',
      'Maximum 2,000 users per directory. Delete a user or reset the environment.',
    );
  const editing = !!u,
    suffix = editing ? u.upn.split('@')[1] : domain;
  const field = (id, label, limit) =>
    '<label>' + label + '<input autocomplete="off" id="' + id + '" maxlength="' + limit + '"></label>';
  show(
    editing ? 'Edit properties' : 'Create new user',
    '<div class="row tabs"><button id="basic">Basics</button><button id="props">Properties</button>' +
      (editing ? '' : '<button id="assignTab">Assignments</button>') +
      '<button id="review">Review + ' +
      (editing ? 'save' : 'create') +
      '</button></div>' +
      '<div id="basics">' +
      field('alias', 'User principal name *', 64) +
      '<small>@' +
      suffix +
      '</small>' +
      (editing
        ? field('nickname','Mail nickname *',64)
        : '<label><input id="derive" type="checkbox" checked> Derive from user principal name</label><label>Mail nickname<input id="nickname" maxlength="64" disabled></label>') +
      field('display', 'Display name *', 100) +
      '<label><input id="enabled" type="checkbox"> Account enabled</label>' +
      (editing ? '' : '<p class="sub">Password · Simulated, no credentials required</p>') +
      '</div>' +
      '<div id="properties">' +
      field('first', 'First name', 64) +
      field('last', 'Last name', 64) +
      '<label>User type<select id="type" ' +
      (editing ? 'disabled' : '') +
      '><option>Member</option><option>Guest</option></select></label>' +
      field('job', 'Job title', 100) +
      '<label>Department<input maxlength="100" id="dep" list="depList"></label><datalist id="depList">' +
      ['', ...departments, 'External']
        .map((x) => '<option value="' + x + '">' + (x || 'Not set') + '</option>')
        .join('') +
      '</datalist>' + extraInputs() +
      '<label>Usage location<select id="country">' +
      countries.map((x) => '<option value="' + x + '">' + (x || 'Not set') + '</option>').join('') +
      '</select></label></div>' +
      '<div id="assignments"><h3>Roles</h3><button id="newRole">+ Add role</button><label id="chooseRole" hidden>Select role<select id="initialRole"><option value="">None</option>' +
      roles.map((r, i) => '<option value="' + i + '">' + r + '</option>').join('') +
      '</select></label><p class="sub">Directory scope · Active assignment</p></div>' +
      '<dl id="summary"></dl><div role="alert" id="error"></div><div class="row actions"><button class="primary" id="go"></button><button id="nextTab">Next: Properties</button><button id="nextAssign">Next: Assignments</button><button id="cancel">Cancel</button></div>',
  );
  $('alias').value = u?.upn.split('@')[0] || '';
  $('alias').disabled = u?.type === 'Guest';
  $('type').value = u?.type || 'Member';
  if (!editing) {
    const sync = () => {
      $('nickname').disabled = $('derive').checked;
      if ($('derive').checked) $('nickname').value = $('alias').value;
    };
    $('alias').addEventListener('input', sync);
    $('derive').onchange = sync;
    $('assignTab').onclick = $('nextAssign').onclick = () => tab(3);
    $('newRole').onclick = () => {
      if (!rights().includes(3))
        return err('Insufficient privileges to assign a role. You can create the user without a role.');
      $('chooseRole').hidden = false;
      $('initialRole').focus();
    };
  }
  if(editing){$('nickname').value=u.nickname;for(const k of Object.keys(profileFields))$(k).value=u[k]||''}
  $('display').value = u?.name || '';
  $('enabled').checked = u?.enabled ?? true;
  for (const [key, value] of Object.entries({
    first: u?.first,
    last: u?.last,
    job: u?.job,
    dep: u?.department,
    country: u?.country,
  }))
    $(key).value = value || '';
  $('detail')
    .querySelectorAll('input,select')
    .forEach(
      (el) =>
        (el.oninput = () => {
          $('error').textContent = '';
        }),
    );
  let step = 0;
  function tab(i) {
    step = i;
    $('error').textContent = '';
    ['basics', 'properties', 'summary', 'assignments'].forEach((id, k) => ($(id).hidden = k !== i));
    ['basic', 'props', 'review'].forEach((id, k) => $(id).classList.toggle('selected', k === i));
    $('go').textContent = i === 2 ? (editing ? 'Save' : 'Create') : $('review').textContent;
    if (!editing) $('assignTab').classList.toggle('selected', i === 3);
    $('nextAssign').hidden = editing || i !== 1;
    $('nextTab').hidden = i !== 0;
    $('panel').scrollTop = 0;
  }
  const val = (id) => $(id).value.trim();
  function check() {
    const alias = val('alias'),
      upn = alias.toLowerCase() + '@' + suffix;
    function fail(id, msg) {
      tab(id === 'country' ? 1 : 0);
      $('error').textContent = msg;
      $(id).focus();
      return null;
    }
    if (!alias || alias !== $('alias').value || !/^[a-z0-9_-]+(?:\.[a-z0-9_-]+)*$/i.test(alias))
      return fail(
        'alias',
        'Enter a username without the domain. Use letters A–Z, digits, hyphens, underscores and single dots between parts.',
      );
    if (
      users.some((x) => x !== u && x.upn.toLowerCase() === upn) ||
      (u?.upn !== upn && directory.rows.some((g) => g.email === upn))
    )
      return fail('alias', 'This user principal name is already in use.');
    if (!editing && $('derive').checked) $('nickname').value = alias;
    if (!/^[a-z0-9._-]+$/i.test(val('nickname')))
      return fail('nickname', 'Enter a mail nickname using letters, numbers, dots, underscores or hyphens.');
    if (!val('display')) return fail('display', 'Display name is required.');
    if (u?.licenses.length && !val('country'))
      return fail('country', 'A licensed user needs a usage location in this exercise.');
    return {
      upn,
      type: val('type'),
      nickname: val('nickname'),...readExtras(),
      name: val('display'),
      first: val('first'),
      last: val('last'),
      job: val('job'),
      department: val('dep'),
      country: val('country'),
      enabled: $('enabled').checked,
    };
  }
  function review() {
    const a = check();
    if (!a) return;
    $('summary').innerHTML = Object.entries({
      'User principal name': a.upn,
      'Display name': a.name,
      'Account enabled': a.enabled ? 'Yes' : 'No',
      'Mail nickname': a.nickname,
      'User type': a.type,
      ...(!editing && val('initialRole') ? { Role: roles[val('initialRole')] + ' (Active)' } : {}),
      'First name': a.first,
      'Last name': a.last,
      'Job title': a.job,
      Department: a.department,...extraValues(a),
      'Usage location': a.country,
    })
      .map(([k, v]) => '<dt>' + k + '</dt><dd>' + esc(v || 'Not set') + '</dd>')
      .join('');
    tab(2);
  }
  $('basic').onclick = () => tab(0);
  $('props').onclick = $('nextTab').onclick = () => tab(1);
  $('review').onclick = review;
  $('cancel').onclick = () => $('panel').close();
  $('go').onclick = () => {
    if (step !== 2) return review();
    const a = check();
    if (!a) return;
    if (!allowed(editing ? 'Edit user' : 'Create user', u?.upn || 'Directory', [0])) return;
    if (editing) Object.assign(u, a);
    else {
      const grant = val('initialRole');
      if (grant && !allowed('Assign role', a.upn, [3])) return;
      u = {
        ...a,
        id: 'U' + serial++,
        licenses: [],
        grants: grant ? [{ role: +grant, kind: 'Active' }] : [],
        invitation: '',
      };
      users.push(u);
      if (grant) log('Assign role', a.upn + ' · ' + roles[grant] + ' · Active');
    }
    commit(editing ? 'Updated' : 'Created', u);
  };
  tab(0);
}
$('search').oninput = () => {
  if (learning) {
    const q = $('search').value;
    history.replaceState(null, '', '#Home');
    route();
    $('search').value = q;
  }
  const q = norm($('search').value.trim());
  if (!q) return route();
  const matches = pages.filter(p=>p!==CA||canSeeCA()).flatMap((p) =>
    data[p]
      .filter((r) =>
        Object.values(r)
          .slice(0, Object.hasOwn(r, 'Actor') ? 5 : 4)
          .some((v) => norm(v).includes(q)),
      )
      .map((r) => [p, r]),
  );
  $('view').innerHTML =
    '<h1>Search results</h1><div class="box">' +
    [...pages,...authPages, caTest, 'Home']
      .filter((p) =>
        norm(
          p +
            ' ' +
            ({
              Users: 'identity all users new user create invite external bulk create',
              Licenses: 'billing microsoft 365 assign licenses',
              'Conditional Access': 'protection',
              'Audit logs': 'monitoring health activity',
            }[p] || ''),
        ).includes(q),
      )
      .map((p) => '<div class="item">' + link(p, 'Open ' + p + ' →') + '</div>')
      .join('') +
    '<h2>' +
    matches.length +
    ' records</h2>' +
    matches
      .map(
        ([p, r], i) =>
          '<div class="item"><button class="link" data-result="' +
          i +
          '">' +
          esc(Object.values(r)[0]) +
          '</button><small>' +
          p +
          '</small></div>',
      )
      .join('') +
    '</div>';
  document
    .querySelectorAll('[data-result]')
    .forEach((b) => (b.onclick = () => record(...matches[b.dataset.result])));
};
document.addEventListener('click', (e) => {
  const a = e.target.closest('a');
  if (a && a.hash === location.hash) route();
  if ($('menu') && !e.target.closest('#toolbar')) {
    $('menu').hidden = $('more').hidden = true;
    $('new').setAttribute('aria-expanded', 'false');
  }
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && $('menu')) {
    $('menu').hidden = $('more').hidden = true;
    $('new').setAttribute('aria-expanded', 'false');
  }
});
// Fixed relationships belong to the seed. Reconnect them by immutable user ID.
const storageKey = 'KiertoIAM:directory:v9',
  seed = structuredClone(users);

const countries = [
  '',
  'Finland',
  'Sweden',
  'Estonia',
  'Norway',
  'Denmark',
  'Germany',
  'United Kingdom',
  'United States',
];
const pack = () => ({
  reportDoc,
  format: 'KiertoIAM',
  version: 3,
  app: '1.0',
  seed: 1,
  serial,
  users,
  events,
  auth, ca,
  directory,
});
let lastRaw,
  locked = false,
  dirty = false;
function decode(raw, nested = false, modern = false, latest=false,hasCA=false,v9=false) {
  const state = JSON.parse(raw),
    ids = new Set(),
    logins = new Set();
  const require = (ok) => {
    if (!ok) throw Error('Invalid backup');
  };
  const sameKeys = (a, b) =>
    a && Object.keys(b).every((k) => Object.hasOwn(a, k)) && Object.keys(a).length === Object.keys(b).length;
  const legacy = state?.version === 1 && state.app === '1.0-alpha3';
  if (legacy) {
    require(!('events' in state));
    state.events = [];
  }
  if(!v9){
    require(!Object.hasOwn(state,'reportDoc'));
    state.reportDoc=emptyReport();
    if(modern){require(state.directory.paid.length===4);state.directory.paid.push([],[])}
  }
  validateReport(state.reportDoc,require);
  if(!hasCA){require(!Object.hasOwn(state,'ca'));state.ca=newCA()}
  if(!latest){require(!Object.hasOwn(state,'auth'));state.auth=freshAuth(state.users,state.directory)}
  if (!modern) {
    require(!Object.hasOwn(state, 'directory'));
    state.directory = freshGroups(state.users);
  }
  require(
    sameKeys(state, pack()) &&
      state.format === 'KiertoIAM' &&
      state.seed === 1 &&
      (nested
        ? state.version === 3 && state.app === '1.0'
        : legacy || (state.version === 2 && state.app === '1.0-beta')),
  );
  require(Array.isArray(state.events) && state.events.length <= 200);
  for (const e of state.events)
    require(
      ['Success', 'Denied'].includes(e?.Result) &&
        sameKeys(e, { Time: 0, Activity: 0, Target: 0, Result: 0, Actor: 0 }) &&
        Object.values(e).every((s) => typeof s === 'string' && s.length < 600),
    );
  require(
    Number.isSafeInteger(state.serial) &&
      state.serial >= 151 &&
      state.serial < 1e12 &&
      Array.isArray(state.users) &&
      state.users.length <= 2000,
  );
  for (const u of state.users) {
    if (!nested) {
      require(!('nickname' in u));
      u.nickname = u.upn.split('@')[0];
    }
    require(typeof u.nickname === 'string' && u.nickname.length <= 64 && /^[a-z0-9._-]+$/i.test(u.nickname));
    if (legacy) {
      require(!('grants' in u) && !('invitation' in u));
      u.grants = initialGrants(u.id);
      u.invitation = u.type === 'Guest' ? 'Accepted' : '';
    }
    const base={...u};
    for(const k of Object.keys(profileFields))if(Object.hasOwn(u,k)){
      require(typeof u[k]==='string'&&u[k].length<=(k==='employeeId'?16:100)&&u[k]===u[k].trim()&&!/[\r\n]/.test(u[k]));
      delete base[k];
    }
    require(sameKeys(base, seed[0]) && typeof u.id === 'string' && /^U[1-9]\d+$/.test(u.id));
    const n = Number(u.id.slice(1)),
      original = seed[n - 101];
    require(n >= 101 && n < state.serial && !ids.has(n) && typeof u.enabled === 'boolean');
    ids.add(n);
    if (legacy)
      require(
        u.type === (original?.type || 'Member') &&
          JSON.stringify(u.licenses) === JSON.stringify(original?.licenses || []),
      );
    require(original ? u.type === original.type : ['Guest', 'Member'].includes(u.type));
    const internal = u.upn?.endsWith('@' + domain);
    require(
      u.invitation ===
        (u.type === 'Guest' && !internal ? (original ? 'Accepted' : 'Pending acceptance') : ''),
    );
    require(
      Array.isArray(u.licenses) &&
        u.licenses.every((i) => Number.isInteger(i) && i >= 0 && i < products.length) &&
        new Set(u.licenses).size === u.licenses.length,
    );
    require(
      Array.isArray(u.grants) &&
        u.grants.every(
          (g) =>
            (sameKeys(g, { role: 0, kind: '' }) ||
             (sameKeys(g,{role:0,kind:'',justification:''}) && g.kind==='Active' &&
              typeof g.justification==='string' && g.justification.length<=300 && g.justification.trim().length>0)) &&
            Number.isInteger(g.role) &&
            g.role >= 0 &&
            g.role < roles.length &&
            ['Active', 'Eligible'].includes(g.kind),
        ) &&
        new Set(u.grants.map((g) => g.role)).size === u.grants.length,
    );
    require(
      countries.includes(u.country) &&
        (!u.licenses.length || u.country) &&
        typeof u.department==='string' && u.department.length<=100 && u.department.trim()===u.department && !/[\r\n]/.test(u.department),
    );
    for (const key of ['name', 'job', 'first', 'last', 'upn'])
      require(
        typeof u[key] === 'string' &&
          u[key].length <= (['first', 'last'].includes(key) ? 64 : 100) &&
          u[key] === u[key].trim() &&
          !/[\r\n]/.test(u[key]),
      );
    const [alias, host] = u.upn.split('@');
    require(
      u.name &&
        alias.length <= 64 &&
        /^[a-z0-9_-]+(?:\.[a-z0-9_-]+)*$/i.test(alias) &&
        u.upn === alias + '@' + host &&
        (u.type === 'Guest'
          ? original
            ? u.upn === original.upn
            : (nested && internal) || guestEmail(u.upn)
          : host === domain),
    );
    require(!logins.has(u.upn.toLowerCase()));
    logins.add(u.upn.toLowerCase());
  }
  capacities.forEach((n, i) => require(state.users.filter((u) => u.licenses.includes(i)).length <= n));
  validateCA(state.ca,require);checkAuth(state,require);
  validateDirectory(state.directory, state.users, require);
  return state;
}
function applyState(state) {
  reportDoc=state.reportDoc;
  ca=state.ca;auth=state.auth;events = state.events || [];
  serial = state.serial;
  users.splice(0, users.length, ...state.users);
  const byId = new Map(users.map((u) => [u.id, u])),
    ref = (id) => byId.get(id) || { id };
  directory = state.directory;
  holders.forEach((u, i) => (holders[i] = ref(u.id)));
  devices.forEach((u, i) => (devices[i] = ref(u.id)));
  actors();
  data = snapshot();
}
function status(text, warning = '') {
  $('storage').textContent = text;
  $('warning').textContent = warning;
  $('warning').hidden = !warning;
}
// Simulator session and bounded audit trail
const profiles = ['Lab administrator', ...roles.slice(0, 6),roles[7],roles[8],roles[11],...roles.slice(12)];
const who = () => $('actor').value;
function rights() {
  const u = users.find((x) => x.id === who());
  return u
    ? u.enabled
      ? [...u.grants,...viaGroups(u,directory)].filter((g) => g.kind === 'Active').map((g) => g.role)
      : []
    : who() === 'Lab administrator'
      ? [0, 1, 2, 3, 5,7,8]
      : [roles.indexOf(who())];
}
function actors() {
  const current = who();
  $('actor').innerHTML =
    profiles.map((x) => '<option>' + esc(x) + '</option>').join('') +
    '<optgroup label="Simulate as member">' +
    users
      .filter((x) => x.type === 'Member')
      .map((u) => '<option value="' + u.id + '">' + esc(u.name) + ' · ' + u.id + '</option>')
      .join('') +
    '</optgroup>';
  if (current) $('actor').value = current;
  if (!who()) $('actor').value = 'Global Reader';
}
function log(action, target, result = 'Success') {
  events.unshift({
    Time: new Date().toISOString(),
    Activity: action,
    Target: target,
    Result: result,
    Actor: who(),
  });
  events.length = Math.min(200, events.length);
}
function allowed(action, target, required) {
  if (active!==24 && !(active>=10 && lesson()?.questions) && required.some((r) => rights().includes(r))) return true;
  log(action, target, 'Denied');
  data = snapshot();
  save();
  show(
    'Access denied',
    '<p role="alert">Insufficient privileges to complete the operation.</p><p>' +
      esc(action) +
      ' · ' +
      esc(target) +
      '</p>',
  );
  return false;
}
function done(action, target) {
  // A directory change can alter the simulated identity's targeting.
  if(active===23 && !run().passed)ca.test=null;
  log(action, target);
  refreshDirectory();
  gradeChange();
  data = snapshot();
  actors();
  save();
  route();
  $('view').insertAdjacentHTML(
    'afterbegin',
    '<div class="guide" role="status">' + esc(action) + ' · ' + esc(target) + '</div>',
  );
}
function err(s) {
  $('error').textContent = s;
}
const endForm =
  '<div role="alert" id="error"></div><div class="row actions"><button class="primary" id="submit"></button><button id="back">Cancel</button></div>';
function form(title, body, label, submit) {
  show(title, body + endForm);
  $('submit').textContent = label;
  $('submit').onclick = submit;
  $('back').onclick = () => $('panel').close();
}
const newUser = (name, upn) => ({
  name,
  upn,
  nickname: upn.split('@')[0],
  type: 'Member',
  first: '',
  last: '',
  department: '',
  job: '',
  country: '',
  enabled: true,
  licenses: [],
  grants: [],
  invitation: '',
});
const unique = (upn) =>
  !directory.rows.some((g) => g.email === upn.toLowerCase()) &&
  !users.some((u) => u.upn.toLowerCase() === upn.toLowerCase());
function guestEmail(s) {
  const [a, d] = s.split('@');
  return (
    s.length <= 100 &&
    a.length <= 64 &&
    /^[a-z0-9_-]+(?:\.[a-z0-9_-]+)*@[a-z0-9-]+(?:\.[a-z0-9-]+)*\.example$/.test(s) &&
    d !== domain
  );
}
function invite() {
  if (!allowed('Invite external user', 'Directory', [0, 2])) return;
  form(
    'Invite external user',
    '<section id="fields"><label>Email *<input id="email" maxlength="100" type="email" autocomplete="off"></label><label>Display name *<input id="guestName" maxlength="100"></label><p>User type · Guest</p><details><summary>Properties</summary><label>First name<input id="first" maxlength="64"></label><label>Last name<input id="last" maxlength="64"></label><label>Job title<input id="job" maxlength="100"></label><label>Department<input id="dep" maxlength="100" value="External"></label>'+extraInputs()+'<label>Usage location<select id="country">'+countries.map(c=>'<option value="'+c+'">'+(c||'Not set')+'</option>').join('')+'</select></label></details><label><input id="send" type="checkbox" checked> Send invite message</label><label>Message<textarea id="message" maxlength="500"></textarea></label></section><div id="check"></div>',
    'Review + invite',
    () => {
      const upn = $('email').value.trim().toLowerCase(),
        name = $('guestName').value.trim();
      const props={...readExtras(),first:$('first').value.trim(),last:$('last').value.trim(),job:$('job').value.trim(),department:$('dep').value.trim(),country:$('country').value};
      if (!guestEmail(upn)) return err('Enter an external training address ending in .example.');
      if (!unique(upn)) return err('This email is already in use.');
      if (!name) return err('Display name is required.');
      if (users.length >= 2000) return err('Directory limit reached.');
      if (!$('fields').hidden) {
        $('fields').hidden = true;
        $('check').innerHTML =
          '<h3>' +
          esc(name) +
          '</h3>' +
          esc(upn) +
          '<p>User type · Guest</p>'+Object.entries({'First name':props.first,'Last name':props.last,'Job title':props.job,Department:props.department,'Usage location':props.country,...extraValues(props)}).filter(([,v])=>v).map(([k,v])=>'<p>'+k+' · '+esc(v)+'</p>').join('')+'<p>' +
          ($('send').checked ? esc($('message').value) : 'No message') +
          '</p><button id="modify">Edit</button>';
        err('');
        $('submit').textContent = 'Invite';
        $('modify').onclick = () => {
          $('fields').hidden = false;
          $('check').textContent = '';
          $('submit').textContent = 'Review + invite';
        };
        return;
      }
      if (!allowed('Invite external user', upn, [0, 2])) return;
      users.push({
        ...newUser(name, upn),
        type: 'Guest',
        id: 'U' + serial++,
        ...props,
        invitation: 'Pending acceptance',
      });
      commit('Invited', users.at(-1));
    },
  );
  $('send').onchange = () => ($('message').disabled = !$('send').checked);
}
function picker(list) {
  return (
    '<label>Select user<input type="search" id="findUser"></label><select size="5" aria-label="User" id="pick">' +
    list.map((x) => '<option value="' + x.id + '">' + esc(x.name + ' · ' + x.upn) + '</option>').join('') +
    '</select>'
  );
}
function wirePick() {
  const sel = $('pick');
  sel.selectedIndex = -1;
  $('findUser').oninput = () => {
    sel.selectedIndex = -1;
    for (const opt of sel.options) opt.hidden = !norm(opt.text).includes(norm($('findUser').value));
  };
}
const picked = () => users.find((x) => x.id === $('pick').value);
function changeLicenses(u, next) {
  if (!allowed('Change licenses', u.upn, [0, 1])) return;
  const add = next.filter((i) => !u.licenses.includes(i)),
    drop = u.licenses.filter((i) => !next.includes(i));
  if (!add.length && !drop.length) return err('No changes selected.');
  if (add.length && !u.country) return err('Set a usage location for this user before assigning a license.');
  if (add.some((i) => !effective(u, i) && data.Licenses[i].Available < 1))
    return err('Not enough licenses available.');
  u.licenses = next.sort((a, b) => a - b);
  done(
    'Change licenses',
    u.upn +
      ' · ' +
      [...add.map((i) => '+ ' + products[i]), ...drop.map((i) => '− ' + products[i])].join(', '),
  );
}
function licenseUser(u) {
  form(
    'Licenses and Apps',
    pathTable(u) +
      '<h3>Direct assignments</h3><p>' +
      esc(u.upn) +
      '</p>' +
      products
        .map(
          (p, i) =>
            '<label><input type="checkbox" name="sku" value="' +
            i +
            '" ' +
            (u.licenses.includes(i) ? 'checked' : '') +
            '> ' +
            p +
            ' · ' +
            data.Licenses[i].Available +
            ' available</label>',
        )
        .join(''),
    'Save changes',
    () =>
      changeLicenses(
        u,
        [...document.querySelectorAll('[name=sku]:checked')].map((e) => Number(e.value)),
      ),
  );
}
function licenseProduct(i, add) {
  const label = add ? 'Assign licenses' : 'Unassign licenses';
  form(
    label,
    '<h3>' + products[i] + '</h3>' + picker(users.filter((u) => u.licenses.includes(i) !== add)),
    add ? 'Assign' : 'Unassign',
    () => {
      const u = picked();
      if (!u) return err('Select a user.');
      changeLicenses(u, add ? [...u.licenses, i] : u.licenses.filter((x) => x !== i));
    },
  );
  wirePick();
}
function viaGroups(u,d){
  return d.rows.filter(g=>g.protected&&g.members.includes(u.id)).flatMap(g=>(g.grants||[]).map(r=>({...r,source:g.name})));
}
function roleGroup(g){
  return {upn:g.name+' · G'+g.id,group:g,get grants(){return g.grants||[]},set grants(v){g.grants=v}};
}
function assignments(user, index) {
  const entries = (user?[user]:[...users,...directory.rows.filter(g=>g.protected).map(roleGroup)]).flatMap((u) =>
    u.grants.filter((g) => (user ? u === user : g.role === index)).map((g) => ({ u, g })),
  );
  show(
    user ? 'Assigned roles' : roles[index],
    '<p>' +
      esc(user?.upn || 'Directory') +
      (user&&!user.group?viaGroups(user,directory).map(r=>'<br>'+esc(roles[r.role]+' · '+r.kind+' · Inherited · '+r.source)).join(''):'') +
      '</p><button class="primary" id="addRole">+ Add assignment</button>' +
      (entries
        .map(
          ({ u, g }, i) =>
            '<div class="item"><div>' +
            esc(user ? roles[g.role] : u.upn) +
            '<br><small>' +
            g.kind + (g.justification ? '<br>Justification · '+esc(g.justification) : '') +
            '</small></div><button class="push" data-drop="' +
            i +
            '">Remove</button></div>',
        )
        .join('') || '<p>No assignments</p>'),
  );
  document.querySelectorAll('[data-drop]').forEach(
    (b) =>
      (b.onclick = () => {
        const { u, g } = entries[+b.dataset.drop];
        form(
          'Remove assignment?',
          esc(u.upn) + '<p>' + roles[g.role] + ' · ' + g.kind + '</p>',
          'Remove',
          () => {
            if (!allowed('Remove role', u.upn, [3])) return;
            u.grants = u.grants.filter((x) => x !== g);
            done('Remove role', u.upn + ' · ' + roles[g.role] + ' · ' + g.kind);
          },
        );
      }),
  );
  $('addRole').onclick = () => {
    form(
      'Add assignment',
      user
        ? '<p>' +
            esc(user.upn) +
            '</p><label>Search roles<input id="roleSearch" type="search"></label><label>Select role<select id="role"><option value="">Select role</option>' +
            roles.map((r, i) => '<option value="' + i + '">' + r + '</option>').join('') +
            '</select></label>'
        : '<h3>' + roles[index] + '</h3>' + picker(users),
      'Next',
      () => {
        const u = user || picked(),
          r = user ? $('role').value : String(index);
        if (!u || !r) return err('Select a user and a role.');
        if (!allowed('Assign role', u.upn, [3])) return;
        if (u.grants.some((g) => g.role === +r))
          return err('Role already assigned. Remove the assignment before changing its type.');
        form(
          'Add assignment',
          esc(u.upn) +
            '<h3>' +
            roles[r] +
            '</h3><p>Scope · Directory</p><label>Assignment type<select id="kind"><option>Eligible</option><option>Active</option></select></label><label id="why" hidden>Justification *<small lang="fi"> Käytä vain kuvitteellisia tietoja. Perustelu tallentuu rooliin ja varmuuskopioon.</small><textarea maxlength="300" id="reason"></textarea></label>',
          'Assign',
          () => {
            const kind = $('kind').value;
            if (kind === 'Active' && !$('reason').value.trim()) return err('Justification is required.');
            if (!allowed('Assign role', u.upn, [3])) return;
            if(u.group&&(!u.group.protected||u.group.rule||!directory.rows.includes(u.group)))return err('Select a role-assignable group with Assigned membership.');
            u.grants=[...u.grants,{ role:+r,kind,...(kind==='Active'?{justification:$('reason').value.trim()}:{}) }];
            done('Assign role', u.upn + ' · ' + roles[r] + ' · ' + kind);
          },
        );
        $('kind').onchange = () => ($('why').hidden = $('kind').value !== 'Active');
      },
    );
    if (!user) wirePick();
    else $('roleSearch').oninput=()=>{
      const q=norm($('roleSearch').value.trim());
      for(const opt of $('role').options)opt.hidden=!!opt.value&&!norm(opt.text).includes(q);
      if($('role').selectedOptions[0]?.hidden)$('role').value='';
    };
  };
}
const columns = [
  'Name [displayName] Required',
  'User name [userPrincipalName] Required',
  'Initial password [passwordProfile] Required',
  'Department [department]',
  'Usage location [usageLocation]',
];
const regions = ['', 'FI', 'SE', 'EE', 'NO', 'DK', 'DE', 'GB', 'US'];
function parseRow(s) {
  const fields = [];
  let value = '',
    quoted = false,
    closed = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quoted) {
      if (c !== '"') value += c;
      else if (s[i + 1] === '"') {
        value += c;
        i++;
      } else {
        quoted = false;
        closed = true;
      }
    } else if (c === ',') {
      fields.push(value);
      value = '';
      closed = false;
    } else if (c === '"' && !value && !closed) quoted = true;
    else if (c === '"' || closed) throw Error('Invalid quotes.');
    else value += c;
  }
  if (quoted) throw Error('Unclosed quote.');
  return [...fields, value];
}
function parseBatch(text) {
  const lines = text.replace(/^\uFEFF/, '').split(/\r\n|\n|\r/);
  let header = lines[0] === 'version:v1.0' ? 1 : 0;
  const names = parseRow(lines[header] || '');
  if (![3, 5].includes(names.length) || names.some((x, i) => x !== columns[i]))
    throw Error('Invalid column headings. Use the downloaded CSV template.');
  const batch = [],
    seen = new Set(),
    issues = [];
  for (let i = header + 1; i < lines.length; i++) {
    if (!lines[i].trim()) continue;
    try {
      const row = parseRow(lines[i]);
      if (row.length !== names.length) throw Error('Incorrect column count.');
      const [name, login, marker, dep = '', code = ''] = row,
        upn = login.toLowerCase(),
        alias = upn.split('@')[0];
      if (!name.trim() || name.length > 100) throw Error('Name is required (max 100 characters).');
      if (!/^[a-z0-9_-]+(?:\.[a-z0-9_-]+)*$/.test(alias) || alias.length > 64 || upn !== alias + '@' + domain)
        throw Error('Invalid user principal name.');
      if (!unique(upn) || seen.has(upn)) throw Error('Duplicate user principal name.');
      if (marker !== 'SIMULATION_ONLY') throw Error('Initial password must be SIMULATION_ONLY.');
      if (dep && !departments.includes(dep)) throw Error('Unknown department.');
      if (!regions.includes(code)) throw Error('Unsupported usage location.');
      seen.add(upn);
      batch.push({
        ...newUser(name.trim(), upn),
        department: dep,
        country: countries[regions.indexOf(code)],
      });
    } catch (e) {
      issues.push('Row ' + (i + 1) + ': ' + e.message);
      if (issues.length === 10) break;
    }
  }
  if (issues.length) throw Error(issues.join('\n'));
  if (!batch.length || users.length + batch.length > 2000)
    throw Error('Empty batch or directory limit exceeded.');
  return batch;
}
function bulk() {
  if (!allowed('Bulk create', 'Directory', [0])) return;
  let batch = [];
  form(
    'Bulk create users',
    bulkForm(),
    'Submit',
    () => {
      if (!batch.length || !allowed('Bulk create', 'Directory', [0])) return;
      for (const u of batch) {
        const id = 'U' + serial++;
        users.push({ ...u, id });
        if (run()) run().imported.push(id);
      }
      done('Bulk create', batch.length + ' users · ' + batch[0].upn + ' … ' + batch.at(-1).upn);
    },
  );
  $('submit').disabled = true;
  bindBulk(rows => {batch=rows;});
}
