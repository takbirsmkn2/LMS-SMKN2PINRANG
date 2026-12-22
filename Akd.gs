/** Modul akademik: wali kelas, pembagian mengajar oleh guru, rekap nilai dan kehadiran,
 *  monitoring guru wali, dan laporan guru wali kepada wali kelas. */
const BATAS_NILAI=70,BATAS_HADIR=80;
function guruNama(id){const g=all('Guru').find(x=>x.id===id);return g?g.nama:id;}
function kelasCmpS(a,b){const T={X:1,XI:2,XII:3},p=k=>String(k).split(' '),x=p(a),y=p(b);
  return (T[x[0]]||9)-(T[y[0]]||9)||String(x[1]||'').localeCompare(String(y[1]||''))||(Number(x[2])||0)-(Number(y[2])||0);}
function semalSet(sem,tgl){return !sem||semOf(tgl)===sem;}
function isWK(u,ta,kelas){return all('WaliKelas').some(x=>x.ta===ta&&x.kelas===kelas&&x.guru===u.ref);}
function needWK(u,ta,kelas){if(u.role==='admin')return;need(u,'guru');if(!isWK(u,ta,kelas))throw 'Anda bukan wali kelas '+kelas;}
function rata1(a){return a.length?Math.round(a.reduce((x,y)=>x+y,0)*10/a.length)/10:null;}

/* Nilai tugas dan presensi seluruh mapel untuk sekumpulan siswa (satu kali baca per tabel). */
function akadFor(ta,sts,sem){
  const P=all('Pengampu').filter(x=>x.ta===ta),M={},byK={};all('Mapel').forEach(m=>M[m.kode]=m);
  const GN={};all('Guru').forEach(g=>GN[g.id]=g.nama);P.forEach(x=>(byK[x.kelas]=byK[x.kelas]||[]).push(x));
  const pids=new Set();sts.forEach(s=>(byK[s.kelas]||[]).forEach(x=>pids.add(x.id)));
  const T=all('Tugas').filter(t=>pids.has(t.pid)&&semalSet(sem,t.tgl)),tp={};T.forEach(t=>(tp[t.pid]=tp[t.pid]||[]).push(t.id));
  const ts=new Set(T.map(t=>t.id)),K={};
  all('Kumpul').forEach(k=>{if(ts.has(k.tugas)&&String(k.nilai).trim()!==''&&!isNaN(Number(k.nilai)))K[k.tugas+'|'+k.nis]=Number(k.nilai);});
  const Se=all('Sesi').filter(s=>pids.has(s.pid)&&semalSet(sem,s.tanggal)),sp={};Se.forEach(s=>(sp[s.pid]=sp[s.pid]||[]).push(s.id));
  const ss=new Set(Se.map(s=>s.id)),Pr={};all('Presensi').forEach(r=>{if(ss.has(r.sesi))Pr[r.sesi+'|'+r.nis]=r.status;});
  const out={};
  sts.forEach(s=>{const mp=[],rs=[];let H=0,S=0,I=0,A=0,tot=0;
    (byK[s.kelas]||[]).forEach(x=>{
      const nl=(tp[x.id]||[]).map(id=>K[id+'|'+s.nis]).filter(v=>v!==undefined),ses=sp[x.id]||[],c={H:0,S:0,I:0,A:0};
      ses.forEach(id=>{const st=Pr[id+'|'+s.nis];if(c[st]!=null)c[st]++;});
      const a=Math.max(c.A,ses.length-c.H-c.S-c.I),r=rata1(nl);if(r!==null)rs.push(r);
      H+=c.H;S+=c.S;I+=c.I;A+=a;tot+=ses.length;
      mp.push({kode:x.mapel,nama:(M[x.mapel]||{}).nama||x.mapel,guru:GN[x.guru]||'',rata:r,nTugas:(tp[x.id]||[]).length,nNilai:nl.length,H:c.H,S:c.S,I:c.I,A:a,sesi:ses.length,pct:ses.length?Math.round(c.H*100/ses.length):null});});
    out[s.nis]={mapel:mp,rata:rata1(rs),hadir:tot?Math.round(H*100/tot):null,H:H,S:S,I:I,A:A,sesi:tot};});
  return out;}
