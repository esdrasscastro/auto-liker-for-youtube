/**
 * config.js
 * Configuração compartilhada entre content script, background e popup.
 * Exposto em `globalThis.AL` (namespace único da extensão).
 */
(function (global) {
  "use strict";

  const api = global.browser || global.chrome;

  /** Modos de operação. Ligar/desligar é feito pelo interruptor global (enabled). */
  const MODES = Object.freeze({
    ALL: "all",               // curte em qualquer canal
    SUBSCRIBED: "subscribed", // curte só em canais que você segue
  });

  const TRIGGERS = Object.freeze({
    SECONDS: "seconds",
    PERCENT: "percent",
  });

  const DEFAULTS = Object.freeze({
    enabled: true,
    mode: MODES.ALL,

    // Gatilho para vídeos normais (/watch)
    trigger: TRIGGERS.SECONDS,
    delaySeconds: 15,
    percent: 50,
    humanize: true,
    humanizeJitter: 0.25,

    // Shorts: valor-alvo de % assistido. O like ocorre num ponto aleatório
    // dentro de ±20% desse valor (limitado entre 10% e 99%).
    shortsPct: 70,

    // Canais onde o auto-like NUNCA acontece. Cada item: { id, name }.
    // id = @handle ou channel/UC... (estável); name = nome de exibição.
    blockedChannels: [],

    // Filtros de conteúdo
    skipShorts: true,
    skipLive: true,

    // Só conta o tempo com o vídeo em foco (aba ativa + janela focada).
    // Ligado por padrão: evita uso como automação em abas de segundo plano.
    requireFocus: true,

    // Playlist
    saveToPlaylist: false,
    playlistName: "Assistir mais tarde",

    // Idioma: "auto" segue o navegador; ou "pt" | "en" | "es".
    language: "auto",

    // Comportamento
    showToast: true,

    // Histórico
    saveHistory: true,
    historyLimit: 200,
  });

  const STORAGE_KEY = "settings";
  const HISTORY_KEY = "history";

  async function getSettings() {
    const stored = await api.storage.sync.get(STORAGE_KEY);
    return { ...DEFAULTS, ...(stored[STORAGE_KEY] || {}) };
  }

  async function setSettings(patch) {
    const current = await getSettings();
    const next = { ...current, ...patch };
    await api.storage.sync.set({ [STORAGE_KEY]: next });
    return next;
  }

  async function getHistory() {
    const stored = await api.storage.local.get(HISTORY_KEY);
    return stored[HISTORY_KEY] || [];
  }

  async function addHistory(entry, limit = DEFAULTS.historyLimit) {
    const list = await getHistory();
    list.unshift({ ...entry, at: Date.now() });
    if (list.length > limit) list.length = limit;
    await api.storage.local.set({ [HISTORY_KEY]: list });
    return list;
  }

  async function clearHistory() {
    await api.storage.local.set({ [HISTORY_KEY]: [] });
  }

  function normalizeName(name) {
    return (name || "")
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .trim()
      .toLowerCase();
  }

  /** O canal (info {id,name}) está na lista de bloqueio? */
  function isChannelBlocked(info, settings) {
    const list = settings.blockedChannels || [];
    if (!list.length || !info) return false;
    const id = normalizeName(info.id);
    const name = normalizeName(info.name);
    return list.some((c) => {
      const cid = normalizeName(c.id);
      const cname = normalizeName(c.name);
      return (!!id && id === cid) || (!!name && name === cname);
    });
  }

  global.AL = {
    api, MODES, TRIGGERS, DEFAULTS, STORAGE_KEY, HISTORY_KEY,
    getSettings, setSettings, getHistory, addHistory, clearHistory,
    normalizeName, isChannelBlocked,
  };
})(typeof globalThis !== "undefined" ? globalThis : self);
