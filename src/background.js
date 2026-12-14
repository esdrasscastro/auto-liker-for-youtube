/**
 * background.js — service worker (MV3).
 * - Semeia os defaults na instalação.
 * - Badge reflete o interruptor global (enabled).
 * - Canal de mensagens simples do popup.
 */
if (typeof importScripts === "function") {
  importScripts("./config.js");
}

const AL = self.AL;

async function refreshBadge() {
  try {
    const s = await AL.getSettings();
    await AL.api.action.setBadgeText({ text: s.enabled ? "" : "off" });
    await AL.api.action.setBadgeBackgroundColor({ color: "#4f46e5" });
  } catch (_) {}
}

AL.api.runtime.onInstalled.addListener(async () => {
  const current = await AL.getSettings();
  await AL.setSettings(current);
  refreshBadge();
});

AL.api.runtime.onStartup?.addListener(refreshBadge);

AL.api.storage.onChanged.addListener((changes, area) => {
  if (area === "sync" && changes[AL.STORAGE_KEY]) refreshBadge();
});

AL.api.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  (async () => {
    switch (msg?.type) {
      case "getHistory": sendResponse({ history: await AL.getHistory() }); break;
      case "clearHistory": await AL.clearHistory(); sendResponse({ ok: true }); break;
      case "ping": sendResponse({ ok: true }); break;
      default: sendResponse({ ok: false, error: "mensagem desconhecida" });
    }
  })();
  return true;
});

refreshBadge();
