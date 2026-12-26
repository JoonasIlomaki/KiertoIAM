const canSeeCA = () => rights().some((r) => [4, 8, 11].includes(r));
const caStateBadge = (s) =>
  '<span class="caBadge ' + (s === 'On' ? 'live' : s === 'Off' ? 'off' : '') + '">' + s + '</span>';
const caLink = (dest, label = dest) =>
  '<a href="#' +
  encodeURIComponent(dest) +
  '" ' +
  (page === dest ? 'aria-current="page"' : '') +
  '>' +
  label +
  '</a>';
function caShell(title, html) {
  $('view').innerHTML =
    '<div class="sub">' +
    link('Home') +
    ' &nbsp; / &nbsp; Entra ID &nbsp; / &nbsp; ' +
    link(CA) +
    (page !== CA ? ' &nbsp; / &nbsp; ' + link(caList) : '') +
    '</div><h1>' +
    esc(title) +
    '</h1><section class="box auth ca"><div class="authTabs">' +
    caLink(CA, 'Overview') +
    caLink(caList) +
    (page === caTest ? caLink(caTest) : '') +
    '</div>' +
    html +
    '</section>';
  queueGuide();
}
const grantLabel = (p) =>
  p.block
    ? 'Block access'
    : [p.mfa ? 'MFA' : '', p.strength, p.device ? 'Compliant device' : '']
        .filter(Boolean)
        .join(' ' + p.join + ' ') || 'Session only';
