self.addEventListener('install', function(e) { self.skipWaiting(); });
self.addEventListener('activate', function(e) { self.clients.claim(); });
self.addEventListener('push', function(e) {
  const data = e.data.json();
  self.registration.showNotification(data.title, { body: data.body, icon: "assets/logo.png" });
});