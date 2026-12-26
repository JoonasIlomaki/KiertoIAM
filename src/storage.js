function failed() {
  status(
    'Session only',
    'Automaattinen tallennus ei onnistu. Vie tiedot nyt valitsemalla Backup & reset → Export JSON. Uudelleenlataus voi palauttaa vanhan tilanteen.',
  );
}
// A file: page can occasionally reopen with an empty storage area on reload.
// Keep a same-tab fallback, isolated by path. Never substitute it for existing
// data, and discard it on reset or a conflicting change from another tab.
const reloadKey=storageKey+':reload:'+location.pathname;
function rememberReload(raw){
  try{
    if(raw===null)sessionStorage.removeItem(reloadKey);
    else if(sessionStorage.getItem(reloadKey)!==raw)sessionStorage.setItem(reloadKey,raw);
  }catch{try{sessionStorage.removeItem(reloadKey)}catch{}}
}
// The marker contains no directory data. A missing store on reload must not
// cause a dashboard render to silently persist a new, empty history.
function markSaved(value){
  try{
    if(Boolean(history.state?.kiertoSaved)!==value)
      history.replaceState(value?{kiertoSaved:true}:null,'');
  }catch{}
}
function startup() {
  try {
    lastRaw = localStorage.getItem(storageKey);
    if(lastRaw===null && (performance.getEntriesByType('navigation')[0]?.type==='reload'||history.state?.kiertoSaved)){
      let recent;
      try{recent=sessionStorage.getItem(reloadKey)}catch{}
      if(recent){
        try{
          const restored=unpack(recent);
          if(restored.version!==9)throw Error();
          restoreState(restored);
          save();
          if(!dirty)status('Saved locally','Selain avasi tyhjän tallennustilan. Tiedot palautettiin tämän välilehden kopiosta. Vie JSON-varmuuskopio.');
          return;
        }catch{rememberReload(null)}
      }
      if(history.state?.kiertoSaved){
        locked=true;
        status('Session only','Aiempi tallennus ei näy. Automaattinen tallennus on keskeytetty. Avaa tiedosto uudelleen samassa profiilissa tai palauta JSON-varmuuskopio.');
        return;
      }
    }
    if (lastRaw !== null) {
      try {
        restoreState(unpack(lastRaw));
      } catch {
        locked = true;
        status(
          'Session only',
          'Tallennettu tila on vioittunut tai väärää versiota. Alkutila avattiin muistiin. Palauta varmuuskopio tai valitse Reset Sandbox.',
        );
        return;
      }
    }
    const key = storageKey + ':test';
    localStorage.setItem(key, '1');
    const ok = localStorage.getItem(key) === '1';
    localStorage.removeItem(key);
    if (!ok) throw Error();
    markSaved(lastRaw!==null);rememberReload(lastRaw);
    status(lastRaw ? 'Saved locally' : 'Autosave on');
  } catch {
    failed();
  }
}
function save() {
  return persist(bundle(), false);
}
// Commit a replacement without touching the displayed directory first.
function persist(candidate, replace) {
  const reset = candidate === null;
  dirty = true;
  if (locked && !replace) return false;
  try {
    if (lastRaw === undefined) throw Error();
    if (localStorage.getItem(storageKey) !== lastRaw) {
      rememberReload(null);
      status(
        'Session only',
        'Toinen välilehti on muuttanut tietoja. Vie oma versiosi JSON-tiedostoon ennen sivun päivittämistä.',
      );
      return false;
    }
    const raw = reset ? null : JSON.stringify(candidate);
    if (reset) localStorage.removeItem(storageKey);
    else if(replace||raw!==lastRaw)localStorage.setItem(storageKey, raw);
    if (localStorage.getItem(storageKey) !== raw) throw Error();
    lastRaw = raw;
    markSaved(raw!==null);rememberReload(raw);
    dirty = false;
    locked = false;
    status(reset ? 'Autosave on' : 'Saved locally');
    return true;
  } catch {
    failed();
    return false;
  }
}
window.addEventListener('beforeunload', (event) => {
  if (dirty) {
    event.preventDefault();
    event.returnValue = true;
  }
});
function download() {
  const url = URL.createObjectURL(new Blob([JSON.stringify(bundle())], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'KiertoIAM-1.7-' + new Date().toISOString().replaceAll(':', '-') + '.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
$('backup').onclick = backup;
window.addEventListener('storage', (e) => {
  if (e.storageArea===localStorage && (e.key === storageKey || e.key === null) && localStorage.getItem(storageKey) !== lastRaw){
    rememberReload(null);
    status(
      'Session only',
      'Tiedot ovat muuttuneet toisessa välilehdessä. Vie omat muutoksesi ennen sivun päivittämistä.',
    );
  }
});

function bulkForm(){
  return '<h3>1. Download CSV template</h3><button id="template">Download</button><h3>2. Edit CSV file</h3><p>Use SIMULATION_ONLY in the password column. Do not enter real credentials.</p><h3>3. Upload your CSV file</h3><input id="csv" type="file" accept=".csv"><div id="report"></div>';
}
function bindBulk(update){
  $('template').onclick = () => {
    const a = document.createElement('a');
    a.download = 'KiertoIAM-users.csv';
    a.href = URL.createObjectURL(new Blob(['\uFEFF' + columns.join(',') + '\r\n'], { type: 'text/csv' }));
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  };
  $('csv').onchange = async (e) => {
    const input = e.target,
      file = input.files[0];
    update([]);
    $('submit').disabled = true;
    err('');
    $('report').textContent = '';
    if (!file) return;
    try {
      if (file.size > 1000000 || !file.name.toLowerCase().endsWith('.csv'))
        throw Error('Select a CSV file up to 1 MB.');
      const text = await file.text();
      if (!input.isConnected || file !== input.files[0]) return;
      const batch = parseBatch(text);
      update(batch);
      $('report').textContent =
        batch.length +
        ' users validated · ' +
        batch
          .slice(0, 3)
          .map((u) => u.upn)
          .join(', ');
      $('submit').disabled = false;
    } catch (ex) {
      if (input.isConnected && file === input.files[0]) err(ex.message);
    }
  };
}
function sample(valid) {
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([sampleText(valid)],{type:'text/csv'}));
  a.download = valid ? 'KiertoIAM-corrected.csv' : 'KiertoIAM-practice.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
function sampleButtons(prefix = '') {
  return (
    '<div class="samples"><button id="' +
    prefix +
    'badSample">Virheellinen CSV</button><button id="' +
    prefix +
    'okSample">Korjattu CSV</button></div>'
  );
}
function bindSample(prefix = '') {
  if ($(prefix + 'badSample')) {
    $(prefix + 'badSample').onclick = () => sample(false);
    $(prefix + 'okSample').onclick = () => sample(true);
  }
}
