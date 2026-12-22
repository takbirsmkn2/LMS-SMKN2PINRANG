/** LMS SMK Negeri 2 Pinrang - Kurikulum Merdeka / Pembelajaran Mendalam
 *  Backend Google Apps Script. Database = Spreadsheet yang terikat (bound). */
const SH={
 Users:['id','username','hash','role','nama','ref','created','aktif'],
 TA:['id','nama','aktif'],
 Siswa:['nis','nisn','nama','jk','kelas','tingkat','jurusan'],
 Guru:['id','nama','kategori'],
 Mapel:['kode','nama','kelompok','jurusan'],
 Pengampu:['id','ta','kelas','mapel','guru'],
 Materi:['id','ta','pid','judul','tujuan','mindful','meaningful','joyful','memahami','mengaplikasi','merefleksi','link','tgl','grp'],
 Tugas:['id','ta','pid','judul','deskripsi','deadline','tgl','grp'],
 Kumpul:['id','tugas','nis','jawaban','link','nilai','catatan','tgl'],
 Sesi:['id','ta','pid','tanggal','pertemuan','topik','kode','buka'],
 Presensi:['id','sesi','nis','status','waktu'],
 GuruWali:['guru','sk'],Perwalian:['nis','guru'],WProfil:['nis','guru','data','tgl'],
 WJurnal:['id','ta','guru','nis','tgl','aspek','deskripsi','tindak','jenis','paraf','bukti'],
 WProker:['id','ta','guru','no','status','catatan'],WBA:['id','ta','guru','tgl','data'],
 WRujuk:['id','ta','guru','nis','tgl','status','data'],
 Hafalan:['id','ta','guru','nis','tgl','juz','surah','dari','sampai','nilai','status','catatan'],
 WLaporan:['id','ta','sem','guru','data'],Config:['k','v'],
 WaliKelas:['id','ta','kelas','guru'],WLapWK:['id','ta','sem','guru','kelas','tgl','data']
};
const KEY={Siswa:'nis',Guru:'id',Mapel:'kode',TA:'id',Pengampu:'id',Users:'id'};
const JUR={TJKT:'Teknik Jaringan Komputer dan Telekomunikasi',PPLG:'Pengembangan Perangkat Lunak dan Gim',APHP:'Agroteknologi Pengolahan Hasil Pertanian',AP:'Agribisnis Perikanan (APAT)',PH:'Perhotelan',ULP:'Usaha Layanan Pariwisata'};
const TZ='Asia/Makassar';

function doGet(){
  const t=HtmlService.createTemplateFromFile('Index');t.LOGO=LOGO_URI;
  return t.evaluate().setTitle('LMS SMKN 2 Pinrang').addMetaTag('viewport','width=device-width, initial-scale=1').setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/* ---------- DB ---------- */
function sh(n){const ss=SpreadsheetApp.getActive();let s=ss.getSheetByName(n);
  if(!s){s=ss.insertSheet(n);s.getRange(1,1,1,SH[n].length).setValues([SH[n]]).setFontWeight('bold');s.setFrozenRows(1);s.getRange(1,1,s.getMaxRows(),SH[n].length).setNumberFormat('@');}
  return s;}
function all(n){const v=sh(n).getDataRange().getValues();const h=v.shift();return v.map(r=>{const o={};h.forEach((k,i)=>o[k]=String(r[i]));return o;});}
function add(n,o){const s=sh(n),c=SH[n].length,r=s.getLastRow()+1,g=s.getRange(r,1,1,c);g.setNumberFormat('@');g.setValues([SH[n].map(k=>o[k]==null?'':String(o[k]))]);return o;}
function rowOf(n,k,v){const d=sh(n).getDataRange().getValues(),i=d[0].indexOf(k);for(let r=1;r<d.length;r++)if(String(d[r][i])===String(v))return r+1;return 0;}
function put(n,k,v,patch){const r=rowOf(n,k,v);if(!r)return false;const s=sh(n);Object.keys(patch).forEach(f=>{const c=SH[n].indexOf(f)+1;if(c){const g=s.getRange(r,c);g.setNumberFormat('@');g.setValue(String(patch[f]));}});return true;}
function del(n,k,v){const r=rowOf(n,k,v);if(r)sh(n).deleteRow(r);}
function uid(){return Utilities.getUuid().slice(0,8);}
function hash(p,s){return s+'$'+Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,s+p));}
function chk(p,h){const s=h.split('$')[0];return hash(p,s)===h;}
function now(){return Utilities.formatDate(new Date(),TZ,'yyyy-MM-dd HH:mm');}

