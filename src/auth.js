// Each directory owns its policy, independent of the currently displayed blade.
const authMain = ['Authentication methods', 'Password reset', 'Multifactor authentication'],
  [methods, resetPage, mfaPage] = authMain,
  authSettings = 'Authentication methods | Settings',
  pp = 'Password protection',
  per = 'Per-user MFA',
  service = 'Service settings',
  lockPage = 'Account lockout',
  resetTabs = ['Properties', 'Authentication methods', 'Registration', 'Notifications'],
  authPages = [...authMain, authSettings, pp, per, service, lockPage, ...resetTabs.map((t) => 'Password reset | ' + t)],
  methodsList = ['Microsoft Authenticator', 'SMS', 'Email OTP', 'Voice call'],
  scopes = ['None', 'Selected', 'All'],
  statuses = ['Disabled', 'Enabled', 'Enforced'];
const randOf = (a) => a[Math.floor(Math.random() * a.length)];
function freshAuth(list, dir, i = -1) {
  const pick = (lab, defaultVal, ...values) => (i === lab ? randOf([defaultVal, ...values]) : defaultVal);
  const group = dir && !dir.rows.some((g) => g.id === 10) ? dir.rows[0]?.id || 0 : pick(12, 10, 8, 2);
  return {
    threshold: pick(10, 10, 6, 8),
    seconds: pick(10, 60, 90, 120),
    custom: false,
    terms: ['KiertoLog', 'Ajovuoro'],
    scope: group ? 'Selected' : 'None',
    group,
    required: pick(13, 2, 1),
    methods: [true, pick(13, true, false), true, pick(13, false, true)],
    register: pick(14, true, false),
    days: pick(14, 180, 90, 120),
    notify: pick(15, true, false),
    admin: pick(15, false, true),
    mfa: Object.fromEntries(
      list
        .filter((u) => ['U102', 'U108', 'U114'].includes(u.id))
        .map((u) => [u.id, u.id === 'U108' ? 'Enforced' : 'Enabled']),
    ),
    network: pick(17, '192.0.2.0/24', '198.51.100.0/24', '203.0.113.0/24'),
    federated: pick(17, false, true),
    denials: pick(18, 3, 4, 5),
    counter: pick(18, 180, 120, 60),
    unblock: pick(18, 15, 20, 30),
    remember: true,
    period: pick(19, 14, 30, 60),
    apps: pick(19, false, true),
    seen: [],
    answers: [],
    submitted: false,
  };
}
let auth = freshAuth(users);
const validTerms = (a) =>
  Array.isArray(a) &&
  a.length <= 1000 &&
  a.every((v) => typeof v === 'string' && v.trim() === v && /^.{4,16}$/u.test(v)) &&
  new Set(a.map((x) => x.toLowerCase())).size === a.length;
function checkAuth(s, must) {
  const a = s.auth,
    base = freshAuth([]);
  must(a && Object.keys(a).length === Object.keys(base).length);
  for (const [k, v] of Object.entries(base)) {
    must(Object.hasOwn(a, k) && typeof v === typeof a[k]);
    if (typeof v === 'number') must(Number.isSafeInteger(a[k]) && a[k] >= 0 && a[k] <= 1e9);
  }
  must(
    validTerms(a.terms) &&
      (!a.custom || a.terms.length) &&
      a.threshold >= 1 &&
      a.threshold <= 100 &&
      a.seconds >= 1 &&
      a.seconds <= 86400,
  );
  must(
    scopes.includes(a.scope) &&
      (a.scope === 'Selected' ? s.directory.rows.some((g) => g.id === a.group) : a.group === 0),
  );
  must(
    [1, 2].includes(a.required) &&
      a.days <= 730 &&
      Array.isArray(a.methods) &&
      a.methods.length === 4 &&
      a.methods.every((x) => typeof x === 'boolean'),
  );
  must(['192.0.2.0/24', '198.51.100.0/24', '203.0.113.0/24'].includes(a.network));
  must(
    a.mfa &&
      !Array.isArray(a.mfa) &&
      Object.entries(a.mfa).every(
        ([id, status]) => s.users.some((u) => u.id === id) && statuses.slice(1).includes(status),
      ),
  );
  must(
    Array.isArray(a.seen) && a.seen.length <= authPages.length && a.seen.every((p) => authPages.includes(p)),
  );
  must(
    Array.isArray(a.answers) &&
      a.answers.length <= 12 &&
      a.answers.every((v) => typeof v === 'string' && v.length <= 120),
  );
}
const authOpt = (values, val) =>
  values
    .map((v) => '<option ' + (String(v) === String(val) ? 'selected' : '') + '>' + esc(v) + '</option>')
    .join('');
