// Both web shells share the same non-renewing session. A different tab may
// replace its cookie, so a check must include the version this page received.
(() => {
  let watch;
  function stop() {
    clearTimeout(watch?.timer);
    watch?.controller?.abort();
    watch = null;
    document.body.hidden = false;
  }
  function schedule(state) {
    state.timer = setTimeout(() => check(state), 20000);
  }
  async function check(state) {
    if (watch !== state || state.controller || document.hidden) return;
    const controller = new AbortController();
    state.controller = controller;
    const timeout = setTimeout(() => controller.abort(), 12000);
    let valid = false;
    try {
      const result = await fetch("/api/watch", {
        cache: "no-store",
        credentials: "same-origin",
        redirect: "error",
        headers: {
          "X-ContextDesk": "web",
          "X-Workspace-Session": state.version,
        },
        signal: controller.signal,
      });
      valid = result.status === 204;
    } catch {
      // Require a fresh authenticated read before redisplaying private content.
    } finally {
      clearTimeout(timeout);
    }
    if (state !== watch || state.controller !== controller) return;
    state.controller = null;
    if (!valid) {
      stop();
      window.dispatchEvent(new Event("cd-revoke"));
    } else {
      document.body.hidden = document.hidden;
      schedule(state);
    }
  }
  window.addEventListener("cd-session", ({ detail }) => {
    stop();
    if (!detail) return;
    watch = { version: detail };
    document.body.hidden = document.hidden;
    schedule(watch);
  });
  window.addEventListener("pagehide", stop);
  document.addEventListener("visibilitychange", () => {
    if (!watch) return;
    clearTimeout(watch.timer);
    // Cover the previous contents while the tab is suspended or reconnecting.
    document.body.hidden = true;
    if (document.hidden) {
      watch.controller?.abort();
      watch.controller = null;
    } else {
      void check(watch);
    }
  });
})();
