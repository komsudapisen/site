// Komşu · telefona bildirim (web push)
// { tur: 'hatirlat' }      → saati yaklaşan buluşmalar için iki tarafa hatırlatma (pg_cron, 5 dakikada bir)
// { tur: 'mesaj', id }     → hazır mesajı karşı tarafa iletir (mesajlar tablosundaki tetikleyici)
import webpush from 'npm:web-push@3.6.7';
import { createClient } from 'npm:@supabase/supabase-js@2';

const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
webpush.setVapidDetails('mailto:komsudapisen@komsudapisenbizedusen.com', Deno.env.get('VAPID_PUBLIC')!, Deno.env.get('VAPID_PRIVATE')!);
const MESAJ: Record<string, string> = { yoldayim: 'Yoldayım', gecikecegim: '10 dakika gecikeceğim', kapidayim: 'Kapıdayım', gelemiyorum: 'Bugün gelemiyorum',
  iniyorum: 'Aşağı iniyorum', hazirim: 'Hazır, bekliyorum', olmuyor: 'Bugün olmuyor, kusura bakma' };

async function gonder(kime: string, baslik: string, metin: string) {
  const { data } = await sb.from('push_abonelik').select('endpoint,p256dh,auth').eq('profil_id', kime);
  for (const a of data || []) {
    try {
      await webpush.sendNotification({ endpoint: a.endpoint, keys: { p256dh: a.p256dh, auth: a.auth } },
        JSON.stringify({ baslik, metin, adres: '/app/#teslim' }), { TTL: 3600 });
    } catch (e) {
      const kod = (e as { statusCode?: number }).statusCode;
      if (kod === 404 || kod === 410) await sb.from('push_abonelik').delete().eq('endpoint', a.endpoint);
    }
  }
}
const ad = async (id: string) => (await sb.from('profiller').select('ad,rol,dukkan_adi').eq('id', id).maybeSingle()).data;
const gorunen = (p: { ad: string; rol: string; dukkan_adi: string | null } | null) => p ? (p.rol === 'esnaf' && p.dukkan_adi ? p.dukkan_adi : p.ad) : 'Komşun';

Deno.serve(async req => {
  if (req.headers.get('x-komsu') !== Deno.env.get('CRON_GIZLI')) return new Response('yetkisiz', { status: 401 });
  const g = await req.json().catch(() => ({}));
  if (g.tur === 'hatirlat') {
    const { data } = await sb.from('ayirmalar').select('id,alan,ilan:ilanlar(baslik,teslim_gunu,teslim_saati,sahip)').eq('durum', 'bekliyor').eq('hatirlatildi', false);
    let n = 0;
    for (const a of data || []) {
      const i = a.ilan as unknown as { baslik: string; teslim_gunu: string; teslim_saati: string; sahip: string };
      if (!i) continue;
      const zaman = new Date(`${i.teslim_gunu}T${i.teslim_saati.slice(0, 5)}:00+03:00`).getTime(), kalan = zaman - Date.now();
      if (kalan > 35 * 60e3 || kalan < -15 * 60e3) continue;
      const saat = i.teslim_saati.slice(0, 5);
      await gonder(a.alan, 'Buluşma yaklaşıyor', `${saat} · ${i.baslik} · ${gorunen(await ad(i.sahip))} ile`);
      await gonder(i.sahip, 'Buluşma yaklaşıyor', `${saat} · ${i.baslik} · ${gorunen(await ad(a.alan))} geliyor`);
      await sb.from('ayirmalar').update({ hatirlatildi: true }).eq('id', a.id); n++;
    }
    return Response.json({ hatirlatilan: n });
  }
  if (g.tur === 'mesaj' && g.id) {
    const { data: m } = await sb.from('mesajlar').select('kod,gonderen,ayirma:ayirmalar(alan,ilan:ilanlar(baslik,sahip))').eq('id', g.id).maybeSingle();
    const a = m?.ayirma as unknown as { alan: string; ilan: { baslik: string; sahip: string } };
    if (!m || !a?.ilan) return Response.json({ gonderilen: 0 });
    const kime = m.gonderen === a.alan ? a.ilan.sahip : a.alan;
    await gonder(kime, `${gorunen(await ad(m.gonderen))}: ${MESAJ[m.kod] || 'mesaj'}`, a.ilan.baslik);
    return Response.json({ gonderilen: 1 });
  }
  return new Response('?', { status: 400 });
});
