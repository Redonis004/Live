// A minimal service worker for testing registration.
self.addEventListener('install', event => {
  console.log('Service Worker: Installing...');
  // Skip waiting to activate the new service worker immediately.
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  console.log('Service Worker: Activating...');
  // Take control of all clients immediately.
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', event => {
  // Just pass through all network requests without caching.
  event.respondWith(fetch(event.request));
});

self.addEventListener('push', event => {
  const data = event.data ? event.data.json() : { title: 'New Pulse', body: 'You have a new signal!' };

  const options = {
    body: data.body,
    icon: '/icon-192x192.png',
    badge: '/icon-96x96.png', // A smaller icon for the notification bar
    data: { url: data.url || '/' },
    actions: [
      { action: 'view', title: 'View Signal' },
      { action: 'close', title: 'Dismiss' }
    ]
  };

  event.waitUntil(
    self.registration.showNotification(data.title, options)
  );
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  // For 'close' action, do nothing further.
  if (event.action === 'close') {
    return;
  }
  // For 'view' action or clicking the notification body, open the app.
  event.waitUntil(
    clients.openWindow(event.notification.data.url || '/')
  );
});