function rekapData(ta,sts,sem,det){
  const A=akadFor(ta,sts,sem),ord={};all('Mapel').forEach((m,i)=>ord[m.kode]=i);const cols={};
  sts.forEach(s=>A[s.nis].mapel.forEach(m=>cols[m.kode]=m.nama));
  const mapel=Object.keys(cols).sort((a,b)=>ord[a]-ord[b]).map(k=>({kode:k,nama:cols[k]}));
  const rows=sts.map(s=>{const a=A[s.nis],v={};a.mapel.forEach(m=>v[m.kode]=m.rata);
    const o={nis:s.nis,nama:s.nama,kelas:s.kelas,jk:s.jk,v:v,rata:a.rata,hadir:a.hadir,H:a.H,S:a.S,I:a.I,A:a.A,sesi:a.sesi};if(det)o.det=a.mapel;return o;});
  return {mapel:mapel,rows:rows};}
function siswaKelas(kelas){return all('Siswa').filter(s=>!kelas||s.kelas===kelas).sort((a,b)=>kelasCmpS(a.kelas,b.kelas)||a.nama.localeCompare(b.nama));}
function pengCtx(){const k=new Set();all('Siswa').forEach(s=>k.add(s.kelas));const M={};all('Mapel').forEach(m=>M[m.kode]=m);
  return {M:M,kelas:k,ta:new Set(all('TA').map(t=>t.id)),P:all('Pengampu')};}
function cekPengampu(c,o,selfId){const m=c.M[o.mapel];if(!m)throw 'Mata pelajaran tidak ditemukan';
  if(!c.ta.has(o.ta))throw 'Tahun ajaran tidak valid';if(!c.kelas.has(o.kelas))throw 'Kelas '+o.kelas+' tidak ditemukan';
  const jur=String(o.kelas).split(' ')[1];if(m.jurusan&&m.jurusan!==jur)throw 'Mapel kejuruan '+m.jurusan+' tidak sesuai untuk kelas '+o.kelas;
  const d=c.P.find(x=>x.ta===o.ta&&x.kelas===o.kelas&&x.mapel===o.mapel&&x.id!==selfId);
  if(d)throw 'Kelas '+o.kelas+' untuk mapel '+m.nama+' sudah diampu oleh '+guruNama(d.guru);}
function lapRows(ta,sem,g,kelas){
  const m=myMurid(g).filter(s=>!kelas||s.kelas===kelas),A=akadFor(ta,m,sem),hm={};hafRows(m).forEach(x=>hm[x.nis]=x.haf);
  return m.map(s=>{const a=A[s.nis],h=hm[s.nis];return {nis:s.nis,nama:s.nama,kelas:s.kelas,rata:a.rata,hadir:a.hadir,H:a.H,S:a.S,I:a.I,A:a.A,sesi:a.sesi,
    perhatian:a.mapel.filter(x=>x.rata!==null&&x.rata<BATAS_NILAI).map(x=>x.kode+' ('+x.rata+')'),religius:h.nilai,pred:h.pred};});}
function walasOf(ta,kelas){const w=all('WaliKelas').find(x=>x.ta===ta&&x.kelas===kelas);return w?{guru:w.guru,nama:guruNama(w.guru)}:null;}

