/**
 * i18n.js — internacionalização própria (PT / EN / ES).
 * Exposto em globalThis.I18N. Carregado como script clássico no popup e no
 * content script (antes de config.js).
 *
 * Preferência guardada em settings.language: "auto" | "pt" | "en" | "es".
 * "auto" segue navigator.language.
 */
(function (g) {
  "use strict";

  const SUPPORTED = ["pt", "en", "es"];

  const DICT = {
    pt: {
      tagline: "Nunca esqueça de curtir os vídeos que você assiste",
      tab_like: "Auto-Like",
      tab_channels: "Canais",
      tab_settings: "Ajustes",
      when_like: "Quando dar like",
      mode_all: "Todos os vídeos",
      mode_all_desc: "Curte em qualquer canal",
      mode_subscribed: "Apenas canais que sou Inscrito",
      mode_subscribed_desc: "Curte apenas se você já for inscrito no canal",
      pause_hint: "Para pausar tudo, desligue o interruptor no topo.",
      trigger_title: "Gatilho (vídeos normais)",
      seg_seconds: "Segundos",
      seg_percent: "Percentual",
      seconds_label: "Curtir após (segundos assistidos)",
      percent_label: "Curtir após assistir (% do vídeo)",
      humanize: "Humanizar o tempo",
      humanize_hint: "(variação aleatória)",
      shorts_title: "Shorts",
      shorts_enable: "Dar like automático em Shorts",
      shorts_pct_label: "Curtir por volta de (% assistido)",
      skip_live: "Ignorar transmissões ao vivo",
      require_focus: "Curtir apenas com o vídeo em foco",
      require_focus_hint: "(não curte em abas de segundo plano)",
      save_playlist: "Salvar vídeo numa playlist ao curtir",
      playlist_name_label: "Nome da playlist",
      playlist_placeholder: "Ex.: Assistir mais tarde",
      playlist_hint: "A playlist precisa existir na sua conta. (Não vale para Shorts.)",
      channels_title: "Canais sem auto-like",
      channels_desc: "A extensão curte em todos os canais, exceto nos que estiverem nesta lista.",
      add_current: "+ Adicionar canal do vídeo atual",
      ignored_title: "Canais ignorados",
      none_blocked: "Nenhum canal ignorado.",
      behavior: "Comportamento",
      show_toast: "Mostrar aviso na página ao curtir",
      save_history: "Salvar histórico de atividade",
      history_title: "Histórico",
      clear: "Limpar",
      none_history: "Sem atividade ainda.",
      backup: "Backup",
      export: "Exportar",
      import: "Importar",
      reset: "Restaurar padrões",
      footer: "salvamento automático ativo",
      remove: "Remover",
      open_video: "Abrir vídeo",
      added: "Adicionado: {name}",
      dup_channel: "Esse canal já está na lista.",
      no_tab: "Não consegui acessar a aba atual.",
      no_video: "Abra um vídeo ou Short do YouTube e tente de novo.",
      invalid_file: "Arquivo inválido: {msg}",
      toast_like: "👍 Like automático",
      toast_like_playlist: "👍 Like + salvo na playlist",
    },
    en: {
      tagline: "Never forget to like the videos you actually watch",
      tab_like: "Auto-Like",
      tab_channels: "Channels",
      tab_settings: "Settings",
      when_like: "When to like",
      mode_all: "All videos",
      mode_all_desc: "Likes on any channel",
      mode_subscribed: "Only channels I'm subscribed to",
      mode_subscribed_desc: "Likes only if you're already subscribed",
      pause_hint: "To pause everything, turn off the switch at the top.",
      trigger_title: "Trigger (regular videos)",
      seg_seconds: "Seconds",
      seg_percent: "Percent",
      seconds_label: "Like after (seconds watched)",
      percent_label: "Like after watching (% of video)",
      humanize: "Humanize the timing",
      humanize_hint: "(random variation)",
      shorts_title: "Shorts",
      shorts_enable: "Auto-like on Shorts",
      shorts_pct_label: "Like around (% watched)",
      skip_live: "Skip live streams",
      require_focus: "Only like when the tab is focused",
      require_focus_hint: "(no auto-like in background tabs)",
      save_playlist: "Save video to a playlist when liking",
      playlist_name_label: "Playlist name",
      playlist_placeholder: "e.g.: Watch later",
      playlist_hint: "The playlist must exist in your account. (Not for Shorts.)",
      channels_title: "Channels without auto-like",
      channels_desc: "The extension likes on every channel, except those on this list.",
      add_current: "+ Add current video's channel",
      ignored_title: "Ignored channels",
      none_blocked: "No ignored channels.",
      behavior: "Behavior",
      show_toast: "Show on-page notice when liking",
      save_history: "Save activity history",
      history_title: "History",
      clear: "Clear",
      none_history: "No activity yet.",
      backup: "Backup",
      export: "Export",
      import: "Import",
      reset: "Restore defaults",
      footer: "auto-save enabled",
      remove: "Remove",
      open_video: "Open video",
      added: "Added: {name}",
      dup_channel: "This channel is already on the list.",
      no_tab: "Couldn't access the current tab.",
      no_video: "Open a YouTube video or Short and try again.",
      invalid_file: "Invalid file: {msg}",
      toast_like: "👍 Auto-liked",
      toast_like_playlist: "👍 Liked + saved to playlist",
    },
    es: {
      tagline: "No olvides dar like a los videos que ves",
      tab_like: "Auto-Like",
      tab_channels: "Canales",
      tab_settings: "Ajustes",
      when_like: "Cuándo dar like",
      mode_all: "Todos los videos",
      mode_all_desc: "Da like en cualquier canal",
      mode_subscribed: "Solo canales a los que estoy suscrito",
      mode_subscribed_desc: "Da like solo si ya estás suscrito",
      pause_hint: "Para pausar todo, apaga el interruptor de arriba.",
      trigger_title: "Disparador (videos normales)",
      seg_seconds: "Segundos",
      seg_percent: "Porcentaje",
      seconds_label: "Dar like tras (segundos vistos)",
      percent_label: "Dar like tras ver (% del video)",
      humanize: "Humanizar el tiempo",
      humanize_hint: "(variación aleatoria)",
      shorts_title: "Shorts",
      shorts_enable: "Auto-like en Shorts",
      shorts_pct_label: "Dar like cerca de (% visto)",
      skip_live: "Ignorar transmisiones en vivo",
      require_focus: "Dar like solo con la pestaña en foco",
      require_focus_hint: "(no da like en pestañas en segundo plano)",
      save_playlist: "Guardar el video en una playlist al dar like",
      playlist_name_label: "Nombre de la playlist",
      playlist_placeholder: "Ej.: Ver más tarde",
      playlist_hint: "La playlist debe existir en tu cuenta. (No aplica a Shorts.)",
      channels_title: "Canales sin auto-like",
      channels_desc: "La extensión da like en todos los canales, excepto los de esta lista.",
      add_current: "+ Agregar canal del video actual",
      ignored_title: "Canales ignorados",
      none_blocked: "Ningún canal ignorado.",
      behavior: "Comportamiento",
      show_toast: "Mostrar aviso en la página al dar like",
      save_history: "Guardar historial de actividad",
      history_title: "Historial",
      clear: "Borrar",
      none_history: "Sin actividad todavía.",
      backup: "Copia de seguridad",
      export: "Exportar",
      import: "Importar",
      reset: "Restaurar valores",
      footer: "guardado automático activo",
      remove: "Quitar",
      open_video: "Abrir video",
      added: "Agregado: {name}",
      dup_channel: "Ese canal ya está en la lista.",
      no_tab: "No pude acceder a la pestaña actual.",
      no_video: "Abre un video o Short de YouTube e inténtalo de nuevo.",
      invalid_file: "Archivo inválido: {msg}",
      toast_like: "👍 Like automático",
      toast_like_playlist: "👍 Like + guardado en playlist",
    },
  };

  // Bandeiras em SVG (preenchem um contêiner com border-radius/overflow hidden).
  const FLAGS = {
    auto:
      '<svg viewBox="0 0 24 24" width="100%" height="100%" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/></svg>',
    pt:
      '<svg viewBox="0 0 28 20" width="100%" height="100%" preserveAspectRatio="none"><rect width="28" height="20" fill="#009b3a"/><path d="M14 3 25 10 14 17 3 10Z" fill="#fedf00"/><circle cx="14" cy="10" r="3.8" fill="#002776"/></svg>',
    en:
      '<svg viewBox="0 0 28 20" width="100%" height="100%" preserveAspectRatio="none"><rect width="28" height="20" fill="#fff"/><g fill="#b22234"><rect width="28" height="2.2" y="0"/><rect width="28" height="2.2" y="4.4"/><rect width="28" height="2.2" y="8.8"/><rect width="28" height="2.2" y="13.2"/><rect width="28" height="2.2" y="17.6"/></g><rect width="12" height="11" fill="#3c3b6e"/></svg>',
    es:
      '<svg viewBox="0 0 28 20" width="100%" height="100%" preserveAspectRatio="none"><rect width="28" height="20" fill="#c60b1e"/><rect y="5" width="28" height="10" fill="#ffc400"/></svg>',
  };

  function detect() {
    const l = ((g.navigator && g.navigator.language) || "en").toLowerCase();
    if (l.startsWith("pt")) return "pt";
    if (l.startsWith("es")) return "es";
    return "en";
  }

  function resolve(pref) {
    return pref && pref !== "auto" && SUPPORTED.includes(pref) ? pref : detect();
  }

  function t(key, pref, vars) {
    const L = resolve(pref);
    let s = (DICT[L] && DICT[L][key]) || (DICT.en && DICT.en[key]) || key;
    if (vars) for (const k in vars) s = s.replace("{" + k + "}", vars[k]);
    return s;
  }

  g.I18N = { SUPPORTED, DICT, FLAGS, detect, resolve, t };
})(typeof globalThis !== "undefined" ? globalThis : self);
