/*
 * Carregado DENTRO do service worker (workbox importScripts — veja vite.config.ts).
 * Quando um deploy novo substitui o service worker antigo:
 *   1. assume o controle das abas abertas (clientsClaim);
 *   2. apaga o cache "scripts" das versões antigas (podia conter HTML guardado no lugar de .js);
 *   3. recarrega as abas que estavam na versão antiga — inclusive as que ficaram em branco.
 * Na primeira instalação (visitante novo) não recarrega nada.
 * ES5 de propósito (roda também em celulares antigos).
 */
(function () {
  var ehAtualizacao = false;

  self.addEventListener("install", function () {
    // Já havia um service worker ativo => esta é uma versão nova substituindo a antiga.
    ehAtualizacao = !!(self.registration && self.registration.active);
  });

  self.addEventListener("activate", function (event) {
    var limpeza = caches
      .keys()
      .then(function (nomes) {
        return Promise.all(
          nomes
            .filter(function (n) {
              return n === "scripts";
            })
            .map(function (n) {
              return caches["delete"](n);
            }),
        );
      })
      ["catch"](function () {});

    if (!ehAtualizacao) {
      event.waitUntil(limpeza);
      return;
    }

    event.waitUntil(
      limpeza
        .then(function () {
          return self.clients.claim();
        })
        .then(function () {
          return self.clients.matchAll({ type: "window", includeUncontrolled: true });
        })
        .then(function (abas) {
          abas.forEach(function (aba) {
            try {
              if (aba.url && "navigate" in aba) aba.navigate(aba.url);
            } catch (e) {
              /* navegador sem suporte: a próxima visita já abre a versão nova */
            }
          });
        })
        ["catch"](function () {}),
    );
  });
})();
