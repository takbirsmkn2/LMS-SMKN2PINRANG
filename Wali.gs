/** Modul Guru Wali: perwalian (SK), asesmen awal, jurnal, program kerja, koordinasi/rujukan,
 *  setoran hafalan Juz 30/29/28 -> nilai karakter (religius), laporan semester. */
const SURAH=[[30,78,"An-Naba'",40],[30,79,"An-Nazi'at",46],[30,80,"'Abasa",42],[30,81,"At-Takwir",29],[30,82,"Al-Infitar",19],[30,83,"Al-Mutaffifin",36],[30,84,"Al-Insyiqaq",25],[30,85,"Al-Buruj",22],[30,86,"At-Tariq",17],[30,87,"Al-A'la",19],[30,88,"Al-Gasyiyah",26],[30,89,"Al-Fajr",30],[30,90,"Al-Balad",20],[30,91,"Asy-Syams",15],[30,92,"Al-Lail",21],[30,93,"Ad-Duha",11],[30,94,"Al-Insyirah",8],[30,95,"At-Tin",8],[30,96,"Al-'Alaq",19],[30,97,"Al-Qadr",5],[30,98,"Al-Bayyinah",8],[30,99,"Az-Zalzalah",8],[30,100,"Al-'Adiyat",11],[30,101,"Al-Qari'ah",11],[30,102,"At-Takasur",8],[30,103,"Al-'Asr",3],[30,104,"Al-Humazah",9],[30,105,"Al-Fil",5],[30,106,"Quraisy",4],[30,107,"Al-Ma'un",7],[30,108,"Al-Kausar",3],[30,109,"Al-Kafirun",6],[30,110,"An-Nasr",3],[30,111,"Al-Masad",5],[30,112,"Al-Ikhlas",4],[30,113,"Al-Falaq",5],[30,114,"An-Nas",6],[29,67,"Al-Mulk",30],[29,68,"Al-Qalam",52],[29,69,"Al-Haqqah",52],[29,70,"Al-Ma'arij",44],[29,71,"Nuh",28],[29,72,"Al-Jinn",28],[29,73,"Al-Muzzammil",20],[29,74,"Al-Muddassir",56],[29,75,"Al-Qiyamah",40],[29,76,"Al-Insan",31],[29,77,"Al-Mursalat",50],[28,58,"Al-Mujadilah",22],[28,59,"Al-Hasyr",24],[28,60,"Al-Mumtahanah",13],[28,61,"As-Saff",14],[28,62,"Al-Jumu'ah",11],[28,63,"Al-Munafiqun",11],[28,64,"At-Tagabun",18],[28,65,"At-Talaq",12],[28,66,"At-Tahrim",12]];
const WS_DEF=['','Reguler','Penguatan Kompetensi / Karir','Perhatian Khusus'];
function cfgAll(){const o={target_X:'30',target_XI:'30,29',target_XII:'30,29,28',bobot:'50',nilai_lancar:'85'};all('Config').forEach(r=>o[r.k]=r.v);return o;}
function gOf(u,p){if(u.role==='wali')return u.ref;if(u.role==='admin'){if(!p.guru)throw 'Pilih guru wali';return p.guru;}throw 'Tidak punya akses';}
function myMurid(g){const ids=new Set(all('Perwalian').filter(x=>x.guru===g).map(x=>x.nis));
  return all('Siswa').filter(s=>ids.has(s.nis)).sort((a,b)=>a.kelas.localeCompare(b.kelas)||a.nama.localeCompare(b.nama));}
function ownM(u,p,nis){if(u.role==='siswa'){if(u.ref!==nis)throw 'Bukan data Anda';return;}
  const g=gOf(u,p);if(!all('Perwalian').some(x=>x.nis===nis&&x.guru===g))throw 'Bukan murid dampingan Anda';}
