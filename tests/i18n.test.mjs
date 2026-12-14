import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const I18N_SRC = readFileSync(new URL("../src/i18n.js", import.meta.url), "utf8");

function loadI18n(browserLanguage = "en-US") {
  const ctx = {
    navigator: browserLanguage === null ? undefined : { language: browserLanguage },
  };
  ctx.globalThis = ctx;
  ctx.self = ctx;
  vm.runInNewContext(I18N_SRC, ctx);
  return ctx.I18N;
}

test("detect() maps navigator.language to supported locales", () => {
  assert.equal(loadI18n("pt-BR").detect(), "pt");
  assert.equal(loadI18n("pt-PT").detect(), "pt");
  assert.equal(loadI18n("es-MX").detect(), "es");
  assert.equal(loadI18n("en-GB").detect(), "en");
  assert.equal(loadI18n("fr-FR").detect(), "en");
  assert.equal(loadI18n(null).detect(), "en");
});

test("resolve() honors explicit supported language and resolves auto/invalid via detect()", () => {
  const i18nPt = loadI18n("pt-BR");
  assert.equal(i18nPt.resolve("auto"), "pt");
  assert.equal(i18nPt.resolve(""), "pt");
  assert.equal(i18nPt.resolve("de"), "pt");
  assert.equal(i18nPt.resolve("en"), "en");
  assert.equal(i18nPt.resolve("es"), "es");
});

test("t() translates keys, interpolates variables, and falls back gracefully", () => {
  const i18n = loadI18n("en-US");
  assert.equal(i18n.t("tab_settings", "pt"), "Ajustes");
  assert.equal(i18n.t("tab_settings", "en"), "Settings");
  assert.equal(i18n.t("tab_settings", "es"), "Ajustes");
  assert.equal(i18n.t("added", "en", { name: "Demo" }), "Added: Demo");
  assert.equal(i18n.t("nonexistent_key", "pt"), "nonexistent_key");
});

test("every supported language has a flag SVG and matching dictionary keys", () => {
  const i18n = loadI18n("en-US");
  const enKeys = Object.keys(i18n.DICT.en).sort();

  for (const lang of i18n.SUPPORTED) {
    assert.ok(i18n.FLAGS[lang], `Missing flag for locale "${lang}"`);
    assert.match(i18n.FLAGS[lang], /<svg[\s>]/);
    assert.deepEqual(
      Object.keys(i18n.DICT[lang]).sort(),
      enKeys,
      `Dictionary keys mismatch for locale "${lang}"`
    );
  }
});