/* ---------- Seed / setup (jalankan sekali dari editor: setupAwal) ---------- */
function setupAwal(){
  Object.keys(SH).forEach(sh);
  const put2=(n,rows)=>{if(!rows.length)return;const s=sh(n),g=s.getRange(s.getLastRow()+1,1,rows.length,SH[n].length);g.setNumberFormat('@');g.setValues(rows);};
  if(!all('TA').length)put2('TA',[['TA2627','2026/2027','1']]);
  if(!all('Mapel').length){
    const U=[['PAI','Pendidikan Agama Islam dan Budi Pekerti'],['PP','Pendidikan Pancasila'],['BIN','Bahasa Indonesia'],['MTK','Matematika'],['BIG','Bahasa Inggris'],['BJR','Bahasa Jerman'],['INF','Informatika'],['PJOK','PJOK'],['SEJ','Sejarah'],['SEN','Seni'],['KIK','Kreativitas, Inovasi, dan Kewirausahaan (KIK)'],['KKA','Koding dan Kecerdasan Artifisial (KKA)']].map(x=>[x[0],x[1],'Umum','']);
    const J=Object.keys(JUR).map(j=>['KJ-'+j,'Mata Pelajaran Kejuruan '+j+' - '+JUR[j],'Kejuruan',j]);
    put2('Mapel',U.concat(J));}
  if(!all('Siswa').length)put2('Siswa',SEED.siswa.map(s=>[s[0],s[1],s[2],s[3],s[4],s[5],s[4].split(' ')[1]]));
  if(!all('Guru').length)put2('Guru',SEED.guru.map((g,i)=>['G'+('000'+(i+1)).slice(-3),g[0],g[1]]));
  if(!all('Users').length)put2('Users',[[uid(),'admin',hash('admin123','s1'),'admin','Administrator','',now(),'1']]);
  seedWali();
  importSetoranJuz30();
  return 'Selesai. Login awal: admin / admin123 (segera ganti).';
}

/* ---------- Auth ---------- */
function sess(tk){if(!tk)return null;const ch=CacheService.getScriptCache(),c=ch.get('t_'+tk);if(!c)return null;const u=JSON.parse(c);return ch.get('x_'+u.id)?null:u;}
function need(u,...r){if(r.indexOf(u.role)<0)throw 'Tidak punya akses';}
const PUB={login:1,lists:1,siswaBebas:1,register:1};
function api(a,tk,p){
  p=p||{};
  try{
    if(/^(save|del|reg|set|hadir|toggle|reset|kumpul)/.test(a))LockService.getScriptLock().waitLock(30000);
    const f=A[a]||WA()[a]||AKD()[a];if(!f)throw 'Aksi tidak dikenal';
    let u=null;if(!PUB[a]){u=sess(tk);if(!u)throw 'AUTH';}
    return {data:f(p,u)};
  }catch(e){return {error:String(e&&e.message||e)};}
}
function myPid(u,pid){const x=all('Pengampu').find(r=>r.id===pid);if(!x)throw 'Kelas tidak ditemukan';
  if(u.role==='guru'&&x.guru!==u.ref)throw 'Bukan kelas Anda';
  if(u.role==='siswa'){const s=all('Siswa').find(r=>r.nis===u.ref);if(!s||s.kelas!==x.kelas)throw 'Bukan kelas Anda';}
  return x;}
function murid(kelas){return all('Siswa').filter(s=>s.kelas===kelas).sort((a,b)=>a.nama.localeCompare(b.nama));}

