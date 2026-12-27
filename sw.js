
const CACHE = "entregas-ultragaz-v1.4";

const FILES = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icon.svg"
];

// Instalação
self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE).then(cache => cache.addAll(FILES))
  );

  self.skipWaiting();
});

// Ativação e limpeza de versões antigas
self.addEventListener("activate", event => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();

      await Promise.all(
        keys
          .filter(key =>
            key.startsWith("entregas-ultragaz-") &&
            key !== CACHE
          )
          .map(key => caches.delete(key))
      );

      await self.clients.claim();
    })()
  );
});

// NETWORK FIRST
self.addEventListener("fetch", event => {
  const request = event.request;

  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Não intercepta solicitações de outros domínios
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    (async () => {
      try {
        // Primeiro tenta acessar a rede
        const response = await fetch(request);

        // Atualiza o cache se a resposta for válida
        if (response.ok) {
          const cache = await caches.open(CACHE);

          await cache.put(request, response.clone());
        }

        return response;

      } catch (error) {
        // Sem conexão: procura a versão armazenada
        const cached = await caches.match(request);

        if (cached) {
          return cached;
        }

        // Fallback para a página inicial em navegações
        if (request.mode === "navigate") {
          const offlinePage = await caches.match("./index.html");

          if (offlinePage) {
            return offlinePage;
          }
        }

        return new Response(
          "Sem conexão com a internet e sem versão disponível no cache.",
          {
            status: 503,
            statusText: "Service Unavailable",
            headers: {
              "Content-Type": "text/plain; charset=utf-8"
            }
          }
        );
      }
    })()
  );
});
