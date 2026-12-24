/* Clerkit service worker — অফলাইনে চলার জন্য ফাইল জমা রাখে।
   নতুন সংস্করণ দিলে নিচের VERSION বদলান (যেমন v2); তখন অ্যাপে "নতুন সংস্করণ" বার আসবে। */
const VERSION = 'v2';
const CACHE = 'clerkit-' + VERSION;
const FILES = [
  './',
  'index.html',
  'manifest.webmanifest',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-192.png',
  'icons/icon-maskable-512.png',
  'icons/apple-touch-icon.png',
  'icons/favicon-32.png',
  'icons/splash-bg.jpg'
];

// ইনস্টল: ফাইল জমা (কোনো ফাইল না থাকলেও ইনস্টল আটকাবে না)।
// skipWaiting এখানে নেই: ব্যবহারকারী "আপডেট" চাপলে নিচের message থেকে চালু হয়।
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c =>
    Promise.all(FILES.map(f => c.add(f).catch(() => {})))
  ));
});

// চালু হলে পুরোনো সংস্করণের জমা মুছে ফেলা
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k.startsWith('clerkit-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// অ্যাপের "আপডেট" বাটন এই বার্তা পাঠায়
self.addEventListener('message', e => {
  if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  // পেজ খোলা: আগে নেটওয়ার্ক, না পেলে (অফলাইন) জমা থেকে
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(r => {
        const copy = r.clone();
        caches.open(CACHE).then(c => c.put('index.html', copy));
        return r;
      }).catch(() => caches.match('index.html').then(r => r || caches.match('./')))
    );
    return;
  }

  // বাকি ফাইল: আগে জমা থেকে, না থাকলে নেটওয়ার্ক থেকে এনে জমা
  e.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(r => {
      if (r && r.status === 200) {
        const copy = r.clone();
        caches.open(CACHE).then(c => c.put(req, copy));
      }
      return r;
    }))
  );
});
