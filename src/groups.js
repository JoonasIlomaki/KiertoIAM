const groupAccess = (g) => (g?.protected ? [3] : [0, 5]);
const groupLabel = (g) => esc(g.name) + ' · G' + g.id;
const findPerson = (id) => users.find((u) => u.id === id);
const mailPart = (s) =>
  norm(s)
    .replace(/[^a-z0-9_-]/g, '')
    .slice(0, 64);
function groupTools() {
  const box = $('grid').parentElement;
  const create = page === 'Groups';
  box.insertAdjacentHTML(
    'afterbegin',
    '<div class="row"><button id="groupAction" class="primary">' +
      (create ? '+ New group' : '+ Assign licenses') +
      '</button></div><hr>',
  );
  $('groupAction').onclick = () => (create ? editGroup() : groupLicense());
}
function pathTable(u) {
  return (
    '<h3>Assignment paths</h3>' +
    products
      .map((p, i) =>
        paths(u, i).length
          ? '<div class="path"><b>' + p + '</b><br>' + paths(u, i).map(esc).join('<br>') + '</div>'
          : '',
      )
      .join('') +
    (!u.country ? '<small>Group licensing · Tenant usage location (Finland)</small>' : '')
  );
}
function people(k, ids = [], omit = []) {
  const label = k === 'owners' ? 'Owners' : 'Members';
  return (
    '<details class="people" id="' +
    k +
    '"><summary>' +
    label +
    ' · <span>' +
    ids.length +
    '</span> selected</summary><input type="search" placeholder="Search users" aria-label="Search ' +
    label +
    '"><div>' +
    users
      .filter((u) => !omit.includes(u.id))
      .map(
        (u) =>
          '<label><input type="checkbox" value="' +
          u.id +
          '" ' +
          (ids.includes(u.id) ? 'checked' : '') +
          '> ' +
          esc(u.name) +
          ' <small>' +
          esc(u.upn) +
          '</small></label>',
      )
      .join('') +
    '</div></details>'
  );
}
function wirePeople(k, open = false) {
  const el = $(k);
  el.open = open;
  el.querySelector('input[type=search]').oninput = (e) =>
    el
      .querySelectorAll('label')
      .forEach((l) => (l.hidden = !norm(l.textContent).includes(norm(e.target.value))));
  el.onchange = () => (el.querySelector('span').textContent = selectedPeople(k).length);
}
const selectedPeople = (k) => [...$(k).querySelectorAll('input:checked')].map((e) => e.value);
// The builder emits the same canonical rule strings as the 1.4 directory.
function bindRuleBuilder() {
  const panel=$('ruleEditor'), saved=$('rule'), open=$('editRule');
  function closeEditor() {
    panel.hidden=true;
    panel.replaceChildren();
    open.hidden=false;
    open.textContent=saved.value?'Edit dynamic query':'Add dynamic query';
    $('savedRule').textContent=saved.value;
    for(const id of ['submit','membership','protected'])$(id).disabled=prior[id];
    queueGuide();
  }
  const prior={};
  if(saved.value){
    open.textContent='Edit dynamic query';
    $('savedRule').textContent=saved.value;
  }
  open.onclick=()=>{
    for(const id of ['submit','membership','protected']){
      prior[id]=$(id).disabled;
      $(id).disabled=true;
    }
    open.hidden=true;
    $('error').textContent='';
    panel.hidden=false;
    panel.innerHTML='<h3>Dynamic membership rules</h3><p class="sub">Rule builder · Single expression</p>'+
      '<label>Property<select id="ruleProperty"><option value="">Select a property</option><option>userType</option><option>department</option></select></label>'+
      '<label>Operator<select id="ruleOperator"><option value="">Select an operator</option><option value="-eq">Equals</option></select></label>'+
      '<label>Value<select id="ruleValue"></select></label><h4>Rule syntax</h4><code id="rulePreview"></code>'+
      '<div class="row"><button id="ruleSave" class="primary">Save</button><button id="ruleDiscard">Discard</button></div>';
    const prop=$('ruleProperty'),op=$('ruleOperator'),value=$('ruleValue');
    const preview=()=>{
      const expr='user.'+prop.value+' '+op.value+' "'+value.value+'"';
      $('ruleSave').disabled=!rules.includes(expr);
      $('rulePreview').textContent=$('ruleSave').disabled?'—':expr;
      queueGuide();
    };
    const options=()=>{
      const choices=prop.value==='userType'?['Guest']:prop.value==='department'?departments:[];
      value.replaceChildren(new Option('Select a value',''),...choices.map(x=>new Option(x,x)));
      value.disabled=!choices.length;
      preview();
    };
    if(saved.value) {
      prop.value=saved.value===rules[1]?'userType':'department';
      op.value='-eq';
    }
    options();
    if(saved.value)value.value=saved.value.split('"')[1];
    prop.onchange=options;
    op.onchange=value.onchange=preview;
    $('ruleSave').onclick=()=>{
      saved.value=$('rulePreview').textContent;
      closeEditor();
      open.focus();
    };
    $('ruleDiscard').onclick=()=>{closeEditor();open.focus()};
    preview();
    prop.focus();
  };
}
function editGroup(g) {
  const action = g ? 'Update group' : 'Create group';
  if (!allowed(action, g?.name || 'Directory', g?groupAccess(g):[0,3,5])) return;
  const initialType = g?.type || 'Security';
  form(
    g ? 'Properties' : 'New group',
    '<label>Group type<select id="gtype" ' +
      (g ? 'disabled' : '') +
      '><option>Security</option><option>Microsoft 365</option></select></label>' +
      '<label>Group name *<input maxlength="100" id="gname"></label><label id="mailLabel">Group email address *<input id="gmail" maxlength="64">@' +
      domain +
      '</label>' +
      '<label>Group description<textarea maxlength="500" id="gdesc"></textarea></label>' +
      '<label><input type="checkbox" id="protected" ' +
      (g || !rights().includes(3) ? 'disabled' : '') +
      '> Microsoft Entra roles can be assigned to the group</label>' +
      '<label>Membership type<select id="membership"><option>Assigned</option><option>Dynamic User</option></select></label>' +
      '<section id="ruleLabel"><h3>Dynamic user members</h3><input type="hidden" id="rule">'+
      '<button class="link" id="editRule">Add dynamic query</button><code id="savedRule"></code><div id="ruleEditor" hidden></div></section>' +
      (g ? '' : people('owners') + people('members')),
    g ? 'Save' : 'Create',
    () => {
      const name = $('gname').value.trim(),
        type = $('gtype').value,
        protect = $('protected').checked;
      const email = type === 'Security' ? '' : $('gmail').value.trim().toLowerCase() + '@' + domain;
      const dynamic = $('membership').value === 'Dynamic User',
        rule = dynamic ? $('rule').value : '';
      if(g&&protect!==g.protected)return err('Role assignability cannot be changed after creation.');
      if (!allowed(action, name, protect ? [3] : [0, 5])) return;
      if (!g && directory.rows.length >= 200) return err('Training limit · 200 groups.');
      if (!name || directory.rows.some((x) => x !== g && norm(x.name) === norm(name)))
        return err('Enter a unique group name.');
      if (
        email &&
        (!validMail(email) ||
          directory.rows.some((x) => x !== g && x.email === email) ||
          users.some((u) => u.upn.toLowerCase() === email && email !== g?.email))
      )
        return err('Enter a valid, unused group email alias.');
      if (dynamic && (!rule || protect))
        return err('Select a dynamic rule. Role-assignable groups require Assigned membership.');
      const next = {
        id: g?.id || directory.next,
        name,
        type,
        email,
        desc: $('gdesc').value.trim(),
        protected: protect,
        rule,
        owners: g ? g.owners : selectedPeople('owners'),
        members: g ? g.members : dynamic ? [] : selectedPeople('members'),
        skus: g ? g.skus : [],
      };
      if (g) Object.assign(g, next);
      else {
        directory.rows.push(next);
        directory.next++;
      }
      done(action, name + ' · G' + next.id + ' · ' + type + ' · ' + (rule || 'Assigned'));
      if ($('local')) {
        $('local').value = name;
        $('local').oninput();
      }
    },
  );
  $('gtype').value = initialType;
  $('gname').value = g?.name || '';
  $('gdesc').value = g?.desc || '';
  $('gmail').value = g?.email.split('@')[0] || '';
  $('protected').checked = !!g?.protected;
  $('membership').selectedIndex = g?.rule ? 1 : 0;
  $('rule').value = g?.rule || '';
  bindRuleBuilder();
  let custom = !!g;
  $('gmail').oninput = () => (custom = true);
  $('gname').oninput = () => {
    if (!custom) $('gmail').value = mailPart($('gname').value);
  };
  function sync() {
    $('mailLabel').hidden = $('gtype').value === 'Security';
    if ($('protected').checked) $('membership').selectedIndex = 0;
    $('membership').disabled = $('protected').checked;
    $('ruleLabel').hidden = !$('membership').selectedIndex;
    if (!g) $('members').hidden = !$('ruleLabel').hidden;
  }
  $('membership').onchange = $('protected').onchange = $('gtype').onchange = sync;
  if (!g) {
    wirePeople('owners');
    wirePeople('members');
  }
  sync();
}
function groupPage(g, tab = 'Overview') {
  if(tab==='Assigned roles'&&g.protected)return assignments(roleGroup(g));
  const tabs = ['Overview', 'Properties', 'Members', 'Owners',...(g.protected?['Assigned roles']:[]), 'Licenses', 'Audit logs'];
  const nav =
    '<div class="row tabs">' +
    tabs
      .map(
        (t) => '<button data-gt="' + t + '" class="' + (t === tab ? 'selected' : '') + '">' + t + '</button>',
      )
      .join('') +
    '</div>';
  let content = '';
  if (tab === 'Overview')
    content =
      '<dl>' +
      Object.entries({
        'Group type': g.type,
        'Membership type': g.rule ? 'Dynamic User' : 'Assigned',
        'Group description': g.desc || '—',
        'Group email address': g.email || '—',
        'Dynamic rule': g.rule || '—',
        'Role assignable': g.protected ? 'Yes' : 'No',
        Members: g.members.length,
        Owners: g.owners.length,
        Licenses: g.skus.length,
      })
        .map(([k, v]) => '<dt>' + k + '</dt><dd>' + esc(v) + '</dd>')
        .join('') +
      '</dl><button id="deleteGroup" class="danger">Delete group</button>';
  if (tab === 'Members' || tab === 'Owners') {
    const k = tab.toLowerCase(),
      fixed = k === 'members' && g.rule;
    content =
      (fixed
        ? '<p>' + esc(g.rule) + '</p>'
        : '<button id="addPeople" class="primary">+ Add ' + k + '</button>') +
      (g[k].length
        ? g[k]
            .map(
              (id) =>
                '<div class="item"><span>' +
                esc(findPerson(id).name) +
                '<br><small>' +
                esc(findPerson(id).upn) +
                '</small></span>' +
                (fixed ? '' : '<button data-remove="' + id + '">Remove</button>') +
                '</div>',
            )
            .join('')
        : '<p>No ' + k + '</p>');
  }
  if (tab === 'Licenses')
    content =
      (g.skus.map((i) => '<div class="path">' + products[i] + licenseStatus(g, i) + '</div>').join('') ||
        '<p>No licenses assigned</p>') +
      '<button id="toBilling">Manage in Licenses & services →</button>';
  if (tab === 'Audit logs')
    content =
      events
        .filter((e) => e.Target.split(' · ').includes('G' + g.id))
        .map(
          (e) =>
            '<div class="path">' +
            esc(e.Activity + ' · ' + e.Result) +
            '<br>' +
            esc(e.Target) +
            '<br><small>' +
            esc(e.Time + ' · ' + e.Actor) +
            '</small></div>',
        )
        .join('') || '<p>No events</p>';
  show(groupLabel(g), nav + content);
  document
    .querySelectorAll('[data-gt]')
    .forEach(
      (b) => (b.onclick = () => (b.dataset.gt === 'Properties' ? editGroup(g) : groupPage(g, b.dataset.gt))),
    );
  if ($('toBilling'))
    $('toBilling').onclick = () => {
      location.hash = 'Licenses';
      route();
    };
  if ($('deleteGroup'))
    $('deleteGroup').onclick = () =>
      form(
        'Delete group?',
        groupLabel(g) + '<p>This removes group memberships and inherited license paths.</p>',
        'Delete',
        () => {
          if (!allowed('Delete group', g.name, groupAccess(g))) return;
          if(auth.group===g.id && auth.scope==='Selected')return err('Training safeguard: change the Password reset scope before deleting this group.');
directory.rows.splice(directory.rows.indexOf(g), 1);
          done('Delete group', g.name + ' · G' + g.id);
        },
      );
  if ($('addPeople'))
    $('addPeople').onclick = () => {
      const k = tab.toLowerCase();
      form('Add ' + k, people(k, [], g[k]), 'Select', () => changePeople(g, k, selectedPeople(k), true));
      wirePeople(k, true);
    };
  document
    .querySelectorAll('[data-remove]')
    .forEach(
      (b) =>
        (b.onclick = () =>
          form(
            'Remove from ' + tab + '?',
            esc(findPerson(b.dataset.remove).upn) + ' · ' + groupLabel(g),
            'Remove',
            () => changePeople(g, tab.toLowerCase(), [b.dataset.remove], false),
          )),
    );
}
function changePeople(g, k, ids, add) {
  const action = (add ? 'Add ' : 'Remove ') + k,
    target =
      g.name +
      ' · G' +
      g.id +
      ' · ' +
      ids
        .map((id) => findPerson(id).upn)
        .join(', ')
        .slice(0, 350);
  if (!allowed(action, target, groupAccess(g))) return;
  if (!ids.length) return err('Select at least one user.');
  if (g.rule && k === 'members') return err('Dynamic membership is read-only.');
  g[k] = add ? [...new Set([...g[k], ...ids])] : g[k].filter((id) => !ids.includes(id));
  done(action, target);
  groupPage(g, k === 'members' ? 'Members' : 'Owners');
}
function licenseStatus(g, i) {
  const failed = g.members.filter((id) => !directory.paid[i].includes(id));
  return (
    '<br><small>' +
    (g.members.length - failed.length) +
    ' / ' +
    g.members.length +
    ' assigned</small>' +
    (failed.length
      ? '<p class="issue">CountViolation · ' + failed.map((id) => esc(findPerson(id).upn)).join(', ') + '</p>'
      : '')
  );
}
function productGroups(i) {
  show(
    products[i],
    '<div class="row tabs"><button id="productUsers">Users</button><button class="selected">Groups</button></div><button id="assignGroup" class="primary">+ Assign licenses</button>' +
      (directory.rows
        .filter((g) => g.skus.includes(i))
        .map(
          (g) =>
            '<div class="path"><strong>' +
            groupLabel(g) +
            '</strong>' +
            licenseStatus(g, i) +
            '<div class="row"><button data-unlicense="' +
            g.id +
            '">Unassign licenses</button></div></div>',
        )
        .join('') || '<p>No groups assigned</p>'),
  );
  $('productUsers').onclick = () => record('Licenses', data.Licenses[i]);
  $('assignGroup').onclick = () => groupLicense(i);
  document.querySelectorAll('[data-unlicense]').forEach(
    (b) =>
      (b.onclick = () => {
        const g = directory.rows.find((g) => g.id === +b.dataset.unlicense);
        form('Unassign licenses?', groupLabel(g) + ' · ' + products[i], 'Unassign', () =>
          changeGroupLicense(g, i, false),
        );
      }),
  );
}
function groupLicense(i = 0) {
  form(
    'Assign licenses',
    '<label>Product<select id="gsku">' +
      products.map((p, n) => '<option value="' + n + '">' + p + '</option>').join('') +
      '</select></label><label>Groups<input id="searchGroups" type="search" placeholder="Search groups"></label><select aria-label="Groups" id="gpick" size="7"></select><p class="sub">Each member uses at most one seat per product. Missing usage location defaults to Finland.</p>',
    'Assign licenses',
    () => {
      const g = directory.rows.find((g) => g.id === +$('gpick').value);
      if (!g) return err('Select a group.');
      changeGroupLicense(g, +$('gsku').value, true);
    },
  );
  $('gsku').value = i;
  function filter() {
    $('gpick').innerHTML = directory.rows
      .filter(
        (g) => !g.skus.includes(+$('gsku').value) && norm(g.name).includes(norm($('searchGroups').value)),
      )
      .map((g) => '<option value="' + g.id + '">' + groupLabel(g) + '</option>')
      .join('');
    $('gpick').selectedIndex = -1;
  }
  $('gsku').onchange = $('searchGroups').oninput = filter;
  filter();
}
function changeGroupLicense(g, i, add) {
  const action = add ? 'Assign group license' : 'Unassign group license',
    target = g.name + ' · G' + g.id + ' · ' + products[i];
  if (!allowed(action, target, [0, 1, 5])) return;
  g.skus = add ? [...new Set([...g.skus, i])] : g.skus.filter((x) => x !== i);
  done(action, target);
  productGroups(i);
}
function userGroups(u) {
  const assigned = directory.rows.filter((g) => g.members.includes(u.id));
  show(
    'Groups',
    '<p>' +
      esc(u.upn) +
      '</p><button id="addMembership" class="primary">+ Add memberships</button>' +
      (assigned
        .map(
          (g) =>
            '<div class="item"><button class="link" data-open-group="' +
            g.id +
            '">' +
            groupLabel(g) +
            '</button><small>' +
            (g.rule ? 'Dynamic User' : 'Assigned') +
            '</small></div>',
        )
        .join('') || '<p>No memberships</p>'),
  );
  document
    .querySelectorAll('[data-open-group]')
    .forEach((b) => (b.onclick = () => groupPage(assigned.find((g) => g.id === +b.dataset.openGroup))));
  $('addMembership').onclick = () => {
    const list = directory.rows.filter((g) => !g.rule && !assigned.includes(g));
    form(
      'Add memberships',
      '<p>' +
        esc(u.upn) +
        '</p><label>Search groups<input type="search" id="queryGroup"></label><select aria-label="Select group" size="8" id="chooseGroup"></select>',
      'Select',
      () => {
        const g = list.find((x) => x.id === +$('chooseGroup').value);
        if (!g) return err('Select a group.');
        changePeople(g, 'members', [u.id], true);
      },
    );
    $('queryGroup').oninput = () => {
      $('chooseGroup').innerHTML = list
        .filter((g) => norm(g.name).includes(norm($('queryGroup').value)))
        .map((g) => '<option value="' + g.id + '">' + groupLabel(g) + '</option>')
        .join('');
      $('chooseGroup').selectedIndex = -1;
    };
    $('queryGroup').oninput();
  };
}