const authChoice = (key, title, values) =>
  '<label>' + title + '<select id="au-' + key + '">' + authOpt(values, auth[key]) + '</select></label>';
const authNum = (key, title) =>
  '<label>' +
  title +
  '<input id="au-' +
  key +
  '" type="number" min="0" step="1" value="' +
  auth[key] +
  '"></label>';
const yn = (v) => (v ? 'Yes' : 'No');
const authToggle = (key, title) =>
  '<fieldset><legend>' +
  title +
  '</legend>' +
  ['Yes', 'No']
    .map(
      (v) =>
        '<label class="inline"><input type="radio" name="au-' +
        key +
        '" value="' +
        v +
        '" ' +
        (yn(auth[key]) === v ? 'checked' : '') +
        '> ' +
        v +
        '</label>',
    )
    .join('') +
  '</fieldset>';
const policyTable = (rows) =>
  '<div class="scroll"><table><tbody>' +
  rows.map(([k, v]) => '<tr><td>' + esc(k) + '</td><td><b>' + esc(v) + '</b></td></tr>').join('') +
  '</tbody></table></div>';
const legacyInfo =
  '<p class="sub" lang="fi">Historiallinen harjoitusnäkymä · APL-0501. Näkyvyys ja toiminta voivat poiketa nykyisestä portaalista.</p>';
