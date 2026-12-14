import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const CONFIG_SRC = readFileSync(new URL("../src/config.js", import.meta.url), "utf8");

function makeStorageArea() {
  const data = {};
  return {
    async get(key) {
      return { [key]: data[key] };
    },
    async set(patch) {
      Object.assign(data, patch);
    },
  };
}

function loadConfig() {
  const ctx = {
    chrome: {
      storage: {
        sync: makeStorageArea(),
        local: makeStorageArea(),
      },
    },
  };
  ctx.globalThis = ctx;
  ctx.self = ctx;
  vm.runInNewContext(CONFIG_SRC, ctx);
  return ctx.AL;
}

test("normalizeName() strips diacritics, trims, and lowercases", () => {
  const AL = loadConfig();
  assert.equal(AL.normalizeName("  Música & Ação  "), "musica & acao");
  assert.equal(AL.normalizeName("Assistir Mais Tarde"), "assistir mais tarde");
  assert.equal(AL.normalizeName(""), "");
  assert.equal(AL.normalizeName(null), "");
});

test("isChannelBlocked() matches by handle id or normalized display name", () => {
  const AL = loadConfig();
  const settings = {
    blockedChannels: [
      { id: "@TechChannel", name: "Tech Channel" },
      { id: "channel/UC123", name: "Café Dev" },
    ],
  };

  assert.equal(AL.isChannelBlocked({ id: "@techchannel", name: "Renamed" }, settings), true);
  assert.equal(AL.isChannelBlocked({ id: "other", name: "cafe dev" }, settings), true);
  assert.equal(AL.isChannelBlocked({ id: "@allowed", name: "Allowed" }, settings), false);
  assert.equal(AL.isChannelBlocked(null, settings), false);
});

test("getSettings() and setSettings() merge with DEFAULTS and persist updates", async () => {
  const AL = loadConfig();
  const initial = await AL.getSettings();
  assert.equal(initial.enabled, true);
  assert.equal(initial.language, "auto");

  const updated = await AL.setSettings({ language: "pt", delaySeconds: 30 });
  assert.equal(updated.language, "pt");
  assert.equal(updated.delaySeconds, 30);
  assert.equal(updated.enabled, true);

  const reloaded = await AL.getSettings();
  assert.equal(reloaded.language, "pt");
  assert.equal(reloaded.delaySeconds, 30);
});

test("addHistory() prepends entries, enforces limit, and clearHistory() resets list", async () => {
  const AL = loadConfig();
  await AL.addHistory({ videoId: "v1" }, 2);
  await AL.addHistory({ videoId: "v2" }, 2);
  await AL.addHistory({ videoId: "v3" }, 2);

  const history = await AL.getHistory();
  assert.equal(history.length, 2);
  assert.equal(history[0].videoId, "v3");
  assert.equal(history[1].videoId, "v2");
  assert.equal(typeof history[0].at, "number");

  await AL.clearHistory();
  assert.equal((await AL.getHistory()).length, 0);
});
