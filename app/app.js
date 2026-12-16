/* Komşu · uygulama
   Supabase: kurallar veritabanında (RLS + fonksiyonlar). Bu dosya yalnızca ekranları çizer. */
'use strict';
const SB_URL = 'https://kwdgnbtqyuwfzhgyptwa.supabase.co';
const SB_KEY = 'sb_publishable_GkjnpUQiD2m9FL-LifvP4w_BUMFd3Wu'; // herkese açık "publishable" anahtar; yetkiyi veritabanı kuralları belirler
const sb = supabase.createClient(SB_URL, SB_KEY, { auth: { persistSession: true, detectSessionInUrl: true } });

const TUR = {
  sicak: { ad: 'Sıcak yemek', kisa: 'Sıcak yemek', ikon: '<svg viewBox="0 0 24 24" class="tik"><path d="M4 11h16v4.5A4.5 4.5 0 0 1 15.5 20h-7A4.5 4.5 0 0 1 4 15.5Z"/><path d="M2 11h2M20 11h2M9 8c-.6-1 .9-1.6.3-2.8M12.5 8c-.6-1 .9-1.6.3-2.8"/></svg>', alt: 'Bugün pişen' },
  atistirmalik: { ad: 'Atıştırmalık', kisa: 'Atıştırmalık', ikon: '<svg viewBox="0 0 24 24" class="tik"><circle cx="12" cy="12" r="7.5"/><path d="M9.5 9.5h.01M14 10.5h.01M10.5 14.5h.01M14.5 14h.01"/></svg>', alt: 'Börek, kurabiye…' },
  icecek: { ad: 'İçecek', kisa: 'İçecek', ikon: '<svg viewBox="0 0 24 24" class="tik"><path d="M6 8h10v6.5A4.5 4.5 0 0 1 11.5 19h-1A4.5 4.5 0 0 1 6 14.5Z"/><path d="M16 10h1.5a2 2 0 0 1 0 4H16M9 5c-.5-.8.7-1.3.2-2.2M12.5 5c-.5-.8.7-1.3.2-2.2"/></svg>', alt: 'Ayran, şerbet…' },
  erzak: { ad: 'Erzak', kisa: 'Erzak', ikon: '<svg viewBox="0 0 24 24" class="tik"><path d="M8.5 3.5h7M9.5 3.5v3C7 7.5 6 9.5 6 12v6.5A1.5 1.5 0 0 0 7.5 20h9a1.5 1.5 0 0 0 1.5-1.5V12c0-2.5-1-4.5-3.5-5.5v-3"/><path d="M6 12.5h12M6 16.5h12"/></svg>', alt: 'Kuru gıda, sebze' },
  esya: { ad: 'Eşya', kisa: 'Eşyalar', ikon: '<svg viewBox="0 0 24 24" class="tik"><path d="M8 8.5C4.5 12 4 20.5 12 20.5s7.5-8.5 4-12"/><path d="M8 8.5c1.3.7 6.7.7 8 0"/><path d="M8.5 8.3 7 4.5l2.2 1.2L12 3.5l2.8 2.2 2.2-1.2-1.5 3.8"/></svg>', alt: 'İyi durumda' }
};
const YIYECEK = ['sicak', 'atistirmalik', 'icecek'];
const NOKTA = { kapi: 'Apartman girişi', site: 'Site güvenlik noktası', diger: 'Belirttiğim nokta', dukkan: 'Dükkân' };
const ESNAF_TURLERI = ['Fırın', 'Bakkal', 'Manav', 'Kasap', 'Kahveci', 'Lokanta', 'Pastane', 'Makarnacı', 'Çikolatacı', 'Tuhafiye', 'Beyaz eşyacı', 'Kırtasiye', 'Firma / marka', 'Diğer'];
// Malzeme adından alerjen bulur (küçük harfe çevrilmiş metin üzerinde)
const ALERJEN_KURAL = [
  ['gluten', /(^|\s)(un|unu|buğday|bulgur|irmik|makarna|şehriye|ekmek|yufka|galeta|arpa|çavdar|kadayıf|erişte|mantı|tarhana|güllaç|pide|lavaş|simit|kuskus|maya)/],
  ['süt', /(süt|tereyağ|kaymak|yoğurt|peynir|krema|lor|labne|ayran|tarhana)/],
  ['yumurta', /yumurta/],
  ['kuruyemiş', /(badem|ceviz|fındık|antep fıstığı|dolmalık fıstık|kaju|çam fıstığı)/],
  ['yer fıstığı', /yer fıstığı/],
  ['susam', /(susam|tahin)/],
  ['balık / deniz ürünü', /(balık|hamsi|levrek|çipura|(^|\s)ton(\s|$)|somon|karides|midye|kalamar)/],
  ['soya', /soya/]
];
const ALERJENLER = ALERJEN_KURAL.map(k => k[0]);
// yemek kütüphanesinde arar (yemekler.js): ad ya da yöresel adı yazılanla başlayan / içeren
function yemekAra(metin) {
  const k = sade(metin).replace(/[,(].*$/, '').replace(/\s+\d.*$/, '').trim();
  if (k.length < 2 || typeof YEMEKLER === 'undefined') return [];
  const puan = y => { let en = 0, hangi = null;
    for (const ad of [y.ad, ...y.diger]) { const a = sade(ad);
      const p = a === k ? 4 : a.startsWith(k) ? 3 : a.split(' ').some(w => w.startsWith(k)) ? 2 : k.startsWith(a + ' ') ? 2 : a.includes(k) ? 1 : 0;
      if (p > en) { en = p; hangi = ad; } }
    return { y, p: en, hangi }; };
  return YEMEKLER.map(puan).filter(x => x.p).sort((a, b) => b.p - a.p || a.y.ad.length - b.y.ad.length).slice(0, 6);
}

const S = { oturum: null, profil: null, adres: null, cember: null, sayi: null, filtre: 'hepsi' };
const $ = s => document.querySelector(s);
const ekran = $('#ekran');

/* ---------- yardımcılar ---------- */
function esc(v) { return String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function kucuk(s) { return String(s || '').toLocaleLowerCase('tr').trim(); }
const sade = s => kucuk(s).replace(/â/g, 'a').replace(/î/g, 'i').replace(/û/g, 'u');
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
  for (const m of malzemeler) {
    // mısır, pirinç, nohut ve badem unu glutensizdir
    const k = kucuk(m).replace(/(mısır|pirinç|nohut|badem|karabuğday) unu/g, '$1');
    for (const [ad, re] of ALERJEN_KURAL) if (re.test(k)) bulunan.add(ad);
  }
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
    mesajDinle(); bildirimEsitle();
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

/* ---------- telefona bildirim (hatırlatma ve hazır mesajlar) ---------- */
const VAPID = 'BIZD0yOrie4pW6Xc7aOK6eUm-KbLPJRdIP5Vu0gEvdoMiLu01w0d-ZdDN64VMXpEoo2LhE7hB68JtbQvSGM8Jpo';
const bildirimVar = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const anahtar = b64 => { const s = atob((b64 + '='.repeat((4 - b64.length % 4) % 4)).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(s, c => c.charCodeAt(0)); };
async function abonelikKaydet(abone) {
  const j = abone.toJSON();
  return sb.from('push_abonelik').upsert({ endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, profil_id: S.oturum.user.id });
}
// izin daha önce verildiyse aboneliği sessizce tazeler
async function bildirimEsitle() {
  try {
    if (!bildirimVar() || Notification.permission !== 'granted') return;
    const kayit = await navigator.serviceWorker.ready;
    const abone = await kayit.pushManager.getSubscription() || await kayit.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: anahtar(VAPID) });
    await abonelikKaydet(abone);
  } catch (e) { /* sessiz */ }
}
async function bildirimAc() {
  if (!bildirimVar()) return mesaj(/iPhone|iPad/.test(navigator.userAgent) ? 'iPhone’da bildirim için uygulamayı önce ana ekrana ekle' : 'Bu tarayıcı bildirim desteklemiyor', true);
  const izin = await Notification.requestPermission();
  if (izin !== 'granted') return mesaj('Bildirim izni verilmedi; istersen telefon ayarlarından açabilirsin', true);
  try {
    const kayit = await navigator.serviceWorker.ready;
    const abone = await kayit.pushManager.getSubscription() || await kayit.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: anahtar(VAPID) });
    const { error } = await abonelikKaydet(abone);
    error ? mesaj(hataMetni(error), true) : mesaj('Bildirimler açık. Buluşmadan önce hatırlatırız.');
  } catch (e) { mesaj('Bildirim açılamadı: ' + (e.message || e), true); }
}
async function bildirimKapat() {
  try { const kayit = await navigator.serviceWorker.ready, abone = await kayit.pushManager.getSubscription();
    if (abone) { await sb.from('push_abonelik').delete().eq('endpoint', abone.endpoint); await abone.unsubscribe(); } } catch (e) { }
}
const bildirimSorulsun = () => bildirimVar() && Notification.permission === 'default';
const bildirimKarti = () => `<div class="kart vurgu bildirim-sor"><p style="margin:0 0 10px">Buluşmadan yarım saat önce hatırlatalım, komşunun kısa mesajları da telefonuna gelsin mi?</p><button class="btn kucuk" data-bildirim-ac>Bildirimleri aç</button></div>`;
function bildirimBagla() { ekran.querySelectorAll('[data-bildirim-ac]').forEach(b => b.onclick = () => bekle(b, async () => { await bildirimAc(); if (b.closest('.bildirim-sor')) b.closest('.bildirim-sor').remove(); else benEkrani(); })); }