function authView() {
  const isReset = page === resetPage || page.startsWith(resetPage + ' | '),
    isMethods = [methods, authSettings, pp].includes(page),
    root = isReset ? resetPage : isMethods ? methods : mfaPage,
    dest = page === resetPage ? resetPage + ' | Properties' : page,
    tabs = isReset
      ? resetTabs.map((t) => [resetPage + ' | ' + t, t])
      : isMethods
        ? [
            [methods, 'Policies'],
            [pp, pp],
            [authSettings,'Settings'],
          ]
        : page === per || page === service
          ? [
              [per, 'Users'],
              [service, service],
            ]
          : [
              [mfaPage, 'Getting started'],
              [lockPage, lockPage],
              [service, 'Additional cloud-based MFA settings'],
            ];
  const title = page === per || page === service ? per : root;
  const tab = tabs.find(([p]) => p === dest)?.[1];
  const frame = (body, edit = false) => {
    $('view').innerHTML =
      '<div class="sub">' +
      link('Home') +
      ' &nbsp; / &nbsp; Entra ID &nbsp; / &nbsp; ' +
      link(root) +
      ' </div><h1>' +
      title +
      '</h1><section class="box auth"><div class="authTabs">' +
      tabs
        .map(
          ([p, t]) =>
            '<a href="#' +
            encodeURIComponent(p) +
            '" ' +
            (p === dest ? 'aria-current="page"' : '') +
            '>' +
            t +
            '</a>',
        )
        .join('') +
      '</div><h2>' +
      tab +
      '</h2>' +
      body +
      (edit
        ? '<div role="alert" id="authError"></div><div class="row"><button id="policySave" class="primary">Save</button><button id="policyCancel">Cancel</button></div>'
        : '') +
      '</section>';
    if (active===24 || (active >= 10 && lesson().questions)) {
      const region = document.querySelector('.auth');
      region.insertAdjacentHTML(
        'beforeend',
        '<p class="sub" lang="fi">Tarkastelutehtävä · asetuksia ei tallenneta.</p>',
      );
    }
    if (edit) {
      $('policySave').onclick = () => savePolicy(dest);
      $('policyCancel').onclick = route;
    }
  };
  document
    .querySelectorAll('nav a')
    .forEach((el) =>
      el.classList.toggle('on', decodeURIComponent(el.hash.slice(1)) === (page === per ? 'Users' : root)),
    );
  if (!rights().some((r) => [4, 7].includes(r))) {
    frame('<p role="alert">Insufficient privileges to read authentication policies.</p>');
    return;
  }
  if (active >= 10 && !auth.seen.includes(dest)) {
    auth.seen.push(dest);
    if (!run().passed && lesson().views.includes(dest)) {
      auth.submitted = false;
      run().counted = false;
      feedback = '';
    }
    save();
  }
  if(dest===authSettings){
    frame('<h3>Report suspicious activity</h3>'+
      policyTable([['Report suspicious activity','Enabled'],['Target','All users']])+
      '<p class="sub" lang="fi">Harjoitusesimerkki · vain luku. Käyttäjä voi ilmoittaa epäilyttävästä MFA-pyynnöstä. Ilmoitus tuottaa riskisignaalin. Pääsyn rajoittaminen riippuu käytännöistä.</p>'+
      '<p lang="fi">Tämä korvasi vanhat MFA-toiminnot Fraud alert, Block/unblock users ja Notifications. Salasanan palautuksen ilmoitukset hallitaan edelleen erikseen.</p>');
    return;
  }
  if (dest === methods) {
    frame(
      '<h3>Authentication methods policy</h3><p class="sub">Migration status · Migration Complete</p><table><thead><tr><th>Method</th><th>Target</th><th>Enabled</th></tr></thead><tbody>' +
        methodsList
          .map((m, i) => '<tr><td>' + m + '</td><td>All users</td><td>' + yn(auth.methods[i]) + '</td></tr>')
          .join('') +
        '</tbody></table><p class="sub" lang="fi">Harjoitus näyttää neljä menetelmää. Käytössä oleva menetelmä voi edellyttää rekisteröintiä. Käyttäjäkohtaisia rekisteröintejä ei simuloida.</p>',
    );
    return;
  }
  if (dest === pp) {
    frame(
      '<h3>Custom smart lockout</h3>' +
        authNum('threshold', 'Lockout threshold') +
        authNum('seconds', 'Lockout duration in seconds') +
        '<hr><h3>Custom banned passwords</h3>' +
        authToggle('custom', 'Enforce custom list') +
        '<label>Custom banned password list<textarea id="au-terms" rows="6" autocomplete="off" spellcheck="false">' +
        esc(auth.terms.join('\n')) +
        '</textarea></label><p class="sub" lang="fi">Vain kuvitteellisia termejä, yksi per rivi. Älä syötä salasanoja. Lista tallentuu selväkielisenä.</p>'+
        '<hr><h3>Password protection for Windows Server Active Directory</h3>'+
        '<p>Enable password protection on Windows Server Active Directory · <b>No</b></p>'+
        '<details class="context"><summary>Mode · Audit / Enforced</summary><p lang="fi">Paikallisen hakemiston agentti kirjaa Audit-tilassa havainnot. Enforced myös torjuu ehtoja rikkovat salasanat. Pilven omaa listaa ohjaa Enforce custom list.</p></details>'+
        '<p lang="fi" class="sub">Vain havainnollistus. Harjoitusympäristössä ei ole paikallista AD:tä.</p>',
      true,
    );
    return;
  }
  if (isReset) {
    const idx = resetTabs.indexOf(tab);
    frame(
      [
        authChoice('scope', 'Self service password reset enabled', scopes) +
          '<label id="scopeGroup">Select group<select id="au-group"><option value="">Select a group</option>' +
          directory.rows
            .map(
              (g) =>
                '<option value="' +
                g.id +
                '" ' +
                (g.id === auth.group ? 'selected' : '') +
                '>' +
                esc(g.name) +
                ' · G' +
                g.id +
                '</option>',
            )
            .join('') +
          '</select></label>',
        authChoice('required', 'Number of methods required to reset', [1, 2]) +
          '<p lang="fi" class="sub">Valitse tässä palautukseen vaadittava lukumäärä. Sallittuja menetelmiä hallitaan keskitetyssä käytännössä. Käyttäjän rekisteröitymistä ei voi päätellä näistä valinnoista.</p><p>Methods available to users are managed in ' +
          link(methods, 'Authentication methods policy') +
          '.</p>',
        authToggle('register', 'Require users to register when signing in?') +
          authNum(
            'days',
            'Number of days before users are asked to reconfirm their authentication information',
          ),
        authToggle('notify', 'Notify users on password resets?') +
          authToggle('admin', 'Notify all admins when other admins reset their password?'),
      ][idx],
      true,
    );
    if (idx === 0) {
      const toggle = () => ($('scopeGroup').hidden = $('au-scope').value !== 'Selected');
      $('au-scope').onchange = toggle;
      toggle();
    }
    return;
  }
  if (dest === mfaPage)
    return frame(
      '<h3>Configure</h3><p>' +
        link(service, 'Additional cloud-based MFA settings') +
        '</p><p>' +
        link(lockPage) +
        '</p><p>' +
        link(per) +
        '</p>',
    );
  if (dest === per) return perUserTable(frame);
  if (dest === lockPage)
    return frame(
      legacyInfo +
        '<p lang="fi">Tämä historiallinen asetus kuvaa MFA-hylkäysten laskuria. Siitä ei voi päätellä, että Authenticatorin hylkäykset lukitsevat nykyisen pilvitilin. Salasanavirheisiin liittyy erillinen Smart Lockout.</p>'+
        policyTable([
          ['Number of MFA denials to trigger account lockout', auth.denials],
          ['Minutes until account lockout counter is reset', auth.counter],
          ['Minutes until account is automatically unblocked', auth.unblock],
        ]),
    );
  frame(
    legacyInfo +
      '<p lang="fi" class="sub">Tarkastelunäkymä. Nykyinen epäilyttävien pyyntöjen raportointi löytyy kohdasta ' + link(authSettings,'Authentication methods → Settings') + '.</p>'+
      '<h3>App passwords</h3>' +
      policyTable([['Allow users to create app passwords to sign in to non-browser apps', yn(auth.apps)]]) +
      '<h3>Trusted IPs</h3>' +
      policyTable([
        [
          'Skip multifactor authentication for requests from federated users on my intranet',
          yn(auth.federated),
        ],
        [
          'Skip multifactor authentication for requests from the following range of IP address subnets',
          auth.network,
        ],
      ]) +
      '<h3>Verification options</h3><p>Managed in ' +
      link(methods, 'Authentication methods policy') +
      '</p><h3>Remember multifactor authentication on trusted device</h3>' +
      policyTable([
        ['Allow users to remember multifactor authentication on devices they trust', yn(auth.remember)],
        ['Days before a device must reauthenticate', auth.period],
      ]),
  );
}
function savePolicy(dest) {
  const action = 'Update authentication policy';
  if (!allowed(action, dest, [7])) return;
  const val = (k) => $('au-' + k).value,
    num = (k) => (val(k) === '' ? NaN : Number(val(k))),
    yes = (k) => document.querySelector('[name="au-' + k + '"]:checked').value === 'Yes';
  const bad = (t) => ($('authError').textContent = t);
  const a = structuredClone(auth);
  if (dest === pp) {
    a.threshold = num('threshold');
    a.seconds = num('seconds');
    a.custom = yes('custom');
    a.terms = val('terms')
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    if (
      !Number.isInteger(a.threshold) ||
      a.threshold < 1 ||
      a.threshold > 100 ||
      !Number.isInteger(a.seconds) ||
      a.seconds < 1 ||
      a.seconds > 86400
    )
      return bad('Training range: 1–100 attempts and 1–86400 seconds. Enter whole numbers.');
    if (!validTerms(a.terms) || (a.custom && !a.terms.length))
      return bad(
        'Use unique terms of 4–16 characters, one per line. Maximum 1,000 terms. Add a term before enabling the list.',
      );
  } else if (dest.endsWith('Properties')) {
    a.scope = val('scope');
    a.group = a.scope === 'Selected' ? num('group') : 0;
    if (a.scope === 'Selected' && !directory.rows.some((g) => g.id === a.group))
      return bad('Select a group.');
  } else if (dest.endsWith('Registration')) {
    a.register = yes('register');
    a.days = num('days');
    if (!Number.isInteger(a.days) || a.days < 0 || a.days > 730)
      return bad('Enter a whole number from 0 to 730 days.');
  } else if (dest.endsWith('Notifications')) {
    a.notify = yes('notify');
    a.admin = yes('admin');
  } else a.required = num('required');
  a.submitted = false;
  auth = a;
  done(action, dest);
}
function perUserTable(frame) {
  frame(
    '<p class="sub">Legacy · Per-user MFA</p><p lang="fi" class="sub">Enabled voi vaihtua rekisteröitymisen jälkeen tilaan Enforced. Rekisteröitymistä ei simuloida. Käyttäjäkohtainen Disabled ei sulje pois Conditional Accessin MFA-vaatimusta.</p><div class="row"><button id="enableM">Enable MFA</button><button id="disableM">Disable MFA</button><button id="enforceM">Enforce MFA</button></div><div class="row"><input type="search" id="mSearch" aria-label="Search users" placeholder="Search users"><select aria-label="MFA status" id="mFilter">' +
      authOpt(['All', ...statuses], 'All') +
      '</select></div><div class="scroll"><table><thead><tr><th>Select</th><th>Display name</th><th>User principal name</th><th>MFA status</th></tr></thead><tbody id="mRows"></tbody></table></div>',
  );
  const state = (u) => auth.mfa[u.id] || 'Disabled';
  const update = () => {
    const id = document.querySelector('[name=mUser]:checked')?.value,
      u = users.find((x) => x.id === id);
    ['enableM', 'disableM', 'enforceM'].forEach((k, i) => {
      $(k).disabled =
        !u ||
        !(i === 0 ? state(u) === 'Disabled' : i === 1 ? state(u) !== 'Disabled' : state(u) === 'Enabled');
      $(k).onclick = () => {
        const next = ['Enabled', 'Disabled', 'Enforced'][i],
          action = 'Set per-user MFA';
        form(
          action,
          '<p>' +
            esc(u.upn) +
            '</p><p>' +
            state(u) +
            ' → <b>' +
            next +
            '</b></p>' +
            (i === 2
              ? '<p>Use Enforced only for users who already registered for MFA. Registration is not simulated.</p>'
              : ''),
          ['Enable','Disable','Enforce'][i],
          () => {
            if (!allowed(action, u.upn, [7])) return;
            if (i === 1) delete auth.mfa[u.id];
            else auth.mfa[u.id] = next;
            done(action, u.upn + ' · ' + next);
          },
        );
      };
    });
  };
  const drawM = () => {
    const rows = users.filter(
      (u) =>
        norm(u.name + ' ' + u.upn).includes(norm($('mSearch').value)) &&
        ['All', state(u)].includes($('mFilter').value),
    );
    $('mRows').innerHTML =
      rows
        .map(
          (u) =>
            '<tr><td><input type="radio" name="mUser" value="' +
            u.id +
            '" aria-label="' +
            esc(u.name) +
            '"></td><td>' +
            esc(u.name) +
            '</td><td>' +
            esc(u.upn) +
            '</td><td>' +
            state(u) +
            '</td></tr>',
        )
        .join('') || '<tr><td colspan="4">No users found</td></tr>';
    update();
  };
  $('mRows').onchange = update;
  $('mSearch').oninput = drawM;
  $('mFilter').onchange = drawM;
  drawM();
}
