/**
 * content.js — núcleo do Auto Like para YouTube.
 *
 * Suporta páginas de vídeo (/watch) e Shorts (/shorts/).
 * Depende de `globalThis.AL` (src/config.js), carregado antes deste script.
 */
(function () {
  "use strict";

  const AL = globalThis.AL;
  if (!AL) {
    console.warn("[AutoLike] config.js não carregou; abortando.");
    return;
  }

  const LOG = (...a) => console.debug("[AutoLike]", ...a);

  let session = null;
  let settings = { ...AL.DEFAULTS };
  let tickTimer = null;

  // ---------------------------------------------------------------------------
  // Tipo de página e escopo de busca
  // ---------------------------------------------------------------------------

  const qs = (sel, root = document) => root.querySelector(sel);

  function isWatchPage() {
    return location.pathname.startsWith("/watch");
  }
  function isShortsPage() {
    return location.pathname.startsWith("/shorts/");
  }

  /** Short atualmente em foco (a lista tem vários no DOM). */
  function activeReel() {
    return (
      qs("ytd-reel-video-renderer[is-active]") ||
      qs("ytd-reel-video-renderer")
    );
  }

  /** Raiz de busca: o short ativo (em /shorts/) ou o documento (em /watch). */
  function scopeRoot() {
    if (isShortsPage()) return activeReel() || document;
    return document;
  }

  /** ID do conteúdo atual (vídeo ou short) a partir da URL. */
  function currentContentId() {
    const u = new URL(location.href);
    if (u.pathname.startsWith("/watch")) return u.searchParams.get("v");
    if (u.pathname.startsWith("/shorts/")) return u.pathname.split("/")[2] || null;
    return null;
  }

  function getVideoEl() {
    const root = scopeRoot();
    return (
      root.querySelector(".html5-main-video") ||
      root.querySelector("video") ||
      qs("video")
    );
  }

  /** Transmissão ao vivo (nunca em Shorts). */
  function isLive() {
    if (isShortsPage()) return false;
    const badge = qs(".ytp-live-badge");
    return !!(badge && badge.offsetParent !== null);
  }

  /** Nome/identificador do canal do conteúdo atual. */
  function getChannelName() {
    const root = scopeRoot();
    if (isShortsPage()) {
      const el =
        root.querySelector(".ytReelChannelBarViewModelChannelName a") ||
        root.querySelector('a[href^="/@"]') ||
        root.querySelector("ytd-channel-name a");
      return el ? el.textContent.trim() : "";
    }
    const el =
      qs("ytd-watch-metadata ytd-channel-name #text a") ||
      qs("ytd-watch-metadata ytd-channel-name a") ||
      qs("#owner ytd-channel-name a") ||
      qs("ytd-channel-name a");
    return el ? el.textContent.trim() : "";
  }

  /** Info do canal atual: { id, name }. id = @handle ou channel/UC... (estável). */
  function getChannelInfo() {
    const root = scopeRoot();
    let el;
    if (isShortsPage()) {
      el =
        root.querySelector(".ytReelChannelBarViewModelChannelName a") ||
        root.querySelector('a[href^="/@"]') ||
        root.querySelector('a[href^="/channel/"]') ||
        root.querySelector("ytd-channel-name a");
    } else {
      el =
        qs("ytd-watch-metadata ytd-channel-name a") ||
        qs("#owner ytd-channel-name a") ||
        qs("ytd-video-owner-renderer a") ||
        qs("ytd-channel-name a");
    }
    const name = el ? el.textContent.trim() : "";
    let id = "";
    const href = el ? (el.getAttribute("href") || "") : "";
    const m = href.match(/\/(@[^/?#]+|channel\/[^/?#]+)/);
    if (m) id = m[1];
    return { id: id || name, name: name || id };
  }

  /**
   * Inscrição no canal do conteúdo atual.
   * true = inscrito, false = não inscrito, null = indeterminado.
   */
  function isSubscribed() {
    const root = scopeRoot();
    const renderer =
      root.querySelector("ytd-subscribe-button-renderer") ||
      qs("ytd-watch-metadata #subscribe-button ytd-subscribe-button-renderer") ||
      qs("#subscribe-button ytd-subscribe-button-renderer") ||
      qs("ytd-subscribe-button-renderer");
    if (!renderer) return null;

    if (renderer.hasAttribute("subscribed")) return true;

    const btn = renderer.querySelector(
      "button, tp-yt-paper-button, yt-button-shape button"
    );
    const label = (
      btn?.getAttribute("aria-label") ||
      btn?.textContent ||
      ""
    ).toLowerCase();
    if (!label) return null;

    // "subscribed"/"inscrito" antes de "subscribe"/"inscrever" (evita falso negativo).
    const subscribed = ["inscrito", "subscribed", "suscrito", "abonné", "abonniert"];
    const subscribe = ["inscrever", "subscribe", "suscribirse", "s'abonner", "abonnieren"];
    if (subscribed.some((w) => label.includes(w))) return true;
    if (subscribe.some((w) => label.includes(w))) return false;
    return null;
  }

  /** Botão de like do conteúdo atual (mesmo componente em /watch e /shorts/). */
  function getLikeButton() {
    const root = scopeRoot();
    const candidates = [
      "like-button-view-model button",
      "segmented-like-dislike-button-view-model like-button-view-model button",
      "#like-button button",
      "#segmented-like-button button",
      "ytd-toggle-button-renderer button[aria-pressed]",
    ];
    for (const sel of candidates) {
      const btn = root.querySelector(sel);
      if (btn) return btn;
    }
    const byLabel = Array.from(root.querySelectorAll("button[aria-label]")).find((b) => {
      const l = b.getAttribute("aria-label").toLowerCase();
      return /gostei|like this|me gusta|j'aime/.test(l) && !/não|dislike|remove/.test(l);
    });
    return byLabel || null;
  }

  function isAlreadyLiked(btn) {
    return !!btn && btn.getAttribute("aria-pressed") === "true";
  }

  // ---------------------------------------------------------------------------
  // Ações
  // ---------------------------------------------------------------------------

  function toast(message) {
    if (!settings.showToast) return;
    let el = qs("#al-toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "al-toast";
      el.style.cssText = [
        "position:fixed", "z-index:99999", "left:50%", "bottom:96px",
        "transform:translateX(-50%)", "background:linear-gradient(135deg,#6d28d9,#4f46e5)",
        "color:#fff", "padding:10px 16px", "border-radius:12px",
        "font:600 13px/1.2 Roboto,Arial,sans-serif", "box-shadow:0 8px 24px rgba(79,70,229,.45)",
        "opacity:0", "transition:opacity .25s, transform .25s", "pointer-events:none",
      ].join(";");
      document.body.appendChild(el);
    }
    el.textContent = message;
    requestAnimationFrame(() => {
      el.style.opacity = "1";
      el.style.transform = "translateX(-50%) translateY(-6px)";
    });
    clearTimeout(el._t);
    el._t = setTimeout(() => {
      el.style.opacity = "0";
      el.style.transform = "translateX(-50%)";
    }, 2200);
  }

  function waitFor(fn, timeout = 3000, interval = 100) {
    return new Promise((resolve) => {
      const start = Date.now();
      const id = setInterval(() => {
        let v = null;
        try { v = fn(); } catch (_) {}
        if (v) { clearInterval(id); resolve(v); }
        else if (Date.now() - start > timeout) { clearInterval(id); resolve(null); }
      }, interval);
    });
  }

  /** Salva o vídeo numa playlist (best-effort; não bloqueia o like). */
  async function saveToPlaylist(playlistName) {
    try {
      const root = scopeRoot();
      const saveBtn = Array.from(root.querySelectorAll("button[aria-label]")).find((b) => {
        const l = b.getAttribute("aria-label").toLowerCase();
        return /salvar|save|guardar|enregistrer/.test(l) && !/salvo|saved/.test(l);
      });
      if (!saveBtn) return false;
      saveBtn.click();

      const dialog = await waitFor(
        () => qs("tp-yt-paper-dialog ytd-add-to-playlist-renderer") || qs("ytd-add-to-playlist-renderer"),
        2000
      );
      if (!dialog) return false;

      const target = AL.normalizeName(playlistName);
      const rows = dialog.querySelectorAll("ytd-playlist-add-to-option-renderer");
      let matched = null;
      for (const row of rows) {
        const label = row.querySelector("#label, yt-formatted-string")?.textContent || "";
        if (AL.normalizeName(label) === target) { matched = row; break; }
      }
      const checkbox = matched?.querySelector("tp-yt-paper-checkbox");
      if (checkbox && checkbox.getAttribute("aria-checked") !== "true") checkbox.click();

      const closeBtn =
        qs("ytd-add-to-playlist-renderer #close-button button") ||
        qs("tp-yt-paper-dialog #close-button button");
      closeBtn?.click();
      return !!matched;
    } catch (e) {
      LOG("Falha ao salvar em playlist:", e);
      return false;
    }
  }

  /**
   * Executa o like. NUNCA remove um like já existente: se o conteúdo já está
   * curtido, apenas ignora (clicar de novo desfaria o like).
   */
  async function performLike(reasonMeta) {
    const btn = getLikeButton();
    if (!btn) return { ok: false, reason: "botão de like não encontrado" };
    if (isAlreadyLiked(btn)) return { ok: false, reason: "já estava curtido" };

    btn.click();

    let savedPlaylist = false;
    if (settings.saveToPlaylist && settings.playlistName && !isShortsPage()) {
      savedPlaylist = await saveToPlaylist(settings.playlistName);
    }

    const I = globalThis.I18N;
    const tkey = savedPlaylist ? "toast_like_playlist" : "toast_like";
    toast(I ? I.t(tkey, settings.language) : (savedPlaylist ? "👍 Like + salvo na playlist" : "👍 Like automático"));

    if (settings.saveHistory) {
      await AL.addHistory(
        {
          videoId: session?.contentId || currentContentId(),
          title: document.title.replace(/ - YouTube$/, ""),
          channel: reasonMeta.channel,
          url: location.href,
          kind: isShortsPage() ? "short" : "video",
          trigger: isShortsPage() ? "shorts%" : settings.trigger,
          savedPlaylist,
        },
        settings.historyLimit
      );
    }
    return { ok: true, savedPlaylist };
  }

  // ---------------------------------------------------------------------------
  // Decisão: este conteúdo deve ser curtido?
  // ---------------------------------------------------------------------------

  function shouldConsiderVideo() {
    if (!settings.enabled) return { ok: false, reason: "extensão desativada" };

    const watch = isWatchPage();
    const shorts = isShortsPage();
    if (!watch && !shorts) return { ok: false, reason: "página sem vídeo" };
    if (shorts && settings.skipShorts) return { ok: false, reason: "Shorts ignorado" };
    if (settings.skipLive && isLive()) return { ok: false, reason: "ao vivo ignorado" };

    const info = getChannelInfo();
    const channel = info.name;

    // Modo "somente canais inscritos".
    if (settings.mode === AL.MODES.SUBSCRIBED) {
      const sub = isSubscribed();
      if (sub !== true) {
        return { ok: false, reason: "não inscrito/indeterminado", channel };
      }
    }

    // Lista de canais bloqueados (nunca curtir).
    if (AL.isChannelBlocked(info, settings)) {
      return { ok: false, reason: "canal na lista de ignorados", channel };
    }

    return { ok: true, channel };
  }

  // ---------------------------------------------------------------------------
  // Acompanhamento do tempo assistido
  // ---------------------------------------------------------------------------

  function computeThreshold(video) {
    // Shorts têm gatilho próprio: um ponto ALEATÓRIO dentro da faixa de %
    // da duração, medido pelo tempo de reprodução acumulado.
    if (isShortsPage()) {
      const dur = video.duration || 0;
      if (!dur) return null; // aguarda a duração carregar
      const v = settings.shortsPct;
      const spread = v * 0.2;               // faixa de ±20% do valor escolhido
      const lo = Math.max(10, v - spread);  // nunca abaixo de 10%
      const hi = Math.min(99, v + spread);  // nunca acima de 99%
      const pick = lo < hi ? lo + Math.random() * (hi - lo) : v;
      return (pick / 100) * dur;
    }

    // Vídeos normais: segundos ou percentual, conforme o gatilho escolhido.
    let base;
    if (settings.trigger === AL.TRIGGERS.PERCENT) {
      const dur = video.duration || 0;
      if (!dur) return null; // aguarda a duração
      base = (settings.percent / 100) * dur;
    } else {
      base = settings.delaySeconds;
    }
    if (settings.humanize && Number.isFinite(base)) {
      const j = settings.humanizeJitter || 0;
      base = Math.max(1, base * (1 + (Math.random() * 2 - 1) * j));
    }
    return base;
  }

  function stopTick() {
    if (tickTimer) { clearInterval(tickTimer); tickTimer = null; }
  }

  function startTracking() {
    stopTick();
    const video = getVideoEl();
    if (!video) return;

    const decision = shouldConsiderVideo();
    if (!decision.ok) { LOG("Ignorando:", decision.reason); return; }

    session = {
      contentId: currentContentId(),
      channel: decision.channel,
      watchedSeconds: 0,
      threshold: null,
      liked: false,
    };
    LOG("Acompanhando", isShortsPage() ? "short" : "vídeo", session.contentId, "canal:", session.channel);

    tickTimer = setInterval(() => tick(video), 1000);
  }

  async function tick(fallbackVideo) {
    if (!session || session.liked) return;
    if (!contextAlive()) { teardown(); return; }

    // Em Shorts o elemento ativo muda ao rolar; sempre pega o vídeo atual.
    const video = getVideoEl() || fallbackVideo;
    if (!video) return;

    // Conta o tempo enquanto o vídeo está de fato tocando (sem depender de
    // visibilidade da aba — funciona também em segundo plano).
    const playing = !video.paused && !video.ended && video.readyState >= 2;
    // Com requireFocus, só conta se o usuário estiver realmente na tela:
    // aba visível E janela focada. Impede farms de likes em abas ocultas.
    const focused = document.visibilityState === "visible" && document.hasFocus();
    if (playing && (!settings.requireFocus || focused)) session.watchedSeconds += 1;

    if (session.threshold == null) {
      const th = computeThreshold(video);
      if (th != null) session.threshold = th;
    }
    if (session.threshold == null) return;

    // Shorts e vídeos "por segundos" usam tempo assistido acumulado;
    // vídeos normais "por percentual" usam a posição atual no vídeo.
    const usePosition = !isShortsPage() && settings.trigger === AL.TRIGGERS.PERCENT;
    const progress = usePosition ? video.currentTime : session.watchedSeconds;

    if (progress >= session.threshold) {
      session.liked = true;
      stopTick();

      // Reconfirma a decisão (o DOM pode ter estabilizado após a navegação SPA).
      const recheck = shouldConsiderVideo();
      if (!recheck.ok) { LOG("Cancelado na reconfirmação:", recheck.reason); return; }

      const res = await performLike({ channel: recheck.channel || session.channel });
      LOG("Resultado do like:", res);
    }
  }

  // ---------------------------------------------------------------------------
  // Ciclo de vida / navegação SPA
  // ---------------------------------------------------------------------------

  /** O contexto da extensão ainda é válido? (falso após recarregar a extensão) */
  function contextAlive() {
    try { return !!(AL.api && AL.api.runtime && AL.api.runtime.id); }
    catch (_) { return false; }
  }

  /** Encerra todos os timers quando o contexto morre. */
  function teardown() {
    stopTick();
    if (urlTimer) { clearInterval(urlTimer); urlTimer = null; }
  }

  async function reload(reason) {
    if (!contextAlive()) { teardown(); return; }
    let next;
    try {
      next = await AL.getSettings();
    } catch (_) {
      // "Extension context invalidated" (extensão recarregada): limpa e sai.
      teardown();
      return;
    }
    settings = next;
    LOG("Reiniciando por", reason, "| modo:", settings.mode, "| enabled:", settings.enabled);
    stopTick();
    session = null;
    setTimeout(startTracking, 800);
  }

  window.addEventListener("yt-navigate-finish", () => reload("yt-navigate-finish"));

  let lastUrl = location.href;
  let urlTimer = setInterval(() => {
    if (!contextAlive()) { teardown(); return; }
    if (location.href !== lastUrl) {
      lastUrl = location.href;
      reload("url-change");
    }
  }, 1000);

  AL.api.storage.onChanged.addListener((changes, area) => {
    if ((area === "sync" || area === "local") && changes[AL.STORAGE_KEY]) {
      settings = { ...AL.DEFAULTS, ...changes[AL.STORAGE_KEY].newValue };
      LOG("Configurações atualizadas ao vivo.");
      if (!settings.enabled) {
        stopTick();
      } else if (!tickTimer && (isWatchPage() || isShortsPage())) {
        startTracking();
      }
    }
  });

  // Responde ao popup com o canal do conteúdo atual (para adicionar à lista).
  AL.api.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg && msg.type === "getCurrentChannel") {
      const onPage = isWatchPage() || isShortsPage();
      const info = onPage ? getChannelInfo() : { id: "", name: "" };
      sendResponse({
        ok: onPage && !!(info.id || info.name),
        channel: info,
        kind: isShortsPage() ? "short" : (isWatchPage() ? "video" : "other"),
      });
    }
    return true;
  });

  reload("load");
})();
