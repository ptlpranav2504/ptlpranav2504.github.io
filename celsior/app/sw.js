// Keeps the app's own files on the phone, so it opens without internet. Holds no spending and no Google answers.
// The version is the build's: a new build is fetched in the background and used from the next time the app is opened.
const CACHE = 'celsior f6a25306b1a6', FILES = ["./", "assets/AssetManifest.bin", "assets/AssetManifest.bin.json", "assets/FontManifest.json", "assets/assets/fonts/BricolageGrotesque.ttf", "assets/assets/fonts/Inter.ttf", "assets/assets/fonts/MonaSans-400.ttf", "assets/assets/fonts/MonaSans-500.ttf", "assets/assets/fonts/MonaSans-600.ttf", "assets/assets/fonts/OFL-BricolageGrotesque.txt", "assets/assets/fonts/OFL-Inter.txt", "assets/assets/fonts/OFL-MonaSans.txt", "assets/assets/img/glow.png", "assets/assets/img/glow_foot.png", "assets/fonts/MaterialIcons-Regular.otf", "assets/fonts/fallback/Roboto-Regular.ttf", "assets/packages/cupertino_icons/assets/CupertinoIcons.ttf", "assets/packages/flutter_local_notifications_web/web/notifications_service_worker.js", "assets/packages/material_ui/shaders/ink_sparkle.frag", "assets/shaders/ink_sparkle.frag", "assets/shaders/stretch_effect.frag", "flutter_bootstrap.js", "google.js", "icons/180.png", "icons/192.png", "icons/512.png", "main.dart.js", "manifest.json", "scene.js", "../fonts/bricolage.woff2", "../../canvaskit/canvaskit.js", "../../canvaskit/canvaskit.wasm"];
addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))));
addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('celsior ') && k !== CACHE).map(k => caches.delete(k)))).then(() => clients.claim())));
addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const key = e.request.mode === 'navigate' ? new URL('./', location).href : u.origin + u.pathname;
  e.respondWith(caches.open(CACHE).then(c => c.match(key)).then(hit => hit || fetch(e.request)));
});
