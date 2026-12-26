// Canonical Conditional Access model. The same evaluator drives What If and scoring.
const CA = 'Conditional Access',
  caList = 'Policies',
  caTest = 'What If',
  caPages = [CA, caList, caTest];
const caStates = ['Report-only', 'On', 'Off'],
  allRes = 'All resources',
  caSingles = [...apps, 'Sway', 'Azure portal', 'Exchange Admin Center', 'Microsoft Office 365 Portal'],
  caSuites = new Map([
    ['Office 365', ['Exchange Online','SharePoint Online','Microsoft Teams','Sway','Microsoft Office 365 Portal']],
    ['Microsoft Admin Portals', ['Exchange Admin Center','Azure portal','Microsoft Office 365 Portal']]
  ]),
  caResources = [...caSingles, ...caSuites.keys()];
const targetsApp=(values, app)=>values.some(v=>v===app || caSuites.get(v)?.includes(app));
const namedRanges = new Map([['Depot · 192.0.2.0/24','192.0.2.0/24'],['Terminal · 203.0.113.128/25','203.0.113.128/25']]);
const caCountries=['Finland','Sweden','Germany','United States'];
const nets=['Any network',...namedRanges.keys(),...caCountries];
function inRange(ip,range){
 if(!ip)return false;
 const [base,bits]=range.split('/'),number=s=>s.split('.').reduce((n,x)=>n*256+Number(x),0);
 return Math.floor(number(ip)/2**(32-bits))===Math.floor(number(base)/2**(32-bits));
}
const caOptions = {
  platform: ['Windows', 'Android', 'iOS', 'macOS', 'Linux'],
  client: ['Browser', 'Mobile apps and desktop clients', 'Exchange ActiveSync clients', 'Other clients'],
  sign: ['None', 'Low', 'Medium', 'High'],
  risk: ['None', 'Low', 'Medium', 'High'],
};
const conditionLabels = {
  platform: 'Device platforms',
  client: 'Client apps',
  sign: 'Sign-in risk',
  risk: 'User risk',
};
const strength = ['Multifactor authentication', 'Passwordless MFA', 'Phishing-resistant MFA'];
const methodsCA = [
  'Password',
  'Password + SMS',
  'Password + Microsoft Authenticator',
  'Microsoft Authenticator (passwordless)',
  'Passkey (FIDO2)',
  'Windows Hello for Business',
];
const caBase = (id, name, extra = {}) => ({
  id,
  name,
  state: 'Report-only',
  include: [],
  exclude: [],
  resources: [],
  except: [],
  net: [],
  outside: [],
  platform: [],
  client: [],
  sign: [],
  risk: [],
  block: false,
  mfa: false,
  device: false,
  strength: '',
  join: 'AND',
  hours: 0,
  ...extra,
});
function newCA() {
  return {
    next: 7,
    review: false,
    test: null,
    rows: [
      caBase(1, 'Require MFA for admins', {
        include: ['Admins'],
        resources: [allRes],
        mfa: true,
        state: 'On',
      }),
      caBase(2, 'Block legacy authentication', {
        include: ['All users'],
        resources: [allRes],
        client: caOptions.client.slice(2),
        block: true,
        state: 'On',
      }),
      caBase(3, 'Require MFA for guests', { include: ['G9'], resources: ['Partner Hub'], mfa: true }),
      caBase(4, 'Require compliant devices', {
        include: ['G8'],
        exclude: ['U107'],
        resources: ['Fleet Manager'],
        outside: [nets[1]],
        platform: ['Windows'],
        client: ['Browser'],
        device: true,
        hours: 8,
      }),
      caBase(5, 'Protect finance', {
        include: ['G6'],
        resources: ['Finance Desk'],
        risk: ['High'],
        state: 'Off',
        block: true,
      }),
      caBase(6, 'Require MFA for pilot', {
        include: ['G10', 'G1'],
        resources: [allRes],
        state: 'On',
        strength: strength[2],
        sign: ['Medium', 'High'],
      }),
    ],
  };
}
let ca = newCA();
const validIP = (s) =>
  typeof s === 'string' &&
  s.split('.').length === 4 &&
  s.split('.').every((n) => /^(0|[1-9]\d{0,2})$/.test(n) && +n < 256);
const caFields = {
  resource: caSingles,
  country: ['', ...caCountries],
  ...caOptions,
  method: methodsCA,
  compliant: ['Yes', 'No'],
};
const validCase = (x) =>
  x &&
  Object.keys(x).length === Object.keys(caFields).length + 2 &&
  typeof x.uid === 'string' &&
  /^U\d{3,12}$/.test(x.uid) &&
  (x.ip==='' || validIP(x.ip)) &&
  Object.entries(caFields).every(([k, v]) => v.includes(x[k]));
