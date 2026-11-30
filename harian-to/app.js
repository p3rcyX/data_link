/* V1.0: isolasi nama variabel dan ID agar tidak bentrok dengan dashboard. */
(() => {
'use strict';
const $=id=>document.getElementById('hto-'+id);
let current=null;
function cell(tag,text){const el=document.createElement(tag);el.textContent=text;return el;}
function clearResult(){current=null;$('result').hidden=true;$('names').replaceChildren();$('values').replaceChildren();$('copyStatus').textContent='';$('manual').hidden=true;$('manual').value='';}
$('convert').addEventListener('click',()=>{
  clearResult();$('status').className='';
  try{
    current=convertTO($('raw').value);
    $('names').replaceChildren(...MARKETS.map(n=>cell('th',n)));
    $('values').replaceChildren(...current.values.map(v=>cell('td',formatCents(v))));
    const dates=current.dates; const dateLabel=dates.length===1?'Tanggal: '+dates[0]+' · ':dates.length>1?dates.length+' baris harian · ':'';
    $('info').textContent=dateLabel+'Sumber: '+current.source+' · 22 pasaran';
    $('result').hidden=false;$('status').textContent='Berhasil: 22 dari 22 pasaran ditemukan.';
  }catch(e){$('status').className='error';$('status').textContent=e.message;}
});
$('raw').addEventListener('input',()=>{clearResult();$('status').textContent='';$('status').className='';});
$('reset').addEventListener('click',()=>{$('raw').value='';clearResult();$('status').textContent='';$('status').className='';$('raw').focus();});
$('copy').addEventListener('click',async()=>{
  if(!current)return;
  const text=current.values.map(v=>formatCents(v,false)).join('\t');
  const manual=$('manual');manual.hidden=true;
  try{await navigator.clipboard.writeText(text);$('copyStatus').textContent='22 nominal TO berhasil disalin.';return;}catch(e){/* local-file fallback */}
  manual.value=text;manual.hidden=false;manual.focus();manual.select();
  try{if(document.execCommand('copy')){manual.hidden=true;$('copyStatus').textContent='22 nominal TO berhasil disalin.';return;}}catch(e){}
  $('copyStatus').textContent='Clipboard dibatasi browser. Tekan Ctrl+C untuk menyalin nominal yang telah dipilih.';
});

})();