function semOf(t){const m=Number(String(t).slice(5,7));return m>=7?'Ganjil':'Genap';}
const BUKTI_EXT={jpg:'image/jpeg',jpeg:'image/jpeg',pdf:'application/pdf',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'};
function jp0(s){try{return JSON.parse(s)||{};}catch(e){return {};}}
function buktiFolder(){const it=DriveApp.getFoldersByName('LMS SMKN 2 Pinrang - Bukti Jurnal');return it.hasNext()?it.next():DriveApp.createFolder('LMS SMKN 2 Pinrang - Bukti Jurnal');}
function saveBukti(f,prefix){
  const nm=String(f.name||'').replace(/[^\w.\- ]+/g,'_').slice(-80),ext=nm.split('.').pop().toLowerCase();
  if(!BUKTI_EXT[ext])throw 'Format bukti harus JPG, PDF, atau DOCX';
  const bytes=Utilities.base64Decode(String(f.b64||''));
  if(!bytes.length)throw 'File bukti kosong';if(bytes.length>5*1024*1024)throw 'Ukuran bukti maksimal 5 MB';
  const m=bytes.slice(0,4).map(b=>b&255);
  const ok=(ext==='pdf'&&m[0]===0x25&&m[1]===0x50&&m[2]===0x44&&m[3]===0x46)||((ext==='jpg'||ext==='jpeg')&&m[0]===0xFF&&m[1]===0xD8&&m[2]===0xFF)||(ext==='docx'&&m[0]===0x50&&m[1]===0x4B&&m[2]===0x03&&m[3]===0x04);
  if(!ok)throw 'Isi file tidak sesuai dengan format '+ext.toUpperCase();
  const file=buktiFolder().createFile(Utilities.newBlob(bytes,BUKTI_EXT[ext],prefix+'_'+nm));
  return JSON.stringify({id:file.getId(),nama:nm,mime:BUKTI_EXT[ext],size:bytes.length});}
function trashBukti(s){try{const o=jp0(s);if(o.id)DriveApp.getFileById(o.id).setTrashed(true);}catch(e){}}
function pred(n){return n>=90?'A':n>=80?'B':n>=70?'C':n>0?'D':'-';}
function hafCalc(rows,tingkat,cfg){
  const tj=String(cfg['target_'+tingkat]||'30').split(',').map(Number),cov={};
  rows.filter(r=>r.status==='Lulus').forEach(r=>{cov[r.surah]=cov[r.surah]||{};for(let a=Number(r.dari);a<=Number(r.sampai);a++)cov[r.surah][a]=1;});
  const per={};let tt=0,tz=0;
  [30,29,28].forEach(j=>{let tot=0,done=0;SURAH.filter(s=>s[0]===j).forEach(s=>{tot+=s[3];done+=Math.min(s[3],Object.keys(cov[s[1]]||{}).length);});
    per[j]={tot,done,pct:tot?Math.round(done*100/tot):0};if(tj.indexOf(j)>=0){tt+=tot;tz+=done;}});
  const L=rows.filter(r=>r.status==='Lulus'),std=Number(cfg.nilai_lancar||85),num=r=>(String(r.nilai).trim()!==''&&!isNaN(Number(r.nilai)))?Number(r.nilai):std,mutu=L.length?L.reduce((a,r)=>a+num(r),0)/L.length:0;
  const cap=tt?Math.min(100,tz*100/tt):0,b=Number(cfg.bobot||50)/100,nilai=rows.length?Math.round(b*cap+(1-b)*mutu):0;
  return {per,cap:Math.round(cap),mutu:Math.round(mutu),nilai,pred:pred(nilai),tuntas:tz,target:tt,setoran:rows.length,tj};}
function hafRows(murid){const cfg=cfgAll(),H=all('Hafalan');
  return murid.map(s=>({nis:s.nis,nama:s.nama,kelas:s.kelas,tingkat:s.tingkat,haf:hafCalc(H.filter(r=>r.nis===s.nis),s.tingkat,cfg)}));}
function muridFor(u,p){if(u.role==='siswa')return all('Siswa').filter(s=>s.nis===u.ref);
  if(u.role==='wali')return myMurid(u.ref);need(u,'admin');
  if(p.guru)return myMurid(p.guru);const ids=new Set(all('Perwalian').map(x=>x.nis));return all('Siswa').filter(s=>ids.has(s.nis));}
function ownRow(n,id,g){const r=all(n).find(x=>x.id===id);if(!r||r.guru!==g)throw 'Data tidak ditemukan';return r;}
function upsertG(n,u,p,row,extra){const g=gOf(u,p);Object.assign(row,extra||{});row.guru=g;
  if(row.id){ownRow(n,row.id,g);put(n,'id',row.id,row);}else{row.id=uid();add(n,row);}return row.id;}

function WA(){return {
 waliInfo(p,u){need(u,'wali','admin');const g=gOf(u,p),G=all('Guru').find(x=>x.id===g)||{},sk=(all('GuruWali').find(x=>x.guru===g)||{}).sk||'';
  const m=myMurid(g),P=all('WProfil'),J=all('WJurnal').filter(x=>x.guru===g),hr=hafRows(m);
  return {guru:{id:g,nama:G.nama,sk},murid:m.map((s,i)=>({nis:s.nis,nisn:s.nisn,nama:s.nama,jk:s.jk,kelas:s.kelas,tingkat:s.tingkat,
    kategori:(function(){const x=P.find(q=>q.nis===s.nis);try{return x?(JSON.parse(x.data).obs_kategori||''):'';}catch(e){return '';}})(),
    sesi:J.filter(x=>x.nis===s.nis).length,haf:hr[i].haf}))};},
 getProfil(p,u){ownM(u,p,p.nis);const s=all('Siswa').find(x=>x.nis===p.nis),x=all('WProfil').find(q=>q.nis===p.nis);
  let d={};try{d=x?JSON.parse(x.data):{};}catch(e){}return {siswa:s,data:d};},
 saveProfil(p,u){ownM(u,p,p.nis);const x=all('WProfil').find(q=>q.nis===p.nis);let d={};try{d=x?JSON.parse(x.data):{};}catch(e){}
  Object.keys(p.data).forEach(k=>{if(u.role==='siswa'&&k.indexOf('obs_')===0)return;d[k]=p.data[k];});
  const g=(all('Perwalian').find(q=>q.nis===p.nis)||{}).guru||'';
  const row={nis:p.nis,guru:g,data:JSON.stringify(d),tgl:now()};
  if(x)put('WProfil','nis',p.nis,row);else add('WProfil',row);return true;},
 jurnalList(p,u){need(u,'wali','admin');const g=gOf(u,p);return all('WJurnal').filter(x=>x.guru===g&&(!p.ta||x.ta===p.ta)).sort((a,b)=>b.tgl.localeCompare(a.tgl));},
 saveJurnal(p,u){need(u,'wali');const r=p.row;ownM(u,p,r.nis);const old=r.id?ownRow('WJurnal',r.id,u.ref):null;delete r.bukti;
  if(p.file){r.bukti=saveBukti(p.file,r.id||uid());if(old&&old.bukti)trashBukti(old.bukti);}
  else if(p.hapusBukti&&old){r.bukti='';trashBukti(old.bukti);}
  return upsertG('WJurnal',u,p,r,{ta:p.ta});},
 delWaliJurnal(p,u){need(u,'wali');const o=ownRow('WJurnal',p.id,u.ref);trashBukti(o.bukti);del('WJurnal','id',p.id);return true;},
 buktiGet(p,u){need(u,'wali','admin');const r=all('WJurnal').find(x=>x.id===p.id);if(!r)throw 'Data tidak ditemukan';
  if(u.role==='wali'&&r.guru!==u.ref)throw 'Tidak punya akses';const o=jp0(r.bukti);if(!o.id)throw 'Jurnal ini tidak memiliki bukti';
  return {name:o.nama,mime:o.mime,b64:Utilities.base64Encode(DriveApp.getFileById(o.id).getBlob().getBytes())};},
 prokerGet(p,u){need(u,'wali');return all('WProker').filter(x=>x.guru===u.ref&&x.ta===p.ta);},
 saveProker(p,u){need(u,'wali');const x=all('WProker').find(q=>q.guru===u.ref&&q.ta===p.ta&&q.no===String(p.no));
  if(x)put('WProker','id',x.id,{status:p.status,catatan:p.catatan});else add('WProker',{id:uid(),ta:p.ta,guru:u.ref,no:p.no,status:p.status,catatan:p.catatan});return true;},
 baList(p,u){need(u,'wali','admin');const g=gOf(u,p);return all('WBA').filter(x=>x.guru===g&&x.ta===p.ta).sort((a,b)=>b.tgl.localeCompare(a.tgl));},
 saveBA(p,u){need(u,'wali');return upsertG('WBA',u,p,p.row,{ta:p.ta});},
 delWaliBA(p,u){need(u,'wali');ownRow('WBA',p.id,u.ref);del('WBA','id',p.id);return true;},
 rujukList(p,u){need(u,'wali','admin');const g=gOf(u,p);return all('WRujuk').filter(x=>x.guru===g&&x.ta===p.ta).sort((a,b)=>b.tgl.localeCompare(a.tgl));},
 saveRujuk(p,u){need(u,'wali');ownM(u,p,p.row.nis);return upsertG('WRujuk',u,p,p.row,{ta:p.ta});},
 delWaliRujuk(p,u){need(u,'wali');ownRow('WRujuk',p.id,u.ref);del('WRujuk','id',p.id);return true;},

 /* --- Hafalan & nilai karakter --- */
 hafList(p,u){const m=muridFor(u,p),ids=new Set(m.map(s=>s.nis));if(p.nis&&!ids.has(p.nis))throw 'Bukan murid dampingan Anda';
  const nm={};m.forEach(s=>nm[s.nis]=s.nama);
  return all('Hafalan').filter(x=>ids.has(x.nis)&&(!p.nis||x.nis===p.nis)).sort((a,b)=>b.tgl.localeCompare(a.tgl)).map(x=>Object.assign(x,{nama:nm[x.nis]}));},
 saveHafalan(p,u){need(u,'wali');const r=p.row;ownM(u,p,r.nis);const s=SURAH.find(x=>String(x[1])===String(r.surah));
  if(!s||String(s[0])!==String(r.juz))throw 'Surah tidak termasuk juz yang dipilih';
  const d=Number(r.dari),e=Number(r.sampai),n=Number(r.nilai);
  if(!(d>=1&&e>=d&&e<=s[3]))throw 'Ayat tidak valid (surah '+s[2]+' berisi '+s[3]+' ayat)';
  if(['Lulus','Ulang','Belum'].indexOf(r.status)<0)throw 'Status tidak valid';
  if(!(n>=0&&n<=100))throw 'Nilai 0-100';
  return upsertG('Hafalan',u,p,r,{ta:p.ta});},
 delWaliHaf(p,u){need(u,'wali');ownRow('Hafalan',p.id,u.ref);del('Hafalan','id',p.id);return true;},
 hafSaya(p,u){need(u,'siswa');const s=all('Siswa').find(x=>x.nis===u.ref),rows=all('Hafalan').filter(x=>x.nis===u.ref).sort((a,b)=>b.tgl.localeCompare(a.tgl));
  const g=(all('Perwalian').find(x=>x.nis===u.ref)||{}).guru,G=all('Guru').find(x=>x.id===g);
  return {haf:hafCalc(rows,s.tingkat,cfgAll()),rows,wali:G?G.nama:''};},
 cfgGet(p,u){return cfgAll();},
 saveCfg(p,u){need(u,'admin');Object.keys(p.cfg).forEach(k=>{if(rowOf('Config','k',k))put('Config','k',k,{v:p.cfg[k]});else add('Config',{k,v:p.cfg[k]});});return true;},

 /* --- Laporan semester --- */
 waliLaporan(p,u){need(u,'wali','admin');const g=gOf(u,p),m=myMurid(g),hr=hafRows(m);
  const J=all('WJurnal').filter(x=>x.guru===g&&x.ta===p.ta&&semOf(x.tgl)===p.sem),R=all('WRujuk').filter(x=>x.guru===g&&x.ta===p.ta&&semOf(x.tgl)===p.sem);
  const sv=all('WLaporan').find(x=>x.guru===g&&x.ta===p.ta&&x.sem===p.sem);let sd={};try{sd=sv?JSON.parse(sv.data):{};}catch(e){}
  const ringkas=['X','XI','XII'].map(t=>{const ms=m.filter(s=>s.tingkat===t),ids=new Set(ms.map(s=>s.nis));
    return {tingkat:t,murid:ms.length,sesi:J.filter(x=>ids.has(x.nis)).length,mandiri:J.filter(x=>ids.has(x.nis)&&x.jenis==='Mandiri').length,rujuk:R.filter(x=>ids.has(x.nis)).length+J.filter(x=>ids.has(x.nis)&&x.jenis==='Rujukan BK').length};});
  const rows=m.map((s,i)=>{const js=J.filter(x=>x.nis===s.nis),c={};js.forEach(x=>c[x.aspek]=(c[x.aspek]||0)+1);
    const top=Object.keys(c).sort((a,b)=>c[b]-c[a])[0]||'-',o=(sd.murid||{})[s.nis]||{};
    return {nis:s.nis,nama:s.nama,kelas:s.kelas,fokus:o.fokus||top,sesi:js.length,ringkasan:o.ringkasan||'',status:o.status||'',religius:hr[i].haf.nilai,pred:hr[i].haf.pred};});
  return {ringkas,rows,kendala:sd.kendala||'',rencana:sd.rencana||'',lampiran:sd.lampiran||''};},
 saveWaliLaporan(p,u){need(u,'wali');const x=all('WLaporan').find(q=>q.guru===u.ref&&q.ta===p.ta&&q.sem===p.sem),row={ta:p.ta,sem:p.sem,guru:u.ref,data:JSON.stringify(p.data)};
  if(x)put('WLaporan','id',x.id,row);else{row.id=uid();add('WLaporan',row);}return true;},

 /* --- Admin: pembagian guru wali --- */
 waliAdmin(p,u){need(u,'admin');const G=all('Guru'),U=all('Users'),P=all('Perwalian'),S=all('Siswa'),sm={};S.forEach(s=>sm[s.nis]=s);
  const list=all('GuruWali').map(w=>{const ms=P.filter(x=>x.guru===w.guru).map(x=>sm[x.nis]).filter(Boolean),c={};ms.forEach(s=>c[s.tingkat]=(c[s.tingkat]||0)+1);
    return {guru:w.guru,sk:w.sk,nama:(G.find(g=>g.id===w.guru)||{}).nama||w.guru,jumlah:ms.length,X:c.X||0,XI:c.XI||0,XII:c.XII||0,akun:U.some(x=>x.role==='wali'&&x.ref===w.guru)};}).sort((a,b)=>Number(a.sk)-Number(b.sk));
  const has=new Set(P.map(x=>x.nis));return {list,belum:S.filter(s=>!has.has(s.nis)).map(s=>({nis:s.nis,nama:s.nama,kelas:s.kelas}))};},
 waliMurid(p,u){need(u,'admin');return myMurid(p.guru).map(s=>({nis:s.nis,nama:s.nama,kelas:s.kelas}));},
 setWali(p,u){need(u,'admin');if(!all('Siswa').some(s=>s.nis===p.nis))throw 'Siswa tidak ada';
  if(p.guru&&!all('GuruWali').some(w=>w.guru===p.guru))throw 'Bukan guru wali';
  const x=all('Perwalian').find(q=>q.nis===p.nis);
  if(!p.guru){if(x)del('Perwalian','nis',p.nis);}else if(x)put('Perwalian','nis',p.nis,{guru:p.guru});else add('Perwalian',{nis:p.nis,guru:p.guru});return true;},
 setWaliAuto(p,u){need(u,'admin');const P=all('Perwalian'),has=new Set(P.map(x=>x.nis)),cnt={};all('GuruWali').forEach(w=>cnt[w.guru]=0);P.forEach(x=>{if(cnt[x.guru]!=null)cnt[x.guru]++;});
  let n=0;all('Siswa').filter(s=>!has.has(s.nis)).forEach(s=>{const g=Object.keys(cnt).sort((a,b)=>cnt[a]-cnt[b])[0];add('Perwalian',{nis:s.nis,guru:g});cnt[g]++;n++;});return n;}
};}

function datasetW(p,u,ta){
  const S=all('Siswa'),sm=n=>S.find(s=>s.nis===n)||{};
  const G=all('Guru'),gn=id=>(G.find(g=>g.id===id)||{}).nama||'';
  switch(p.type){
   case 'perwalian':{if(u.role!=='wali'&&u.role!=='admin')throw 'Tidak punya akses';let r=all('Perwalian');
     if(u.role==='wali')r=r.filter(x=>x.guru===u.ref);else if(p.guru)r=r.filter(x=>x.guru===p.guru);
     r=r.map(x=>({s:sm(x.nis),g:gn(x.guru)})).sort((a,b)=>a.g.localeCompare(b.g)||(a.s.kelas||'').localeCompare(b.s.kelas||'')||(a.s.nama||'').localeCompare(b.s.nama||''));
     return {title:'DAFTAR MURID DAMPINGAN GURU WALI',ta,rows:[['No','Guru Wali','NIS','NISN','Nama Murid','L/P','Kelas']].concat(r.map((o,i)=>[i+1,o.g,o.s.nis,o.s.nisn,o.s.nama,o.s.jk,o.s.kelas]))};}
   case 'jurnal':{need(u,'wali');const r=all('WJurnal').filter(x=>x.guru===u.ref&&x.ta===p.ta&&(!p.sem||semOf(x.tgl)===p.sem)).sort((a,b)=>a.tgl.localeCompare(b.tgl));
     return {title:'JURNAL PENDAMPINGAN GURU WALI - '+gn(u.ref),ta,rows:[['No','Tanggal & Waktu','Nama Murid','Kelas','Aspek','Deskripsi Masalah / Capaian','Tindak Lanjut','Jenis','Bukti (berkas)']].concat(r.map((x,i)=>[i+1,String(x.tgl).replace('T',' '),sm(x.nis).nama,sm(x.nis).kelas,x.aspek,x.deskripsi,x.tindak,x.jenis,jp0(x.bukti).nama||'-']))};}
   case 'hafalan':{const m=muridFor(u,p),hr=hafRows(m);
     return {title:'REKAP HAFALAN JUZ 30, 29, 28 DAN NILAI KARAKTER RELIGIUS',ta,rows:[['No','NIS','Nama','Kelas','Juz 30 (%)','Juz 29 (%)','Juz 28 (%)','Ayat Tuntas/Target','Rata-rata Mutu','Nilai Religius','Predikat']].concat(hr.map((x,i)=>[i+1,x.nis,x.nama,x.kelas,x.haf.per[30].pct,x.haf.per[29].pct,x.haf.per[28].pct,x.haf.tuntas+'/'+x.haf.target,x.haf.mutu,x.haf.nilai,x.haf.pred]))};}
   case 'setoran':{const r=WA().hafList(p,u);return {title:'RIWAYAT SETORAN HAFALAN',ta,rows:[['No','Tanggal','Nama','Juz','Surah','Ayat','Nilai','Status','Catatan']].concat(r.map((x,i)=>[i+1,x.tgl,x.nama,x.juz,(SURAH.find(s=>String(s[1])===x.surah)||[0,0,x.surah])[2],x.dari+'-'+x.sampai,x.nilai,x.status,x.catatan]))};}
   case 'ba':{need(u,'wali');const out=[];all('WBA').filter(x=>x.guru===u.ref&&x.ta===p.ta).forEach(b=>{let d={};try{d=JSON.parse(b.data);}catch(e){}
       (d.rows||[]).forEach(r=>out.push([b.tgl,d.nomor||'',d.walas||'',d.bk||'',r[0],r[1],r[2],r[3]]));});
     return {title:'BERITA ACARA KOORDINASI PENDAMPINGAN MURID - '+gn(u.ref),ta,rows:[['No','Tanggal','Nomor','Wali Kelas','Guru BK','Murid & Kelas','Temuan','Kesepakatan Tindak Lanjut','Penanggung Jawab']].concat(out.map((r,i)=>[i+1].concat(r)))};}
   case 'rujukan':{need(u,'wali');const r=all('WRujuk').filter(x=>x.guru===u.ref&&x.ta===p.ta);
     return {title:'REKAP LEMBAR RUJUKAN KASUS MURID (RAHASIA) - '+gn(u.ref),ta,rows:[['No','Tanggal','Murid','Kelas','Kategori','Gejala / Fakta','Langkah Guru Wali','Harapan Rujukan','Status']].concat(r.map((x,i)=>{let d={};try{d=JSON.parse(x.data);}catch(e){}return [i+1,x.tgl,sm(x.nis).nama,sm(x.nis).kelas,d.kat||'',d.gejala||'',d.langkah||'',d.harapan||'',x.status];}))};}
   case 'wlaporan':{need(u,'wali');const L=WA().waliLaporan(p,u);
     const rows=[['No','Nama Murid & NIS','Kelas','Fokus Pendampingan','Sesi','Ringkasan Hasil & Perkembangan','Status Tindak Lanjut','Nilai Religius (Hafalan)']].concat(L.rows.map((r,i)=>[i+1,r.nama+' (NIS '+r.nis+')',r.kelas,r.fokus,r.sesi,r.ringkasan,r.status,r.religius+' ('+r.pred+')']));
     const notes=['RINGKASAN KUANTITATIF SEMESTER '+String(p.sem).toUpperCase()+':'].concat(L.ringkas.map(t=>'Kelas '+t.tingkat+': '+t.murid+' murid, '+t.sesi+' sesi, '+t.mandiri+' kasus mandiri, '+t.rujuk+' rujukan'),
       ['Kendala pelaksanaan: '+L.kendala,'Rencana perbaikan: '+L.rencana,'Lampiran bukti fisik: '+L.lampiran]);
     return {title:'LAPORAN REKAPITULASI PELAKSANAAN TUGAS GURU WALI - '+gn(u.ref)+' - SEMESTER '+String(p.sem).toUpperCase(),ta,rows,notes};}
  }
  return null;
}

/* Jalankan sekali dari editor jika aplikasi sudah terpasang sebelumnya (menambah modul Guru Wali). */
function setupGuruWali(){const r=seedWali(),h=importSetoranJuz30();return 'Setoran CSV Juz 30: '+(h.sudahAda?'sudah pernah diimpor':h.ditambah+' baris diimpor, '+h.dilewati+' dilewati')+'. Modul Guru Wali siap: '+all('GuruWali').length+' guru wali, '+all('Perwalian').length+' murid dampingan (siswa dari SK ditambahkan: '+r.siswa+', perwalian baru: '+r.perwalian+', dipindah sesuai SK: '+r.dipindah+', dicabut: '+r.dicabut+').';}
function ensureCols(){Object.keys(SH).forEach(n=>{const s=sh(n),v=s.getDataRange().getValues(),h=v.length?v[0]:[];
  SH[n].forEach((c,i)=>{if(h.indexOf(c)<0){const g=s.getRange(1,i+1,1,1);g.setNumberFormat('@');g.setValue(c);}});});}
function replaceAll(n,objs){const s=sh(n),c=SH[n].length,last=s.getLastRow();if(last>1)s.getRange(2,1,last-1,c).clearContent();
  if(objs.length){const g=s.getRange(2,1,objs.length,c);g.setNumberFormat('@');g.setValues(objs.map(o=>SH[n].map(k=>o[k]==null?'':String(o[k]))));}}
function putCfg(k,v){if(rowOf('Config','k',k))put('Config','k',k,{v:v});else add('Config',{k:k,v:v});}
/* Impor SK Guru Wali (SEEDW). Idempoten dan cepat (operasi massal).
 * - Pertama kali untuk versi SK ini: pembagian SK menggantikan perwalian lama (versi tercatat di Config 'sk_import').
 * - Berikutnya: hanya menambah yang belum ada; pembagian yang diubah admin tidak ditimpa. */
function seedWali(){ensureCols();
  const applied=all('Config').some(c=>c.k==='sk_import'&&c.v===SEEDW.ver);
  const hg=new Set(all('Guru').map(g=>g.id)),ng=SEEDW.ng.filter(x=>!hg.has(x[0]));
  if(ng.length){const s=sh('Guru'),g=s.getRange(s.getLastRow()+1,1,ng.length,SH.Guru.length);g.setNumberFormat('@');g.setValues(ng);}
  // guru wali: perbarui nomor urut SK, tambah yang baru
  const GW=all('GuruWali'),gm={};GW.forEach(x=>gm[x.guru]=x);
  SEEDW.gw.forEach(x=>{if(gm[x[0]])gm[x[0]].sk=String(x[1]);else{const o={guru:x[0],sk:String(x[1])};GW.push(o);gm[x[0]]=o;}});
  replaceAll('GuruWali',GW);
  // siswa: tambah / perbarui murid sementara dari SK; hapus yang tidak tercantum lagi bila belum dipakai
  let S=all('Siswa');const sm={};S.forEach(s=>sm[s.nis]=s);let addedS=0;
  SEEDW.sis.forEach(x=>{const jur=x[2].split(' ')[1]||'',e=sm[x[0]];
    if(!e){const o={nis:x[0],nisn:'',nama:x[1],jk:'',kelas:x[2],tingkat:x[3],jurusan:jur};S.push(o);sm[x[0]]=o;addedS++;}
    else if(String(x[0]).indexOf('SK')===0){e.nama=x[1];e.kelas=x[2];e.tingkat=x[3];e.jurusan=jur;}});
  let dropped=[];
  if(!applied){const U=all('Users'),dat=new Set(all('Hafalan').concat(all('WProfil')).map(x=>x.nis));
    SEEDW.drop.forEach(n=>{if(sm[n]&&!U.some(u=>u.role==='siswa'&&u.ref===n)&&!dat.has(n))dropped.push(n);});
    if(dropped.length)S=S.filter(s=>dropped.indexOf(s.nis)<0);}
  replaceAll('Siswa',S);
  // perwalian
  let P=all('Perwalian');const pm={};P.forEach(x=>pm[x.nis]=x);let addedP=0,movedP=0;
  SEEDW.pw.forEach(x=>{const e=pm[x[0]];if(!e){const o={nis:x[0],guru:x[1]};P.push(o);pm[x[0]]=o;addedP++;}
    else if(!applied&&e.guru!==x[1]){e.guru=x[1];movedP++;}});
  if(!applied){const rm=new Set(SEEDW.rm.concat(dropped));P=P.filter(x=>!rm.has(x.nis));putCfg('sk_import',SEEDW.ver);}
  const fixOk=all('Config').some(c=>c.k==='sk_fix'&&c.v===SEEDW.fixver);
  if(!fixOk){SEEDW.fix.forEach(f=>{const e=pm[f[0]];if(e&&e.guru===f[2])e.guru=f[1];});putCfg('sk_fix',SEEDW.fixver);}
  const have=new Set(S.map(s=>s.nis));P=P.filter(x=>have.has(x.nis));
  replaceAll('Perwalian',P);
  return {siswa:addedS,perwalian:addedP,dipindah:movedP,dicabut:applied?0:SEEDW.rm.length};}

/* Impor setoran Juz 30 dari CSV (SEEDH). Idempoten: sekali per versi berkas; id baris tetap (CSV00001...).
 * Nilai angka tidak ada di CSV: kolom nilai dikosongkan dan perhitungan memakai nilai baku (Config nilai_lancar). */
function importSetoranJuz30(){
  if(all('Config').some(c=>c.k==='import_setoran'&&c.v===SEEDH.ver))return {ditambah:0,dilewati:0,sudahAda:true};
  if(!all('TA').some(t=>t.id==='TA2526'))add('TA',{id:'TA2526',nama:'2025/2026',aktif:'0'});
  const have=new Set(all('Hafalan').map(x=>x.id)),sis=new Set(all('Siswa').map(x=>x.nis)),st=['Lulus','Ulang','Belum'],out=[];let skip=0;
  SEEDH.rows.forEach((r,i)=>{const id='CSV'+('00000'+(i+1)).slice(-5),nis=SEEDH.nis[r[0]];
    if(have.has(id)||!sis.has(nis)){skip++;return;}const tgl=SEEDH.tgl[r[2]];
    out.push([id,tgl<'2026-07-01'?'TA2526':'TA2627',SEEDH.guru[r[1]],nis,tgl,'30',String(r[3]),String(r[4]),String(r[5]),'',st[r[6]],SEEDH.cat[r[7]]]);});
  if(out.length){const s=sh('Hafalan'),g=s.getRange(s.getLastRow()+1,1,out.length,SH.Hafalan.length);g.setNumberFormat('@');g.setValues(out);}
  putCfg('import_setoran',SEEDH.ver);return {ditambah:out.length,dilewati:skip};}