const A={
 login(p){
  const x=all('Users').find(r=>r.username===String(p.username||'').trim().toLowerCase());
  if(!x||!chk(String(p.password||''),x.hash))throw 'Username atau kata sandi salah';
  if(x.aktif!=='1')throw 'Akun dinonaktifkan';
  const u={id:x.id,username:x.username,role:x.role,nama:x.nama,ref:x.ref},tk=Utilities.getUuid();
  CacheService.getScriptCache().put('t_'+tk,JSON.stringify(u),21600);return {token:tk,user:u};},
 lists(){return {ta:all('TA'),kelas:[...new Set(all('Siswa').map(s=>s.kelas))].sort(),
   guru:all('Guru').filter(g=>!all('Users').some(u=>u.role==='guru'&&u.ref===g.id)).map(g=>({id:g.id,nama:g.nama})),
   wali:all('GuruWali').filter(w=>!all('Users').some(u=>u.role==='wali'&&u.ref===w.guru)).map(w=>({id:w.guru,nama:((all('Guru').find(g=>g.id===w.guru))||{}).nama||w.guru,sk:w.sk}))};},
 siswaBebas(p){const used=new Set(all('Users').filter(u=>u.role==='siswa').map(u=>u.ref));
  return murid(p.kelas).filter(s=>!used.has(s.nis)).map(s=>({nis:s.nis,nama:s.nama}));},
 register(p){
  const un=String(p.username||'').trim().toLowerCase();
  if(!/^[a-z0-9_.]{4,20}$/.test(un))throw 'Username 4-20 karakter (huruf kecil/angka/_/.)';
  if(String(p.password||'').length<6)throw 'Kata sandi minimal 6 karakter';
  if(all('Users').some(u=>u.username===un))throw 'Username sudah dipakai';
  let nama,ref;
  if(p.role==='siswa'){const s=all('Siswa').find(r=>r.nis===p.ref);if(!s)throw 'Siswa tidak ditemukan';
    if(all('Users').some(u=>u.role==='siswa'&&u.ref===s.nis))throw 'Siswa ini sudah punya akun';nama=s.nama;ref=s.nis;}
  else if(p.role==='guru'){const g=all('Guru').find(r=>r.id===p.ref);if(!g)throw 'Guru tidak ditemukan';
    if(all('Users').some(u=>u.role==='guru'&&u.ref===g.id))throw 'Guru ini sudah punya akun';
    nama=g.nama;ref=g.id;}
  else if(p.role==='wali'){const g=all('Guru').find(r=>r.id===p.ref);if(!g||!all('GuruWali').some(w=>w.guru===g.id))throw 'Bukan guru wali menurut SK';
    if(all('Users').some(u=>u.role==='wali'&&u.ref===g.id))throw 'Guru wali ini sudah punya akun';nama=g.nama;ref=g.id;}
  else throw 'Peran tidak valid';
  add('Users',{id:uid(),username:un,hash:hash(p.password,uid()),role:p.role,nama,ref,created:now(),aktif:'1'});return true;},
 boot(p,u){return {user:u,surah:SURAH,cfg:cfgAll(),ta:all('TA'),mapel:all('Mapel'),jur:JUR,kelas:[...new Set(all('Siswa').map(s=>s.kelas))].sort()};},
 savePass(p,u){const x=all('Users').find(r=>r.id===u.id);if(!chk(p.lama,x.hash))throw 'Kata sandi lama salah';
  if(String(p.baru).length<6)throw 'Minimal 6 karakter';put('Users','id',u.id,{hash:hash(p.baru,uid())});return true;},

 /* --- Admin generik --- */
 listRow(p,u){need(u,'admin');if(!KEY[p.n])throw 'Tabel tidak valid';let r=all(p.n);if(p.n==='Users')r.forEach(x=>delete x.hash);return r;},
 saveRow(p,u){need(u,'admin');const n=p.n,k=KEY[n];if(!k||n==='Users')throw 'Tabel tidak valid';const o=p.row;
  if(!o[k]){if(k==='nis'||k==='kode')throw 'Kunci wajib diisi';o[k]=uid();}
  if(n==='Siswa'){o.jurusan=String(o.kelas).split(' ')[1]||'';o.tingkat=String(o.kelas).split(' ')[0];}
  if(n==='Pengampu')cekPengampu(pengCtx(),o,rowOf(n,k,o[k])?o[k]:'');
  if(rowOf(n,k,o[k]))put(n,k,o[k],o);else add(n,o);return true;},
 delRow(p,u){need(u,'admin');if(!KEY[p.n])throw 'Tabel tidak valid';del(p.n,KEY[p.n],p.key);return true;},
 setTAaktif(p,u){need(u,'admin');all('TA').forEach(t=>put('TA','id',t.id,{aktif:t.id===p.id?'1':'0'}));return true;},
 toggleUser(p,u){need(u,'admin');const x=all('Users').find(r=>r.id===p.id);if(!x)throw 'Akun tidak ditemukan';const on=x.aktif!=='1';
  if(!on&&p.id===u.id)throw 'Tidak dapat menonaktifkan akun yang sedang dipakai';
  put('Users','id',p.id,{aktif:on?'1':'0'});const ch=CacheService.getScriptCache();if(on)ch.remove('x_'+p.id);else ch.put('x_'+p.id,'1',21600);return true;},
 delUser(p,u){need(u,'admin');if(p.id===u.id)throw 'Tidak dapat menghapus akun yang sedang dipakai';
  const x=all('Users').find(r=>r.id===p.id);if(!x)throw 'Akun tidak ditemukan';
  if(x.role==='admin'&&x.aktif==='1'&&all('Users').filter(r=>r.role==='admin'&&r.aktif==='1').length<=1)throw 'Tidak dapat menghapus admin aktif terakhir';
  del('Users','id',p.id);CacheService.getScriptCache().put('x_'+p.id,'1',21600);return true;},
 resetPass(p,u){need(u,'admin');put('Users','id',p.id,{hash:hash(p.baru||'12345678',uid())});return true;},
 stats(p,u){need(u,'admin');const S=all('Siswa'),U=all('Users');return {siswa:S.length,guru:all('Guru').length,kelas:new Set(S.map(s=>s.kelas)).size,akunSiswa:U.filter(x=>x.role==='siswa').length,akunGuru:U.filter(x=>x.role==='guru').length,mapel:all('Mapel').length};},

 /* --- Kelas / pengampu --- */
 myClasses(p,u){let r=all('Pengampu').filter(x=>x.ta===p.ta);
  if(u.role==='guru')r=r.filter(x=>x.guru===u.ref);
  if(u.role==='siswa'){const s=all('Siswa').find(x=>x.nis===u.ref);r=r.filter(x=>s&&x.kelas===s.kelas);}
  const M=all('Mapel'),G=all('Guru');
  return r.map(x=>({id:x.id,kelas:x.kelas,kode:x.mapel,mapel:(M.find(m=>m.kode===x.mapel)||{}).nama||x.mapel,guru:(G.find(g=>g.id===x.guru)||{}).nama||''}));},
 listC(p,u){const x=myPid(u,p.pid),n=p.n;if(['Materi','Tugas','Sesi'].indexOf(n)<0)throw 'Tidak valid';
  if(n==='Sesi'&&u.role==='siswa')throw 'Tidak valid';
  const AL=all(n);let r=AL.filter(q=>q.pid===p.pid).reverse();
  if(n!=='Sesi'){const cnt={};AL.forEach(q=>{if(q.grp)cnt[q.grp]=(cnt[q.grp]||0)+1;});r.forEach(q=>{q.grp=q.grp||'';q.grpN=q.grp?cnt[q.grp]:1;});}
  if(n==='Tugas'&&u.role==='siswa'){const K=all('Kumpul').filter(k=>k.nis===u.ref);r.forEach(t=>t.kumpul=K.find(k=>k.tugas===t.id)||null);}
  return r;},
 saveC(p,u){need(u,'guru','admin');const x=myPid(u,p.pid),n=p.n;if(['Materi','Tugas','Sesi'].indexOf(n)<0)throw 'Tidak valid';const o=p.row;
  if(!o.id){
    const pids=[p.pid];if(n!=='Sesi'&&Array.isArray(p.also))p.also.forEach(q=>{if(q&&pids.indexOf(q)<0)pids.push(q);});
    const ys=pids.map(pid=>{const y=pid===p.pid?x:myPid(u,pid);if(y.mapel!==x.mapel)throw 'Kelas '+y.kelas+' mengampu mata pelajaran yang berbeda';return y;});
    const grp=ys.length>1?uid():'';
    ys.forEach(y=>{const r=Object.assign({},o,{id:uid(),pid:y.id,ta:y.ta,tgl:now(),grp:grp});
      if(n==='Sesi'){r.kode=String(Math.floor(10000+Math.random()*90000));r.buka='1';}add(n,r);});
    return ys.length;}
  const cur=all(n).find(q=>q.id===o.id);if(!cur||cur.pid!==p.pid)throw 'Tidak valid';
  const f=Object.assign({},o);['id','pid','ta','tgl','grp','kode','buka'].forEach(k=>delete f[k]);put(n,'id',cur.id,f);
  if(p.applyAll&&cur.grp&&n!=='Sesi')all(n).filter(q=>q.grp===cur.grp&&q.id!==cur.id).forEach(q=>{myPid(u,q.pid);put(n,'id',q.id,f);});
  return 1;},
 delC(p,u){need(u,'guru','admin');myPid(u,p.pid);const r=all(p.n).find(q=>q.id===p.id);if(!r||r.pid!==p.pid)throw 'Tidak valid';
  const set=(p.applyAll&&r.grp&&p.n!=='Sesi')?all(p.n).filter(q=>q.grp===r.grp):[r];
  set.forEach(q=>myPid(u,q.pid));
  set.forEach(q=>{if(p.n==='Tugas')all('Kumpul').filter(k=>k.tugas===q.id).forEach(k=>del('Kumpul','id',k.id));del(p.n,'id',q.id);});return set.length;},
 toggleSesi(p,u){need(u,'guru','admin');const s=all('Sesi').find(q=>q.id===p.id);myPid(u,s.pid);put('Sesi','id',s.id,{buka:s.buka==='1'?'0':'1'});return true;},

 /* --- Tugas & nilai --- */
 kumpulList(p,u){need(u,'guru','admin');const t=all('Tugas').find(q=>q.id===p.tugas),x=myPid(u,t.pid),K=all('Kumpul').filter(k=>k.tugas===t.id);
  return murid(x.kelas).map(s=>({nis:s.nis,nama:s.nama,k:K.find(k=>k.nis===s.nis)||null}));},
 saveNilai(p,u){need(u,'guru','admin');const t=all('Tugas').find(q=>q.id===p.tugas);myPid(u,t.pid);
  const k=all('Kumpul').find(q=>q.tugas===p.tugas&&q.nis===p.nis);
  if(k)put('Kumpul','id',k.id,{nilai:p.nilai,catatan:p.catatan||''});else add('Kumpul',{id:uid(),tugas:p.tugas,nis:p.nis,nilai:p.nilai,catatan:p.catatan||'',tgl:now()});return true;},
 kumpulSiswa(p,u){need(u,'siswa');const t=all('Tugas').find(q=>q.id===p.tugas);myPid(u,t.pid);
  const k=all('Kumpul').find(q=>q.tugas===t.id&&q.nis===u.ref);
  if(k)put('Kumpul','id',k.id,{jawaban:p.jawaban,link:p.link,tgl:now()});else add('Kumpul',{id:uid(),tugas:t.id,nis:u.ref,jawaban:p.jawaban,link:p.link,tgl:now()});return true;},

 /* --- Presensi --- */
 presensiGet(p,u){need(u,'guru','admin');const s=all('Sesi').find(q=>q.id===p.sesi),x=myPid(u,s.pid),P=all('Presensi').filter(q=>q.sesi===s.id);
  return murid(x.kelas).map(m=>({nis:m.nis,nama:m.nama,status:(P.find(q=>q.nis===m.nis)||{}).status||''}));},
 presensiSave(p,u){need(u,'guru','admin');const s=all('Sesi').find(q=>q.id===p.sesi);myPid(u,s.pid);
  const P=all('Presensi').filter(q=>q.sesi===s.id);
  p.rows.forEach(r=>{const e=P.find(q=>q.nis===r.nis);if(e)put('Presensi','id',e.id,{status:r.status,waktu:now()});else if(r.status)add('Presensi',{id:uid(),sesi:s.id,nis:r.nis,status:r.status,waktu:now()});});return true;},
 hadir(p,u){need(u,'siswa');const s=all('Sesi').find(q=>q.kode===String(p.kode).trim()&&q.buka==='1');if(!s)throw 'Kode salah atau sesi sudah ditutup';
  myPid(u,s.pid);const e=all('Presensi').find(q=>q.sesi===s.id&&q.nis===u.ref);
  if(e)put('Presensi','id',e.id,{status:'H',waktu:now()});else add('Presensi',{id:uid(),sesi:s.id,nis:u.ref,status:'H',waktu:now()});return 'Presensi tercatat: '+s.topik;},
 rekap(p,u){const x=myPid(u,p.pid);return rekapC(x,u.role==='siswa'?u.ref:null);},
 nilaiMat(p,u){const x=myPid(u,p.pid);return nilaiC(x,u.role==='siswa'?u.ref:null);},
 siswaRingkas(p,u){need(u,'siswa');const out=[];
  A.myClasses({ta:p.ta},u).forEach(c=>{const x=all('Pengampu').find(q=>q.id===c.id);const r=rekapC(x,u.ref)[0]||{};out.push({mapel:c.mapel,H:r.H||0,S:r.S||0,I:r.I||0,A:r.A||0,pct:r.pct||0});});return out;},
 export(p,u){return exportFile(p,u);}
};

