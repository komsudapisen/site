/* Komşu · uygulama
   Supabase: kurallar veritabanında (RLS + fonksiyonlar). Bu dosya yalnızca ekranları çizer. */
'use strict';
const SB_URL = 'https://kwdgnbtqyuwfzhgyptwa.supabase.co';
const SB_KEY = 'sb_publishable_GkjnpUQiD2m9FL-LifvP4w_BUMFd3Wu'; // herkese açık "publishable" anahtar; yetkiyi veritabanı kuralları belirler
const sb = supabase.createClient(SB_URL, SB_KEY, { auth: { persistSession: true, detectSessionInUrl: true } });

const TUR = {
  erzak: { ad: 'Erzak', ikon: '🧺', alt: 'Kuru gıda, sebze, meyve' },
  yemek: { ad: 'Ev yemeği', ikon: '🍲', alt: 'Bugün pişen' },
  esya:  { ad: 'Eşya', ikon: '🧥', alt: 'İyi durumda' },
  esnaf: { ad: 'Esnaftan', ikon: '🤝', alt: 'Dükkânın paylaşımı' }
};
const NOKTA = { kapi: 'Apartman girişi', site: 'Site güvenlik noktası', diger: 'Belirttiğim nokta', dukkan: 'Dükkân' };
const ESNAF_TURLERI = ['Fırın', 'Bakkal', 'Manav', 'Kasap', 'Kahveci', 'Lokanta', 'Pastane', 'Makarnacı', 'Çikolatacı', 'Tuhafiye', 'Beyaz eşyacı', 'Kırtasiye', 'Firma / marka', 'Diğer'];
const RECIPES = {
  'mutancana': ['Kuzu eti', 'Kuru kayısı', 'Kuru üzüm', 'Badem', 'Kuru soğan', 'Bal', 'Tarçın', 'Tereyağı', 'Tuz', 'Karabiber'],
  'kuru fasulye': ['Kuru fasulye', 'Kuru soğan', 'Domates salçası', 'Tereyağı', 'Pul biber', 'Tuz'],
  'mercimek çorbası': ['Kırmızı mercimek', 'Kuru soğan', 'Havuç', 'Patates', 'Tereyağı', 'Kimyon', 'Tuz'],
  'karnıyarık': ['Patlıcan', 'Kıyma', 'Kuru soğan', 'Domates', 'Sivri biber', 'Sıvı yağ', 'Tuz'],
  'zeytinyağlı sarma': ['Asma yaprağı', 'Pirinç', 'Kuru soğan', 'Zeytinyağı', 'Kuş üzümü', 'Dolmalık fıstık', 'Nane', 'Limon'],
  'sütlaç': ['Süt', 'Pirinç', 'Şeker', 'Nişasta', 'Tarçın'],
  'mısır ekmeği': ['Mısır unu', 'Buğday unu', 'Yumurta', 'Yoğurt', 'Sıvı yağ', 'Tuz'],
  'menemen': ['Yumurta', 'Domates', 'Sivri biber', 'Tereyağı', 'Tuz'],
  'pilav': ['Pirinç', 'Tereyağı', 'Şehriye', 'Tuz'],
  'börek': ['Yufka', 'Beyaz peynir', 'Maydanoz', 'Yumurta', 'Süt', 'Sıvı yağ'],
  'yayla çorbası': ['Yoğurt', 'Pirinç', 'Yumurta', 'Un', 'Tereyağı', 'Nane', 'Tuz'],
  'imam bayıldı': ['Patlıcan', 'Kuru soğan', 'Domates', 'Sarımsak', 'Zeytinyağı', 'Maydanoz', 'Tuz']
};
// Malzeme adından alerjen bulur (küçük harfe çevrilmiş metin üzerinde)
const ALERJEN_KURAL = [
  ['gluten', /(^|\s)(un|unu|buğday|bulgur|irmik|makarna|şehriye|ekmek|yufka|galeta|arpa|çavdar|kadayıf|erişte|mantı)/],
  ['süt', /(süt|tereyağ|kaymak|yoğurt|peynir|krema|lor|labne|ayran)/],
  ['yumurta', /yumurta/],
  ['kuruyemiş', /(badem|ceviz|fındık|antep fıstığı|dolmalık fıstık|kaju|çam fıstığı)/],
  ['yer fıstığı', /yer fıstığı/],
  ['susam', /(susam|tahin)/],
  ['balık / deniz ürünü', /(balık|hamsi|levrek|çipura|(^|\s)ton(\s|$)|somon|karides|midye|kalamar)/],
  ['soya', /soya/]
];
const ALERJENLER = ALERJEN_KURAL.map(k => k[0]);

const S = { oturum: null, profil: null, adres: null, cember: null, sayi: null, filtre: 'hepsi' };
const $ = s => document.querySelector(s);
const ekran = $('#ekran');

