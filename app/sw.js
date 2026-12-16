// Komşu · basit çevrimdışı kabuk. Veriler (Supabase) her zaman ağdan gelir.
const SURUM = 'komsu-v40';
const KABUK = ['./', 'index.html', 'app.css', 'yemekler.js', 'app.js', 'vendor/supabase.js', 'manifest.json', 'ikon-192.png', '../logo/ev-sol-krem.png', '../doku/kirec.jpg', '../doku/ceviz.jpg', '../doku/sivakoyu.jpg', '../logo/ev-sag-krem.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(SURUM).then(c => c.addAll(KABUK)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== SURUM).map(x => caches.delete(x)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  // Önce ağ, olmazsa önbellek: güncellemeler hemen görünür
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const kopya = r.clone(); caches.open(SURUM).then(c => c.put(e.request, kopya)); }
    return r;
  }).catch(() => caches.match(e.request).then(r => r || caches.match('index.html'))));
});

// Telefona bildirim: hatırlatma ve hazır mesajlar
self.addEventListener('push', e => {
  let v = {}; try { v = e.data ? e.data.json() : {}; } catch (_) { v = { baslik: 'Komşu', metin: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(v.baslik || 'Komşu', { body: v.metin || '', icon: 'ikon-192.png', badge: 'ikon-192.png', data: { adres: v.adres || './#teslim' }, tag: v.etiket || undefined }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const hedef = new URL(e.notification.data?.adres || './#teslim', self.location.origin).href;
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => {
    const acik = l.find(c => c.url.includes('/app/'));
    return acik ? acik.navigate(hedef).then(c => (c || acik).focus()) : clients.openWindow(hedef);
  }));
});
