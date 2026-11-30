'use strict';
const MARKETS = Object.freeze(['BANGKOK 0130','BANGKOK 0930','BRUNEI02','BRUNEI14','BRUNEI21','CHELSEA11','CHELSEA15','CHELSEA19','CHELSEA21','HUAHIN0100','HUAHIN1630','HUAHIN2100','NEVADA','POIPET12','POIPET15','POIPET19','POIPET22','Toto Cambodia Live','TOTOMALI1530','TOTOMALI2030','TOTOMALI2330','HOKI DRAW']);
const normalize = s => s.trim().replace(/\s+/g,' ').toUpperCase();
function cents(s) {
  const v=s.trim();
  if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(v)) throw new Error('Nominal TO tidak valid: '+(v || '(kosong)'));
  const [a,b='']=v.replace(/,/g,'').split('.');
  return BigInt(a)*100n+BigInt(b.padEnd(2,'0'));
}
function formatCents(n, grouping=true) {
  const a=(n/100n).toString();
  return (grouping?a.replace(/\B(?=(\d{3})+(?!\d))/g,','):a)+'.'+(n%100n).toString().padStart(2,'0');
}
function convertTO(raw) {
  if (!raw.trim()) throw new Error('Masukkan data terlebih dahulu.');
  const rows=raw.replace(/^\uFEFF/,'').split(/\r\n|\n|\r/).filter(l=>l.trim()).map(l=>l.split('\t'));
  const hi=rows.findIndex(r=>['NO','DATE','JUMLAH PEMAIN','JUMLAH TO','JUMLAH MENANG KALAH'].every((x,i)=>normalize(r[i]||'')===x));
  if(hi<0) throw new Error('Header tidak ditemukan. Salin seluruh tabel asli dengan pemisah TAB, termasuk header dan baris Total.');
  const h=rows[hi];
  // A trailing empty field from copied tables is not a market.
  while(h.length>5 && !h.at(-1).trim()) h.pop();
  const sub=rows[hi+1];
  if(!sub) throw new Error('Baris Player / TO / WIN/LOSE tidak ditemukan.');
  while(sub.length && !sub.at(-1).trim()) sub.pop();
  const groups=(h.length-5)*3;
  const offset=sub.length===groups?0:sub.length===groups+5?5:-1;
  if(offset<0 || Array.from({length:groups/3},(_,i)=>i).some(i=>['PLAYER','TO','WIN/LOSE'].some((v,j)=>normalize(sub[offset+i*3+j]||'')!==v))) throw new Error('Struktur kolom Player / TO / WIN/LOSE tidak sesuai. Salin kembali tabel secara lengkap.');
  const indices=MARKETS.map(name=>{
    const matches=[]; h.forEach((v,i)=>{if(i>=5 && normalize(v)===normalize(name))matches.push(i);});
    if(matches.length!==1) throw new Error(matches.length?'Nama pasaran duplikat: '+name:'Pasaran tidak ditemukan: '+name);
    return 5+(matches[0]-5)*3+1;
  });
  const width=groups+5;
  const body=rows.slice(hi+2);
  const totals=body.filter(r=>normalize(r[0]||'')==='TOTAL');
  if(totals.length>1) throw new Error('Ditemukan lebih dari satu baris Total. Masukkan satu laporan saja.');
  const data=body.filter(r=>/^\d+$/.test(r[0].trim()) && /^\d{4}-\d{2}-\d{2}(?:\s.*)?$/.test((r[1]||'').trim()));
  function checkWidth(row, expected) { while(row.length>expected && !row.at(-1).trim()) row.pop(); if(row.length!==expected)throw new Error('Jumlah kolom data tidak sesuai. Pastikan tidak ada bagian tabel yang terpotong.'); }
  function get(row,i,name){try{return cents(row[i]||'');}catch(e){throw new Error(name+': '+e.message);}}
  let values;
  if(totals.length){
    const row=totals[0];
    while(row.length>width && !row.at(-1).trim())row.pop();
    // Total merges No and Date, or keeps a blank Date cell.
    const shift=row.length===width-1?1:row.length===width && !row[1].trim()?0:-1;
    if(shift<0)throw new Error('Struktur baris Total tidak sesuai dengan header.');
    values=indices.map((i,j)=>get(row,i-shift,MARKETS[j]));
  } else {
    if(!data.length)throw new Error('Tidak ada baris Total atau data harian yang valid.');
    data.forEach(r=>checkWidth(r,width));
    if(body.some(r=>!data.includes(r)))throw new Error('Terdapat baris data yang tidak dikenali. Salin laporan lengkap.');
    values=indices.map((i,j)=>data.reduce((sum,r)=>sum+get(r,i,MARKETS[j]),0n));
  }
  return {values,source:totals.length?'Baris Total':'Penjumlahan baris harian',dates:data.map(r=>r[1].trim()),total:values.reduce((a,b)=>a+b,0n)};
}
if(typeof module!=='undefined')module.exports={MARKETS,convertTO,formatCents};