/* ---------- yardımcılar ---------- */
function esc(v) { return String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function kucuk(s) { return String(s || '').toLocaleLowerCase('tr').trim(); }
function istGun(ekle = 0) {
  const d = new Date(Date.now() + ekle * 864e5);
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul' }).format(d);
}
function istSaat() {
  return Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Istanbul', hour: '2-digit', hour12: false }).format(new Date()));
}
function gunAdi(g) {
  if (g === istGun()) return 'Bugün';
  if (g === istGun(1)) return 'Yarın';
  const [y, a, d] = g.split('-').map(Number);
  return new Date(y, a - 1, d).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' });
}
function saat(t) { return String(t || '20:30').slice(0, 5); }
function alerjenBul(malzemeler) {
  const bulunan = new Set();
  for (const m of malzemeler) { const k = kucuk(m); for (const [ad, re] of ALERJEN_KURAL) if (re.test(k)) bulunan.add(ad); }
  return bulunan;
}
let mesajZaman;
function mesaj(txt, hata = false) {
  const m = $('#mesaj'); m.textContent = txt; m.className = 'mesaj' + (hata ? ' hata' : ''); m.hidden = false;
  clearTimeout(mesajZaman); mesajZaman = setTimeout(() => { m.hidden = true; }, hata ? 6000 : 3500);
}
function hataMetni(e) {
  if (!e) return 'Bir şeyler ters gitti';
  const m = e.message || String(e);
  if (e.code === '23505') return 'Bunu daha önce yapmışsın';
  if (e.code === '42501' || /row-level security/i.test(m)) return 'Bu işlem şu an yapılamıyor (çemberin açık mı, hesabın etkin mi?)';
  if (/Failed to fetch|NetworkError/i.test(m)) return 'İnternet bağlantısı yok gibi görünüyor';
  if (/rate limit|security purposes/i.test(m)) return 'Çok sık denedin, bir dakika sonra tekrar dene';
  return m;
}
async function bekle(btn, is) {
  const eski = btn && btn.textContent; if (btn) { btn.disabled = true; btn.textContent = 'Bekle…'; }
  try { return await is(); } finally { if (btn && btn.isConnected) { btn.disabled = false; btn.textContent = eski; } }
}
function secimBagla(kok, sec, degisince) {
  kok.querySelectorAll('button[data-v]').forEach(b => {
    b.setAttribute('aria-pressed', String(b.dataset.v === sec));
    b.onclick = () => { kok.querySelectorAll('button[data-v]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); degisince(b.dataset.v); };
  });
}
function uzaklik(a, b, c, d) { // metre
  const R = 6371e3, r = Math.PI / 180, x = (c - a) * r, y = (d - b) * r;
  const h = Math.sin(x / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin(y / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/* ---------- akış ---------- */
async function basla() {
  const { data } = await sb.auth.getSession();
  S.oturum = data.session;
  sb.auth.onAuthStateChange((olay, oturum) => {
    const once = S.oturum?.user?.id; S.oturum = oturum;
    if ((oturum?.user?.id || null) !== (once || null)) yonlen();
  });
  await yonlen();
}

async function yonlen() {
  $('#sekmeler').hidden = true; $('#cemberAd').textContent = '';
  if (!S.oturum) return girisEkrani();
  ekran.innerHTML = '<div class="yukleniyor">Yükleniyor…</div>';
  try {
    const uid = S.oturum.user.id;
    const { data: p, error } = await sb.from('profiller').select('*').eq('id', uid).maybeSingle();
    if (error) throw error;
    S.profil = p;
    if (!p) return kayitEkrani();
    if (p.banli) return banEkrani();
    await cemberYukle();
    const { data: a } = await sb.from('adresler').select('*').eq('profil_id', uid).maybeSingle();
    S.adres = a;
    $('#sekmeler').hidden = false;
    const h = location.hash.slice(1);
    git(['vitrin', 'paylas', 'teslim', 'ben'].includes(h) ? h : (S.adres ? 'vitrin' : 'ben'));
    if (!S.adres) mesaj('Önce teslim adresini ekle; yalnızca ayıran komşu görür.');
  } catch (e) {
    ekran.innerHTML = `<div class="kart"><h1>Bağlanamadım</h1><p>${esc(hataMetni(e))}</p><button class="btn tam" id="tekrar">Tekrar dene</button></div>`;
    $('#tekrar').onclick = yonlen;
  }
}

async function cemberYukle() {
  const [{ data: c }, { data: sayilar }] = await Promise.all([
    sb.from('cemberler').select('*').eq('id', S.profil.cember_id).maybeSingle(),
    sb.rpc('cember_sayilari')
  ]);
  S.cember = c;
  const s = (sayilar || []).find(x => x.cember_id === S.profil.cember_id);
  S.sayi = s ? Number(s.komsu) + Number(s.esnaf) : 0;
  $('#cemberAd').textContent = c ? c.ad + ' çemberi' : '';
}
const acikMi = () => S.cember && S.cember.durum === 'acik';

function git(sekme) {
  $('#cemberAd').hidden = sekme === 'vitrin';
  if (location.hash.slice(1) !== sekme) history.replaceState(null, '', '#' + sekme);
  document.querySelectorAll('#sekmeler button').forEach(b => { if (b.dataset.sekme === sekme) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  window.scrollTo(0, 0);
  ({ vitrin: vitrinEkrani, paylas: paylasEkrani, teslim: teslimEkrani, ben: benEkrani })[sekme]();
}
document.querySelectorAll('#sekmeler button').forEach(b => b.onclick = () => git(b.dataset.sekme));

/* ---------- giriş ---------- */
function girisEkrani() {
  ekran.innerHTML = `
  <div class="kart vurgu">
    <h1>Komşuya hoş geldin</h1>
    <p>Mahallende pişeni, artanı, kullanmadığını komşunla paylaş. Satış yok, reklam yok, kurye yok.</p>
  </div>
  <form id="f" class="kart" novalidate>
    <label for="eposta">E-posta adresin</label>
    <input id="eposta" type="email" autocomplete="email" inputmode="email" required placeholder="ornek@eposta.com">
    <button class="btn tam" id="gonder">Giriş bağlantısı gönder</button>
    <p class="not">Şifre yok. E-postana gelen bağlantıya dokunman yeterli.</p>
  </form>`;
  $('#f').onsubmit = async ev => {
    ev.preventDefault();
    const eposta = $('#eposta').value.trim();
    if (!/^\S+@\S+\.\S+$/.test(eposta)) return mesaj('E-posta adresini kontrol eder misin?', true);
    await bekle($('#gonder'), async () => {
      const { error } = await sb.auth.signInWithOtp({ email: eposta, options: { emailRedirectTo: location.origin + location.pathname } });
      if (error) return mesaj(hataMetni(error), true);
      kodEkrani(eposta);
    });
  };
}
function kodEkrani(eposta) {
  ekran.innerHTML = `
  <div class="kart vurgu">
    <h1>E-postana bak 📬</h1>
    <p><b>${esc(eposta)}</b> adresine giriş bağlantısı gönderdik. Bağlantıya bu cihazda dokunursan giriş yaparsın.</p>
    <p class="not">Gelmediyse istenmeyen (spam) klasörüne de bak.</p>
  </div>
  <form id="f" class="kart" novalidate>
    <label for="kod">E-postada 6 haneli kod varsa buraya yaz</label>
    <input id="kod" class="kod" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="••••••">
    <button class="btn tam" id="dogrula">Giriş yap</button>
    <button type="button" class="btn tam cizgi" id="geri">Başka e-posta</button>
  </form>`;
  $('#geri').onclick = girisEkrani;
  $('#f').onsubmit = async ev => {
    ev.preventDefault();
    const kod = $('#kod').value.replace(/\D/g, '');
    if (kod.length !== 6) return mesaj('Kod 6 haneli olmalı', true);
    await bekle($('#dogrula'), async () => {
      const { error } = await sb.auth.verifyOtp({ email: eposta, token: kod, type: 'email' });
      if (error) mesaj(/expired|invalid/i.test(error.message) ? 'Kod hatalı ya da süresi dolmuş' : hataMetni(error), true);
    });
  };
}

/* ---------- ilk kayıt ---------- */
async function kayitEkrani() {
  const [{ data: cemberler, error }, { data: sayilar }] = await Promise.all([
    sb.from('cemberler').select('*').order('ad'), sb.rpc('cember_sayilari')]);
  if (error) { ekran.innerHTML = `<div class="kart">${esc(hataMetni(error))}</div>`; return; }
  const sayi = Object.fromEntries((sayilar || []).map(s => [s.cember_id, Number(s.komsu) + Number(s.esnaf)]));
  const f = { rol: 'komsu', cember: null, nokta: 'kapi' };
  ekran.innerHTML = `
  <div class="kart vurgu"><h1>Seni tanıyalım</h1><p>Bir kere dolduracaksın. Adresin yalnızca senin paylaşımını ayıran komşuya görünür.</p></div>
  <form id="f" novalidate>
   <div class="kart">
    <label for="ad">Komşuların seni nasıl görsün?</label>
    <input id="ad" maxlength="40" autocomplete="given-name" placeholder="Ör. Cansu ya da Cansu H.">
    <label>Kim olarak katılıyorsun?</label>
    <div class="secim" id="rol"><button type="button" data-v="komsu">Komşu<small>Ev olarak</small></button><button type="button" data-v="esnaf">Esnaf<small>Dükkân / firma</small></button></div>
    <div id="esnafAlan" hidden>
      <label for="tur">Dükkânın türü</label>
      <select id="tur">${ESNAF_TURLERI.map(t => `<option>${esc(t)}</option>`).join('')}</select>
      <label for="dukkan">Dükkânın adı</label>
      <input id="dukkan" maxlength="60" placeholder="Ör. Köşe Fırını">
    </div>
   </div>
   <div class="kart">
    <label>Çemberin</label>
    <p class="not" style="margin-top:0">Çemberler bir parkın çevresindeki 600 metredir. 5 komşu olunca açılır.</p>
    <button type="button" class="btn ikincil kucuk" id="konum">📍 Konumuma göre sırala</button>
    <div class="secim" id="cember" style="margin-top:10px;grid-template-columns:1fr">
      ${cemberler.map(c => `<button type="button" data-v="${esc(c.id)}" data-lat="${c.lat}" data-lon="${c.lon}">${esc(c.ad)}<small>${esc(c.yer || '')} · ${sayi[c.id] || 0}/${c.esik} komşu${c.durum === 'acik' ? ' · açık' : ''}<span class="mesafe"></span></small></button>`).join('')}
    </div>
    <p class="not">Parkın listede yok mu? <a href="../#kayit">Ana sayfadan ön kayıt bırak</a>, 5 kişi olunca açalım.</p>
   </div>
   <div class="kart">
    <label>Teslim noktası</label>
    <div class="secim" id="nokta"></div>
    <label for="adres">Adresin</label>
    <input id="adres" maxlength="200" autocomplete="street-address" placeholder="Sokak, bina no, (site adı)">
    <label for="tarif">Kısa tarif (isteğe bağlı)</label>
    <input id="tarif" maxlength="200" placeholder="Ör. Mavi kapı, zile bas, aşağı inerim">
    <p class="not">Teslim hep kapı önünde ya da güvenlikte olur, daire kapısında asla. Alan kişi gelir.</p>
   </div>
   <button class="btn tam" id="kaydet">Katıl</button>
  </form>`;
  const noktaCiz = () => {
    const ops = f.rol === 'esnaf' ? ['dukkan', 'kapi', 'site', 'diger'] : ['kapi', 'site', 'diger'];
    if (!ops.includes(f.nokta)) f.nokta = ops[0];
    $('#nokta').innerHTML = ops.map(o => `<button type="button" data-v="${o}">${NOKTA[o]}</button>`).join('');
    secimBagla($('#nokta'), f.nokta, v => f.nokta = v);
  };
  secimBagla($('#rol'), f.rol, v => { f.rol = v; $('#esnafAlan').hidden = v !== 'esnaf'; if (v === 'esnaf') f.nokta = 'dukkan'; noktaCiz(); });
  secimBagla($('#cember'), f.cember, v => f.cember = v);
  noktaCiz();
  $('#konum').onclick = () => {
    if (!navigator.geolocation) return mesaj('Bu cihaz konum vermiyor', true);
    navigator.geolocation.getCurrentPosition(p => {
      const kutu = $('#cember'), lat = p.coords.latitude, lon = p.coords.longitude;
      const dugmeler = [...kutu.children].map(b => ({ b, m: uzaklik(lat, lon, +b.dataset.lat, +b.dataset.lon) })).sort((x, y) => x.m - y.m);
      dugmeler.forEach(({ b, m }) => { b.querySelector('.mesafe').textContent = ' · ' + (m < 1000 ? Math.round(m) + ' m' : (m / 1000).toFixed(1) + ' km'); kutu.appendChild(b); });
      if (dugmeler[0] && dugmeler[0].m <= 600) dugmeler[0].b.click();
    }, () => mesaj('Konum alınamadı; listeden seçebilirsin', true), { enableHighAccuracy: false, timeout: 10000 });
  };
  $('#f').onsubmit = async ev => {
    ev.preventDefault();
    const ad = $('#ad').value.trim(), adres = $('#adres').value.trim(), tarif = $('#tarif').value.trim();
    if (ad.length < 2) return mesaj('Adını yaz (en az 2 harf)', true);
    if (!f.cember) return mesaj('Çemberini seç', true);
    if (adres.length < 5) return mesaj('Adresini yaz', true);
    if (f.rol === 'esnaf' && !$('#dukkan').value.trim()) return mesaj('Dükkânının adını yaz', true);
    await bekle($('#kaydet'), async () => {
      const profil = { id: S.oturum.user.id, ad, cember_id: f.cember, rol: f.rol };
      if (f.rol === 'esnaf') { profil.esnaf_turu = $('#tur').value; profil.dukkan_adi = $('#dukkan').value.trim(); }
      let { error } = await sb.from('profiller').insert(profil);
      if (error) return mesaj(hataMetni(error), true);
      ({ error } = await sb.from('adresler').insert({ teslim_noktasi: f.nokta, adres, tarif: tarif || null }));
      if (error) mesaj(hataMetni(error), true);
      location.hash = 'vitrin';
      await yonlen();
      mesaj('Hoş geldin ' + ad + '!');
    });
  };
}

function banEkrani() {
  ekran.innerHTML = `<div class="kart"><h1>Hesabın askıya alındı</h1>
  <p>Üç farklı komşudan bildirim geldiği için hesabın kapatıldı. Bir yanlışlık olduğunu düşünüyorsan bize yaz:</p>
  <p><a href="mailto:komsudapisen@komsudapisenbizedusen.com">komsudapisen@komsudapisenbizedusen.com</a></p>
  <button class="btn tam cizgi" id="cik">Çıkış yap</button></div>`;
  $('#cik').onclick = () => sb.auth.signOut();
}

function kilitKarti() {
  const esik = S.cember?.esik || 5, n = Math.min(S.sayi || 0, esik);
  // Çember: halka üzerinde her komşu bir nokta; katılanlar dolu
  const R = 46, nokta = Array.from({ length: esik }, (_, k) => {
    const a = -Math.PI / 2 + k * 2 * Math.PI / esik, x = 60 + R * Math.cos(a), y = 60 + R * Math.sin(a);
    return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="9" class="${k < n ? 'dolu' : 'bos'}"/>`;
  }).join('');
  const yay = 2 * Math.PI * R, dolu = yay * n / esik;
  return `<div class="kilit">
    <svg class="halka" viewBox="0 0 120 120" role="img" aria-label="${n}/${esik} komşu">
      <circle cx="60" cy="60" r="${R}" class="iz"/>
      <circle cx="60" cy="60" r="${R}" class="ilerleme" stroke-dasharray="${dolu.toFixed(1)} ${yay.toFixed(1)}" transform="rotate(-90 60 60)"/>
      ${nokta}
      <text x="60" y="58" text-anchor="middle" class="sayi">${n}/${esik}</text>
      <text x="60" y="74" text-anchor="middle" class="etk">komşu</text>
    </svg>
    <div>
      <h1>${esc(S.cember?.ad || 'Çemberin')} çemberi açılıyor</h1>
      <p>${esik - n > 0 ? `${esik - n} kişi daha katılınca` : 'Çok az kaldı;'} paylaşım başlıyor.</p>
      <button class="btn sicak kucuk" id="davet">Komşunu davet et</button>
    </div>
  </div>`;
}
function davetBagla() {
  const b = $('#davet'); if (!b) return;
  b.onclick = async () => {
    const veri = { title: 'Komşu', text: 'Komşuda pişer, bize de düşer. Çemberimiz 5 kişi olunca açılıyor, sen de katıl:', url: location.origin + '/' };
    try { if (navigator.share) await navigator.share(veri); else { await navigator.clipboard.writeText(veri.text + ' ' + veri.url); mesaj('Davet metni kopyalandı'); } } catch (_) { }
  };
}

/* ---------- vitrin ---------- */
async function vitrinEkrani() {
  if (!acikMi()) {
    ekran.innerHTML = kilitKarti() + `<div class="kart"><h2 style="margin-top:0">Açılınca neler olacak?</h2>
      <ul class="kurallar"><li>Komşular erzak, ev yemeği ve iyi durumdaki eşyalarını paylaşır.</li>
      <li>Esnaf ne paylaşacağına ve ne sıklıkla paylaşacağına kendisi karar verir.</li>
      <li>Teslim saatini paylaşan seçer; apartman girişinde ya da güvenlikte. Alan kişi gider.</li></ul></div>`;
    davetBagla(); return;
  }
  ekran.innerHTML = `<h1>Çemberde neler var</h1>
    <div class="filtre" id="filtre">${[['hepsi', 'Hepsi'], ...Object.entries(TUR).map(([k, v]) => [k, v.ad])].map(([k, a]) => `<button data-v="${k}">${a}</button>`).join('')}</div>
    <div id="liste"><div class="yukleniyor">Yükleniyor…</div></div>`;
  const kutu = $('#filtre');
  kutu.querySelectorAll('button').forEach(b => { b.setAttribute('aria-pressed', String(b.dataset.v === S.filtre)); b.onclick = () => { S.filtre = b.dataset.v; vitrinEkrani(); }; });
  let q = sb.from('ilanlar').select('id,tur,baslik,aciklama,malzemeler,alerjenler,foto_url,teslim_saati,teslim_gunu,durum,sahip,created_at,p:profiller!ilanlar_sahip_fkey(ad,rol,dukkan_adi)')
    .eq('cember_id', S.profil.cember_id).eq('durum', 'acik').gte('teslim_gunu', istGun()).order('created_at', { ascending: false }).limit(100);
  if (S.filtre !== 'hepsi') q = q.eq('tur', S.filtre);
  const { data, error } = await q;
  const liste = $('#liste'); if (!liste) return;
  if (error) { liste.innerHTML = `<div class="kart">${esc(hataMetni(error))}</div>`; return; }
  if (!data.length) { liste.innerHTML = `<div class="bos"><span class="i">🫶</span>Şu an açık paylaşım yok.<br>İlk paylaşan sen ol!<br><br><button class="btn" id="ilk">Paylaş</button></div>`; $('#ilk').onclick = () => git('paylas'); return; }
  liste.innerHTML = data.map(ilanKarti).join('');
  liste.querySelectorAll('[data-ayir]').forEach(b => b.onclick = () => ayirSor(data.find(i => i.id == b.dataset.ayir), b));
}
function ilanKarti(i) {
  const t = TUR[i.tur] || TUR.erzak, benim = i.sahip === S.oturum.user.id;
  const kim = i.p ? (i.p.rol === 'esnaf' && i.p.dukkan_adi ? i.p.dukkan_adi : i.p.ad) : 'Komşu';
  return `<article class="kart ilan">
    ${i.foto_url ? `<img class="foto" src="${esc(i.foto_url)}" alt="" loading="lazy">` : `<div class="foto" aria-hidden="true">${t.ikon}</div>`}
    <div>
      <span class="etiket ${i.tur}">${t.ad}</span>
      <h3>${esc(i.baslik)}</h3>
      <p class="alt">${esc(kim)} · ${gunAdi(i.teslim_gunu)} ${saat(i.teslim_saati)}</p>
      ${i.aciklama ? `<p>${esc(i.aciklama)}</p>` : ''}
      ${i.malzemeler?.length ? `<div class="cipler">${i.malzemeler.map(m => `<span class="cip">${esc(m)}</span>`).join('')}</div>` : ''}
      ${i.alerjenler?.length ? `<div class="cipler">${i.alerjenler.map(a => `<span class="cip alerjen">⚠ ${esc(a)}</span>`).join('')}</div>` : ''}
      <div class="satir" style="margin-top:10px">${benim ? '<span class="durum">Senin paylaşımın</span>' : `<button class="btn kucuk" data-ayir="${i.id}">Ayır</button>`}</div>
    </div></article>`;
}
function ayirSor(i, btn) {
  const d = document.createElement('dialog');
  d.innerHTML = `<h2 style="margin-top:0">${esc(i.baslik)}</h2>
    <p>Teslim <b>${gunAdi(i.teslim_gunu)} ${saat(i.teslim_saati)}</b>. Sen gidip alırsın; adres ve teslim noktası ayırınca görünür.</p>
    <p class="not">Gelemeyeceksen ayırmayı bırak ki başka komşu alsın.</p>
    <div class="satir" style="margin-top:14px"><button class="btn" id="evet">Ayır</button><button class="btn cizgi" id="vazgec">Vazgeç</button></div>`;
  document.body.appendChild(d); d.showModal();
  d.addEventListener('close', () => d.remove());
  d.querySelector('#vazgec').onclick = () => d.close();
  d.querySelector('#evet').onclick = ev => bekle(ev.target, async () => {
    const { error } = await sb.rpc('ayir', { p_ilan: i.id });
    d.close();
    if (error) { mesaj(hataMetni(error), true); return vitrinEkrani(); }
    mesaj('Ayrıldı! Adres Teslimler’de.'); git('teslim');
  });
}

/* ---------- paylaş ---------- */
function paylasEkrani() {
  if (!acikMi()) { ekran.innerHTML = kilitKarti() + `<p class="alt">Çemberin açılınca buradan paylaşabileceksin.</p>`; davetBagla(); return; }
  if (!S.adres) { ekran.innerHTML = `<div class="kart"><h1>Önce adresin</h1><p>Paylaşmadan önce teslim adresini eklemelisin.</p><button class="btn tam" id="git">Adres ekle</button></div>`; $('#git').onclick = () => git('ben'); return; }
  const esnaf = S.profil.rol === 'esnaf';
  const gec = istSaat() >= 22;
  const f = { tur: esnaf ? 'esnaf' : 'yemek', malzemeler: [], elle: new Set(), foto: null, gun: gec ? istGun(1) : istGun() };
  const onerilen = gec ? '19:00' : String(Math.min(istSaat() + 2, 23)).padStart(2, '0') + ':00';
  const turler = esnaf ? ['esnaf', 'erzak', 'esya'] : ['yemek', 'erzak', 'esya'];
  ekran.innerHTML = `<h1>Paylaş</h1>
  <form id="f" novalidate>
   <div class="kart">
    <label>Ne paylaşıyorsun?</label>
    <div class="secim uc" id="tur">${turler.map(k => `<button type="button" data-v="${k}">${TUR[k].ikon} ${TUR[k].ad}<small>${TUR[k].alt}</small></button>`).join('')}</div>
    <label for="baslik" id="baslikEt">Başlık</label>
    <input id="baslik" maxlength="80">
    <div id="tarifOneri"></div>
    <label for="aciklama">Açıklama (isteğe bağlı)</label>
    <textarea id="aciklama" maxlength="500" placeholder="Miktar, porsiyon, beden, kap getirilsin mi…"></textarea>
   </div>
   <div class="kart" id="yemekAlan">
    <label for="malzeme">Malzemeler</label>
    <div class="satir"><input id="malzeme" style="flex:1" placeholder="Malzeme yaz, Ekle’ye bas"><button type="button" class="btn ikincil kucuk" id="ekle">Ekle</button></div>
    <div class="cipler" id="malzemeler"></div>
    <label>Alerjenler</label>
    <p class="not" style="margin-top:0">Malzemelerden otomatik bulunur; eksik varsa dokunarak ekle.</p>
    <div class="cipler" id="alerjenler"></div>
   </div>
   <div class="kart">
    <label for="foto">Fotoğraf (isteğe bağlı)</label>
    <input id="foto" type="file" accept="image/*">
    <img id="onizle" class="foto-onizle" alt="" hidden>
    <label>Teslim</label>
    <div class="secim" id="gun"><button type="button" data-v="${istGun()}" ${gec ? 'disabled' : ''}>Bugün</button><button type="button" data-v="${istGun(1)}">Yarın</button></div>
    <label for="saat">Saat kaçta verebilirsin?</label>
    <input id="saat" type="time" step="900" value="${onerilen}">
    <p class="not">Adresin: ${esc(NOKTA[S.adres.teslim_noktasi])}, ${esc(S.adres.adres)}. Alan komşu gelir.</p>
    <label class="onay"><input type="checkbox" id="onay"><span id="onayMetin"></span></label>
   </div>
   <button class="btn tam" id="gonder">Paylaş</button>
  </form>`;
  const ONAY = {
    yemek: 'Bugün temiz bir mutfakta pişti; malzemeleri ve alerjenleri doğru yazdım.',
    erzak: 'Taze; son kullanma tarihi yakın değil, kalan ya da bayat değil.',
    esya: 'Temiz, sağlam ve çalışır durumda. Kötü durumdaki eşyayı paylaşmıyorum.',
    esnaf: 'Dükkânımda sattığım kalitede; kalan, bayat ya da tarihi yakın ürün değil.'
  };
  const YER = { yemek: 'Ör. Mutancana, 2 porsiyon', erzak: 'Ör. 3 elma, 2 demet maydanoz', esya: 'Ör. Çocuk montu, 6 yaş', esnaf: 'Ör. Günün ekmeğinden 5 adet' };
  const turDegis = v => {
    f.tur = v; $('#yemekAlan').hidden = v !== 'yemek'; $('#baslik').placeholder = YER[v]; $('#onayMetin').textContent = ONAY[v];
    $('#baslikEt').textContent = v === 'yemek' ? 'Yemeğin adı' : 'Başlık';
    tarifBak();
  };
  const ciz = () => {
    $('#malzemeler').innerHTML = f.malzemeler.map((m, k) => `<span class="cip">${esc(m)}<button type="button" data-sil="${k}" aria-label="${esc(m)} çıkar">×</button></span>`).join('') || '<span class="not">Henüz malzeme yok</span>';
    $('#malzemeler').querySelectorAll('[data-sil]').forEach(b => b.onclick = () => { f.malzemeler.splice(+b.dataset.sil, 1); ciz(); });
    const oto = alerjenBul(f.malzemeler);
    $('#alerjenler').innerHTML = ALERJENLER.map(a => {
      const secili = oto.has(a) || f.elle.has(a);
      return `<button type="button" class="cip ${secili ? 'secili' : ''}" data-a="${esc(a)}" ${oto.has(a) ? 'title="Malzemelerden bulundu"' : ''}>${secili ? '⚠ ' : ''}${esc(a)}</button>`;
    }).join('');
    $('#alerjenler').querySelectorAll('[data-a]').forEach(b => b.onclick = () => {
      const a = b.dataset.a; if (oto.has(a)) return mesaj('Bu alerjen malzemelerden geliyor');
      f.elle.has(a) ? f.elle.delete(a) : f.elle.add(a); ciz();
    });
  };
  const tarifBak = () => {
    const k = kucuk($('#baslik').value), kutu = $('#tarifOneri');
    const anahtar = f.tur === 'yemek' && Object.keys(RECIPES).find(r => k && (k === r || k.startsWith(r + ' ') || k.startsWith(r + ',')));
    if (!anahtar) { kutu.innerHTML = ''; return; }
    if (!f.malzemeler.length) { f.malzemeler = [...RECIPES[anahtar]]; ciz(); kutu.innerHTML = `<p class="not">“${esc(anahtar)}” için malzeme listesini doldurdum; kendi tarifine göre düzelt.</p>`; }
  };
  const ekle = () => {
    const v = $('#malzeme').value.trim(); if (!v) return;
    v.split(',').map(s => s.trim()).filter(Boolean).forEach(m => { if (!f.malzemeler.some(x => kucuk(x) === kucuk(m))) f.malzemeler.push(m.slice(0, 40)); });
    $('#malzeme').value = ''; ciz();
  };
  $('#ekle').onclick = ekle;
  $('#malzeme').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); ekle(); } };
  $('#baslik').oninput = tarifBak;
  $('#foto').onchange = async () => {
    const dosya = $('#foto').files[0]; if (!dosya) { f.foto = null; $('#onizle').hidden = true; return; }
    try { f.foto = await kucult(dosya); $('#onizle').src = URL.createObjectURL(f.foto); $('#onizle').hidden = false; }
    catch (_) { f.foto = null; mesaj('Bu fotoğraf okunamadı', true); }
  };
  secimBagla($('#tur'), f.tur, turDegis);
  secimBagla($('#gun'), f.gun, v => f.gun = v);
  turDegis(f.tur); ciz();
  $('#f').onsubmit = async ev => {
    ev.preventDefault();
    const baslik = $('#baslik').value.trim();
    if (baslik.length < 2) return mesaj('Başlık yaz', true);
    if (f.tur === 'yemek' && !f.malzemeler.length) return mesaj('Ev yemeğinde malzemeleri yazmak zorunlu', true);
    if (!$('#onay').checked) return mesaj('Onay kutusunu işaretle', true);
    const saatDeger = $('#saat').value;
    if (!/^\d{2}:\d{2}$/.test(saatDeger)) return mesaj('Teslim saatini seç', true);
    if (f.gun === istGun() && Number(saatDeger.slice(0, 2)) < istSaat()) return mesaj('Bugün için geçmiş bir saat seçtin', true);
    await bekle($('#gonder'), async () => {
      let foto_url = null;
      if (f.foto) {
        const yol = `${S.oturum.user.id}/${Date.now()}.jpg`;
        const { error } = await sb.storage.from('fotolar').upload(yol, f.foto, { contentType: 'image/jpeg', upsert: false });
        if (error) return mesaj('Fotoğraf yüklenemedi: ' + hataMetni(error), true);
        foto_url = sb.storage.from('fotolar').getPublicUrl(yol).data.publicUrl;
      }
      const yemek = f.tur === 'yemek';
      const { error } = await sb.from('ilanlar').insert({
        cember_id: S.profil.cember_id, tur: f.tur, baslik, aciklama: $('#aciklama').value.trim() || null,
        malzemeler: yemek ? f.malzemeler : [], alerjenler: yemek ? [...new Set([...alerjenBul(f.malzemeler), ...f.elle])] : [],
        foto_url, teslim_gunu: f.gun, teslim_saati: saatDeger
      });
      if (error) return mesaj(hataMetni(error), true);
      mesaj('Paylaşıldı! Ayıran olursa Teslimler’de görürsün.'); S.filtre = 'hepsi'; git('vitrin');
    });
  };
}
async function kucult(dosya, enfazla = 1280) {
  const bmp = await createImageBitmap(dosya, { imageOrientation: 'from-image' });
  const o = Math.min(1, enfazla / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * o); c.height = Math.round(bmp.height * o);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  return await new Promise((ok, red) => c.toBlob(b => b ? ok(b) : red(new Error('foto')), 'image/jpeg', 0.82));
}

/* ---------- teslimler ---------- */
async function teslimEkrani() {
  ekran.innerHTML = `<h1>Teslimler</h1><h2>Aldıklarım</h2><div id="aldim"><div class="yukleniyor">Yükleniyor…</div></div><h2>Paylaştıklarım</h2><div id="verdim"></div>`;
  const uid = S.oturum.user.id;
  const [al, ver] = await Promise.all([
    sb.from('ayirmalar').select('id,durum,created_at,ilan:ilanlar(id,tur,baslik,teslim_gunu,teslim_saati,sahip,foto_url,p:profiller!ilanlar_sahip_fkey(ad,rol,dukkan_adi))').eq('alan', uid).order('created_at', { ascending: false }).limit(30),
    sb.from('ilanlar').select('id,tur,baslik,durum,teslim_gunu,teslim_saati,created_at,a:ayirmalar(id,durum,alan,created_at,ap:profiller!ayirmalar_alan_fkey(ad))').eq('sahip', uid).order('created_at', { ascending: false }).limit(30)
  ]);
  if (!$('#aldim')) return;
  if (al.error || ver.error) { $('#aldim').innerHTML = `<div class="kart">${esc(hataMetni(al.error || ver.error))}</div>`; return; }
  // Bekleyen ayırmalarda veren komşunun adresi (kural: yalnızca ayırana görünür)
  const sahipler = [...new Set(al.data.filter(a => a.durum === 'bekliyor' && a.ilan).map(a => a.ilan.sahip))];
  let adresler = {};
  if (sahipler.length) {
    const { data } = await sb.from('adresler').select('*').in('profil_id', sahipler);
    adresler = Object.fromEntries((data || []).map(a => [a.profil_id, a]));
  }
  const DURUM = { bekliyor: 'Bekliyor', teslim: 'Teslim alındı', gelmedi: 'Gelinmedi', iptal: 'Bırakıldı', acik: 'Açık', ayrildi: 'Ayrıldı' };
  $('#aldim').innerHTML = al.data.length ? al.data.filter(a => a.ilan).map(a => {
    const i = a.ilan, ad = adresler[i.sahip], kim = i.p ? (i.p.rol === 'esnaf' && i.p.dukkan_adi ? i.p.dukkan_adi : i.p.ad) : 'Komşu';
    return `<div class="kart"><div class="satir" style="justify-content:space-between"><span class="etiket ${i.tur}">${TUR[i.tur]?.ad || ''}</span><span class="durum ${a.durum}">${DURUM[a.durum]}</span></div>
      <h3>${esc(i.baslik)}</h3><p class="alt">${esc(kim)} · ${gunAdi(i.teslim_gunu)} ${saat(i.teslim_saati)}</p>
      ${a.durum === 'bekliyor' ? (ad ? `<div class="adres"><b>${esc(NOKTA[ad.teslim_noktasi])}</b><br>${esc(ad.adres)}${ad.tarif ? `<br><span class="alt">${esc(ad.tarif)}</span>` : ''}</div>` : '<div class="adres">Adres henüz eklenmemiş; Vitrin’den komşuna ulaşamazsan ayırmayı bırak.</div>') : ''}
      <div class="satir" style="margin-top:10px">${a.durum === 'bekliyor' ? `<button class="btn cizgi kucuk" data-birak="${a.id}">Ayırmayı bırak</button>` : ''}
      <button class="btn cizgi kucuk" data-bildir="${esc(i.sahip)}" data-ilan="${i.id}">Sorun bildir</button></div></div>`;
  }).join('') : `<div class="bos">Henüz bir şey ayırmadın.</div>`;
  $('#verdim').innerHTML = ver.data.length ? ver.data.map(i => {
    const aktif = (i.a || []).find(x => x.durum === 'bekliyor'), son = (i.a || []).slice().sort((x, y) => y.created_at.localeCompare(x.created_at))[0];
    return `<div class="kart"><div class="satir" style="justify-content:space-between"><span class="etiket ${i.tur}">${TUR[i.tur]?.ad || ''}</span><span class="durum ${i.durum}">${i.durum === 'iptal' ? 'Kaldırıldı' : DURUM[i.durum]}</span></div>
      <h3>${esc(i.baslik)}</h3><p class="alt">${gunAdi(i.teslim_gunu)} ${saat(i.teslim_saati)}${aktif ? ` · <b>${esc(aktif.ap?.ad || 'Bir komşu')}</b> ayırdı, gelecek` : ''}</p>
      <div class="satir" style="margin-top:10px">
        ${aktif ? `<button class="btn kucuk" data-sonuc="teslim" data-a="${aktif.id}">Teslim ettim</button><button class="btn cizgi kucuk" data-sonuc="gelmedi" data-a="${aktif.id}">Gelmedi</button>` : ''}
        ${i.durum === 'acik' ? `<button class="btn cizgi kucuk" data-kaldir="${i.id}">Kaldır</button>` : ''}
        ${son && son.durum !== 'iptal' ? `<button class="btn cizgi kucuk" data-bildir="${esc(son.alan)}" data-ilan="${i.id}">Sorun bildir</button>` : ''}
      </div></div>`;
  }).join('') : `<div class="bos">Henüz paylaşmadın.</div>`;
  ekran.querySelectorAll('[data-birak]').forEach(b => b.onclick = () => bekle(b, async () => {
    const { error } = await sb.rpc('ayirma_iptal', { p_ayirma: +b.dataset.birak });
    error ? mesaj(hataMetni(error), true) : mesaj('Bıraktın; ilan tekrar vitrinde'); teslimEkrani();
  }));
  ekran.querySelectorAll('[data-sonuc]').forEach(b => b.onclick = () => bekle(b, async () => {
    const { error } = await sb.rpc('teslim_sonucu', { p_ayirma: +b.dataset.a, p_sonuc: b.dataset.sonuc });
    error ? mesaj(hataMetni(error), true) : mesaj(b.dataset.sonuc === 'teslim' ? 'Elinize sağlık! 💙' : 'İlan tekrar vitrine çıktı'); teslimEkrani();
  }));
  ekran.querySelectorAll('[data-kaldir]').forEach(b => b.onclick = () => bekle(b, async () => {
    const { error } = await sb.from('ilanlar').update({ durum: 'iptal' }).eq('id', +b.dataset.kaldir);
    error ? mesaj(hataMetni(error), true) : mesaj('Kaldırıldı'); teslimEkrani();
  }));
  ekran.querySelectorAll('[data-bildir]').forEach(b => b.onclick = () => bildirSor(b.dataset.bildir, +b.dataset.ilan));
}
function bildirSor(hakkinda, ilan_id) {
  const d = document.createElement('dialog');
  d.innerHTML = `<form method="dialog" id="bf"><h2 style="margin-top:0">Sorun bildir</h2>
    <p class="not">Aynı kişi 3 farklı komşudan bildirim alırsa hesabı kapanır. Lütfen yalnızca gerçek sorunları bildir.</p>
    <label for="neden">Ne oldu?</label>
    <select id="neden"><option value="gelmedi">Gelmedi / teslim etmedi</option><option value="bozuk">Yemek ya da ürün bozuktu</option><option value="kotu_durum">Eşya kötü durumdaydı</option><option value="art_niyet">Kaba ya da güvensiz davrandı</option><option value="diger">Diğer</option></select>
    <label for="acik">Kısaca anlat (isteğe bağlı)</label><textarea id="acik" maxlength="300"></textarea>
    <div class="satir" style="margin-top:14px"><button class="btn" id="gonder" value="gonder">Gönder</button><button class="btn cizgi" value="vazgec" formnovalidate>Vazgeç</button></div></form>`;
  document.body.appendChild(d); d.showModal();
  d.addEventListener('close', () => d.remove());
  d.querySelector('#gonder').onclick = ev => { ev.preventDefault(); bekle(ev.target, async () => {
    const { error } = await sb.from('bildirimler').insert({ hakkinda, ilan_id, neden: d.querySelector('#neden').value, aciklama: d.querySelector('#acik').value.trim() || null });
    d.close();
    error ? mesaj(error.code === '23505' ? 'Bu komşuyu zaten bildirmiştin' : hataMetni(error), true) : mesaj('Bildirimin alındı. Teşekkürler.');
  }); };
}

/* ---------- ben ---------- */
function benEkrani() {
  const p = S.profil, a = S.adres || { teslim_noktasi: p.rol === 'esnaf' ? 'dukkan' : 'kapi', adres: '', tarif: '' };
  let nokta = a.teslim_noktasi;
  const ops = p.rol === 'esnaf' ? ['dukkan', 'kapi', 'site', 'diger'] : ['kapi', 'site', 'diger'];
  ekran.innerHTML = `<h1>Merhaba ${esc(p.ad)}</h1>
   <p class="alt">${esc(S.cember?.ad || '')} çemberi · ${p.rol === 'esnaf' ? esc((p.dukkan_adi || 'Esnaf') + (p.esnaf_turu ? ' · ' + p.esnaf_turu : '')) : 'Komşu'}</p>
   <form id="f" class="kart" novalidate>
    <h2 style="margin-top:0">Teslim adresim</h2>
    <p class="not" style="margin-top:0">Yalnızca paylaşımını ayıran komşu, teslimden önce görür.</p>
    <div class="secim" id="nokta">${ops.map(o => `<button type="button" data-v="${o}">${NOKTA[o]}</button>`).join('')}</div>
    <label for="adres">Adres</label><input id="adres" maxlength="200" value="${esc(a.adres)}" placeholder="Sokak, bina no, (site adı)">
    <label for="tarif">Kısa tarif</label><input id="tarif" maxlength="200" value="${esc(a.tarif || '')}" placeholder="Ör. Mavi kapı, zile bas">
    <button class="btn tam" id="kaydet">Kaydet</button>
   </form>
   <div class="kart"><h2 style="margin-top:0">Kurallarımız</h2><ul class="kurallar">
    <li>Satış yok, reklam yok, kurye yok. Her şey ücretsiz.</li>
    <li>Teslim saatini paylaşan seçer. Teslim apartman girişinde ya da site güvenliğinde olur, daire kapısında asla.</li>
    <li>Alan kişi gider. Adres yalnızca ayırana görünür.</li>
    <li>Ev yemeğinde malzeme ve alerjenler yazılır. Eşya iyi durumda olur. Kalan, bayat ürün paylaşılmaz.</li>
    <li>3 farklı komşudan bildirim alan hesap kapanır.</li></ul></div>
   <div class="kart"><p>Soru, öneri: <a href="mailto:komsudapisen@komsudapisenbizedusen.com">komsudapisen@komsudapisenbizedusen.com</a></p>
    <button class="btn tam cizgi" id="cik">Çıkış yap</button></div>`;
  secimBagla($('#nokta'), nokta, v => nokta = v);
  $('#cik').onclick = () => sb.auth.signOut();
  $('#f').onsubmit = async ev => {
    ev.preventDefault();
    const adres = $('#adres').value.trim(), tarif = $('#tarif').value.trim();
    if (adres.length < 5) return mesaj('Adresini yaz', true);
    await bekle($('#kaydet'), async () => {
      const { data, error } = await sb.from('adresler').upsert({ profil_id: p.id, teslim_noktasi: nokta, adres, tarif: tarif || null }).select().single();
      if (error) return mesaj(hataMetni(error), true);
      S.adres = data; mesaj('Adres kaydedildi');
    });
  };
}

window.addEventListener('hashchange', () => { const h = location.hash.slice(1); if (S.profil && !$('#sekmeler').hidden && ['vitrin', 'paylas', 'teslim', 'ben'].includes(h)) git(h); });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
basla();
