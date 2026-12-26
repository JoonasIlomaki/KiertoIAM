// Configuration report. A saved submission, its editable draft and its assessment are independent.
function emptyReport(){return {saved:{},draft:{},checked:false}}
let reportDoc=emptyReport();
const reviewCase={...caScenario,uid:'U107',ip:'198.51.100.87',sign:'Low',risk:'None',method:'Passkey (FIDO2)',compliant:'No'};
const reviewFacts=[
 ['User / Group','Arvi Koski · SG-Drivers'],
 ['Policy','Require compliant devices'],
 ['What If · User / Target resource','Eero Laakso · Fleet Manager'],
 ['IP address / Country','198.51.100.87 · Finland'],
 ['Device platform / Client app','Windows · Browser'],
 ['Sign-in risk / User risk','Low · None'],
 ['Authentication method / Device compliant','Passkey (FIDO2) · No']
];
lessons.push({name:'Configuration Review',subject:'Kuljetusosaston sisäinen auditointi',
 brief:'Olet uusi IAM-asiantuntija. Tarkasta Arvin käyttöoikeudet ja organisaation suojausasetukset. Selvitä erikseen Eeron työaseman tilanne What If -analyysillä. Täytä KiertoIAM Configuration Report, tallenna havainnot ja tarkista tulos. Älä muuta hakemistoa tai käytäntöjä.',
 facts:reviewFacts,questions:null,role:4,views:[],
 why:'Sisäisessä tarkastuksessa kirjataan nykytila. Ryhmän jäsenyys ei yksin kerro, soveltuuko käytäntö työntekijään.',
 reason:'Global Reader sopii nykytilan tarkastamiseen. Harjoituskopio on suojattu muutoksilta.',
 proof:'Raportti vastaa hakemistoa ja Eeron analyysiä. Tarkastit nykytilan muuttamatta ympäristöä.'});
