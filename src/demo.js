// The demo does not include the local persistence or backup modules.
function startup(){ status('Demo · In memory'); }
function save(){ cache(); return true; }
$('backup').onclick=()=>{
  if (!confirm('Aloitetaanko demo alusta? Kaikki tämän sivun harjoitukset ja luonnokset poistuvat.')) return;
  book=blankBook();
  sandbox=initial(-1);
  loadDirectory(sandbox,-1);
  navigateHome();
};

function bulkForm(){
  return '<label>Training dataset<select id="csv"><option value="">Select…</option><option value="bad">Practice CSV · duplicate UPN</option><option value="ok">Corrected CSV</option></select></label><p lang="fi">Verkkodemossa käytetään vain harjoitusaineistoja. Tarkista erä ennen tuontia.</p><div id="report" role="status"></div>';
}
function bindBulk(update){
    $('csv').onchange = () => {
      update([]);
      $('submit').disabled = true;
      $('report').textContent = '';
      err('');
      const selected = $('csv').value;
      if (!selected) return;
      try {
        const batch = parseBatch(sampleText(selected === 'ok'));
        update(batch);
        $('report').textContent = batch.length + ' users validated · ' + batch.map(u=>u.upn).join(', ');
        $('submit').disabled = false;
      } catch (ex) { err(ex.message); }
    };
}
function sampleButtons(){return '<p lang="fi">Käytä valmista harjoitusaineistoa.</p>'}
function bindSample(){}
