// Service worker بسيط: بس عشان المتصفح يعتبر الموقع تطبيق قابل للتثبيت. مفيش تخزين مؤقت، فالتحديثات بتظهر فورًا.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => {});