const reportFields=[
 ['job','01 · User','Arvi Koski · Työnimike (Job title)'],
 ['usage','01 · User','Käyttömaa (Usage location)'],
 ['license','01 · User','Business Basic · määritystapa (Assignment paths)',['None','Direct','Inherited','Direct + Inherited']],
 ['owner','02 · Groups','SG-Drivers · Omistajat (Owners), näyttönimet pilkuin'],
 ['members','02 · Groups','Jäsenmäärä (Members)','number'],
 ['threshold','03 · Password Protection','Lukituskynnys (Lockout threshold)','number'],
 ['seconds','03 · Password Protection','Lukituksen kesto (Lockout duration in seconds)','number'],
 ['custom','03 · Password Protection','Oma kieltolista käytössä (Enforce custom list)',['Yes','No']],
 ['scope','04 · SSPR','Palautuksen kohdistus (Self service password reset enabled)',scopes],
 ['required','04 · SSPR','Vaadittu määrä (Number of methods required to reset)','number'],
 ['methods','04 · SSPR','Käytössä olevat menetelmät (Authentication methods policy), valitse kaikki','multi'],
 ['network','05 · MFA','Luotettu IPv4-verkko (Trusted IPs, CIDR)'],
 ['state','06 · Conditional Access','Require compliant devices · tila (Enable policy)',['Off','On','Report-only']],
 ['on','07 · What If','Eero · soveltuvien On-käytäntöjen lukumäärä','number'],
 ['observe','07 · What If','Eero · soveltuvien Report-only-käytäntöjen lukumäärä','number'],
 ['applies','07 · What If','Soveltuuko Require compliant devices Eeroon? (Applies)',['Yes','No']],
 ['decision','07 · What If','Yhteistulos (KiertoIAM · Control check)',['Block access','Requirements met','Requirements not met','No enforced policy','Incomplete inputs']]
];
const reviewKeys=reportFields.map(f=>f[0]);
function validateReport(doc,must){
 must(doc && Object.keys(doc).sort().join()==='checked,draft,saved' && typeof doc.checked==='boolean');
 for(const a of [doc.saved,doc.draft]){
  must(a && typeof a==='object'&&!Array.isArray(a));
  for(const [k,v] of Object.entries(a)){
   must(reviewKeys.includes(k));
   const t=reportFields.find(f=>f[0]===k)[3];
   must(t==='multi'?Array.isArray(v)&&new Set(v).size===v.length&&v.every(s=>methodsList.includes(s)):
    typeof v==='string' && v.length<=300 && (!Array.isArray(t)||!v||t.includes(v)));
  }
 }
}
function reviewValues(c,scenario){
 const user=id=>c.users.find(u=>u.id===id), u=user('U106'), g=c.directory.rows.find(r=>r.id===8), a=c.auth;
 const p=c.ca.rows.find(r=>r.id===4), result=user(scenario.uid)?analyzeCA(c,scenario):null;
 const yes=v=>v?'Yes':'No', direct=u?.licenses.includes(0), inherited=c.directory.paid[0].includes('U106');
 return {job:u?.job,usage:u?.country,license:direct?(inherited?'Direct + Inherited':'Direct'):(inherited?'Inherited':'None'),
  owner:g?.owners.map(id=>user(id)?.name).sort().join(', '),members:g?.members.length,
  threshold:a.threshold,seconds:a.seconds,custom:yes(a.custom),scope:a.scope,required:a.required,
  methods:methodsList.filter((v,i)=>a.methods[i]).sort(),network:a.network,state:p?.state,
  on:result?.enforced.length,observe:result?.results.filter(r=>r.match&&r.p.state==='Report-only').length,
  applies:yes(result?.results.some(r=>r.p.id===4&&r.match)),decision:result?.decision};
}
function assessReport(c,answers,scenario=reviewCase){
 const values=reviewValues(c,scenario);
 const normalize=(key,v)=>{
  if(Array.isArray(v))return JSON.stringify([...v].sort());
  const s=String(v??'').trim().toLowerCase().replace(/\s+/g,' ');
  return key==='owner'?s.split(',').map(t=>t.trim()).sort().join(','):s;
 };
 return reportFields.map(([key,area,label])=>{
  const v=answers[key], missing=Array.isArray(v)?!v.length:!String(v??'').trim();
  return {key,area,label,missing,ok:!missing&&normalize(key,v)===normalize(key,values[key])};
 });
}
function reviewBaseline(c){
 const {seen,answers,submitted,...settings}=c.auth;
 const sort=x=>Array.isArray(x)?x.map(sort):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,sort(x[k])])):x;
 return JSON.stringify(sort([c.users,c.serial,c.directory,settings,c.ca.rows,c.ca.next]));
}
function reviewFeedback(c,guided,lab){
 if(lab){
  if(c.events.some(e=>e.Result==='Success')||reviewBaseline(c)!==reviewBaseline(initial(24)))
   return 'Hakemistoa tai asetuksia on muutettu. Uusi tarkastustehtävä puhtaalla kopiolla.';
  const wrong=Object.keys(reviewCase).filter(k=>reviewCase[k]!==c.ca.test?.[k]);
  if(wrong.length)return 'Suorita What If Eeron tiedoilla.'+(guided&&c.ca.test?' Tarkista '+wrong.map(k=>scenarioNames[k]).join(', ')+'.':'');
 }
 const rows=assessReport(c,c.reportDoc.saved), miss=rows.filter(r=>r.missing), errors=rows.filter(r=>!r.ok&&!r.missing);
 if(!miss.length&&!errors.length)return '';
 const first=errors[0]||miss[0];
 return 'Puuttuu '+miss.length+' / '+rows.length+'. Korjattavaa '+errors.length+'. Tarkista '+(guided?first.label:first.area)+'.';
}
function gradeReview(c,guided){
 return c.reportDoc.checked?reviewFeedback(c,guided,true):'Tallenna Configuration Report ja tarkista tulos.';
}
// A field selects a source, never a prefilled answer. Selection is local UI state.
const reportFocus=new WeakMap();
function reportHint(){
 const unfinished=reportFields.find(([key])=>!reportDoc.draft[key]?.length);
 const key=reportFocus.get(reportDoc)||unfinished?.[0];
 const doc=$('configDialog').open;
 const nav=(name,root='nav')=>document.querySelector(root+' a[href="#'+encodeURIComponent(name)+'"]');
 const locate=(root,tab,selector)=>{
  if($('panel').open)return document.querySelector('#paneContent form button');
  if($('m365').className==='on')return $('entra');
  if(page===tab||(page===resetPage&&key==='scope'))return document.querySelector(selector);
  return nav(tab,'.authTabs')||nav(root);
 };
 const entry=(id,text)=>[id,text];
 if(!key)return entry($(doc?(pendingReport()?'docSave':'docCheck'):'openReport'),'Vahvista vastaukset valitsemalla Save. Tarkista myös Eeron What If -ajo ja valitse Tarkista tulos.');
 const title=reportFields.find(f=>f[0]===key)[2];
 const finish=(target,path)=>entry(target||null,path+(doc?'':' Avaa Configuration Report ja kirjaa havainto.'));
 if(['job','usage','license','members','owner'].includes(key)){
  const group=['owner','members'].includes(key), root=group?'Groups':'Users';
  const name=group?'SG-Drivers':'Arvi Koski', field=({job:'Job title',usage:'Usage location',license:'Assignment paths · Business Basic',members:'Members',owner:'Owners'})[key];
  const btn=[...document.querySelectorAll('#view td button')].find(el=>el.textContent.trim()===name);
  const target=$('panel').open?document.querySelector('[data-gt="'+field+'"]')||$('heading'):
    $('m365').className==='on'?$('entra'):page===root?btn||$('local'):nav(root);
  return finish(target,'All '+root.toLowerCase()+' → '+name+' → '+field+'.');
 }
 if(['threshold','seconds','custom'].includes(key))
  return finish(locate(methods,pp,'#au-'+key),'Authentication methods → Password protection → '+title+'.');
 if(key==='scope')return finish(locate(resetPage,resetPage+' | Properties','#au-scope'),'Password reset → Properties. Lue Self service password reset enabled.');
 if(key==='required')return finish(locate(resetPage,resetPage+' | Authentication methods','#au-required'),'Password reset → Authentication methods. Lue Number of methods required to reset.');
 if(key==='methods')return finish(locate(methods,methods,'.auth table'),'Authentication methods → Policies. Valitse raporttiin kaikki menetelmät, joiden Enabled-sarakkeessa lukee Yes.');
 if(key==='network')return finish(locate(mfaPage,service,'.auth h3:nth-of-type(2)'),'Multifactor authentication → Additional cloud-based MFA settings → Trusted IPs. Kirjaa verkko CIDR-muodossa.');
 if(key==='state')return finish($('pName')?.dataset.policy==='4'?document.querySelector('[name=pState]:checked'):locate(CA,caList,'[data-edit="4"]'),'Conditional Access → Policies → Require compliant devices. Lue Enable policy.');
 const explain={on:'Laske soveltuvat On-rivit.',observe:'Laske soveltuvat Report-only-rivit.',applies:'Tarkista, missä tulostaulukossa Require compliant devices näkyy.',decision:'Lue Control check -yhteistulos.'};
 const target=page===caTest?($('caOutput')?.childElementCount?$('caOutput'):$('runCA')):page===caList?$('whatIf'):locate(CA,caList,'#whatIf');
 return finish(target,'Conditional Access → Policies → What If. Käytä Eeron lähtötietoja. '+explain[key]);
}
function syncReportGuide(){
 const hint=$('docHint');
 if(!hint)return;
 const guided=active===24 && run().open && !run().passed;
 hint.hidden=!guided;
 if(guided){
  const next=reportHint()[1];
  if(hint.textContent!==next)hint.textContent=next;
 }else hint.textContent='';
}
const pendingReport=()=>JSON.stringify(reportDoc.saved)!==JSON.stringify(reportDoc.draft);
function verifyReport(){
 if(pendingReport()){openReport();$('docMsg').textContent='Luonnoksessa on muutoksia. Valitse Save ennen tarkistusta.';return}
 reportDoc.checked=true;
 if(active===24)evalNow();
 const msg=active===24?feedback:reviewFeedback(pack(),false,false);
 if($('configDialog').open){
  if(active===24&&run().open){
   const issue=assessReport(pack(),reportDoc.saved).find(r=>!r.ok&&!r.missing);
   if(Object.keys(reviewCase).some(k=>reviewCase[k]!==ca.test?.[k]))reportFocus.set(reportDoc,'on');
   else if(issue)reportFocus.set(reportDoc,issue.key);
   else reportFocus.delete(reportDoc);
  }
  syncReportGuide();
  $('docMsg').textContent=msg||'✓ Raportti hyväksytty.';
  if(active===24&&run().passed)lockCompletedReport();
  if(dirty||locked)$('docMsg').textContent+=' Tallennusta ei voitu varmistaa. Vie varmuuskopio.';
 }
}
function lockCompletedReport(){
 $('configDialog').querySelectorAll('input,select,.docFoot button').forEach(el=>el.disabled=true);
 $('docMsg').textContent='✓ Raportti hyväksytty. Voit uusia harjoituksen Learning dashboardissa.';

}
const reportOffsets=new WeakMap();
function openReport({immediate=true}={}){
 const dialog=$('configDialog'), lab=active===24;
 if(!lab&&active!==-1)return;
 let last='';
 const rows=reportFields.map(([k,area,title,type])=>{
  const id='doc-'+k, v=reportDoc.draft[k]??'';
  const options=Array.isArray(type);
  const control=type==='multi'?methodsList.map((m,i)=>'<label><input type="checkbox" data-method="'+i+'" '+(v.includes(m)?'checked':'')+'> '+esc(m)+'</label>').join(''):
   options?'<select id="'+id+'"><option value="">Select…</option>'+type.map(o=>'<option '+(o===v?'selected':'')+'>'+esc(o)+'</option>').join('')+'</select>':
   '<input id="'+id+'" maxlength="300" '+(type==='number'?'type="number" min="0" step="1"':'type="text"')+' value="'+esc(v)+'">';
  const section=area===last?'':'<tr class="docSection"><th colspan="2">'+area+'</th></tr>';last=area;
  return section+'<tr data-field="'+k+'"><td><label id="'+id+'-label" for="'+id+'">'+title+'</label></td><td role="group" aria-labelledby="'+id+'-label">'+control+'</td></tr>';
 }).join('');
 dialog.innerHTML='<div class="docTop"><button id="docClose">Close ×</button><small>KiertoIAM &nbsp; / &nbsp; '+(lab?'LAB + · 03':'Sandbox')+'</small><h2 id="reportTitle">KiertoIAM Configuration Report</h2><div id="docHint" lang="fi" aria-live="polite" hidden></div></div>'+
 '<section class="docBody" lang="fi"><p>'+(DEMO?'Luonnos säilyy tämän sivun muistissa.':'Luonnos tallentuu automaattisesti selaimeen.')+' Close sulkee raportin. Save vahvistaa vastaukset. Discard palauttaa vahvistetut tiedot.</p>'+
 (lab?'':'<p>Sandboxin vertailu käyttää alkuperäisiä kohteita. Jos olet poistanut kohteita tai tyhjentänyt arvoja, kaikkia kohtia ei voi arvioida. What If lasketaan alla olevilla tiedoilla.</p>')+
 '<details><summary>Toimeksiannon lähtötiedot</summary>'+reviewFacts.map(([k,v])=>'<p><b>'+k+'</b> · '+v+'</p>').join('')+'</details><table><tbody>'+rows+'</tbody></table></section>'+
 '<div class="docFoot"><div role="status" id="docMsg"></div><div class="row"><button id="docSave" class="primary">Save</button><button id="docDiscard">Discard</button>'+(immediate?'<button id="docCheck">Tarkista tulos</button>':'')+'</div></div>';
 const message=s=>$('docMsg').textContent=dirty||locked?'Paikallinen tallennus epäonnistui. Tarkista tallennusvaroitus.':s;
 $('docClose').onclick=()=>dialog.close();
 dialog.onclose=()=>{if(!dialog.open){dialog.oninput=null;dialog.replaceChildren()}};
 $('docMsg').textContent=pendingReport()?'Luonnos · odottaa tallennusta':Object.keys(reportDoc.saved).length?'Tallennettu raportti':'Uusi raportti';
 dialog.oninput=({target:t})=>{
  if(t.hasAttribute('data-method'))reportDoc.draft.methods=[...dialog.querySelectorAll('[data-method]:checked')].map(e=>methodsList[+e.dataset.method]);
  else if(t.id.startsWith('doc-'))reportDoc.draft[t.id.slice(4)]=t.value.slice(0,300);
  else return;
  save();message(pendingReport()?'Luonnos · vahvista muutokset valitsemalla Save.':'Ei muutoksia.');
 };
 $('docDiscard').onclick=()=>{
  if(pendingReport()&&confirm('Hylätäänkö luonnoksen muutokset?')){
   reportDoc.draft=structuredClone(reportDoc.saved);save();openReport({immediate});message('Tallennetut vastaukset palautettu.');
  }
 };
 $('docSave').onclick=()=>{
  if(pendingReport()){
   reportDoc.saved=structuredClone(reportDoc.draft);reportDoc.checked=false;
   if(lab){run().passed=false;run().counted=false;feedback=''}
  }
  reportFocus.delete(reportDoc);save();refreshGuide();message(DEMO?'✓ Vahvistettu tämän sivun ajaksi.':'✓ Raportti tallennettu paikallisesti.');
 };
 if(immediate)$('docCheck').onclick=verifyReport;
 if(lab&&run().passed)lockCompletedReport();
 if(!dialog.open){dockReport($('panel').open?$('panel'):document.body,true);dialog.show()}
 syncReportGuide();
 const body=dialog.querySelector('.docBody');
 body.scrollTop=reportOffsets.get(reportDoc)||0;
 body.onscroll=()=>reportOffsets.set(reportDoc,body.scrollTop);
}
$('openReport').onclick=()=>openReport();
function focusReportField(event) {
 const field=event.target.closest('tr[data-field]')?.dataset.field;
 if(!field || active!==24 || !run().open)return;
 reportFocus.set(reportDoc,field);
 syncReportGuide();
 queueGuide();
}
for(const type of ['focusin','click']) $('configDialog').addEventListener(type,focusReportField);

// A native modal makes everything outside it inert. Keep the same report
// controls inside the active modal, and return them to the page on close.
function dockReport(host,opening=false){
 const doc=$('configDialog');
 if((!opening&&!doc.open)||doc.parentNode===host)return;
 const scroll=doc.querySelector('.docBody')?.scrollTop||0;
 host.append(doc);
 const body=doc.querySelector('.docBody');
 if(body)body.scrollTop=scroll;
}
$('panel').addEventListener('close',()=>{
 if(!$('panel').open)dockReport(document.body,true);
});
