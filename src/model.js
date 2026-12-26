// Canonical storage uses stable IDs; UI rows are projections of the current directory.
const templates = groups.map((g, i) => ({
  id: i + 1,
  name: g.name,
  type: g.type,
  desc: '',
  email: i < 10 ? '' : norm(g.name).replaceAll(' ', '') + '@' + domain,
  rule: '',
  protected: false,
  owners: [g.owner.id],
  members: g.members.map((u) => u.id),
  skus: [],
}));
const capacities = [40, 10, 5, 10, 15, 100];
const freshGroups = (list) => {
  const ids = new Set(list.map((u) => u.id));
  const rows = structuredClone(templates);
  for (const g of rows) for (const k of ['owners', 'members']) g[k] = g[k].filter((id) => ids.has(id));
  return { rows, next: 16, paid: products.map(() => []), overlap: '' };
};
let directory = freshGroups(users);
const rules = ['', 'user.userType -eq "Guest"', ...departments.map((d) => 'user.department -eq "' + d + '"')];
const memberIDs = (g, list) =>
  !g.rule
    ? g.members
    : list
        .filter((u) =>
          g.rule === rules[1] ? u.type === 'Guest' : g.rule === 'user.department -eq "' + u.department + '"',
        )
        .map((u) => u.id);
function reconcile(d, list) {
  const ids = new Set(list.map((u) => u.id));
  for (const g of d.rows) {
    g.members = memberIDs(g, list).filter((id) => ids.has(id));
    g.owners = g.owners.filter((id) => ids.has(id));
  }
  products.forEach((_, i) => {
    const direct = new Set(list.filter((u) => u.licenses.includes(i)).map((u) => u.id));
    const inherited = new Set(d.rows.filter((g) => g.skus.includes(i)).flatMap((g) => g.members));
    // Existing recipients keep their seats before new allocations.
    const queue = new Set([...d.paid[i].filter((id) => inherited.has(id)), ...inherited]);
    const all = new Set(direct);
    for (const id of queue) if (all.size < capacities[i]) all.add(id);
    d.paid[i] = [...queue].filter((id) => all.has(id));
  });
  if (!ids.has(d.overlap)) d.overlap = '';
}
const effective = (u, i) => u.licenses.includes(i) || directory.paid[i].includes(u.id);
function paths(u, i) {
  const result = u.licenses.includes(i) ? ['Direct'] : [];
  for (const g of directory.rows)
    if (g.skus.includes(i) && g.members.includes(u.id))
      result.push((effective(u, i) ? 'Inherited' : 'CountViolation') + ' · ' + g.name);
  return result;
}
function refreshDirectory() {
  reconcile(directory, users);
  if (directory.rows.some((g) => g.id >= 16 && g.name === 'Dispatch Plus' && g.skus.includes(3))) {
    const u = users.find((x) => x.upn.toLowerCase() === 'dominiquek@' + domain);
    if (u?.licenses.includes(3) && directory.paid[3].includes(u.id)) directory.overlap = u.id;
  }
  const byId = new Map(users.map((u) => [u.id, u]));
  groups.splice(
    0,
    groups.length,
    ...directory.rows.map((g) => ({
      ...g,
      owner: byId.get(g.owners[0]),
      members: g.members.map((id) => byId.get(id)),
    })),
  );
}
const uniqueArray = (a, allowed) =>
  Array.isArray(a) &&
  a.length <= allowed.size &&
  new Set(a).size === a.length &&
  a.every((v) => allowed.has(v));
function validateDirectory(d, list, must) {
  const ids = new Set(list.map((u) => u.id)),
    nums = new Set(),
    mails = new Set(),
    names = new Set();
  must(
    d &&
      Object.keys(d).sort().join() === 'next,overlap,paid,rows' &&
      Array.isArray(d.rows) &&
      d.rows.length <= 200 &&
      Number.isSafeInteger(d.next) &&
      d.next >= 16 &&
      d.next < 1e10,
  );
  must(d.overlap === '' || ids.has(d.overlap));
  must(Array.isArray(d.paid) && d.paid.length === products.length && d.paid.every((a) => uniqueArray(a, ids)));
  for (const g of d.rows) {
    must(
      Object.keys(g).filter(k=>k!=='grants').sort().join() === Object.keys(templates[0]).sort().join() &&
        Number.isInteger(g.id) &&
        g.id > 0 &&
        g.id < d.next &&
        !nums.has(g.id),
    );
    if(Object.hasOwn(g,'grants')){
      must(g.protected===true&&!g.rule&&Array.isArray(g.grants)&&new Set(g.grants.map(r=>r.role)).size===g.grants.length);
      for(const r of g.grants)must(Number.isInteger(r.role)&&r.role>=0&&r.role<roles.length&&(
        (r.kind==='Eligible'&&Object.keys(r).sort().join()==='kind,role')||
        (r.kind==='Active'&&Object.keys(r).sort().join()==='justification,kind,role'&&typeof r.justification==='string'&&r.justification.trim().length>0&&r.justification.length<=300)));
    }
    nums.add(g.id);
    must(
      typeof g.name === 'string' &&
        g.name.trim() === g.name &&
        g.name.length > 0 &&
        g.name.length <= 100 &&
        !names.has(norm(g.name)) &&
        typeof g.desc === 'string' &&
        g.desc.length <= 500,
    );
    names.add(norm(g.name));
    must(
      ['Microsoft 365', 'Security'].includes(g.type) &&
        typeof g.protected === 'boolean' &&
        rules.includes(g.rule) &&
        !(g.rule && g.protected),
    );
    must(
      typeof g.email === 'string' &&
        (g.type === 'Security' ? g.email === '' : validMail(g.email) && !mails.has(norm(g.email))),
    );
    mails.add(norm(g.email));
    must(
      uniqueArray(g.owners, ids) && uniqueArray(g.members, ids) && uniqueArray(g.skus, new Set(products.keys())),
    );
  }
  const normalized = structuredClone(d);
  reconcile(normalized, list);
  must(JSON.stringify(normalized) === JSON.stringify(d));
}
function validMail(email) {
  return (
    /^[a-z0-9_-]+(?:\.[a-z0-9_-]+)*@kiertologistiikka\.example$/i.test(email) &&
    email.split('@')[0].length <= 64
  );
}