function policyIssue(p) {
  if (!p.name.trim() || p.name.length > 100) return 'Enter a policy name (1–100 characters).';
  if (!p.include.length || !p.resources.length) return 'Assign users and target resources.';
  if (p.block && (p.mfa || p.device || p.strength || p.hours))
    return 'Block access cannot be combined with grant or session controls in this simulation.';
  if (p.mfa && p.strength) return 'Choose either multifactor authentication or an authentication strength.';
  if (!(p.block || p.device || p.mfa || p.strength || p.hours)) return 'Select a grant or session control.';
  if (!Number.isInteger(p.hours) || p.hours < 0 || p.hours > 8760)
    return 'Enter a whole number of hours (1–8760), or turn off sign-in frequency.';
  return '';
}
function validateCA(c, must) {
  must(
    c &&
      Object.keys(c).length === 4 &&
      Array.isArray(c.rows) &&
      c.rows.length <= 100 &&
      Number.isSafeInteger(c.next) &&
      c.next >= 7 &&
      c.next < 1e9 &&
      typeof c.review === 'boolean' &&
      (c.test === null || validCase(c.test)),
  );
  const ids = new Set(),
    names = new Set(),
    base = caBase(0, '');
  for (const p of c.rows) {
    must(
      p &&
        Object.keys(p).length === Object.keys(base).length &&
        Object.keys(base).every((k) => Object.hasOwn(p, k) && typeof p[k] === typeof base[k]),
    );
    must(
      Number.isInteger(p.id) &&
        p.id > 0 &&
        p.id < c.next &&
        !ids.has(p.id) &&
        !names.has(norm(p.name)) &&
        caStates.includes(p.state) &&
        ['AND', 'OR'].includes(p.join) &&
        ['', ...strength].includes(p.strength) &&
        !policyIssue(p),
    );
    ids.add(p.id);
    names.add(norm(p.name));
    for (const [k, values] of Object.entries({
      include: null,
      exclude: null,
      resources: [allRes, ...caResources],
      except: caResources,
      net: nets.slice(1),
      outside: nets.slice(1),
      ...caOptions,
    })) {
      const a = p[k];
      must(
        Array.isArray(a) &&
          a.length <= 2201 &&
          new Set(a).size === a.length &&
          a.every(
            (v) =>
              typeof v === 'string' &&
              (values
                ? values.includes(v)
                : v === 'Admins' || (v === 'All users' && k === 'include') || /^[GU]\d{1,12}$/.test(v)),
          ),
      );
    }
  }
}
function caTarget(key, c) {
  if (key === 'Admins') return 'Administrators';
  if (key.startsWith('G'))
    return c.directory.rows.find((g) => 'G' + g.id === key)?.name || key + ' (deleted)';
  if (key.startsWith('U')) return c.users.find((u) => u.id === key)?.name || key + ' (deleted)';
  return key;
}
function analyzeCA(c, x) {
  const u = c.users.find((u) => u.id === x.uid);
  if (!u || !validCase(x)) throw Error('Invalid simulation input');
  const matches = (t) =>
    t === 'All users' ||
    t === x.uid ||
    (t === 'Admins' && [...u.grants,...viaGroups(u,c.directory)].some((g) => g.kind === 'Active')) ||
    c.directory.rows.some((g) => 'G' + g.id === t && g.members.includes(x.uid));
  const network = (t) => t === x.country || (namedRanges.has(t) && inRange(x.ip,namedRanges.get(t)));
  const level = [0, 1, 1, 2, 3, 3][methodsCA.indexOf(x.method)];
  const results = c.ca.rows.map((p) => {
    const miss = [];
    if (!p.include.some(matches)) miss.push('User or group not included');
    if (p.exclude.some(matches)) miss.push('User or group excluded');
    if (!p.resources.includes(allRes) && !targetsApp(p.resources,x.resource))
      miss.push('Resource not included');
    if (targetsApp(p.except,x.resource)) miss.push('Resource excluded');
    const missingNetwork=t=>namedRanges.has(t)?!x.ip:!x.country;
    let unknown=false;
    if (p.net.length && !p.net.some(network)) {
      if(p.net.some(missingNetwork)) unknown=true;
      else miss.push('Network not included');
    }
    if (p.outside.some(network)) miss.push('Network excluded');
    else if(p.outside.some(missingNetwork))unknown=true;
    for (const k of Object.keys(caOptions))
      if (p[k].length && !p[k].includes(x[k])) miss.push(conditionLabels[k] + ' mismatch');
    const controls = [];
    if (p.mfa) controls.push(['MFA', level >= 1]);
    if (p.device) controls.push(['Compliant device', x.compliant === 'Yes']);
    if (p.strength) controls.push([p.strength, level > strength.indexOf(p.strength)]);
    const pass =
      !p.block &&
      (!controls.length || (p.join === 'AND' ? controls.every(([, v]) => v) : controls.some(([, v]) => v)));
    return {
      p,
      match: !miss.length && !unknown && p.state !== 'Off',
      incomplete: !miss.length && unknown && p.state !== 'Off',
      reason:
        p.state === 'Off'
          ? 'Off · not evaluated'
          : miss[0] || (unknown?'Missing network information':'All assignments and conditions match'),
      pass,
      additionalReasons: miss.slice(1),
      controls,
    };
  });
  const enforced = results.filter((r) => r.match && r.p.state === 'On'),
    periods = enforced.map((r) => r.p.hours).filter(Boolean);
  return {
    results,
    enforced,
    decision: enforced.some((r) => r.p.block)
      ? 'Block access'
      : results.some(r=>r.incomplete && r.p.state==='On')
        ? 'Incomplete inputs'
      : enforced.some((r) => !r.pass)
        ? 'Requirements not met'
        : enforced.length
          ? 'Requirements met'
          : 'No enforced policy',
    hours: periods.length ? Math.min(...periods) : 0,
  };
}