/* ---------- ana ekrana ekleme ---------- */
let kurIstek = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); kurIstek = e; document.querySelectorAll('[data-kur-dugme]').forEach(b => b.hidden = false); });
window.addEventListener('appinstalled', () => { kurIstek = null; document.querySelectorAll('.kur-kart').forEach(k => k.remove()); });
const ekliMi = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const iosMu = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const telefonMu = () => iosMu() || /Android/i.test(navigator.userAgent);
const KUR_IK = {
  cizgi: '<path d="M3 5h14M3 10h14M3 15h14"/>',
  paylas: '<path d="M10 13V2M6 6l4-4 4 4M5 9H3v9h14V9h-2"/>',
  dahafazla: '<path d="M5 8l5 5 5-5"/>',
  ekle: '<rect x="2.5" y="2.5" width="15" height="15" rx="3.5"/><path d="M10 6.5v7M6.5 10h7"/>',
  nokta: '<circle cx="10" cy="4" r="1.3" fill="currentColor"/><circle cx="10" cy="10" r="1.3" fill="currentColor"/><circle cx="10" cy="16" r="1.3" fill="currentColor"/>',
  telefon: '<rect x="5.5" y="1.5" width="9" height="17" rx="2"/><path d="M9 16h2"/>'
};
const kurIk = ad => `<span class="kur-ik" aria-hidden="true"><svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${KUR_IK[ad]}</svg></span>`;
function kurAdimlari() {
  if (iosMu()) return `<ol class="kur-adim">
    <li>Safari’nin alt çubuğundaki ${kurIk('cizgi')} <b>üç çizgiye</b> dokun</li>
    <li>${kurIk('paylas')} <b>Paylaş</b>’a dokun</li>
    <li>${kurIk('dahafazla')} <b>Daha Fazla</b>’ya dokun</li>
    <li>${kurIk('ekle')} <b>Ana Ekrana Ekle</b>’yi seç</li>
    <li>Sağ üstte <b>Ekle</b>’ye dokun</li></ol>
    <p class="not" style="margin:6px 0 0">Alt çubukta ${kurIk('paylas')} paylaş simgesi doğrudan görünüyorsa 1. adımı atlayabilirsin.</p>`;
  return `<button class="btn kucuk" data-kur-dugme ${kurIstek ? '' : 'hidden'}>Ana ekrana ekle</button>
    <ol class="kur-adim" data-kur-elle>
    <li>Chrome’da sağ üstteki ${kurIk('nokta')} <b>üç noktaya</b> dokun</li>
    <li>${kurIk('telefon')} <b>Ana ekrana ekle</b> ya da <b>Uygulamayı yükle</b>’yi seç</li>
    <li>Açılan pencerede <b>Yükle</b>’ye (ya da <b>Ekle</b>’ye) dokun</li></ol>`;
}
function kurKarti(kalici) {
  if (ekliMi() || !telefonMu()) return '';
  if (!kalici && localStorage.getItem('kurGizle')) return '';
  return `<div class="kart vurgu kur-kart"><h2 style="margin-top:0">Komşu’yu telefonuna ekle</h2>
    <p class="not" style="margin-top:0">Ana ekranında bir uygulama gibi durur, tek dokunuşla açılır${iosMu() ? '; bildirimler de böyle gelir' : ''}.</p>
    ${kurAdimlari()}
    <p class="not" style="margin:10px 0 0">Uygulama mağazalarında da yakında.</p>
    ${kalici ? '' : '<button class="bag" data-kur-gizle style="margin-top:8px">Şimdilik değil</button>'}</div>`;
}
function kurBagla() {
  document.querySelectorAll('[data-kur-dugme]').forEach(b => b.onclick = async () => {
    if (!kurIstek) return;
    kurIstek.prompt(); const { outcome } = await kurIstek.userChoice; kurIstek = null;
    if (outcome === 'accepted') document.querySelectorAll('.kur-kart').forEach(k => k.remove());
  });
  document.querySelectorAll('[data-kur-gizle]').forEach(b => b.onclick = () => { localStorage.setItem('kurGizle', '1'); b.closest('.kur-kart')?.remove(); });
}

/* ---------- hazır mesajlar (numarasız) ---------- */
const MESAJ = { yoldayim: 'Yoldayım', gecikecegim: '10 dakika gecikeceğim', kapidayim: 'Kapıdayım', gelemiyorum: 'Bugün gelemiyorum',
  iniyorum: 'Aşağı iniyorum', hazirim: 'Hazır, bekliyorum', olmuyor: 'Bugün olmuyor, kusura bakma' };
const MESAJ_ALAN = ['yoldayim', 'gecikecegim', 'kapidayim', 'gelemiyorum'], MESAJ_VEREN = ['iniyorum', 'gecikecegim', 'hazirim', 'olmuyor'];
let mesajKanal = null;
function mesajDinle() {
  if (mesajKanal) return;
  mesajKanal = sb.channel('mesajlar').on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'mesajlar' }, ({ new: m }) => {
    if (!m || m.gonderen === S.oturum?.user?.id) return;
    mesaj('Komşundan: ' + (MESAJ[m.kod] || 'yeni mesaj'));
    if (location.hash === '#teslim') teslimEkrani();
    else document.querySelector('#sekmeler button[data-sekme="teslim"]')?.classList.add('yeni');
  }).subscribe();
}
function mesajKutusu(ayirmaId, liste, kodlar, ben, karsi) {
  const gecmis = liste.filter(m => m.ayirma_id === ayirmaId).slice(-4).map(m =>
    `<li><b>${m.gonderen === ben ? 'Sen' : esc(karsi)}</b> ${esc(MESAJ[m.kod])} <span class="alt">${new Date(m.created_at).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' })}</span></li>`).join('');
  return `<div class="hazir-mesaj">${gecmis ? `<ul>${gecmis}</ul>` : ''}${kodlar ? `<div class="cipler">${kodlar.map(k => `<button type="button" class="cip" data-msj="${k}" data-ay="${ayirmaId}">${esc(MESAJ[k])}</button>`).join('')}</div>` : ''}</div>`;
}