function AKD(){return {
 /* --- Wali kelas --- */
 wkInfo(p,u){need(u,'guru','admin');const rows=all('WaliKelas').filter(x=>x.ta===p.ta).map(x=>({kelas:x.kelas,guru:x.guru,nama:guruNama(x.guru)}));
  return {mine:u.role==='guru'?rows.filter(x=>x.guru===u.ref).map(x=>x.kelas):[],rows:rows,kelas:[...new Set(all('Siswa').map(s=>s.kelas))].sort(kelasCmpS)};},
 saveWaliKelas(p,u){need(u,'guru','admin');if(!all('TA').some(t=>t.id===p.ta))throw 'Tahun ajaran tidak valid';
  if(!all('Siswa').some(s=>s.kelas===p.kelas))throw 'Kelas tidak ditemukan';
  const g=u.role==='guru'?u.ref:p.guru;if(!all('Guru').some(x=>x.id===g))throw 'Guru tidak ditemukan';
  const x=all('WaliKelas').find(q=>q.ta===p.ta&&q.kelas===p.kelas);
  if(x){if(x.guru===g)return true;if(u.role!=='admin')throw 'Kelas '+p.kelas+' sudah memiliki wali kelas: '+guruNama(x.guru);put('WaliKelas','id',x.id,{guru:g});}
  else add('WaliKelas',{id:uid(),ta:p.ta,kelas:p.kelas,guru:g});return true;},
 delWaliKelas(p,u){need(u,'guru','admin');const x=all('WaliKelas').find(q=>q.ta===p.ta&&q.kelas===p.kelas);if(!x)return true;
  if(u.role!=='admin'&&x.guru!==u.ref)throw 'Hanya wali kelas yang bersangkutan atau admin yang dapat melepas';del('WaliKelas','id',x.id);return true;},
 monKelas(p,u){needWK(u,p.ta,p.kelas);const rd=rekapData(p.ta,siswaKelas(p.kelas),p.sem||'',true);rd.lap=AKD().lapTerima(p,u);return rd;},
 rekapNilaiAll(p,u){need(u,'admin');return rekapData(p.ta,siswaKelas(p.kelas||''),p.sem||'',!!p.kelas);},
 lapTerima(p,u){needWK(u,p.ta,p.kelas);return all('WLapWK').filter(x=>x.ta===p.ta&&x.kelas===p.kelas).sort((a,b)=>b.tgl.localeCompare(a.tgl))
   .map(x=>({id:x.id,sem:x.sem,tgl:x.tgl,guru:x.guru,guruNama:guruNama(x.guru),data:jp0(x.data)}));},

 /* --- Pembagian mengajar oleh guru --- */
 mengajarList(p,u){need(u,'guru','admin');const M={};all('Mapel').forEach(m=>M[m.kode]=m);
  return all('Pengampu').filter(x=>x.ta===p.ta).map(x=>({id:x.id,kelas:x.kelas,mapel:x.mapel,mapelNama:(M[x.mapel]||{}).nama||x.mapel,guru:x.guru,guruNama:guruNama(x.guru)})).sort((a,b)=>kelasCmpS(a.kelas,b.kelas)||a.mapelNama.localeCompare(b.mapelNama));},
 saveMengajar(p,u){need(u,'guru','admin');const g=u.role==='guru'?u.ref:p.guru;if(!all('Guru').some(x=>x.id===g))throw 'Guru tidak ditemukan';
  const ks=Array.isArray(p.kelas)?p.kelas:String(p.kelas||'').split(',').filter(Boolean);if(!ks.length)throw 'Pilih minimal satu kelas';
  const c=pengCtx(),rows=ks.map(k=>({ta:p.ta,kelas:k,mapel:p.mapel}));rows.forEach(o=>cekPengampu(c,o,''));
  rows.forEach(o=>add('Pengampu',{id:uid(),ta:o.ta,kelas:o.kelas,mapel:o.mapel,guru:g}));return rows.length;},
 delMengajar(p,u){need(u,'guru','admin');const x=all('Pengampu').find(q=>q.id===p.id);if(!x)throw 'Data tidak ditemukan';
  if(u.role==='guru'&&x.guru!==u.ref)throw 'Bukan pembagian mengajar Anda';
  if(['Materi','Tugas','Sesi'].some(n=>all(n).some(q=>q.pid===x.id)))throw 'Kelas ini masih memiliki materi, tugas, atau sesi presensi. Hapus dahulu sebelum melepas pembagian mengajar.';
  del('Pengampu','id',x.id);return true;},

 /* --- Monitoring guru wali --- */
 waliAkademik(p,u){need(u,'wali','admin');const g=gOf(u,p),m=myMurid(g),rd=rekapData(p.ta,m,p.sem||'',true);
  rd.rows.forEach(r=>{r.perhatian=(r.det||[]).filter(x=>x.rata!==null&&x.rata<BATAS_NILAI).map(x=>x.kode);});return rd;},
 lapWKPreview(p,u){need(u,'wali','admin');const g=gOf(u,p),rows=lapRows(p.ta,p.sem,g),by={};rows.forEach(r=>(by[r.kelas]=by[r.kelas]||[]).push(r));
  const sent={};all('WLapWK').filter(x=>x.ta===p.ta&&x.sem===p.sem&&x.guru===g).forEach(x=>sent[x.kelas]=x);
  return Object.keys(by).sort(kelasCmpS).map(k=>({kelas:k,walas:walasOf(p.ta,k),rows:by[k],sent:sent[k]?{tgl:sent[k].tgl,catatan:jp0(sent[k].data).catatan||''}:null}));},
 saveLapWK(p,u){need(u,'wali');const rows=lapRows(p.ta,p.sem,u.ref,p.kelas);if(!rows.length)throw 'Tidak ada murid dampingan pada kelas ini';
  const row={ta:p.ta,sem:p.sem,guru:u.ref,kelas:p.kelas,tgl:now(),data:JSON.stringify({catatan:String(p.catatan||''),rows:rows,walas:(walasOf(p.ta,p.kelas)||{}).nama||''})};
  const x=all('WLapWK').find(q=>q.ta===p.ta&&q.sem===p.sem&&q.guru===u.ref&&q.kelas===p.kelas);
  if(x)put('WLapWK','id',x.id,row);else{row.id=uid();add('WLapWK',row);}return rows.length;}
};}

