// Hra se přestěhovala na www.unitycraft.cz/slapak. Tenhle soubor jen zruší její starou uloženou kopii.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => { await caches.delete('slapak'); await self.registration.unregister(); })()));