function git(sekme) {
  if (location.hash.slice(1) !== sekme) history.replaceState(null, '', '#' + sekme);
  document.querySelectorAll('#sekmeler button').forEach(b => { if (b.dataset.sekme === sekme) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  window.scrollTo(0, 0);
  if (sekme === 'teslim') document.querySelector('#sekmeler button[data-sekme="teslim"]')?.classList.remove('yeni');
  ({ vitrin: vitrinEkrani, paylas: paylasEkrani, teslim: teslimEkrani, ben: benEkrani })[sekme]();
}
document.querySelectorAll('#sekmeler button').forEach(b => b.onclick = () => git(b.dataset.sekme));

/* ---------- giriş ---------- */
function girisEkrani() {
  ekran.innerHTML = `
  <div class="kart vurgu">
    <h1>Komşuya hoş geldin</h1>
    <p>Mahallende ev yemeğini, erzakını ve eşyanı komşunla paylaşabilirsin. Satış yok, reklam yok, kurye yok.</p>
  </div>
  <form id="f" class="kart" novalidate>
    <label for="eposta">E-posta adresin</label>
    <input id="eposta" type="email" autocomplete="email" inputmode="email" required placeholder="ornek@eposta.com">
    <label class="onay"><input type="checkbox" id="onay"><span><a href="../gizlilik.html" target="_blank" rel="noopener">Aydınlatma metnini</a> ve <a href="../kurallar.html" target="_blank" rel="noopener">kuralları</a> okudum. Verilerimin bu metinde yazan sunucularda saklanmasına onay veriyorum.</span></label>
    <button class="btn tam" id="gonder">Giriş bağlantısı gönder</button>
    <p class="not">Şifre yok. E-postana gelen bağlantıya dokunman yeterli.</p>
  </form>`;
  $('#f').onsubmit = async ev => {
    ev.preventDefault();
    const eposta = $('#eposta').value.trim();
    if (!/^\S+@\S+\.\S+$/.test(eposta)) return mesaj('E-posta adresini kontrol eder misin?', true);
    if (!$('#onay').checked) return mesaj('Devam etmek için onay kutusunun işaretli olması gerekiyor.', true);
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
    <h1>E-postana bak</h1>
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

/* ---------- çember bulma (OpenStreetMap) ---------- */
const OVERPASS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter'];
async function getirJson(u, ms) {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), ms);
  try { const r = await fetch(u, { signal: ctl.signal }); if (!r.ok) throw new Error('HTTP ' + r.status); return await r.json(); }
  finally { clearTimeout(t); }
}
const mesafeYaz = m => m < 1000 ? Math.round(m / 10) * 10 + ' m' : (m / 1000).toFixed(1).replace('.', ',') + ' km';
// Nominatim: verilen kutunun içindeki parklar (hızlı ve güvenilir)
async function nominatimParklar(lat, lon, r) {
  const d = r / 111000, dl = d / Math.cos(lat * Math.PI / 180);
  const j = await getirJson(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=40&bounded=1&accept-language=tr&viewbox=${lon - dl},${lat + d},${lon + dl},${lat - d}&q=${encodeURIComponent('[park]')}`, 12000);
  return j.filter(x => x.type === 'park' && x.osm_type && x.osm_id)
    .map(x => ({ id: 'osm-' + x.osm_type[0] + x.osm_id, ad: x.name, lat: +x.lat, lon: +x.lon }));
}
async function overpassParklar(lat, lon, R) {
  const q = `[out:json][timeout:15];(way["leisure"="park"]["name"](around:${R},${lat},${lon});relation["leisure"="park"]["name"](around:${R},${lat},${lon});node["leisure"="park"]["name"](around:${R},${lat},${lon}););out center tags;`;
  for (const u of OVERPASS) {
    try {
      const j = await getirJson(u + '?data=' + encodeURIComponent(q), 12000);
      return (j.elements || []).map(e => { const c = e.center || e, t = e.tags || {}; return { id: 'osm-' + e.type[0] + e.id, ad: t['name:tr'] || t.name, lat: c.lat, lon: c.lon }; });
    } catch (e) { /* sıradaki sunucu */ }
  }
  throw new Error('overpass yanıt vermedi');
}
async function yakinParklar(lat, lon) {
  const R = 2000;
  const temizle = ham => { const gor = new Set();
    return ham.filter(x => x.ad && x.lat != null && /^osm-[nwr]\d+$/.test(x.id))
      .map(x => ({ ...x, uz: uzaklik(lat, lon, x.lat, x.lon) })).filter(x => x.uz <= R * 1.25)
      .sort((a, b) => a.uz - b.uz).filter(x => { const k = x.ad.toLocaleLowerCase('tr'); if (gor.has(k)) return false; gor.add(k); return true; }); };
  let liste = [], hata = 0;
  // önce yakın çevre, az çıkarsa daha geniş bir kutu
  for (const r of [900, R]) {
    try { liste = temizle(liste.concat(await nominatimParklar(lat, lon, r))); if (liste.length >= 3) return liste; }
    catch (e) { hata++; break; }
  }
  try { liste = temizle(liste.concat(await overpassParklar(lat, lon, R))); }
  catch (e) { if (hata) throw e; }
  return liste;
}
async function yerAdi(lat, lon) {
  try {
    const j = await getirJson(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=14&accept-language=tr&lat=${lat}&lon=${lon}`, 10000);
    const a = j.address || {}, semt = a.suburb || a.neighbourhood || a.quarter || a.village || a.town || '', il = a.town && a.town !== semt ? a.town : (a.city_district || a.county || a.province || a.city || '');
    return { semt, yer: [semt, il].filter(Boolean).join(', ') };
  } catch (e) { return { semt: '', yer: '' }; }
}
async function cemberSecenekleri(lat0, lon0) {
  // gizlilik: konum yaklaşık 100 metreye yuvarlanır
  const lat = Math.round(lat0 * 1000) / 1000, lon = Math.round(lon0 * 1000) / 1000;
  let [{ data: mevcut }, parklar, yer] = await Promise.all([sb.rpc('yakin_cemberler', { p_lat: lat, p_lon: lon }), yakinParklar(lat, lon).catch(() => null), yerAdi(lat, lon)]);
  const liste = (mevcut || []).map(c => ({ id: c.id, ad: c.ad, lat: c.lat, lon: c.lon, uz: c.uzaklik,
    alt: `${c.yer ? c.yer + ' · ' : ''}${mesafeYaz(c.uzaklik)} · ${c.uye} komşu${c.durum === 'acik' ? ' · açık' : ''}` }));
  const var_ = new Set(liste.map(c => c.id));
  if (parklar === null && !liste.length) throw new Error('harita yanıt vermedi');
  parklar = parklar || [];
  parklar.filter(p => !var_.has(p.id)).slice(0, 5).forEach(p => liste.push({ ...p, yeni: true, yer: yer.yer,
    alt: `${mesafeYaz(p.uz)} · yeni çember, ilk komşu sen olursun` }));
  if (!parklar.length) {
    const glat = Math.round(lat * 100) / 100, glon = Math.round(lon * 100) / 100, id = `k-${glat.toFixed(2)}-${glon.toFixed(2)}`;
    if (!var_.has(id)) liste.push({ id, ad: (yer.semt || 'Mahalle') + ' çevresi', lat: glat, lon: glon, yer: yer.yer, yeni: true, uz: 0,
      alt: 'Yakında park yok; çember bulunduğun yerin çevresinde kurulur' });
  }
  liste.sort((a, b) => (!!a.yeni - !!b.yeni) || (a.uz - b.uz));
  // 600 metre içinde kurulmuş bir çember varsa önce o gelsin; yoksa en yakın park
  const yakinMevcut = liste.findIndex(c => !c.yeni && c.uz <= 800);
  if (yakinMevcut < 0) liste.sort((a, b) => a.uz - b.uz);
  return liste;
}

/* ---------- ilk kayıt ---------- */
async function kayitEkrani() {
  const f = { rol: 'komsu', cember: null, nokta: 'kapi' };
  let secenekler = [];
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
    <p class="not" style="margin-top:0">Evine en yakın parkın çevresindeki yaklaşık 600 metre. Yakında park yoksa bulunduğun yerin çevresinde kurulur. Paylaşım iki kişi arasında başladığı için çember ikinci komşuyla açılır.</p>
    <button type="button" class="btn ikincil kucuk" id="konum">Konumumu kullan</button>
    <div class="ara-satir"><input id="semt" maxlength="80" placeholder="ya da semt yaz, ör. Kocatepe, Giresun" aria-label="Semt ya da sokak"><button type="button" class="btn ikincil kucuk" id="semtAra">Ara</button></div>
    <div id="cemberSonuc"></div>
    <p class="not">Konumun yalnızca en yakın parkı bulmak için yaklaşık olarak kullanılır, kaydedilmez.</p>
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
  noktaCiz();
  const sonuc = $('#cemberSonuc');
  const goster = async (lat, lon) => {
    sonuc.innerHTML = '<p class="not">Yakındaki parklar aranıyor…</p>'; f.cember = null;
    try { secenekler = await cemberSecenekleri(lat, lon); }
    catch (e) { sonuc.innerHTML = '<p class="not">Harita şu an yanıt vermedi. Birkaç saniye sonra yeniden dene.</p><button type="button" class="btn ikincil kucuk" id="yeniden">Yeniden dene</button>'; $('#yeniden').onclick = () => goster(lat, lon); return; }
    sonuc.innerHTML = `<div class="secim" id="cember" style="margin-top:10px;grid-template-columns:1fr">${secenekler.map((c, i) =>
      `<button type="button" data-v="${i}">${esc(c.ad)}<small>${esc(c.alt)}</small></button>`).join('')}</div>`;
    secimBagla($('#cember'), '0', v => f.cember = +v); f.cember = 0;
  };
  $('#konum').onclick = () => {
    if (!navigator.geolocation) return mesaj('Bu cihaz konum vermiyor; semt yazarak da olur', true);
    sonuc.innerHTML = '<p class="not">Konumun alınıyor…</p>';
    navigator.geolocation.getCurrentPosition(p => goster(p.coords.latitude, p.coords.longitude),
      () => { sonuc.innerHTML = '<p class="not">Konum izni verilmedi, sorun değil; semt yazarak da olur.</p>'; },
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 60000 });
  };
  const semtAra = async () => {
    const q = $('#semt').value.trim(); if (!q) return;
    sonuc.innerHTML = '<p class="not">Aranıyor…</p>';
    try {
      const j = await getirJson('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=tr&accept-language=tr&q=' + encodeURIComponent(q), 12000);
      if (!j.length) { sonuc.innerHTML = '<p class="not">Bu adı bulamadık. Semt ve ilçe birlikte yazılınca daha kolay bulunur, örneğin “Kocatepe, Giresun”.</p>'; return; }
      goster(+j[0].lat, +j[0].lon);
    } catch (e) { sonuc.innerHTML = '<p class="not">Arama şu an yapılamadı; konumla da olur.</p>'; }
  };
  $('#semtAra').onclick = semtAra;
  $('#semt').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); semtAra(); } };
  $('#f').onsubmit = async ev => {
    ev.preventDefault();
    const ad = $('#ad').value.trim(), adres = $('#adres').value.trim(), tarif = $('#tarif').value.trim();
    if (ad.length < 2) return mesaj('Adını yaz (en az 2 harf)', true);
    if (f.cember == null || !secenekler[f.cember]) return mesaj('Çemberin için konumunu kullan ya da semtini yaz', true);
    if (adres.length < 5) return mesaj('Adresini yaz', true);
    if (f.rol === 'esnaf' && !$('#dukkan').value.trim()) return mesaj('Dükkânının adını yaz', true);
    await bekle($('#kaydet'), async () => {
      const c = secenekler[f.cember];
      if (c.yeni) {
        const { error: ce } = await sb.rpc('cember_kur', { p_id: c.id, p_ad: c.ad, p_yer: c.yer || '', p_lat: c.lat, p_lon: c.lon });
        if (ce) return mesaj(hataMetni(ce), true);
      }
      const profil = { id: S.oturum.user.id, ad, cember_id: c.id, rol: f.rol };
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
  <p>Bir bildirim üzerine inceledik ve hesabını askıya aldık. Bir yanlışlık olduğunu düşünüyorsan itiraz için bize yazabilirsin:</p>
  <p><a href="mailto:komsudapisen@komsudapisenbizedusen.com">komsudapisen@komsudapisenbizedusen.com</a></p>
  <button class="btn tam cizgi" id="cik">Çıkış yap</button></div>`;
  $('#cik').onclick = () => sb.auth.signOut();
}

function kilitKarti() {
  const esik = S.cember?.esik || 2, n = Math.min(S.sayi || 0, esik);
  // Çember: halka üzerinde her komşu bir nokta; katılanlar dolu
  const R = 92, M = 110, nokta = Array.from({ length: esik }, (_, k) => {
    const a = -Math.PI / 2 + k * 2 * Math.PI / esik, x = M + R * Math.cos(a), y = M + R * Math.sin(a);
    return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="13" class="${k < n ? 'dolu' : 'bos'}"/>`;
  }).join('');
  const yay = 2 * Math.PI * R, dolu = yay * n / esik;
  return `<section class="kilit">
    <svg class="halka" viewBox="0 0 220 220" role="img" aria-label="${n}/${esik} komşu">
      <circle cx="${M}" cy="${M}" r="${R}" class="iz"/>
      <circle cx="${M}" cy="${M}" r="${R}" class="ilerleme" stroke-dasharray="${dolu.toFixed(1)} ${yay.toFixed(1)}" transform="rotate(-90 ${M} ${M})"/>
      ${nokta}
      <text x="${M}" y="${M + 6}" text-anchor="middle" class="sayi">${n}/${esik}</text>
      <text x="${M}" y="${M + 32}" text-anchor="middle" class="etk">komşu</text>
    </svg>
    <h1>${esc(S.cember?.ad || 'Çemberin')} çemberi ${n <= 1 ? 'kuruldu' : 'açılıyor'}</h1>
    ${n <= 1 ? '<p>İlk gelen sensin; çember senin sayende kuruldu.</p>' : ''}
    <p>Çemberin, parkın çevresinde yürüyerek gidip gelinen komşulardan oluşur. Paylaşım iki kişi arasında başlar: mahallenden ${esik - n <= 1 ? 'bir komşu' : (esik - n) + ' komşu'} daha katıldığında kapı kendiliğinden açılır.</p>
    ${nasilIsler()}
    <p class="not">Bu arada teslim adresini ekleyebilir, aklına gelen bir komşuna haber verebilirsin.</p>
    <button class="btn sicak" id="davet">Bir komşuna haber ver</button>
  </section>`;
}
// Yeni gelen için: kapının ardında ne olur
const nasilIsler = () => `<ol class="nasil">
    <li><b>Paylaşırsın.</b> Ne olduğunu ve teslim saatini yazarsın; kapı açılır, sofrada yerini alır.</li>
    <li><b>Komşun ayırır.</b> Sofrada gördüğüne “Ayır” der; adres ve teslim noktası yalnız ona görünür.</li>
    <li><b>Saatinde buluşursunuz.</b> Yarım saat önce ikinize de hatırlatırız; bildirimleri “Ben” sekmesinden açabilirsin.</li>
  </ol>`;
