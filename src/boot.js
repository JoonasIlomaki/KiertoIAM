$('files').onclick = () => {
  show(
    'CSV-aineistot',
    DEMO ? '<p lang="fi">Demossa voit kokeilla kahta valmista erää. Valitse All users → Bulk operations → Bulk create users.</p>' :
    '<p lang="fi">Valitse harjoitustiedosto. Virheellisessä erässä on yksi päällekkäinen UPN. Käytä vain kuvitteellisia tietoja.</p>' +
      sampleButtons(),
  );
  bindSample();
};
$('actor').onchange = () => {
  if (authPages.includes(page)||caPages.includes(page)) route();
  else queueGuide();
};
function launchSimulator(){
actors();
startup();
window.onhashchange = route;
route();
refreshGuide();
}
if(document.readyState==='complete')launchSimulator();
else window.addEventListener('load',launchSimulator,{once:true});
