// Tallentaa sovelluksen puhelimeen, jotta se toimii myös ilman nettiä.
// tee.py täyttää versiot ja tiedostolistat. Poistaa vain omat varastonsa: samassa osoitteessa on muitakin sovelluksia.
const APP = 'tehtavaseina-app-658112f91b', KUVAT = 'tehtavaseina-kuvat-c8b43ca532';
const RUNKO = ["./", "manifest.webmanifest", "kuvake-180.png", "kuvake-192.png", "kuvake-512.png", "kuvake-reuna.png", "kuvat/narut-vp.webp", "kuvat/nasta-obs.webp", "kuvat/nasta-prio.webp", "kuvat/nasta-someday.webp", "kuvat/nasta-vip.webp", "kuvat/salkku-nappi.webp", "kuvat/salkku.webp", "kuvat/taulu.webp"];
const SEINAT = ["seinat/rappaus.jpg", "seinat/rappaus-s.jpg", "seinat/kalkki.jpg", "seinat/kalkki-s.jpg", "seinat/paneeli.jpg", "seinat/paneeli-s.jpg", "seinat/rima.jpg", "seinat/rima-s.jpg", "seinat/kalanruoto.jpg", "seinat/kalanruoto-s.jpg", "seinat/kaisla.jpg", "seinat/kaisla-s.jpg", "seinat/oksat-s.jpg", "seinat/oksat-p.jpg", "seinat/oksat-ps.jpg", "seinat/metsa-s.jpg", "seinat/metsa-p.jpg", "seinat/metsa-ps.jpg", "seinat/lumpeet-s.jpg", "seinat/lumpeet-p.jpg", "seinat/lumpeet-ps.jpg", "seinat/niitty-s.jpg", "seinat/niitty-p.jpg", "seinat/niitty-ps.jpg", "seinat/jarvi-s.jpg", "seinat/jarvi-p.jpg", "seinat/jarvi-ps.jpg", "seinat/medaljonki-s.jpg", "seinat/medaljonki-p.jpg", "seinat/medaljonki-ps.jpg"];
const FONTIT = 'https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700;800&family=Patrick+Hand&display=swap';

async function fontit(cache) {
  if (await cache.match(FONTIT)) return;
  const css = await fetch(FONTIT); if (!css.ok) return;
  const urls = [...(await css.clone().text()).matchAll(/\/\* latin(?:-ext)? \*\/[^}]*?url\((https:[^)]+)\)/g)].map(m => m[1]);
  await cache.addAll([...new Set(urls)]);
  await cache.put(FONTIT, css);
}
const lisaa = async (cache, f) => { if (!(await cache.match(f))) await cache.add(f); };

self.addEventListener('install', e => e.waitUntil((async () => {
  const app = await caches.open(APP), kuvat = await caches.open(KUVAT);
  await app.addAll(RUNKO.map(f => new Request(f, { cache: 'reload' })));
  await Promise.allSettled([fontit(kuvat), ...SEINAT.map(f => lisaa(kuvat, f))]);   // puuttuva kuva haetaan myöhemmin tarvittaessa
  await self.skipWaiting();
})()));

self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('tehtavaseina-') && k !== APP && k !== KUVAT) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), oma = u.origin === location.origin;
  if (e.request.method !== 'GET' || !(oma || u.origin === 'https://fonts.googleapis.com' || u.origin === 'https://fonts.gstatic.com')) return;
  e.respondWith((async () => {
    const app = await caches.open(APP), kuvat = await caches.open(KUVAT);
    const hit = e.request.mode === 'navigate' ? await app.match('./') : await app.match(e.request) || await kuvat.match(e.request, { ignoreVary: true });
    if (hit) return hit;
    const r = await fetch(e.request);
    if (oma && r.ok && u.pathname.includes('/seinat/')) e.waitUntil(kuvat.put(e.request, r.clone()));
    return r;
  })());
});