function rekapC(x,only){const S=all('Sesi').filter(s=>s.pid===x.id),ids=new Set(S.map(s=>s.id)),P=all('Presensi').filter(q=>ids.has(q.sesi));
  return murid(x.kelas).filter(m=>!only||m.nis===only).map(m=>{const c={H:0,S:0,I:0,A:0};P.filter(q=>q.nis===m.nis).forEach(q=>{if(c[q.status]!=null)c[q.status]++;});
    const tot=S.length;return {nis:m.nis,nama:m.nama,H:c.H,S:c.S,I:c.I,A:Math.max(c.A,tot-c.H-c.S-c.I),sesi:tot,pct:tot?Math.round(c.H*100/tot):0};});}
function nilaiC(x,only){const T=all('Tugas').filter(t=>t.pid===x.id),K=all('Kumpul');
  return {tugas:T.map(t=>t.judul),rows:murid(x.kelas).filter(m=>!only||m.nis===only).map(m=>{const v=T.map(t=>{const k=K.find(q=>q.tugas===t.id&&q.nis===m.nis);return k&&k.nilai!==''?Number(k.nilai):'';});
    const n=v.filter(a=>a!=='');return {nis:m.nis,nama:m.nama,v,avg:n.length?Math.round(n.reduce((a,b)=>a+b,0)*10/n.length)/10:''};})};}