function datasetA(p,u,ta){
  const mat=(rd,judul,notes)=>{const head=['No','NIS','Nama','Kelas'].concat(rd.mapel.map(m=>m.kode),['Rata-rata','Kehadiran (%)','H','S','I','A']);
    const f=v=>v===null||v===undefined?'-':v;
    return {title:judul,ta:ta,rows:[head].concat(rd.rows.map((r,i)=>[i+1,r.nis,r.nama,r.kelas].concat(rd.mapel.map(m=>f(r.v[m.kode])),[f(r.rata),f(r.hadir),r.H,r.S,r.I,r.A]))),
      notes:['Keterangan kode mata pelajaran: '+rd.mapel.map(m=>m.kode+' = '+m.nama).join('; '),'Nilai = rata-rata nilai tugas per mata pelajaran; kehadiran = persentase hadir dari seluruh pertemuan.'].concat(notes||[])};};
  switch(p.type){
   case 'rekapNilai':{needWK(u,p.ta,p.kelas||'');if(u.role==='admin'||p.kelas)return mat(rekapData(p.ta,siswaKelas(p.kelas||''),p.sem||'',false),'REKAP NILAI DAN KEHADIRAN SISWA'+(p.kelas?' KELAS '+p.kelas:' SELURUH KELAS')+(p.sem?' SEMESTER '+String(p.sem).toUpperCase():''));
     throw 'Pilih kelas';}
   case 'akadWali':{need(u,'wali','admin');const g=gOf(u,p);return mat(rekapData(p.ta,myMurid(g),p.sem||'',false),'REKAP AKADEMIK MURID DAMPINGAN GURU WALI - '+guruNama(g)+(p.sem?' SEMESTER '+String(p.sem).toUpperCase():''));}
   case 'lapwk':{need(u,'wali');const rows=lapRows(p.ta,p.sem||'',u.ref,p.kelas||'');if(!rows.length)throw 'Tidak ada data';const ks=[...new Set(rows.map(r=>r.kelas))].sort(kelasCmpS);
     const sv={};all('WLapWK').filter(x=>x.ta===p.ta&&x.sem===(p.sem||'')&&x.guru===u.ref).forEach(x=>sv[x.kelas]=jp0(x.data).catatan||'');
     return {title:'LAPORAN GURU WALI KEPADA WALI KELAS - '+guruNama(u.ref)+(p.sem?' - SEMESTER '+String(p.sem).toUpperCase():''),ta:ta,
      rows:[['No','Kelas','Wali Kelas','Nama Murid (NIS)','Rata-rata Nilai','Kehadiran (%)','H','S','I','A','Mapel Perlu Perhatian (nilai < '+BATAS_NILAI+')','Nilai Religius']].concat(rows.sort((a,b)=>kelasCmpS(a.kelas,b.kelas)||a.nama.localeCompare(b.nama)).map((r,i)=>[i+1,r.kelas,(walasOf(p.ta,r.kelas)||{}).nama||'(belum ditetapkan)',r.nama+' ('+r.nis+')',r.rata===null?'-':r.rata,r.hadir===null?'-':r.hadir,r.H,r.S,r.I,r.A,r.perhatian.join(', ')||'-',r.religius+' ('+r.pred+')'])),
      notes:ks.map(k=>'Catatan guru wali untuk '+k+': '+(sv[k]||'-'))};}
   case 'lapterima':{needWK(u,p.ta,p.kelas);const L=AKD().lapTerima(p,u),rows=[];
     L.forEach(l=>(l.data.rows||[]).forEach(r=>rows.push([l.guruNama,l.sem,l.tgl,r.nama+' ('+r.nis+')',r.rata===null?'-':r.rata,r.hadir===null?'-':r.hadir,(r.perhatian||[]).join(', ')||'-',r.religius+' ('+r.pred+')',l.data.catatan||''])));
     return {title:'LAPORAN GURU WALI YANG DITERIMA WALI KELAS '+p.kelas,ta:ta,rows:[['No','Guru Wali','Semester','Dikirim','Nama Murid (NIS)','Rata-rata Nilai','Kehadiran (%)','Mapel Perlu Perhatian','Nilai Religius','Catatan Guru Wali']].concat(rows.map((r,i)=>[i+1].concat(r)))};}
  }
  return null;
}
