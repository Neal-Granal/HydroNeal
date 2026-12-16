/* ==========================================================================
   HYDRONEAL — SERVICE WORKER PWA HORS-LIGNE (v11)
   Cache l'interface et les visuels pour une ouverture instantanée au chalet
   ou en cave, même sans réseau.
   ========================================================================== */
const CACHE_NAME = "hydroneal-grimoire-v13";
const CORE_ASSETS = [
    "./",
    "./index.html",
    "./style.css",
    "./data.js",
    "./script.js",
    "./manifest.json",
    "./images/seals/favicon-loup.png",
    "./images/seals/icone-loup.webp",
    "./images/seals/icone-alchimie.webp",
    "./images/seals/icone-grimoire.webp",
    "./images/seals/icone-taverne.webp",
    "./images/grimoire/couverturegrimoire.webp",
    "./images/grimoire/couverturearriere.webp",
    "./images/decor/alchemist-desk.webp"
];

self.addEventListener("install", event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => cache.addAll(CORE_ASSETS))
            .then(() => self.skipWaiting())
            .catch(() => {})
    );
});

self.addEventListener("activate", event => {
    event.waitUntil(
        caches.keys()
            .then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))))
            .then(() => self.clients.claim())
    );
});

self.addEventListener("fetch", event => {
    const req = event.request;
    if (req.method !== "GET") return;
    const url = new URL(req.url);

    // Ignorer les appels API externes dynamiques (backend IA, SoundCloud)
    if (url.origin !== self.location.origin) return;

    // Navigation HTML : réseau d'abord, secours cache hors-ligne
    if (req.mode === "navigate" || req.destination === "document") {
        event.respondWith(
            fetch(req)
                .then(res => {
                    const copy = res.clone();
                    caches.open(CACHE_NAME).then(c => c.put(req, copy)).catch(() => {});
                    return res;
                })
                .catch(() => caches.match(req).then(r => r || caches.match("./index.html")))
        );
        return;
    }

    // Assets statiques (images, CSS, JS) : Stale-While-Revalidate
    event.respondWith(
        caches.match(req).then(cached => {
            const netFetch = fetch(req).then(res => {
                if (res && res.status === 200) {
                    const copy = res.clone();
                    caches.open(CACHE_NAME).then(c => c.put(req, copy)).catch(() => {});
                }
                return res;
            }).catch(() => cached);
            return cached || netFetch;
        })
    );
});
