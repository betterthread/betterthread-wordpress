(function () {
  "use strict";

  function ready(fn) {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", fn);
    } else {
      fn();
    }
  }

  ready(function () {
    var cfg = window.betterthreadMount;
    if (!cfg || !window.BetterThreadWidget || typeof window.BetterThreadWidget.mount !== "function") {
      return;
    }
    if (!document.querySelector(cfg.form) || !document.querySelector(cfg.textarea)) {
      return;
    }

    var originalFetch = window.fetch.bind(window);
    window.BetterThreadWidget.mount({
      form: cfg.form,
      textarea: cfg.textarea,
      scoreUrl: cfg.scoreUrl,
      contextId: cfg.contextId,
      fetch: function (url, options) {
        options = options || {};
        var headers = new Headers(options.headers || {});
        headers.set("X-WP-Nonce", cfg.nonce);
        options.headers = headers;
        options.credentials = "same-origin";
        return originalFetch(url, options);
      },
    });
  });
})();