function caView() {
  document
    .querySelectorAll('nav a')
    .forEach((el) => el.classList.toggle('on', decodeURIComponent(el.hash.slice(1)) === CA));
  if (!canSeeCA())
    return caShell(CA, '<p role="alert">Insufficient privileges to read Conditional Access policies.</p>');
  if (page === caTest) return whatIf();
  if (page === CA)
    return caShell(
      'Conditional Access | Overview',
      '<h2>Policy summary</h2><div class="caStats">' +
        caStates
          .map(
            (v) =>
              '<div>' +
              caStateBadge(v) +
              '<strong>' +
              ca.rows.filter((p) => p.state === v).length +
              '</strong></div>',
          )
          .join('') +
        '</div><h3>Manage</h3>' +
        caLink(caList, 'Policies →') +
        '<h3>Named locations</h3><p>Depot &nbsp; · &nbsp; 192.0.2.0/24 &nbsp; · &nbsp; Trusted</p><p>Terminal · 203.0.113.128/25</p><p>Countries / regions · Finland, Sweden, Germany, United States</p>',
    );
  caShell(
    'Conditional Access | Policies',
    '<div class="row"><button id="newCA" class="primary">+ New policy</button><button id="whatIf">What If</button></div><div class="row"><input type="search" id="caSearch" placeholder="Search policies" aria-label="Search policies"><select aria-label="State" id="caFilter">' +
      authOpt(['All states', ...caStates], 'All states') +
      '</select></div><div class="scroll"><table><thead><tr><th><button class="link" id="caSort">Name ↕</button></th><th>State</th><th>Grant</th><th></th></tr></thead><tbody id="caRows"></tbody></table></div><div class="foot" id="caCount"></div>',
  );
  $('whatIf').onclick = () => (location.hash = caTest);
  $('newCA').onclick = () => {
    if (allowed('Create policy', CA, [8])) caEditor(0);
  };
  let sort = 0;
  const paint = () => {
    const list = ca.rows.filter(
      (p) =>
        norm(p.name).includes(norm($('caSearch').value)) &&
        ['All states', p.state].includes($('caFilter').value),
    );
    if (sort) list.sort((a, b) => a.name.localeCompare(b.name) * sort);
    $('caRows').innerHTML = list
      .map(
        (p) =>
          '<tr><td><button class="link" data-edit="' +
          p.id +
          '">' +
          esc(p.name) +
          '</button></td><td>' +
          caStateBadge(p.state) +
          '</td><td>' +
          grantLabel(p) +
          '</td><td><button data-options="' +
          p.id +
          '" aria-label="Actions for ' +
          esc(p.name) +
          '">•••</button></td></tr>',
      )
      .join('');
    $('caCount').textContent = list.length + ' of ' + ca.rows.length;
    $('caRows')
      .querySelectorAll('button')
      .forEach(
        (b) =>
          (b.onclick = () => {
            const id = +(b.dataset.edit || b.dataset.options);
            if (b.dataset.edit) return caEditor(id);
            const p = ca.rows.find((x) => x.id === id);
            show(
              esc(p.name),
              '<div class="row"><button id="changeCA">Edit</button><button id="removeCA" class="danger">Delete</button></div>',
            );
            $('changeCA').onclick = () => {
              $('panel').close();
              caEditor(id);
            };
            $('removeCA').onclick = () => deleteCA(p);
          }),
      );
  };
  $('caSearch').oninput = $('caFilter').onchange = paint;
  $('caSort').onclick = () => {
    sort = sort === 1 ? -1 : 1;
    paint();
  };
  paint();
}
function deleteCA(p) {
  form(
    'Delete policy?',
    '<p>' + esc(p.name) + '</p><p>This removes the policy from this training directory.</p>',
    'Delete',
    () => {
      if (!allowed('Delete policy', p.name, [8])) return;
      ca.rows = ca.rows.filter((q) => q.id !== p.id);
      ca.test = null;
      done('Delete policy', p.name);
    },
  );
}
function caEditor(id) {
  if (!canSeeCA()) return;
  const prev = ca.rows.find((p) => p.id === id);
  if (id && !prev) return;
  const p = prev ? structuredClone(prev) : caBase(ca.next, '');
  if (id === 4 && active === 20 && !ca.review) {
    ca.review = true;
    auth.submitted = false;
    feedback = '';
    run().counted = false;
    save();
  }
  const sections = ['Users and groups', 'Target resources', 'Network', 'Conditions', 'Grant', 'Session'];
  caShell(
    id ? p.name : 'New policy',
    '<div class="caEdit"><div><label>Name *<input id="pName" maxlength="100" value="' +
      esc(p.name) +
      '"></label><h3>Assignments</h3>' +
      sections
        .map(
          (s, i) =>
            (i === 4 ? '<h3>Access controls</h3>' : '') +
            '<button class="caPart" data-sec="' +
            i +
            '">' +
            s +
            '<span></span></button>',
        )
        .join('') +
      '</div><div id="caPartView"></div></div><div class="caBottom"><b>Enable policy</b><div class="row">' +
      caStates
        .map(
          (v) =>
            '<label class="inline"><input name="pState" type="radio" value="' +
            v +
            '" ' +
            (v === p.state ? 'checked' : '') +
            '> ' +
            v +
            '</label>',
        )
        .join('') +
      '</div><div id="pError" role="alert"></div><div class="row"><button class="primary" id="pSave">' +
      (id ? 'Save' : 'Create') +
      '</button><button id="pCancel">Cancel</button>' +
      (id ? '<button class="danger" id="pDelete">Delete</button>' : '') +
      '</div></div>',
  );
  $('pName').dataset.policy=String(id);
  const labels = () => [
    p.include.length + ' included · ' + p.exclude.length + ' excluded',
    p.resources.length + ' included · ' + p.except.length + ' excluded',
    p.net.length || p.outside.length
      ? p.net.length + ' included · ' + p.outside.length + ' excluded'
      : 'Not configured',
    Object.keys(caOptions).filter((k) => p[k].length).length + ' conditions selected',
    grantLabel(p) === 'Session only' ? '0 controls selected' : grantLabel(p),
    p.hours ? 'Sign-in frequency · ' + p.hours + ' h' : '0 controls selected',
  ];
  function summary() {
    document.querySelectorAll('.caPart span').forEach((el, i) => (el.textContent = labels()[i]));
  }
  const multi = (k, title, values, all = '') => {
    const current = p[k];
    const pairs = values.map((v) => (Array.isArray(v) ? v : [v, v]));
    for (const old of current) if (!pairs.some(([v]) => v === old)) pairs.push([old, old + ' (deleted)']);
    pairs.sort(([a], [b]) => Number(current.includes(b)) - Number(current.includes(a)));
    return (
      '<fieldset><legend>' +
      title +
      '</legend>' +
      (k==='resources' || k==='except' || pairs.length > 12
        ? '<input type="search" placeholder="Search" aria-label="Search ' + title + '">'
        : '') +
      '<div class="caChoices">' +
      pairs
        .map(
          ([v, t]) =>
            '<label><input type="checkbox" data-array="' +
            k +
            '" data-all="' +
            all +
            '" value="' +
            esc(v) +
            '" ' +
            (current.includes(v) ? 'checked' : '') +
            '> ' +
            esc(t) +
            '</label>',
        )
        .join('') +
      '</div></fieldset>'
    );
  };
  const box = (k, label) =>
    '<label><input type="checkbox" id="p-' + k + '" ' + (p[k] ? 'checked' : '') + '> ' + label + '</label>';
  const caChoice=v=>caSuites.has(v)?[v,v+' · Application group']:v;
  function section(i) {
    document.querySelectorAll('.caPart').forEach((el, j) => el.classList.toggle('chosen', i === j));
    const part = $('caPartView');
    let body = '';
    if (i === 0) {
      const people = [
        ['Admins', 'Administrators · active roles'],
        ...directory.rows.map((g) => ['G' + g.id, g.name + ' · Group']),
        ...users.map((u) => [u.id, u.name + ' · ' + u.upn]),
      ];
      body =
        multi('include', 'Include', ['All users', ...people], 'All users') +
        multi('exclude', 'Exclude', people);
    }
    if (i === 1)
      body =
        '<p class="sub" lang="fi">Office 365 ja Microsoft Admin Portals ovat sovellusryhmiä. Simulaatio sisältää osan niiden sovelluksista.</p>' +
        multi('resources', 'Include', [allRes, ...caResources.map(caChoice)], allRes) +
        multi('except', 'Exclude', caResources.map(caChoice));
    if (i === 2)
      body =
        '<p class="sub">Any network unless restricted. Named locations · IPv4 or country / region</p>' +
        multi('net', 'Include', nets.slice(1)) +
        multi('outside', 'Exclude', nets.slice(1));
    if (i === 3)
      body =
        '<p class="sub">No selection · Not configured</p>' +
        Object.keys(caOptions)
          .map((k) => multi(k, conditionLabels[k], caOptions[k]))
          .join('');
    if (i === 4)
      body =
        '<label><input name="access" type="radio" value="block" ' +
        (p.block ? 'checked' : '') +
        '> Block access</label><label><input name="access" type="radio" value="grant" ' +
        (!p.block ? 'checked' : '') +
        '> Grant access</label><div id="grantChoices" ' +
        (p.block ? 'hidden' : '') +
        '>' +
        box('mfa', 'Require multifactor authentication') +
        box('device', 'Require device to be marked as compliant') +
        '<label>Require authentication strength<select id="pStrength"><option value="">Not configured</option>' +
        authOpt(strength, p.strength) +
        '</select></label><h3>For multiple controls</h3>' +
        ['AND', 'OR']
          .map(
            (v, n) =>
              '<label><input type="radio" name="join" value="' +
              v +
              '" ' +
              (p.join === v ? 'checked' : '') +
              '> Require ' +
              (n ? 'one of the' : 'all the') +
              ' selected controls</label>',
          )
          .join('') +
        '</div>';
    if (i === 5)
      body =
        '<label><input id="frequency" type="checkbox" ' +
        (p.hours ? 'checked' : '') +
        '> Sign-in frequency</label><label>Periodic reauthentication · Hours<input type="number" id="hours" min="1" max="8760" value="' +
        (p.hours || 8) +
        '" ' +
        (!p.hours ? 'disabled' : '') +
        '></label>';
    part.innerHTML = '<h2>' + sections[i] + '</h2>' + body + '<button id="pDone">Done</button>';
    $('pDone').onclick = () => {
      part.innerHTML = '';
      document.querySelectorAll('.caPart').forEach((b) => b.classList.remove('chosen'));
      summary();
    };
    part.oninput = (e) => {
      const b = e.target,
        k = b.dataset.array;
      if (b.type === 'search') {
        b.nextElementSibling
          .querySelectorAll('label')
          .forEach((l) => (l.hidden = !norm(l.textContent).includes(norm(b.value))));
        return;
      }
      if (k) {
        const inputs = [...part.querySelectorAll('[data-array="' + k + '"]')];
        if (b.checked && b.dataset.all)
          for (const el of inputs)
            if (el !== b && (el.value === b.dataset.all || b.value === b.dataset.all)) el.checked = false;
        p[k] = inputs.filter((el) => el.checked).map((el) => el.value);
      }
      if (i === 4) {
        p.block = part.querySelector('[name=access]:checked').value === 'block';
        $('grantChoices').hidden = p.block;
        if (p.block) {
          $('p-mfa').checked = $('p-device').checked = false;
          $('pStrength').value = '';
        }
        p.mfa = $('p-mfa').checked;
        p.device = $('p-device').checked;
        p.strength = $('pStrength').value;
        p.join = part.querySelector('[name=join]:checked').value;
      }
      if (i === 5) {
        $('hours').disabled = !$('frequency').checked;
        p.hours = $('frequency').checked ? +$('hours').value || -1 : 0;
      }
      summary();
    };
    queueGuide();
  }
  document.querySelectorAll('.caPart').forEach((b) => (b.onclick = () => section(+b.dataset.sec)));
  summary();
  $('pCancel').onclick = route;
  if (prev) $('pDelete').onclick = () => deleteCA(prev);
  $('pSave').onclick = () => {
    p.name = $('pName').value.trim();
    p.state = document.querySelector('[name=pState]:checked').value;
    const action = id ? 'Update policy' : 'Create policy';
    if (!allowed(action, p.name, [8])) return;
    const issue =
      policyIssue(p) ||
      (ca.rows.some((q) => q.id !== id && norm(q.name) === norm(p.name))
        ? 'Policy name already exists.'
        : !id && ca.rows.length >= 100
          ? 'Training limit reached.'
          : '');
    if (issue) {
      $('pError').textContent = issue;
      return;
    }
    if (prev) ca.rows[ca.rows.indexOf(prev)] = p;
    else {
      ca.rows.push(p);
      ca.next++;
    }
    ca.test = null;
    done(action, p.name + ' · ' + (prev ? prev.state + ' → ' : '') + p.state);
  };
}
function whatIf() {
  const labels = {
    uid: 'User *',
    resource: 'Target resource *',
    platform: 'Device platform *',
    client: 'Client app *',
    country: 'Country / region',
    sign: 'Sign-in risk',
    risk: 'User risk',
    method: 'Authentication method',
    compliant: 'Device compliant',
  };
  const vals = Object.fromEntries(Object.keys(caFields).map((k) => [k, caFields[k][0]]));
  const choose = (k) => k==='resource' ?
    '<div class="resourceField"><strong>Target resource *</strong><div><button id="sim-resource" aria-label="Select target resource" aria-haspopup="dialog" value="">Select</button><button id="clearResource" aria-label="Remove target resource" hidden>×</button></div></div>' :
    '<label>' +
    labels[k] +
    '<select id="sim-' +
    k +
    '">' +
    (labels[k].endsWith('*') ? '<option value="">Select</option>' : '') +
    (k === 'uid'
      ? users
          .map((u) => '<option value="' + u.id + '">' + esc(u.name) + ' · ' + esc(u.upn) + '</option>')
          .join('')
      : k==='country' ? '<option value="">Not specified</option>'+authOpt(caFields.country.slice(1),'')
      : authOpt(caFields[k], labels[k].endsWith('*') ? '' : vals[k])) +
    '</select></label>';
  caShell(
    'Conditional Access | What If',
    '<h2>Assignments</h2><div class="caFields">' +
      ['uid', 'resource', 'platform', 'client'].map(choose).join('') +
      '</div><p id="simGroups" class="sub"></p><h3>Conditions</h3><div class="caFields"><label>IP address<input id="sim-ip" placeholder="IPv4 (optional)"></label>' +
      ['country', 'sign', 'risk'].map(choose).join('') +
      '</div><h3>KiertoIAM · Control check</h3><div class="caFields">' +
      choose('method') +
      choose('compliant') +
      '</div><p class="sub" lang="fi">Lisätarkistus arvioi valittujen kontrollien täyttymistä. Kirjautumista ei suoriteta. IP ja maa ovat valinnaisia. Anna tehtävässä pyydetyt tiedot erikseen. Käytä vain kuvitteellisia osoitteita.</p><div id="simError" role="alert"></div><div class="row"><button id="runCA" class="primary">What If</button><button id="resetCA">Reset</button></div><div id="caOutput" aria-live="polite"></div>',
  );
  const inputs = () =>
    Object.fromEntries(['uid', 'ip', ...Object.keys(caFields)].map((k) => [k, $('sim-' + k).value.trim()]));
  function invalidateCase(){
    reset();
    if([21,23,24].includes(active)&&!run().passed){
      if(ca.test){if(active===24)reportDoc.checked=false;ca.test=null;auth.submitted=false;run().counted=false;save()}
      feedback='';refreshGuide()
    }
  }
  const reset = () => {
    $('simError').textContent = '';
    $('caOutput').replaceChildren();
    const uid = $('sim-uid').value;
    $('simGroups').textContent = uid
      ? 'Group membership · ' +
        (directory.rows
          .filter((g) => g.members.includes(uid))
          .map((g) => g.name)
          .join(', ') || 'None')
      : '';
  };
  document.querySelectorAll('.caFields input,.caFields select').forEach((el) => (el.oninput = invalidateCase));
  function setResource(value) {
    const field=$('sim-resource');
    if(field.value!==value)invalidateCase();
    field.value=value;
    field.textContent=value||'Select';
    field.setAttribute('aria-label','Target resource · '+(value||'Select'));
    $('clearResource').hidden=!value;
    field.focus();
  }
  $('clearResource').onclick=()=>setResource('');
  $('sim-resource').onclick=()=>{
    form('Select a target resource',
      '<p lang="fi" class="sub">Valitse yksittäinen sovellus. What If ei käytä sovellusryhmää testin lähtötietona.</p>'+
      '<label>Search applications<input type="search" id="appSearch" placeholder="Search by name"></label>'+
      '<label>Resources<select size="9" id="appList"></select></label><p class="sub" id="appCount" role="status"></p>',
      'Select',()=>{
        const value=$('appList').value;
        if(!caSingles.includes(value))return err('Select an application.');
        $('panel').close();
        setResource(value);
      });
    const list=$('appList');
    const filter=()=>{
      const q=norm($('appSearch').value.trim());
      const rows=caSingles.filter(name=>norm(name).includes(q));
      list.replaceChildren(...rows.map(name=>new Option(name,name)));
      list.value=$('sim-resource').value;
      $('appCount').textContent=rows.length?rows.length+' applications':'No applications found';
      $('error').textContent='';
    };
    $('appSearch').oninput=filter;
    filter();
    $('appSearch').focus();
  };
  $('resetCA').onclick = ()=>{invalidateCase();route()};
  $('runCA').onclick = () => {
    const x = inputs();
    reset();
    if (!validCase(x)) {
      const missing=Object.keys(labels).filter(k=>labels[k].endsWith('*')&&!x[k]).map(k=>labels[k].replace(' *',''));
      if(x.ip&&!validIP(x.ip))missing.push('IP address (IPv4)');
      $('simError').textContent = 'Check input · '+missing.join(', ');
      return;
    }
    const a = analyzeCA(pack(), x);
    const section = (title, rows) =>
      '<h3>' +
      title +
      ' · ' +
      rows.length +
      '</h3>' +
      (rows.length
        ? '<div class="scroll"><table><thead><tr><th>Policy / State</th><th>Grant / Session</th><th>Evaluation</th></tr></thead><tbody>' +
          rows
            .map((r) => {
              const p = r.p;
              return (
                '<tr><td>' +
                esc(p.name) +
                '<br>' +
                caStateBadge(p.state) +
                '</td><td>' +
                grantLabel(p) +
                (p.hours ? '<br>Sign-in frequency · ' + p.hours + ' h' : '') +
                '</td><td>' +
                esc(r.reason) +
                (r.p.state!=='Off' && r.additionalReasons.length ?
                  '<details class="otherReasons"><summary>KiertoIAM · Muut syyt</summary>'+r.additionalReasons.map(esc).join('<br>')+'</details>' : '') +
                (r.match
                  ? '<br><b>' +
                    (p.state === 'Report-only' ? 'Report only · ' : '') +
                    (p.block ? 'Block access' : r.pass ? 'Requirements met' : 'Requirements not met') +
                    '</b><br>' +
                    r.controls.map(([k, v]) => k + (v ? ' ✓' : ' ✕')).join(' · ')
                  : '') +
                '</td></tr>'
              );
            })
            .join('') +
          '</tbody></table></div>'
        : '');
    const explanation={
      'Block access':'Ainakin yksi soveltuva On-käytäntö estää pääsyn.',
      'Requirements not met':'Jokin pakotettu vaatimus jää täyttymättä. Tarkista On-rivien rastit. Vahvempi tunnistautuminen tai toinen laite voi riittää.',
      'Requirements met':'Annetut tiedot täyttävät simuloidut vaatimukset. Tämä ei takaa kirjautumisen onnistumista.',
      'Incomplete inputs':'Täydennä puuttuvat verkkotiedot ja suorita What If uudelleen. Kaikkia pakotettuja käytäntöjä ei voi vielä arvioida.',
      'No enforced policy':'Yksikään On-käytäntö ei koske tätä tilannetta. Tulos ei vahvista pääsyä palveluun.'
    };
    $('caOutput').innerHTML =
      '<h2>Evaluation results</h2><div class="summary ' +
      (a.decision === 'Block access' ? 'deny' : ['Requirements not met','Incomplete inputs'].includes(a.decision) ? 'pending' : '') +
      '"><b>KiertoIAM · ' +
      a.decision +
      '</b><p lang="fi">'+explanation[a.decision]+'</p><p>On · ' +
      a.enforced.length +
      (a.hours ? ' · Sign-in frequency ' + a.hours + ' h' : '') +
      '</p><p lang="fi">Policies that will apply kertoo, mitkä käytännöt koskevat tilannetta. Control check arvioi erikseen, täyttyvätkö vaatimukset. Vain On vaikuttaa yhteistulokseen. Report-only näyttää, mitä tapahtuisi, jos käytäntö otettaisiin käyttöön.</p></div>' +
      section(
        'Policies that will apply',
        a.results.filter((r) => r.match),
      ) +
      section(
        'Policies that will not apply',
        a.results.filter((r) => !r.match && !r.incomplete && r.p.state !== 'Off'),
      ) +
      (a.results.some(r=>r.incomplete)?
        '<p lang="fi">KiertoIAM jätti puuttuvista verkkotiedoista riippuvat käytännöt avoimiksi. Anna IP-osoite tai maa ja toista analyysi.</p>'+
        section('KiertoIAM · Missing network information',a.results.filter(r=>r.incomplete)):'') +
      section(
        'Off · not evaluated',
        a.results.filter((r) => r.p.state === 'Off'),
      );
    if ([21,23,24].includes(active) && !run().passed) {
      ca.test = x;
      if(active===24)reportDoc.checked=false;
      auth.submitted = false;
      feedback = '';
      run().counted = false;
      if (active === 23) gradeChange();
      save();
      refreshGuide();
    }
    $('caOutput').scrollIntoView({ block: 'start' });
  };
}
