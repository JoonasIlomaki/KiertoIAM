// Schema 9 adds report documents, optional profile/group properties and two products.
function bundle() {
  cache();
  return { format: 'KiertoIAM', version: 9, app: '1.6', sandbox, book, active };
}
function unpack(text) {
  const raw = JSON.parse(text);
  const v9=raw?.version===9, current = v9 || raw?.version === 8, hasCA = current || raw?.version === 7,
    latest = hasCA || raw?.version === 6,
    modern = latest || raw?.version === 5,
    size = v9 ? 25 : hasCA ? 24 : latest ? 20 : modern ? 10 : 5;
  const old = raw?.version === 3;
  if (!modern && !old && raw?.version !== 4) return { legacy: true, sandbox: decode(text), active: -1 };
  const must = (ok) => {
    if (!ok) throw Error('Invalid learning data');
  };
  const keys = (o, list) =>
    must(
      o &&
        typeof o === 'object' &&
        !Array.isArray(o) &&
        Object.keys(o).length === list.length &&
        list.every((k) => Object.hasOwn(o, k)),
    );
  keys(raw, ['format', 'version', 'app', 'sandbox', 'book', 'active']);
  must(raw.app === (v9 ? '1.6' : current ? '1.5' : hasCA ? '1.4' : latest ? '1.3' : modern ? '1.1' : '1.0') && raw.format === 'KiertoIAM');
  const read = (d) => {
    must(d?.version === 3);
    // Old group-as-app simulations cannot be reused as individual resource evidence.
    if (!current && hasCA && d.ca?.test?.resource==='Microsoft Admin Portals') d.ca.test=null;
    return decode(JSON.stringify(d), true, modern, latest, hasCA,v9);
  };
  raw.sandbox = read(raw.sandbox);
  keys(raw.book, ['past', 'slots']);
  const { past, slots } = raw.book;
  must(Array.isArray(past) && past.length <= 500 && Array.isArray(slots) && slots.length === size);
  while (slots.length < 25) slots.push(null);
  const stat = ['index', 'when', 'time', 'hints', 'checks', 'errors', 'passed'];
  function verify(r) {
    must(
      stat.slice(0, -1).every((k) => Number.isSafeInteger(r[k]) && r[k] >= 0) &&
        r.index < size &&
        r.when < 8640000000000000 &&
        typeof r.passed === 'boolean' &&
        r.checks >= r.errors,
    );
  }
  for (const r of past) {
    keys(r, stat);
    verify(r);
  }
  slots.forEach((r, i) => {
    if (r === null) return;
    if (old) {
      keys(r, [...stat, 'open', 'copy', 'imported']);
      // RC1 recorded help usage but not the selected starting mode.
      r.guided = r.open;
      r.counted = false;
    }
    keys(r, [...stat, 'open', 'copy', 'imported', 'guided', 'counted']);
    must(typeof r.guided === 'boolean' && typeof r.counted === 'boolean');
    verify(r);
    must(r.index === i && typeof r.open === 'boolean' && (!r.open || r.hints > 0));
    r.copy = read(r.copy);
    must(
      Array.isArray(r.imported) &&
        r.imported.length <= r.copy.users.length &&
        new Set(r.imported).size === r.imported.length,
    );
    const ids = new Set(r.copy.users.map((u) => u.id));
    must(r.imported.every((id) => ids.has(id)));
    must(r.passed === !grade(i, r.copy, r.imported));
  });
  must(
    raw.active === -1 ||
      (Number.isInteger(raw.active) && raw.active >= 0 && raw.active < size && slots[raw.active]),
  );
  return raw;
}
function restoreState(obj) {
  if (!obj.legacy) book = obj.book;
  sandbox = obj.sandbox;
  loadDirectory(obj.active === -1 ? sandbox : book.slots[obj.active].copy, obj.active);
}
function backup() {
  cache();
  show(
    'Backup & reset',
    '<p class="guide" lang="fi">Tallenna kopio ennen selaimen tai tiedoston vaihtamista. Kopio on selväkielinen. Käytä vain kuvitteellisia tietoja.</p><h2>Export all data</h2><p>Sandbox · ' +
      sandbox.users.length +
      ' users &nbsp; / &nbsp; Harjoitukset · ' +
      book.slots.filter(Boolean).length +
      ' exercises</p><p lang="fi">Sisältää myös luonnokset, lokit ja oppimishistorian. Älä jaa tätä tiedostoa.</p><button class="primary" id="export">Export JSON</button><hr><h2>Restore backup</h2><p lang="fi">Alpha 3 ja Beta korvaavat vain Sandboxin. V1.0 / V1.1 / V1.3 / V1.4 / V1.5 / V1.6–1.7 korvaa myös harjoitukset ja historian.</p><input type="file" id="file" aria-label="Select backup" accept=".json,application/json"><div id="preview" aria-live="polite"></div><hr><h2>Reset options</h2><p lang="fi">Sandboxin palautus säilyttää harjoitukset. Yksittäisen tehtävän voi uusia oppimisnäkymästä.</p><div class="row"><button id="reset">Reset Sandbox</button><button class="danger" id="wipe">Clear V1.6–1.7 data</button></div>',
  );
  $('export').onclick = download;
  $('reset').onclick = () => confirmReplace(null);
  $('wipe').onclick = () => confirmReplace(null, true);
  // A different file path can have a different storage area. Always keep JSON import available.
  try {
    for (const [schema, label, id] of [[8,'1.5','review15'],[7,'1.4 / 1.4.1','review14'],[6,'1.3','reviewLocal']]) {
      const key='KiertoIAM:directory:v'+schema;
      if(localStorage.getItem(key)===null)continue;
      $('file').insertAdjacentHTML('beforebegin','<div class="row"><button id="'+id+'">Review local '+label+' backup</button></div>');
      $(id).onclick=()=>{
        try {
          const state=unpack(localStorage.getItem(key));
          if(state.version!==schema)throw Error();
          confirmReplace(state);
        } catch {
          $('preview').textContent='Paikallisen kopion lukeminen epäonnistui. Käytä JSON-varmuuskopiota.';
        }
      };
    }
  } catch {
    /* JSON import still works with blocked storage */
  }
  $('file').onchange = async (e) => {
    const picker = e.target,
      file = picker.files[0],
      preview = $('preview');
    preview.textContent = '';
    if (!file) return;
    try {
      if (file.size > 96000000) throw Error();
      const state = unpack(await file.text());
      if (picker.files[0] !== file || !preview.isConnected) return;
      preview.innerHTML =
        '<div class="guide"><b>' +
        esc(state.legacy ? state.sandbox.app : 'V' + state.app) +
        ' · Sandbox · ' +
        state.sandbox.users.length +
        ' users</b><p lang="fi">' +
        (state.legacy
          ? 'Harjoituskopiot säilyvät.'
          : 'Korvaa myös historian ja harjoitukset. Kopiossa on ' +
            state.book.slots.filter(Boolean).length +
            ' tehtävää.') +
        '</p><button id="reviewRestore">Review restore</button></div>';
      $('reviewRestore').onclick = () => confirmReplace(state);
    } catch {
      if (picker.files[0] === file)
        preview.textContent =
          'Virheellinen, liian suuri tai yhteensopimaton varmuuskopio. Nykyisiä tietoja ei muutettu.';
    }
  };
}
function confirmReplace(state, wipe = false) {
  const msg = wipe
    ? 'Poistaa tämän tiedoston tai sivuston V1.6–1.7-tallennuksesta paikallisen Sandboxin, kaikki harjoitukset ja oppimishistorian tästä selaimesta. Ladatut tiedostot säilyvät.'
    : !state
      ? 'Sandbox palautuu alkutilaan (50 käyttäjää). Harjoitukset ja niiden historia säilyvät.'
      : state.legacy
        ? 'Kopio korvaa vain Sandboxin. Harjoitukset säilyvät.'
        : 'Tämä korvaa Sandboxin, kaikki harjoitukset, lokit ja historian.';
  show(
    state ? 'Restore backup?' : wipe ? 'Clear V1.6–1.7 data?' : 'Reset Sandbox?',
    '<p lang="fi">' +
      msg +
      ' Voit ensin ladata nykyisen version.</p><button id="export">Export JSON</button><hr><div class="row"><button id="replace" class="danger">' +
      (state ? 'Restore' : wipe ? 'Erase all' : 'Reset') +
      '</button><button id="cancel">Cancel</button></div>',
  );
  $('export').onclick = download;
  $('cancel').onclick = backup;
  $('replace').onclick = () => {
    cache();
    const next = state || {legacy:true, sandbox:initial(-1), active:-1};
    // Schema 9 is shared with 1.6.x. Legacy imports replace only the Sandbox.
    const candidate = wipe ? null : {format:'KiertoIAM',version:9,app:'1.6',
      sandbox:next.sandbox,book:next.legacy?book:next.book,active:next.active};
    if (!persist(candidate, true)) {
      $('replace').disabled=true;
      const warning=document.createElement('p');
      warning.id='replaceFailure';
      warning.setAttribute('role','alert');
      warning.lang='fi';
      warning.textContent='Toimintoa ei vahvistettu. Nykyinen näkymä säilytettiin. '+$('warning').textContent+
        ' Sulje muut välilehdet. Tarkista tiedot uudelleenlatauksen jälkeen ennen uutta yritystä.';
      $('replace').before(warning);
      return;
    }
    if (wipe) book = blankBook();
    restoreState(next);
    navigateHome();
    $('view').insertAdjacentHTML(
      'afterbegin',
      '<div class="guide" role="status">' +
        (state ? 'Backup restored' : wipe ? 'Environment reset' : 'Sandbox reset') +
        (dirty ? ' · Session only' : '') +
        '</div>',
    );
  };
}