function davetBagla() {
  const b = $('#davet'); if (!b) return;
  b.onclick = async () => {
    const veri = { title: 'Komşu', text: `Mahallemizde ev yemeği, erzak ve eşya paylaşan bir komşuluk ağı var: Komşu. ${S.cember?.ad ? S.cember.ad + ' çemberimiz' : 'Çemberimiz'} ikinci komşuyla açılıyor. Katılmak istersen:`, url: location.origin + '/app/' };
    try { if (navigator.share) await navigator.share(veri); else { await navigator.clipboard.writeText(veri.text + ' ' + veri.url); mesaj('Davet metni kopyalandı'); } } catch (_) { }
  };
}

/* ---------- vitrin: kapı açılır, içeride uzun ince sofra, çanaklar ve eşya çuvalı ---------- */
const CANAK = [['sicak', 72], ['atistirmalik', 140], ['icecek', 208], ['erzak', 276]];
function sofraSvg(say) {
  // Sade çizgi: koyu kahve zemin üstünde kırık beyaz çizgiler
  const sec = t => S.filtre === t ? 'secili' : '';
  const g = (t, ic, bos) => `<g class="kab ${sec(t)} ${bos ? 'bos' : ''}" data-tur="${t}" role="button" tabindex="0" aria-pressed="${S.filtre === t}" aria-label="${TUR[t].ad}: ${say[t] || 0}">${ic}</g>`;
  const buhar = x => `<path class="ince" d="M${x - 5} 100c-4-6 4-9 0-15M${x + 5} 98c-4-6 4-9 0-15"/>`;
  const kap = (t, x) => {
    const govde = t === 'icecek'
      ? `<path class="cz" d="M${x - 13} 106h26v12a10 10 0 0 1-10 10h-6a10 10 0 0 1-10-10Z"/><path class="cz" d="M${x + 13} 110h3a5 5 0 0 1 0 10h-3"/>`
      : t === 'erzak'
        ? `<path class="cz" d="M${x - 14} 128c-3-9-3-17 3-23h22c6 6 6 14 3 23Z"/><path class="cz" d="M${x - 10} 105c4 3 16 3 20 0"/><path class="ince" d="M${x - 13} 114h26M${x - 14} 121h28"/>`
        : `<path class="cz" d="M${x - 25} 112Q${x} 141 ${x + 25} 112"/><path class="cz" d="M${x - 25} 112h50"/><path class="ince" d="M${x - 17} 120Q${x} 131 ${x + 17} 120"/>`;
    const ust = t === 'atistirmalik' ? `<path class="ince" d="M${x - 15} 111q4-7 9-1q5-7 10 0q5-6 9 1"/>` : '';
    return g(t, `${t === 'sicak' || t === 'icecek' ? buhar(x) : ''}${govde}${ust}
      <path class="ince" d="M${x} 48v10"/>
      <rect class="tabela" x="${x - 31}" y="58" width="62" height="18" rx="2"/>
      <text class="ad" x="${x}" y="70.5" text-anchor="middle">${TUR[t].kisa}</text>
`, !say[t]);
  };
  return `<svg class="sofra" viewBox="0 0 400 250" role="group" aria-label="Sofra">
    <defs><pattern id="siva" patternUnits="userSpaceOnUse" width="256" height="256"><image href="../doku/sivakoyu.jpg" width="256" height="256"/></pattern><pattern id="cevizP" patternUnits="userSpaceOnUse" width="512" height="256"><image href="../doku/ceviz.jpg" width="512" height="256"/></pattern><radialGradient id="isik"><stop offset="0" stop-color="#e8964f" stop-opacity=".62"/><stop offset=".35" stop-color="#d9773a" stop-opacity=".28"/><stop offset="1" stop-color="#d9773a" stop-opacity="0"/></radialGradient></defs>
    <rect class="zemin" x="0" y="0" width="400" height="250"/>
    <circle cx="24" cy="64" r="78" fill="url(#isik)"/>
    <g transform="translate(5 0)"><path class="cz" d="M14 84h10M19 84v-8M12 76h14l-2-6h-10Z"/><path d="M19 69c-4-4-3-9 0-14c3 5 4 10 0 14Z" fill="#f0a35e" stroke="#f6c58c" stroke-width=".6"/>
    <path d="M19 67c-1.5-2-1-4 0-6c1 2 1.5 4 0 6Z" fill="#fbe3bd"/></g>
    <circle cx="376" cy="64" r="78" fill="url(#isik)"/>
    <g transform="translate(-5 0)"><path class="cz" d="M376 84h10M381 84v-8M374 76h14l-2-6h-10Z"/><path d="M381 69c-4-4-3-9 0-14c3 5 4 10 0 14Z" fill="#f0a35e" stroke="#f6c58c" stroke-width=".6"/>
    <path d="M381 67c-1.5-2-1-4 0-6c1 2 1.5 4 0 6Z" fill="#fbe3bd"/></g>
    <path class="ince" d="M0 14H400M0 19H400"/>
    <!-- oda: hafif tek kaçış noktalı perspektif (KN 200,100) -->
    <path class="ince" d="M10 19V196H390V19M10 196L0 201M390 196L400 201M10 19L0 15M390 19L400 15"/>
    <g class="masa">
      <path class="cz" d="M36 132L77 124H259L300 132V214H36Z"/>
      <path class="ince" d="M36 132H300M36 138H300M40 208H296"/>
      <path class="ince soluk" d="M106 144v58M174 144v58M242 144v58"/>
      <path class="ince soluk" d="M98 173v6M114 173v6M166 173v6M182 173v6M234 173v6M250 173v6"/>
    </g>
    ${CANAK.map(([t, x]) => kap(t, x)).join('')}
    ${g('esya', `<g transform="translate(352 214) scale(.88) translate(-345 -247)">
      <path class="cuval-dolgu" d="M322 182C296 198 292 244 330 247H360C398 244 392 198 372 182Z"/>
      <path class="cz" style="fill:none" d="M322 182C296 198 292 244 330 247H360C398 244 392 198 372 182Z"/>
      <path class="cz" d="M320 182Q347 190 374 182M327 178l-5-10 11 6 13-9 13 9 11-6-5 10"/>
      <path class="ince" d="M312 212q8 6 4 24M382 210q-7 8-3 26"/>
      <rect class="tabela" x="317" y="207" width="60" height="18" rx="2"/>
      <text class="ad" x="347" y="219.5" text-anchor="middle">${TUR.esya.kisa}</text>
      </g>`, !say.esya)}
  </svg>`;
}
// Salon kapısı: yarım boy, kavisli üst, yazısız
const kanat = sag => `<svg viewBox="0 0 100 150" preserveAspectRatio="none" aria-hidden="true">
  <path class="kanat" d="${sag ? 'M0 22Q42 34 100 4V150H0Z' : 'M0 4Q58 34 100 22V150H0Z'}"/>
  <path class="tahta" d="M25 ${sag ? 30 : 16}V150M50 26V150M75 ${sag ? 16 : 30}V150"/>
  <rect class="pano" x="12" y="50" width="76" height="38"/><rect class="pano" x="12" y="100" width="76" height="38"/>
  <circle class="tokmak" cx="${sag ? 8 : 92}" cy="94" r="2.6"/>
</svg>`;
const KAPI_SOL = kanat(false), KAPI_SAG = kanat(true);
async function vitrinEkrani() {
  if (!acikMi()) {
    ekran.innerHTML = kurKarti() + kilitKarti();
    davetBagla(); kurBagla(); return;
  }
  ekran.innerHTML = kurKarti() + `<h1>Çemberde neler var</h1>
    <div class="giris" id="giris">
      <div class="kasa">
        <div id="sofraYer">${sofraSvg({})}</div>
        <div class="kapi sol">${KAPI_SOL}</div><div class="kapi sag">${KAPI_SAG}</div>
      </div>
      <div class="esik"></div>
    </div>
    <div id="liste"><div class="yukleniyor">Yükleniyor…</div></div>`;
  kurBagla();
  const { data, error } = await sb.from('ilanlar').select('id,tur,baslik,aciklama,malzemeler,alerjenler,foto_url,teslim_saati,teslim_gunu,durum,sahip,created_at,p:profiller!ilanlar_sahip_fkey(ad,rol,dukkan_adi)')
    .eq('cember_id', S.profil.cember_id).eq('durum', 'acik').gte('teslim_gunu', istGun()).order('created_at', { ascending: false }).limit(100);
  const liste = $('#liste'); if (!liste) return;
  if (error) { liste.innerHTML = `<div class="kart">${esc(hataMetni(error))}</div>`; return; }
  const say = {}; data.forEach(i => { say[i.tur] = (say[i.tur] || 0) + 1; });
  if (S.filtre !== 'hepsi' && !TUR[S.filtre]) S.filtre = 'hepsi';
  const ciz = () => {
    $('#sofraYer').innerHTML = sofraSvg(say);
    $('#sofraYer').querySelectorAll('.kab').forEach(g => {
      const sec = () => { S.filtre = S.filtre === g.dataset.tur ? 'hepsi' : g.dataset.tur; ciz(); if (S.filtre !== 'hepsi') liste.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
      g.onclick = sec; g.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sec(); } };
    });
    const gor = S.filtre === 'hepsi' ? data : data.filter(i => i.tur === S.filtre);
    liste.innerHTML = (S.filtre !== 'hepsi' ? `<p class="alt filtre-not">${TUR[S.filtre].ad} gösteriliyor · <button class="bag" id="hepsi">Hepsini göster</button></p>` : '')
      + (gor.length ? gor.map(ilanKarti).join('') : `<div class="bos">Bu ${S.filtre === 'esya' ? 'çuvalda' : 'çanakta'} şu an bir şey yok.</div>`);
    const h = $('#hepsi'); if (h) h.onclick = () => { S.filtre = 'hepsi'; ciz(); };
    liste.querySelectorAll('[data-ayir]').forEach(b => b.onclick = () => ayirSor(data.find(i => i.id == b.dataset.ayir), b));
  };
  if (!data.length) {
    liste.innerHTML = `<div class="kart bos-kapi">
      <h2>Kapı şimdilik kapalı</h2>
      <p>Kapının ardında çemberinin sofrası var. Bir komşu bir şey paylaştığında kapı açılır, paylaşılan şey sofrada yerini alır. Şu an sofrada bir şey yok; çember yeni olabilir.</p>
      ${nasilIsler()}
      <p>İlk paylaşım senden de gelebilir: bir tabak yemek, fazla gelen bir paket erzak, kullanmadığın bir eşya.</p>
      <div class="satir"><button class="btn" id="ilk">Paylaş</button><button class="btn cizgi" id="davet">Bir komşuna haber ver</button></div>
    </div>`;
    $('#ilk').onclick = () => git('paylas'); davetBagla(); return;
  }
  ciz();
  requestAnimationFrame(() => setTimeout(() => $('#giris')?.classList.add('acik'), 250));
}
function ilanKarti(i) {
  const t = TUR[i.tur] || TUR.erzak, benim = i.sahip === S.oturum.user.id, esnaf = i.p?.rol === 'esnaf';
  const kim = i.p ? (esnaf && i.p.dukkan_adi ? i.p.dukkan_adi : i.p.ad) : 'Komşu';
  return `<article class="kart ilan">
    ${i.foto_url ? `<img class="foto" src="${esc(i.foto_url)}" alt="" loading="lazy">` : `<div class="foto" aria-hidden="true">${t.ikon}</div>`}
    <div>
      <span class="etiket ${i.tur}">${t.ad}</span>${esnaf ? ' <span class="etiket esnaf">Esnaf</span>' : ''}
      <h3>${esc(i.baslik)}</h3>
      <p class="alt">${esc(kim)} · ${gunAdi(i.teslim_gunu)} ${saat(i.teslim_saati)}</p>
      ${i.aciklama ? `<p>${esc(i.aciklama)}</p>` : ''}
      ${i.malzemeler?.length ? `<div class="cipler">${i.malzemeler.map(m => `<span class="cip">${esc(m)}</span>`).join('')}</div>` : ''}
      ${i.alerjenler?.length ? `<div class="cipler"><span class="alt">Alerjen:</span>${i.alerjenler.map(a => `<span class="cip alerjen">${esc(a)}</span>`).join('')}</div>` : ''}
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
  const f = { tur: esnaf ? 'erzak' : 'sicak', malzemeler: [], elle: new Set(), foto: null, gun: gec ? istGun(1) : istGun(), yemek: null };
  const onerilen = gec ? '19:00' : String(Math.min(istSaat() + 2, 23)).padStart(2, '0') + ':00';
  const turler = ['sicak', 'atistirmalik', 'icecek', 'erzak', 'esya'];
  ekran.innerHTML = `<h1>Paylaş</h1>
  <form id="f" novalidate>
   <div class="kart">
    <label>Ne paylaşıyorsun?</label>
    <div class="secim bes" id="tur">${turler.map(k => `<button type="button" data-v="${k}">${TUR[k].ikon}${TUR[k].ad}<small>${TUR[k].alt}</small></button>`).join('')}</div>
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
    <div id="olasiAlan" hidden><p class="not" style="margin:10px 0 0">Tarifinde bunlar da varsa dokun:</p><div class="cipler" id="olasi"></div></div>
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
    sicak: 'Bugün temiz bir mutfakta pişti; malzemeleri ve alerjenleri doğru yazdım.',
    atistirmalik: 'Taze ve temiz hazırlandı; malzemeleri ve alerjenleri doğru yazdım.',
    icecek: 'Taze ve temiz kapta; içindekileri doğru yazdım.',
    erzak: 'Taze; son kullanma tarihi yakın değil, kalan ya da bayat değil.',
    esya: 'Temiz, sağlam ve çalışır durumda. Kötü durumdaki eşyayı paylaşmıyorum.',
    esnaf: 'Dükkânımda sattığım kalitede; kalan, bayat ya da tarihi yakın ürün değil.'
  };
  const YER = { sicak: 'Ör. Mutancana, 2 porsiyon', atistirmalik: 'Ör. Peynirli börek, 6 dilim', icecek: 'Ör. Ev yapımı limonata, 1 sürahi', erzak: 'Ör. 3 elma, 2 demet maydanoz', esya: 'Ör. Çocuk montu, 6 yaş', esnaf: 'Ör. Günün ekmeğinden 5 adet' };
  const turDegis = (v, sessiz) => {
    f.tur = v; $('#yemekAlan').hidden = !YIYECEK.includes(v); $('#baslik').placeholder = YER[v]; $('#onayMetin').textContent = ONAY[v];
    $('#baslikEt').textContent = YIYECEK.includes(v) ? 'Adı' : 'Başlık';
    if (!sessiz) tarifBak();
  };
  const ciz = () => {
    $('#malzemeler').innerHTML = f.malzemeler.map((m, k) => `<span class="cip">${esc(m)}<button type="button" data-sil="${k}" aria-label="${esc(m)} çıkar">×</button></span>`).join('') || '<span class="not">Henüz malzeme yok</span>';
    $('#malzemeler').querySelectorAll('[data-sil]').forEach(b => b.onclick = () => { f.malzemeler.splice(+b.dataset.sil, 1); ciz(); });
    const olasi = f.yemek ? [...f.yemek.olasi, ...f.yemek.temel].filter(m => !f.malzemeler.some(x => kucuk(x) === kucuk(m))) : [];
    $('#olasiAlan').hidden = !olasi.length;
    $('#olasi').innerHTML = olasi.map(m => `<button type="button" class="cip olasi" data-ek="${esc(m)}">+ ${esc(m)}</button>`).join('');
    $('#olasi').querySelectorAll('[data-ek]').forEach(b => b.onclick = () => { f.malzemeler.push(b.dataset.ek); ciz(); });
    const oto = alerjenBul(f.malzemeler);
    $('#alerjenler').innerHTML = ALERJENLER.map(a => {
      const secili = oto.has(a) || f.elle.has(a);
      return `<button type="button" class="cip ${secili ? 'secili' : ''}" data-a="${esc(a)}" ${oto.has(a) ? 'title="Malzemelerden bulundu"' : ''}>${esc(a)}</button>`;
    }).join('');
    $('#alerjenler').querySelectorAll('[data-a]').forEach(b => b.onclick = () => {
      const a = b.dataset.a; if (oto.has(a)) return mesaj('Bu alerjen malzemelerden geliyor');
      f.elle.has(a) ? f.elle.delete(a) : f.elle.add(a); ciz();
    });
  };
  const yemekSec = (y, hangi) => {
    f.yemek = y; f.malzemeler = [...y.temel];
    if (f.tur !== y.tur) { secimBagla($('#tur'), y.tur, turDegis); turDegis(y.tur, true); }
    const yaz = hangi && kucuk(hangi) !== kucuk(y.ad) ? hangi.charAt(0).toLocaleUpperCase('tr') + hangi.slice(1) : y.ad;
    const ek = $('#baslik').value.match(/[,(].*$/);
    $('#baslik').value = yaz + (ek ? ek[0] : '');
    $('#tarifOneri').innerHTML = `<p class="not">“${esc(y.ad)}” için temel malzemeleri doldurdum. Kendi tarifine göre çıkar ya da ekle.</p>`;
    ciz();
  };
  const tarifBak = () => {
    const kutu = $('#tarifOneri');
    if (!YIYECEK.includes(f.tur)) { kutu.innerHTML = ''; return; }
    const sonuc = yemekAra($('#baslik').value);
    if (f.yemek && sonuc[0]?.y === f.yemek) return;
    f.yemek = null; ciz();
    if (!$('#baslik').value.trim()) { kutu.innerHTML = ''; return; }
    if (!sonuc.length) { kutu.innerHTML = $('#baslik').value.trim().length >= 3 ? '<p class="not">Kütüphanede bulamadık; malzemeleri aşağıya kendin ekle.</p>' : ''; return; }
    kutu.innerHTML = `<div class="oneri">${sonuc.map((x, i) => `<button type="button" data-o="${i}">${esc(x.y.ad)}${kucuk(x.hangi) !== kucuk(x.y.ad) ? `<small>${esc(x.hangi)} olarak da bilinir</small>` : ''}</button>`).join('')}<button type="button" class="elle" data-o="-1">Hiçbiri, kendim yazacağım</button></div>`;
    kutu.querySelectorAll('[data-o]').forEach(b => b.onclick = () => {
      const i = +b.dataset.o; if (i < 0) { kutu.innerHTML = '<p class="not">Malzemeleri aşağıya kendin ekle.</p>'; return; }
      yemekSec(sonuc[i].y, sonuc[i].hangi);
    });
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
    if ((f.tur === 'sicak' || f.tur === 'atistirmalik') && !f.malzemeler.length) return mesaj('Yiyeceklerde malzemeleri yazmak zorunlu', true);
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
      const yemek = YIYECEK.includes(f.tur);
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
  const sonAyirma = i => (i.a || []).slice().sort((x, y) => y.created_at.localeCompare(x.created_at))[0];
  const gun = 864e5, yeni = a => a && Date.now() - new Date(a.created_at) < 2 * gun;
  const mIds = [...al.data.filter(a => a.durum === 'bekliyor' || yeni(a)).map(a => a.id), ...ver.data.map(sonAyirma).filter(yeni).map(a => a.id)];
  let msj = [];
  if (mIds.length) { const { data } = await sb.from('mesajlar').select('*').in('ayirma_id', mIds).order('created_at'); msj = data || []; }
  $('#aldim').innerHTML = al.data.length ? al.data.filter(a => a.ilan).map(a => {
    const i = a.ilan, ad = adresler[i.sahip], kim = i.p ? (i.p.rol === 'esnaf' && i.p.dukkan_adi ? i.p.dukkan_adi : i.p.ad) : 'Komşu';
    return `<div class="kart"><div class="satir" style="justify-content:space-between"><span class="etiket ${i.tur}">${TUR[i.tur]?.ad || ''}</span><span class="durum ${a.durum}">${DURUM[a.durum]}</span></div>
      <h3>${esc(i.baslik)}</h3><p class="alt">${esc(kim)} · ${gunAdi(i.teslim_gunu)} ${saat(i.teslim_saati)}</p>
      ${a.durum === 'bekliyor' ? (ad ? `<div class="adres"><b>${esc(NOKTA[ad.teslim_noktasi])}</b><br>${esc(ad.adres)}${ad.tarif ? `<br><span class="alt">${esc(ad.tarif)}</span>` : ''}</div>` : '<div class="adres">Adres henüz eklenmemiş; Vitrin’den komşuna ulaşamazsan ayırmayı bırak.</div>') : ''}
      ${a.durum === 'bekliyor' || msj.some(m => m.ayirma_id === a.id) ? mesajKutusu(a.id, msj, a.durum === 'bekliyor' ? MESAJ_ALAN : null, uid, kim) : ''}
      <div class="satir" style="margin-top:10px">${a.durum === 'bekliyor' ? `<button class="btn cizgi kucuk" data-birak="${a.id}">Ayırmayı bırak</button>` : ''}
      <button class="btn cizgi kucuk" data-bildir="${esc(i.sahip)}" data-ilan="${i.id}">Sorun bildir</button></div></div>`;
  }).join('') : `<div class="bos">Henüz bir şey ayırmadın.</div>`;
  $('#verdim').innerHTML = ver.data.length ? ver.data.map(i => {
    const aktif = (i.a || []).find(x => x.durum === 'bekliyor'), son = sonAyirma(i);
    return `<div class="kart"><div class="satir" style="justify-content:space-between"><span class="etiket ${i.tur}">${TUR[i.tur]?.ad || ''}</span><span class="durum ${i.durum}">${i.durum === 'iptal' ? 'Kaldırıldı' : DURUM[i.durum]}</span></div>
      <h3>${esc(i.baslik)}</h3><p class="alt">${gunAdi(i.teslim_gunu)} ${saat(i.teslim_saati)}${aktif ? ` · <b>${esc(aktif.ap?.ad || 'Bir komşu')}</b> ayırdı, gelecek` : ''}</p>
      ${son && (aktif || msj.some(m => m.ayirma_id === son.id)) ? mesajKutusu(son.id, msj, aktif ? MESAJ_VEREN : null, uid, son.ap?.ad || 'Komşun') : ''}
      <div class="satir" style="margin-top:10px">
        ${aktif ? `<button class="btn kucuk" data-sonuc="teslim" data-a="${aktif.id}" data-ilan="${i.id}">Teslim ettim</button><button class="btn cizgi kucuk" data-sonuc="gelmedi" data-a="${aktif.id}">Gelmedi</button>` : ''}
        ${i.durum === 'acik' ? `<button class="btn cizgi kucuk" data-kaldir="${i.id}">Kaldır</button>` : ''}
        ${son && son.durum !== 'iptal' ? `<button class="btn cizgi kucuk" data-bildir="${esc(son.alan)}" data-ilan="${i.id}">Sorun bildir</button>` : ''}
      </div></div>`;
  }).join('') : `<div class="bos">Henüz paylaşmadın.</div>`;
  if (bildirimSorulsun() && (al.data.some(a => a.durum === 'bekliyor') || ver.data.some(i => (i.a || []).some(x => x.durum === 'bekliyor'))))
    $('#aldim').insertAdjacentHTML('beforebegin', bildirimKarti());
  bildirimBagla();
  ekran.querySelectorAll('[data-msj]').forEach(b => b.onclick = async () => {
    if (b.dataset.msj === 'gelemiyorum' && !confirm('Bugün gelemeyeceğini komşuna bildirelim mi? Ayırman bırakılır, paylaşım vitrine döner.')) return;
    bekle(b, async () => {
      const { error } = await sb.rpc('mesaj_gonder', { p_ayirma: +b.dataset.ay, p_kod: b.dataset.msj });
      error ? mesaj(hataMetni(error), true) : mesaj('Komşuna iletildi'); teslimEkrani();
    });
  });
  ekran.querySelectorAll('[data-birak]').forEach(b => b.onclick = () => bekle(b, async () => {
    const { error } = await sb.rpc('ayirma_iptal', { p_ayirma: +b.dataset.birak });
    error ? mesaj(hataMetni(error), true) : mesaj('Bıraktın; paylaşım tekrar vitrinde'); teslimEkrani();
  }));
  ekran.querySelectorAll('[data-sonuc]').forEach(b => b.onclick = () => bekle(b, async () => {
    const foto = b.dataset.sonuc === 'teslim' ? await fotoAdresi(+b.dataset.ilan) : null;
    const { error } = await sb.rpc('teslim_sonucu', { p_ayirma: +b.dataset.a, p_sonuc: b.dataset.sonuc });
    if (!error && foto) await fotoSil(foto);
    error ? mesaj(hataMetni(error), true) : mesaj(b.dataset.sonuc === 'teslim' ? 'Elinize sağlık!' : 'Paylaşım tekrar vitrine çıktı'); teslimEkrani();
  }));
  ekran.querySelectorAll('[data-kaldir]').forEach(b => b.onclick = () => bekle(b, async () => {
    const foto = await fotoAdresi(+b.dataset.kaldir);
    const { error } = await sb.from('ilanlar').update({ durum: 'iptal' }).eq('id', +b.dataset.kaldir);
    if (!error && foto) await fotoSil(foto);
    error ? mesaj(hataMetni(error), true) : mesaj('Kaldırıldı'); teslimEkrani();
  }));
  ekran.querySelectorAll('[data-bildir]').forEach(b => b.onclick = () => bildirSor(b.dataset.bildir, +b.dataset.ilan));
}
// Teslimden ya da kaldırmadan sonra fotoğrafa gerek kalmaz: depodan silinir (adresini veritabanı temizler)
async function fotoAdresi(ilanId) {
  try { const { data } = await sb.from('ilanlar').select('foto_url').eq('id', ilanId).maybeSingle(); return data?.foto_url || null; }
  catch (e) { return null; }
}
async function fotoSil(u) {
  try {
    const yol = decodeURIComponent(u.split('/fotolar/')[1] || '').split('?')[0];
    if (yol) await sb.storage.from('fotolar').remove([yol]);
  } catch (e) { /* haftalık temizlik yakalar */ }
}
function bildirSor(hakkinda, ilan_id) {
  const d = document.createElement('dialog');
  d.innerHTML = `<form method="dialog" id="bf"><h2 style="margin-top:0">Sorun bildir</h2>
    <p class="not">Bildirimin doğrudan bize gelir; inceleriz. Gerçekten bir sorun varsa hesabı askıya alırız. Lütfen yalnızca gerçek sorunları bildir.</p>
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
   ${kurKarti(true)}
   <div class="kart"><h2 style="margin-top:0">Bildirimler</h2>
    ${!bildirimVar() ? `<p class="not" style="margin:0">${/iPhone|iPad/.test(navigator.userAgent) ? 'iPhone’da bildirim almak için uygulamayı Safari’den ana ekrana ekleyip oradan açmalısın.' : 'Bu tarayıcı bildirim desteklemiyor.'}</p>`
      : Notification.permission === 'granted' ? `<p class="not" style="margin:0 0 10px">Açık. Buluşmadan yarım saat önce hatırlatırız; komşunun kısa mesajları da gelir.</p><button class="btn cizgi kucuk" id="bildirimKapat">Bu telefonda kapat</button>`
      : Notification.permission === 'denied' ? `<p class="not" style="margin:0">Bildirim izni kapalı. Açmak için telefonunun ayarlarından bu uygulamaya izin ver.</p>`
      : `<p class="not" style="margin:0 0 10px">Buluşmadan yarım saat önce hatırlatma ve komşunun kısa mesajları telefonuna gelsin.</p><button class="btn kucuk" data-bildirim-ac>Bildirimleri aç</button>`}</div>
   <div class="kart"><h2 style="margin-top:0">Kurallarımız</h2><ul class="kurallar">
    <li>Satış yok, reklam yok, kurye yok. Her şey ücretsiz.</li>
    <li>Teslim saatini paylaşan seçer. Teslim apartman girişinde ya da site güvenliğinde olur, daire kapısında asla.</li>
    <li>Alan kişi gider. Adres yalnızca ayırana görünür.</li>
    <li>Saatinden iki saat sonra hâlâ bekleyen buluşma kendiliğinden kapanır; teslim edilmiş sayılmaz.</li>
    <li>Ev yemeğinde malzeme ve alerjenler yazılır. Eşya iyi durumda olur. Kalan, bayat ürün paylaşılmaz.</li>
    <li>Bildirimler bize gelir; inceleriz. Gerçek bir sorunda hesap askıya alınır, itiraz hakkı vardır.</li></ul></div>
   <div class="kart"><p>Soru, öneri: <a href="mailto:komsudapisen@komsudapisenbizedusen.com">komsudapisen@komsudapisenbizedusen.com</a></p>
    <p class="not"><a href="../gizlilik.html" target="_blank" rel="noopener">Aydınlatma metni</a> · <a href="../kurallar.html" target="_blank" rel="noopener">Kurallar</a></p>
    <button class="btn tam cizgi" id="cik">Çıkış yap</button>
    <button class="btn tam cizgi" id="sil" style="margin-top:10px">Hesabımı sil</button></div>`;
  secimBagla($('#nokta'), nokta, v => nokta = v);
  bildirimBagla(); kurBagla();
  if ($('#bildirimKapat')) $('#bildirimKapat').onclick = () => bekle($('#bildirimKapat'), async () => { await bildirimKapat(); mesaj('Bu telefonda bildirimler kapandı'); benEkrani(); });
  $('#cik').onclick = async () => { await bildirimKapat(); sb.auth.signOut(); };
  $('#sil').onclick = async () => {
    if (!confirm('Hesabın, adresin, paylaşımların ve ayırmaların kalıcı olarak silinecek. Emin misin?')) return;
    await bekle($('#sil'), async () => {
      const uid = S.oturum.user.id;
      try {
        const { data: d } = await sb.storage.from('fotolar').list(uid, { limit: 1000 });
        if (d && d.length) await sb.storage.from('fotolar').remove(d.map(x => `${uid}/${x.name}`));
      } catch (e) { /* fotoğraf yoksa sorun değil */ }
      const { error } = await sb.rpc('hesabimi_sil');
      if (error) return mesaj(hataMetni(error), true);
      await sb.auth.signOut();
      mesaj('Hesabın ve bütün bilgilerin silindi. Görüşmek üzere.');
    });
  };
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