/* ---------- Export: pdf | docx | xlsx | csv ---------- */
function dataset(p,u){
  const info=n=>{const x=all('Pengampu').find(q=>q.id===p.pid);myPid(u,p.pid);const m=all('Mapel').find(q=>q.kode===x.mapel)||{};return {x,t:m.nama+' - Kelas '+x.kelas};};
  const ta=(all('TA').find(t=>t.id===p.ta)||{}).nama||'';
  switch(p.type){
   case 'siswa':{need(u,'admin');const r=all('Siswa').filter(s=>!p.kelas||s.kelas===p.kelas);return {title:'DAFTAR SISWA'+(p.kelas?' KELAS '+p.kelas:''),ta,rows:[['No','NIS','NISN','Nama','L/P','Kelas']].concat(r.map((s,i)=>[i+1,s.nis,s.nisn,s.nama,s.jk,s.kelas]))};}
   case 'guru':{need(u,'admin');return {title:'DAFTAR GURU',ta,rows:[['No','ID','Nama','Kategori']].concat(all('Guru').map((g,i)=>[i+1,g.id,g.nama,g.kategori]))};}
   case 'pengampu':{need(u,'admin');const M=all('Mapel'),G=all('Guru');return {title:'PEMBAGIAN MENGAJAR',ta,rows:[['No','Kelas','Mata Pelajaran','Guru']].concat(all('Pengampu').filter(x=>x.ta===p.ta).map((x,i)=>[i+1,x.kelas,(M.find(m=>m.kode===x.mapel)||{}).nama,(G.find(g=>g.id===x.guru)||{}).nama]))};}
   case 'presensi':{const i=info(),r=rekapC(i.x,u.role==='siswa'?u.ref:null);return {title:'REKAP PRESENSI - '+i.t,ta,rows:[['No','NIS','Nama','H','S','I','A','Pertemuan','%']].concat(r.map((a,k)=>[k+1,a.nis,a.nama,a.H,a.S,a.I,a.A,a.sesi,a.pct]))};}
   case 'nilai':{const i=info(),r=nilaiC(i.x,u.role==='siswa'?u.ref:null);return {title:'REKAP NILAI - '+i.t,ta,rows:[['No','NIS','Nama'].concat(r.tugas,['Rata-rata'])].concat(r.rows.map((a,k)=>[k+1,a.nis,a.nama].concat(a.v,[a.avg])))};}
  }
  const w=datasetW(p,u,ta);if(w)return w;
  const w2=datasetA(p,u,ta);if(w2)return w2;
  throw 'Jenis laporan tidak dikenal';
}
function exportFile(p,u){
  const d=dataset(p,u),f=p.format,name=(d.title.replace(/[^A-Za-z0-9]+/g,'_').slice(0,50))+'.'+f;
  const mime={pdf:'application/pdf',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',csv:'text/csv'}[f];
  if(!mime)throw 'Format tidak didukung';
  let blob;
  if(f==='csv'){blob=Utilities.newBlob('\ufeff'+d.rows.map(r=>r.map(c=>'"'+String(c).replace(/"/g,'""')+'"').join(',')).join('\n'),mime,name);}
  else if(f==='xlsx'){const s=SpreadsheetApp.create('tmp_'+uid()),w=s.getSheets()[0];w.getRange(1,1,1,1).setValue(d.title+' - TA '+d.ta).setFontWeight('bold');
    w.getRange(3,1,d.rows.length,d.rows[0].length).setValues(d.rows.map(r=>r.map(c=>c===''?'':String(c).match(/^\d{6,}$/)?String(c):c)));
    w.getRange(3,1,1,d.rows[0].length).setFontWeight('bold').setBackground('#d9ead3');SpreadsheetApp.flush();
    if(d.notes)w.getRange(d.rows.length+4,1,d.notes.length,1).setValues(d.notes.map(x=>[x]));
    blob=UrlFetchApp.fetch('https://docs.google.com/spreadsheets/d/'+s.getId()+'/export?format=xlsx',{headers:{Authorization:'Bearer '+ScriptApp.getOAuthToken()}}).getBlob().setName(name);DriveApp.getFileById(s.getId()).setTrashed(true);}
  else{const doc=DocumentApp.create('tmp_'+uid()),b=doc.getBody();b.setPageWidth(842).setPageHeight(595).setMarginTop(36).setMarginBottom(36);
    const c=b.appendParagraph('').setAlignment(DocumentApp.HorizontalAlignment.CENTER);
    c.appendInlineImage(Utilities.newBlob(Utilities.base64Decode(LOGO_URI.split(',')[1]),'image/png','logo.png')).setWidth(60).setHeight(60);
    [['PEMERINTAH PROVINSI SULAWESI SELATAN',11],['DINAS PENDIDIKAN - UPT SMK NEGERI 2 PINRANG',13],['Jalan Kesehatan, Pinrang',9]].forEach(a=>b.appendParagraph(a[0]).setAlignment(DocumentApp.HorizontalAlignment.CENTER).setFontSize(a[1]).setBold(a[1]===13).setSpacingAfter(0));
    b.appendHorizontalRule();b.appendParagraph(d.title).setAlignment(DocumentApp.HorizontalAlignment.CENTER).setBold(true).setFontSize(12);
    b.appendParagraph('Tahun Ajaran '+d.ta+' | Dicetak: '+now()).setAlignment(DocumentApp.HorizontalAlignment.CENTER).setFontSize(9);
    const t=b.appendTable(d.rows.map(r=>r.map(String)));t.setFontSize(8);
    (d.notes||[]).forEach(x=>b.appendParagraph(x).setFontSize(9));
    const hr=t.getRow(0);for(let i=0;i<hr.getNumCells();i++)hr.getCell(i).setBackgroundColor('#d9ead3').editAsText().setBold(true);
    doc.saveAndClose();
    blob=f==='pdf'?DriveApp.getFileById(doc.getId()).getAs('application/pdf').setName(name)
      :UrlFetchApp.fetch('https://docs.google.com/feeds/download/documents/export/Export?id='+doc.getId()+'&exportFormat=docx',{headers:{Authorization:'Bearer '+ScriptApp.getOAuthToken()}}).getBlob().setName(name);
    DriveApp.getFileById(doc.getId()).setTrashed(true);}
  return {name,mime,b64:Utilities.base64Encode(blob.getBytes())};
}
