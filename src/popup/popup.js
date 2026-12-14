/**
 * popup.js — controla a interface do popup (com i18n PT/EN/ES).
 * Auto-save: qualquer mudança persiste na hora.
 */
(function () {
  "use strict";
  const AL = globalThis.AL;
  const I18N = globalThis.I18N;
  const $ = (id) => document.getElementById(id);

  let settings = { ...AL.DEFAULTS };
  const t = (k, vars) => I18N.t(k, settings.language, vars);

  const CHECKS = [
    "humanize", "requireFocus", "skipLive",
    "saveToPlaylist", "showToast", "saveHistory",
  ];

  const LANGS = [
    { code: "auto", label: "Auto" },
    { code: "pt", label: "Português" },
    { code: "en", label: "English" },
    { code: "es", label: "Español" },
  ];

  async function save(patch) {
    settings = await AL.setSettings(patch);
  }

  // ---------- i18n ----------
  function applyI18n() {
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      el.textContent = t(el.dataset.i18n);
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
      el.setAttribute("placeholder", t(el.dataset.i18nPlaceholder));
    });
    document.documentElement.lang = I18N.resolve(settings.language);
  }

  function flagFor(code) {
    return I18N.FLAGS[code] || I18N.FLAGS.auto;
  }

  function buildLangMenu() {
    const cur = settings.language || "auto";
    const resolved = I18N.resolve(cur);
    const chevron =
      '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M6 9l6 6 6-6"/></svg>';
    $("langMenu").innerHTML = `
      <button id="langBtn" type="button" class="al-lang-btn" aria-haspopup="true" aria-expanded="false">
        <span class="al-flag">${flagFor(resolved)}</span>${chevron}
      </button>
      <ul id="langList" class="al-lang-list hidden">
        ${LANGS.map((l) =>
          `<li data-lang="${l.code}" class="al-lang-item"><span class="al-flag">${flagFor(l.code)}</span><span>${l.label}</span></li>`
        ).join("")}
      </ul>`;

    const btn = $("langBtn");
    const list = $("langList");
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const hidden = list.classList.toggle("hidden");
      btn.setAttribute("aria-expanded", hidden ? "false" : "true");
    });
    list.querySelectorAll("[data-lang]").forEach((li) => {
      li.addEventListener("click", async () => {
        await save({ language: li.getAttribute("data-lang") });
        buildLangMenu();
        applyI18n();
        renderBlocked();
        renderHistory();
      });
    });
  }

  // ---------- Render ----------
  function render() {
    $("enabled").checked = settings.enabled;

    document.querySelectorAll('input[name="mode"]').forEach((r) => {
      r.checked = r.value === settings.mode;
    });

    setTrigger(settings.trigger, false);
    $("delaySeconds").value = settings.delaySeconds;
    $("delaySecondsNum").value = settings.delaySeconds;
    $("percent").value = settings.percent;
    $("percentNum").value = settings.percent;

    $("shortsEnabled").checked = !settings.skipShorts;
    $("shortsPct").value = settings.shortsPct;
    $("shortsPctNum").value = settings.shortsPct;
    toggleShortsControls();

    CHECKS.forEach((id) => { if ($(id)) $(id).checked = !!settings[id]; });

    $("playlistName").value = settings.playlistName || "";
    togglePlaylist();

    buildLangMenu();
    applyI18n();
    renderBlocked();
  }

  function setTrigger(trigger, persist = true) {
    document.querySelectorAll("[data-trigger]").forEach((b) => {
      b.classList.toggle("al-seg-active", b.dataset.trigger === trigger);
    });
    document.querySelectorAll("[data-trigger-panel]").forEach((p) => {
      p.classList.toggle("hidden", p.dataset.triggerPanel !== trigger);
    });
    if (persist) save({ trigger });
  }

  function togglePlaylist() {
    $("playlistWrap").classList.toggle("hidden", !$("saveToPlaylist").checked);
  }

  function toggleShortsControls() {
    const on = $("shortsEnabled").checked;
    $("shortsPctWrap").classList.toggle("opacity-40", !on);
    $("shortsPctWrap").classList.toggle("pointer-events-none", !on);
  }

  // ---------- Eventos ----------
  function wire() {
    document.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-tab]").forEach((b) => b.classList.remove("al-tab-active"));
        btn.classList.add("al-tab-active");
        document.querySelectorAll("[data-panel]").forEach((p) => {
          p.classList.toggle("hidden", p.dataset.panel !== btn.dataset.tab);
        });
        if (btn.dataset.tab === "settings") renderHistory();
      });
    });

    // Fecha o menu de idioma ao clicar fora.
    document.addEventListener("click", (e) => {
      const list = $("langList");
      if (list && !e.target.closest("#langMenu")) list.classList.add("hidden");
    });

    $("enabled").addEventListener("change", (e) => save({ enabled: e.target.checked }));

    document.querySelectorAll('input[name="mode"]').forEach((r) => {
      r.addEventListener("change", (e) => { if (e.target.checked) save({ mode: e.target.value }); });
    });

    document.querySelectorAll("[data-trigger]").forEach((b) => {
      b.addEventListener("click", () => setTrigger(b.dataset.trigger));
    });

    linkRangeNumber("delaySeconds", "delaySecondsNum", "delaySeconds", 1, 3600);
    linkRangeNumber("percent", "percentNum", "percent", 1, 100);
    linkRangeNumber("shortsPct", "shortsPctNum", "shortsPct", 10, 99);

    $("shortsEnabled").addEventListener("change", (e) => {
      save({ skipShorts: !e.target.checked });
      toggleShortsControls();
    });

    CHECKS.forEach((id) => {
      $(id).addEventListener("change", (e) => {
        save({ [id]: e.target.checked });
        if (id === "saveToPlaylist") togglePlaylist();
      });
    });

    $("playlistName").addEventListener("input", debounce((e) => save({ playlistName: e.target.value }), 400));

    $("addCurrentChannel").addEventListener("click", addCurrentChannel);
    $("blockedList").addEventListener("click", (e) => {
      const b = e.target.closest("[data-remove]");
      if (!b) return;
      const i = Number(b.getAttribute("data-remove"));
      const list = (settings.blockedChannels || []).slice();
      list.splice(i, 1);
      save({ blockedChannels: list }).then(renderBlocked);
    });

    $("clearHistory").addEventListener("click", async () => {
      await AL.clearHistory();
      renderHistory();
    });

    $("historyList").addEventListener("click", (e) => {
      const li = e.target.closest("[data-url]");
      const url = li && li.getAttribute("data-url");
      if (!url) return;
      if (AL.api.tabs && AL.api.tabs.create) AL.api.tabs.create({ url });
      else window.open(url, "_blank");
    });

    $("exportBtn").addEventListener("click", exportSettings);
    $("importBtn").addEventListener("click", () => $("importFile").click());
    $("importFile").addEventListener("change", importSettings);
    $("resetBtn").addEventListener("click", async () => {
      settings = await AL.setSettings({ ...AL.DEFAULTS });
      render();
    });
  }

  function linkRangeNumber(rangeId, numId, key, min, max) {
    const clamp = (v) => Math.min(max, Math.max(min, Number(v) || min));
    const apply = debounce((v) => save({ [key]: v }), 300);
    $(rangeId).addEventListener("input", (e) => {
      const v = clamp(e.target.value);
      $(numId).value = v;
      apply(v);
    });
    $(numId).addEventListener("input", (e) => {
      const v = clamp(e.target.value);
      $(rangeId).value = Math.min(Number($(rangeId).max), v);
      apply(v);
    });
  }

  // ---------- Canais bloqueados ----------
  function renderBlocked() {
    const ul = $("blockedList");
    const list = settings.blockedChannels || [];
    $("blockedCount").textContent = list.length;
    if (!list.length) {
      ul.innerHTML = `<li class="text-slate-500 text-center py-4">${escapeHtml(t("none_blocked"))}</li>`;
      return;
    }
    ul.innerHTML = list
      .map((c, i) => {
        const label = escapeHtml(c.name || c.id || "canal");
        const sub = c.id && c.id !== c.name
          ? `<div class="text-[11px] text-slate-500 truncate">${escapeHtml(c.id)}</div>` : "";
        return `<li class="flex items-center gap-2 p-2 rounded-lg bg-white/5">
          <div class="flex-1 min-w-0"><div class="truncate text-slate-200">${label}</div>${sub}</div>
          <button data-remove="${i}" title="${escapeHtml(t("remove"))}" class="al-trash">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>
          </button>
        </li>`;
      })
      .join("");
  }

  async function addCurrentChannel() {
    const msg = $("addChannelMsg");
    msg.classList.remove("hidden");
    const show = (txt, ok) => {
      msg.textContent = txt;
      msg.className = "text-[11px] mt-2 " + (ok ? "text-emerald-400" : "text-rose-400");
    };
    let tab;
    try { [tab] = await AL.api.tabs.query({ active: true, currentWindow: true }); } catch (_) {}
    if (!tab) { show(t("no_tab"), false); return; }
    let res = null;
    try { res = await AL.api.tabs.sendMessage(tab.id, { type: "getCurrentChannel" }); } catch (_) {}
    if (!res || !res.ok || !res.channel || !(res.channel.id || res.channel.name)) {
      show(t("no_video"), false);
      return;
    }
    const ch = res.channel;
    const list = settings.blockedChannels || [];
    const dup = list.some((x) =>
      (ch.id && AL.normalizeName(x.id) === AL.normalizeName(ch.id)) ||
      (ch.name && AL.normalizeName(x.name) === AL.normalizeName(ch.name))
    );
    if (dup) { show(t("dup_channel"), true); return; }
    await save({ blockedChannels: [...list, { id: ch.id, name: ch.name }] });
    renderBlocked();
    show(t("added", { name: ch.name || ch.id }), true);
  }

  // ---------- Histórico ----------
  async function renderHistory() {
    const list = await AL.getHistory();
    const ul = $("historyList");
    if (!list.length) {
      ul.innerHTML = `<li class="text-slate-500 text-center py-4">${escapeHtml(t("none_history"))}</li>`;
      return;
    }
    ul.innerHTML = list
      .map((h) => {
        const when = new Date(h.at).toLocaleString();
        const title = escapeHtml(h.title || h.videoId || "video");
        const channel = escapeHtml(h.channel || "");
        const url = escapeHtml(h.url || "");
        const tags = [];
        if (h.kind === "short") tags.push('<span class="al-pill">short</span>');
        if (h.savedPlaylist) tags.push('<span class="al-pill">playlist</span>');
        return `<li data-url="${url}" title="${escapeHtml(t("open_video"))}" class="p-2 rounded-lg bg-white/5 hover:bg-violet-500/10 cursor-pointer transition-colors">
          <div class="font-medium text-slate-200 truncate">${title} ${tags.join(" ")}</div>
          <div class="text-[11px] text-slate-400 truncate">${channel} · ${when}</div>
        </li>`;
      })
      .join("");
  }

  // ---------- Backup ----------
  async function exportSettings() {
    const data = { settings: await AL.getSettings(), exportedAt: new Date().toISOString() };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "auto-like-youtube-config.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  function importSettings(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(reader.result);
        const incoming = parsed.settings || parsed;
        settings = await AL.setSettings({ ...AL.DEFAULTS, ...incoming });
        render();
      } catch (err) {
        alert(t("invalid_file", { msg: err.message }));
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  }

  // ---------- Utils ----------
  function debounce(fn, ms) {
    let tmr;
    return (...args) => { clearTimeout(tmr); tmr = setTimeout(() => fn(...args), ms); };
  }
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function renderVersion() {
    const el = $("appVersion");
    const ver = AL.api?.runtime?.getManifest?.()?.version;
    if (el && ver) el.textContent = `v${ver}`;
  }

  (async function init() {
    renderVersion();
    settings = await AL.getSettings();
    wire();
    render();
  })();
})();
