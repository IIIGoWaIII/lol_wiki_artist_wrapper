(() => {
  const STEP = 240;
  const DEFAULT_GAME = "lol";
  // Kept in step with the `out` filename of each game in build_data.py.
  const GAMES = {
    lol: "skins.json",
    wr: "skins-wr.json",
    lor: "skins-lor.json",
  };
  // Panels every game has, before the tag groups the catalogue declares in
  // meta.tagGroups. `tiles` panels show artwork, `pills` panels are text.
  const BASE_PANELS = [
    { kind: "champs", label: "Champions", tiles: true, open: true },
    { kind: "themes", label: "Themes", tiles: true },
    { kind: "artists", label: "Artists", pills: true },
  ];
  // Filter panels of the reference board. Each value is an entry in a record's
  // `tags`, so the game panels' machinery (counts, search, only-selected) works
  // unchanged. Film records carry the film half, art records the art half.
  const REF_PANELS = [
    { kind: "director", label: "Directors", chips: true, open: true },
    { kind: "cinematographer", label: "Cinematographers", chips: true },
    { kind: "designer", label: "Production designers", chips: true },
    { kind: "genre", label: "Genres", chips: true },
    { kind: "country", label: "Countries", chips: true },
    { kind: "artist", label: "Artists", chips: true, open: true },
    { kind: "movement", label: "Movements", chips: true },
    { kind: "decade", label: "Decades", chips: true },
    { kind: "scene", label: "Scenes", chips: true, open: true },
    { kind: "setting", label: "Setting", chips: true },
    { kind: "atmosphere", label: "Light & weather", chips: true },
    { kind: "framing", label: "Framing", chips: true },
    { kind: "mood", label: "Mood", chips: true },
    { kind: "subject", label: "Subject", chips: true },
    { kind: "action", label: "Action", chips: true },
    { kind: "objects", label: "Objects", chips: true },
    { kind: "colors", label: "Colors", chips: true },
    { kind: "age", label: "Age", chips: true },
  ];
  // A board is a catalogue of stills grouped by their source, not a game: the
  // Reference board groups film stills by film, game boards group frames by
  // the YouTube video they were taken from.
  const STILL_PANELS = [
    { kind: "studio", label: "Studio", chips: true, open: true },
    { kind: "channel", label: "Source channel", chips: true, open: true },
    { kind: "decade", label: "Decade", chips: true },
    { kind: "scene", label: "Scenes", chips: true, open: true },
    { kind: "setting", label: "Setting", chips: true },
    { kind: "atmosphere", label: "Light & weather", chips: true },
    { kind: "framing", label: "Framing", chips: true },
    { kind: "mood", label: "Mood", chips: true },
    { kind: "subject", label: "Subject", chips: true },
    { kind: "action", label: "Action", chips: true },
    { kind: "objects", label: "Objects", chips: true },
    { kind: "colors", label: "Colors", chips: true },
    { kind: "age", label: "Age", chips: true },
  ];
  const BOARDS = {
    ref: {
      file: "reference.json",
      panels: REF_PANELS,
      noun: ["reference", "references"],
      placeholder: "Search films, directors, artists, places\u2026",
    },
    wukong: {
      file: "wukong.json",
      noun: ["still", "stills"],
      placeholder: "Search the game, studio, channel, place\u2026",
      panels: STILL_PANELS,
    },
    phantom: {
      file: "phantom.json",
      noun: ["still", "stills"],
      placeholder: "Search the game, studio, channel, place\u2026",
      panels: STILL_PANELS,
    },
  };
  // The global search loads every catalogue at once. `kind` decides which
  // record shape to read: game skins or a still board.
  const GLOBAL_LIBS = [
    { key: "lol", label: "League of Legends", kind: "skins" },
    { key: "wr", label: "Wild Rift", kind: "skins" },
    { key: "lor", label: "Legends of Runeterra", kind: "skins" },
    { key: "wukong", label: "Black Myth: Wukong", kind: "board" },
    { key: "phantom", label: "Phantom Blade Zero", kind: "board" },
    { key: "ref", label: "Reference", kind: "board" },
  ];
  // The scene facets every tagged image gets, whether it is a film still, a
  // painting or a splash. build_data.py writes the same names into a game's
  // meta.tagGroups, so both sides of the app read them the same way.
  const SCENE_GROUPS = [
    ["scene", "Scenes"],
    ["setting", "Setting"],
    ["atmosphere", "Light & weather"],
    ["framing", "Framing"],
    ["mood", "Mood"],
    ["subject", "Subject"],
    ["action", "Action"],
    ["objects", "Objects"],
    ["colors", "Colors"],
    ["age", "Age"],
  ];
  // Reference rows are sized to the container, so they need the width the grid
  // actually has and a target row height rather than a fixed column count.
  const ROW_TARGET = 260;
  const ROW_TARGET_SMALL = 150;
  const ROW_GAP = 8;
  // Home shelves. Counts are the catalogue sizes at the last data refresh; the
  // browse header replaces them with the real number once a library loads.
  const LIBRARIES = [
    {
      id: "lol",
      name: "League of Legends",
      sub: "Splash art · every champion",
      count: 1944,
      cover: "https://wiki.leagueoflegends.com/en-us/images/thumb/Ahri_SpiritBlossomSkin_HD.jpg/1200px-Ahri_SpiritBlossomSkin_HD.jpg",
    },
    {
      id: "wr",
      name: "Wild Rift",
      sub: "Ports and originals",
      count: 1063,
      cover: "https://wiki.leagueoflegends.com/en-us/images/thumb/Lillia_CottontailSkin_WR_HD.jpg/1200px-Lillia_CottontailSkin_WR_HD.jpg",
    },
    {
      id: "lor",
      name: "Legends of Runeterra",
      sub: "Card art, full bleed",
      count: 272,
      cover: "https://wiki.leagueoflegends.com/en-us/images/thumb/02DE006_StarGuardian-HD-full.jpg/1200px-02DE006_StarGuardian-HD-full.jpg",
    },
    {
      id: "wukong",
      name: "Black Myth: Wukong",
      sub: "Game stills · source frames",
      count: 174,
      cover: "https://inspiration.imaginemore.art/e7fa8241efc0436239035b0762f1ce11.webp",
    },
    {
      id: "phantom",
      name: "Phantom Blade Zero",
      sub: "Game stills · source frames",
      count: 271,
      cover: "phantom/547c225d21dc4c15c6eac804.webp",
    },
    {
      id: "ref",
      name: "Reference",
      sub: "Film stills · paintings",
      count: 32363,
      cover: "https://film-grab.com/wp-content/uploads/photo-gallery/La_Bete_Humaine_010.jpg",
    },
  ];
  const cache = new Map();
  const BOARD_KEY = "splash.board";
  const DENSITY_KEY = "splash.density";

  function loadBoard() {
    try {
      const raw = JSON.parse(localStorage.getItem(BOARD_KEY) || "[]");
      return Array.isArray(raw) ? raw.filter((e) => e && e.key && e.img) : [];
    } catch {
      return [];
    }
  }

  const state = {
    game: null,
    view: "home",
    query: "",
    partialSearch: false,
    density: localStorage.getItem(DENSITY_KEY) || "m",
    board: loadBoard(),
    skins: [],
    filtered: [],
    shown: 0,
    lbIdx: -1,
    panels: BASE_PANELS,
    items: {},
    sel: {},
    onlySel: {},
    boardGroups: [],
    refSrc: "",
    refQuery: "",
    refRows: [],
    gIndex: null,
    gLoading: null,
    gLib: "",
    gDescOnly: false,
    gResults: [],
    gShown: 0,
    gPreview: [],
    gIdx: -1,
  };
  // Guards a slow library load from painting after a newer one: board and game
  // catalogues share the counter.
  let loadToken = 0;

  const $ = (id) => document.getElementById(id);
  const grid = $("grid");
  const empty = $("empty");
  const more = $("more");
  const lb = $("lb");
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const BOOKMARK =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.2 4h9.6A1.2 1.2 0 0 1 18 5.2V20l-6-4.2L6 20V5.2A1.2 1.2 0 0 1 7.2 4z"/></svg>';

  // Pointer pan state and the artwork currently on screen. The zoom and pan
  // numbers themselves live with the zoom engine further down.
  let panning = false;
  let panFromX = 0;
  let panFromY = 0;
  let curFull = null;

  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  const skinLabel = (rec) => {
    if (rec.fmt) {
      const l = rec.fmt.replace(new RegExp("\\s*" + esc(rec.ch) + "\\s*$"), "").trim();
      if (l) return l;
    }
    return rec.s;
  };

  const yearOf = (rec) => (rec._date && /^\d{4}/.test(rec._date) ? parseInt(rec._date.slice(0, 4), 10) : null);

  function precompute(rec, i, gameKey = state.game) {
    rec._i = i;
    rec._key = `${gameKey}:${rec.ch}:${rec.s}`;
    rec._label = skinLabel(rec);
    const rOk = rec.r && /^\d{4}-\d{2}-\d{2}$/.test(rec.r);
    rec._date = rec.d || (rOk ? rec.r : null) || null;
    rec._year = yearOf(rec);
    // One token set per record. Search compares whole words, so "cat" cannot
    // hit "Education" through a substring. Raw scene facets are included too:
    // keywords, objects and the mood sentence are search-only fields.
    const tokens = tokenize(
      [
        rec.ch,
        rec.s,
        rec._label,
        (rec.set || []).join(" "),
        (rec.art || []).join(" "),
        Object.values(rec.tags || {}).flat().join(" "),
        Object.values(rec.sc || {}).flat().join(" "),
        rec.cap || "",
      ].join(" "),
    );
    rec._words = new Set(tokens);
    rec._padded = " " + tokens.join(" ") + " ";
    return rec;
  }

  // The wiki renders any thumb width on demand. Grid cards and version buttons
  // are a few hundred pixels wide, so ask for the 420px variant rather than the
  // 1200px one the catalogue stores for the lightbox.
  const thumbAt = (url, width) => (url ? url.replace(/\/\d+px-/, `/${width}px-`) : null);

  // A file renamed on the wiki keeps its original bytes readable under the old
  // name (the CDN still holds them) but loses every thumbnail size, so the
  // catalogue's `thumb` URL starts 404ing while `img` keeps working. Ask for the
  // original once rather than leaving a blank tile; the next data refresh picks
  // up the new file name.
  function setThumb(img, thumb, full) {
    img.src = thumb || full;
    if (!full || img.src === full) return img;
    img.onerror = () => {
      img.onerror = null;
      img.src = full;
    };
    return img;
  }

  async function fetchGame(key) {
    if (cache.has(key)) return cache.get(key);
    const p = fetch("data/" + GAMES[key])
      .then((r) => {
        if (!r.ok) throw new Error(`${r.status} ${r.statusText}`);
        return r.json();
      })
      .catch((e) => {
        cache.delete(key);
        throw e;
      });
    cache.set(key, p);
    return p;
  }

  // --- Reference board -------------------------------------------------------
  const boardmode = () => Object.hasOwn(BOARDS, state.game);

  // Byte-identical splashes from build_dupes.py: some skins ship the same
  // painting (Cafe Cuties, True Damage, event art). Fetched once.
  async function fetchDupes() {
    if (cache.has("dupes")) return cache.get("dupes");
    const p = fetch("data/dupes.json")
      .then((r) => (r.ok ? r.json() : {}))
      .catch(() => ({}));
    cache.set("dupes", p);
    return p;
  }

  async function fetchBoard(key) {
    if (cache.has(key)) return cache.get(key);
    const p = fetch("data/" + BOARDS[key].file)
      .then((r) => {
        if (!r.ok) throw new Error(`${r.status} ${r.statusText}`);
        return r.json();
      })
      .catch((e) => {
        cache.delete(key);
        throw e;
      });
    cache.set(key, p);
    return p;
  }

  // Film posters are wider than tall, paintings are all over the place. The
  // board needs one number per record to size its rows before the image loads.
  function ratioOf(text) {
    if (!text) return 0;
    const m = String(text).match(/^(\d+(?:\.\d+)?)\s*:\s*(\d+(?:\.\d+)?)$/);
    if (m) return parseFloat(m[1]) / parseFloat(m[2]);
    const n = parseFloat(text);
    return Number.isFinite(n) && n > 0.2 && n < 5 ? n : 0;
  }

  const yearOfText = (text) => {
    const m = String(text || "").match(/\d{4}/);
    return m ? parseInt(m[0], 10) : null;
  };

  // Search matches words, not substrings: "cat" must not hit "Education".
  // Diacritics are folded so "Abzû" is reachable as "abzu".
  const tokenize = (text) =>
    String(text || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .split(/[^a-z0-9]+/)
      .filter(Boolean);

  const IRREGULAR = {
    man: ["men"],
    woman: ["women"],
    child: ["children"],
    person: ["people"],
    mouse: ["mice"],
    foot: ["feet"],
    tooth: ["teeth"],
    goose: ["geese"],
  };
  const IRREGULAR_REV = {};
  for (const [one, many] of Object.entries(IRREGULAR)) for (const m of many) IRREGULAR_REV[m] = one;

  // A token hit includes simple plurals and the common irregulars, so "cat"
  // still finds "cats" and "wolf" finds "wolves".
  function setHit(set, w) {
    if (!set || !w) return false;
    if (set.has(w)) return true;
    const forms = [w + "s", w + "es"];
    if (w.endsWith("s")) forms.push(w.slice(0, -1));
    if (w.endsWith("es")) forms.push(w.slice(0, -2));
    if (w.endsWith("ies")) forms.push(w.slice(0, -3) + "y");
    if (w.endsWith("ves")) forms.push(w.slice(0, -3) + "f", w.slice(0, -3) + "fe");
    if (w.endsWith("y")) forms.push(w.slice(0, -1) + "ies");
    if (w.endsWith("f")) forms.push(w.slice(0, -1) + "ves");
    if (w.endsWith("fe")) forms.push(w.slice(0, -2) + "ves");
    for (const alt of IRREGULAR[w] || []) forms.push(alt);
    if (IRREGULAR_REV[w]) forms.push(IRREGULAR_REV[w]);
    return forms.some((f) => set.has(f));
  }

  const wordHit = (rec, w) => setHit(rec._words, w);

  // Seconds into a watchable clock: 9778 reads better as 2:42:58 than as a
  // number the reader has to divide by 3600.
  function timecode(sec) {
    const n = Math.max(0, Math.round(Number(sec) || 0));
    const h = Math.floor(n / 3600);
    const m = Math.floor((n % 3600) / 60);
    const s = n % 60;
    return h
      ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
      : `${m}:${String(s).padStart(2, "0")}`;
  }

  // `tags` is what the sidebar filters on, so a film's crew, a game still's
  // source video and an art work's movement become the same shape the game tabs
  // already understand. `groups` are the things the board reads as contact
  // sheets: films on the Reference board, YouTube uploads on a game board.
  function precomputeRef(item, i, groups = state.boardGroups) {
    const group = item.f != null ? groups[item.f] || null : null;
    const isFilm = item.src === "film";
    const isGame = item.src === "game";
    const clean = (arr) => [...new Set((arr || []).map((s) => String(s).trim()).filter(Boolean))];
    const tags = isFilm
      ? {
          director: clean(group.dir),
          cinematographer: clean(group.dp),
          designer: clean(group.pd),
          genre: clean(group.gen),
          country: clean(group.cty),
        }
      : isGame
        ? {
            studio: clean([group.studio || item.cr]),
            channel: clean([group.ch]),
          }
        : {
            artist: clean([item.cr]),
            movement: clean([item.tag]),
          };
    const year = isFilm ? yearOfText(group.y) : yearOfText(item.y) || yearOfText(group && group.y);
    if (year) tags.decade = [String(Math.floor(year / 10) * 10)];
    // Scene facets come from tag_images.py: closed lists, so a phrase like
    // "train station" is one exact filter value instead of three loose words.
    const sc = item.sc;
    if (sc) {
      if (sc.place && sc.place.length) tags.scene = sc.place;
      if (sc.setting && sc.setting !== "unknown") tags.setting = [sc.setting];
      const atmos = [...(sc.light || []), ...(sc.weather || [])];
      if (atmos.length) tags.atmosphere = atmos;
      const framing = [...(sc.people && sc.people !== "none" ? [sc.people] : []), ...(sc.shot ? [sc.shot] : [])];
      if (framing.length) tags.framing = framing;
      if (sc.mood && sc.mood.length) tags.mood = sc.mood;
      if (sc.subject) tags.subject = [sc.subject];
      if (sc.action) tags.action = [sc.action];
      if (sc.objects && sc.objects.length) tags.objects = sc.objects;
      if (sc.colors && sc.colors.length) tags.colors = sc.colors;
      if (sc.age && sc.age !== "none" && sc.age !== "unknown") tags.age = [sc.age];
    }
    const title = (isFilm || (isGame && group) ? group.t : item.t) || "Untitled";
    const creator = isFilm
      ? tags.director[0] || ""
      : isGame
        ? tags.studio[0] || ""
        : item.cr || "";
    const ar = isFilm ? ratioOf(group.ar) : ratioOf(item.ar);
    const tokens = tokenize(
      [
        title,
        creator,
        isGame ? item.name || "" : "",
        Object.values(tags).flat().join(" "),
        Object.values(item.sc || {}).flat().join(" "),
        item.cap || "",
        year || "",
      ].join(" "),
    );
    return {
      _ref: true,
      _i: i,
      _key: `${item.src}:${item.id}`,
      _src: item.src,
      _ar: ar || 1.5,
      _label: title,
      _date: year ? String(year) : "",
      _year: year,
      _group: group,
      _item: item,
      _page: isFilm ? group.u : item.p,
      ch: creator,
      s: title,
      img: item.u,
      t: item.th || item.u,
      tags,
      _words: new Set(tokens),
      _padded: " " + tokens.join(" ") + " ",
    };
  }

  function setSortLabels(ref) {
    const opts = $("fSort").options;
    opts[2].textContent = ref ? "Title A\u2192Z" : "Champion A\u2192Z";
    opts[3].textContent = ref ? "Title Z\u2192A" : "Champion Z\u2192A";
  }

  // Variant and prestige skins reuse their base splash, so the raw catalogue
  // puts the same painting on the wall three times. Keep one card and list the
  // other skins on it instead.
  function collapseVariants(dupes = {}) {
    const byGroup = new Map();
    let unique = 0;
    for (const rec of state.skins) {
      rec._dup = false;
      rec._also = null;
      rec._dupCount = 0;
      const groupKey = dupes[rec._key] || rec._key;
      const group = byGroup.get(groupKey);
      if (group) {
        group.also.push(rec);
        rec._dup = true;
      } else {
        byGroup.set(groupKey, { primary: rec, also: [] });
        unique++;
      }
    }
    const byImg = byGroup;
    for (const { primary, also } of byImg.values()) {
      if (also.length) {
        primary._also = also;
        primary._dupCount = also.length;
      }
    }
    state.uniqueCount = unique;
  }

  // --- Board: save what you want to keep ------------------------------------
  const onBoard = (key) => state.board.some((e) => e.key === key);

  function persistBoard() {
    try {
      localStorage.setItem(BOARD_KEY, JSON.stringify(state.board));
    } catch {
      /* storage full or blocked: the board still works for this session */
    }
    syncBoard();
  }

  function toggleSave(rec, el) {
    const i = state.board.findIndex((e) => e.key === rec._key);
    if (i >= 0) {
      state.board.splice(i, 1);
    } else {
      state.board.unshift({
        key: rec._key,
        label: rec._label,
        ch: rec.ch || "",
        img: rec.img,
        t: rec.t || rec.img,
        game: state.game,
      });
      toast("Saved to board");
    }
    const on = i < 0;
    for (const btn of grid.querySelectorAll(".save")) {
      if (btn.dataset.key !== rec._key) continue;
      btn.classList.toggle("on", on);
      btn.setAttribute("aria-pressed", String(on));
      btn.title = on ? "Remove from board" : "Save to board";
    }
    persistBoard();
    if ($("board").classList.contains("open")) renderBoard();
  }

  function syncBoard() {
    const n = state.board.length;
    const badge = $("boardBadge");
    badge.textContent = n;
    badge.hidden = n === 0;
    $("boardBtn").classList.toggle("has-items", n > 0);
    $("boardCount").textContent = n ? `(${n})` : "";
    $("boardCopy").hidden = n === 0;
    $("boardClear").hidden = n === 0;
  }

  function renderBoard() {
    const host = $("boardBody");
    host.innerHTML = "";
    if (!state.board.length) {
      const p = document.createElement("p");
      p.className = "board-empty";
      p.textContent = "Nothing saved yet. Tap the bookmark on any tile, or press S in the viewer.";
      host.appendChild(p);
      return;
    }
    const list = document.createElement("div");
    list.className = "board-grid";
    for (const e of state.board) {
      const item = document.createElement("div");
      item.className = "board-item";
      const img = document.createElement("img");
      setThumb(img, e.t, e.img);
      img.loading = "lazy";
      img.alt = e.label;
      const label = document.createElement("span");
      label.className = "board-label";
      label.textContent = e.ch ? `${e.ch} - ${e.label}` : e.label;
      const rm = document.createElement("button");
      rm.type = "button";
      rm.className = "board-rm";
      rm.textContent = "\u00d7";
      rm.title = "Remove from board";
      rm.setAttribute("aria-label", `Remove ${label.textContent}`);
      rm.addEventListener("click", (ev) => {
        ev.stopPropagation();
        state.board = state.board.filter((x) => x.key !== e.key);
        persistBoard();
        renderBoard();
      });
      item.append(img, label, rm);
      item.addEventListener("click", () => {
        const idx = state.filtered.findIndex((r) => r._key === e.key);
        if (idx >= 0) {
          closeBoard();
          openLightbox(idx);
        } else {
          window.open(e.img, "_blank", "noopener");
        }
      });
      list.appendChild(item);
    }
    host.appendChild(list);
  }

  function buildSaveButton(rec) {
    const save = document.createElement("span");
    const on = onBoard(rec._key);
    save.className = "save" + (on ? " on" : "");
    save.dataset.key = rec._key;
    save.setAttribute("role", "button");
    save.tabIndex = 0;
    save.title = on ? "Remove from board" : "Save to board";
    save.setAttribute("aria-pressed", String(on));
    save.innerHTML = BOOKMARK;
    save.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      toggleSave(rec, save);
      save.title = onBoard(rec._key) ? "Remove from board" : "Save to board";
    });
    save.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      e.stopPropagation();
      toggleSave(rec, save);
    });
    return save;
  }

  function applyDensity() {
    for (const b of $("density").children) b.classList.toggle("on", b.dataset.density === state.density);
    grid.classList.remove("d-s", "d-m", "d-l");
    grid.classList.add("d-" + state.density);
    try {
      localStorage.setItem(DENSITY_KEY, state.density);
    } catch {
      /* ignore */
    }
    apply();
  }

  async function loadBoardData(key) {
    const token = ++loadToken;
    const d = await fetchBoard(key);
    if (token !== loadToken) return;
    state.game = key;
    state.boardGroups = d.groups || d.films || [];
    state.skins = (d.items || []).map((item, i) => precomputeRef(item, i));
    state.uniqueCount = state.skins.length;
    document.title = d.meta && d.meta.label ? `${d.meta.label} Reference` : "Reference Board";
    setSortLabels(true);
    showBrowse(key, d.meta || {});
    $("subbar").hidden = false;
    $("fYear").hidden = true;
    $("fYear").value = "";
    $("champstrip").hidden = true;
    buildRefSources(d.meta || {});
    buildPanels([], BOARDS[key].panels);
    resetFilters();
    buildIndex();
    renderPanels();
    restoreFilters();
    apply();
  }

  function showBrowse(key, meta) {
    state.view = "browse";
    $("home").hidden = true;
    $("browse").hidden = false;
    window.scrollTo(0, 0);
    const lib = LIBRARIES.find((l) => l.id === key);
    $("libName").textContent = (meta && meta.label) || (lib && lib.name) || "Reference";
    $("q").placeholder = (BOARDS[key] && BOARDS[key].placeholder) || "Search champions, skins, artists\u2026";
    updateHeaderCount();
    syncDrawerState();
  }

  function updateHeaderCount() {
    const n = state.uniqueCount || state.skins.length;
    const lib = LIBRARIES.find((l) => l.id === state.game);
    const nouns = Object.hasOwn(BOARDS, state.game)
      ? BOARDS[state.game].noun
      : state.game === "lor"
        ? ["piece", "pieces"]
        : state.game === "lol"
          ? ["splash", "splashes"]
          : ["cosmetic", "cosmetics"];
    const count = n || (lib && lib.count) || 0;
    $("libCount").textContent = count
      ? `${count.toLocaleString()} ${count === 1 ? nouns[0] : nouns[1]}`
      : "";
  }

  function goHome() {
    closeLightbox();
    closeDrawer();
    closeGlobal();
    state.view = "home";
    state.query = "";
    $("q").value = "";
    $("home").hidden = false;
    $("browse").hidden = true;
    $("grid").innerHTML = "";
    $("empty").hidden = true;
    $("more").hidden = true;
    document.title = "Splash Reference";
    history.replaceState(null, "", location.pathname);
    window.scrollTo(0, 0);
  }

  function openLibrary(key) {
    if (!key) return;
    closeGlobal();
    state.query = "";
    $("q").value = "";
    // Show the library shell at once; a 13 MB reference file takes a moment.
    showBrowse(key, LIBRARIES.find((l) => l.id === key) || null);
    showSkeleton(key);
    load(key).then(() => writeUrl(null)).catch((e) => toast("Failed to load data: " + e.message));
  }

  function showSkeleton(key) {
    grid.classList.toggle("refgrid", Object.hasOwn(BOARDS, key));
    grid.innerHTML = "";
    empty.hidden = true;
    more.hidden = true;
    const n = Object.hasOwn(BOARDS, key) ? 8 : 6;
    for (let i = 0; i < n; i++) {
      const s = document.createElement("div");
      s.className = "skel";
      grid.appendChild(s);
    }
    $("libCount").textContent = "Loading…";
  }

  function buildRefSources(meta) {
    const host = $("refsrc");
    host.innerHTML = "";
    // A board with one source needs no chip row: the whole gallery is that
    // source. The Reference board has two and keeps its switch.
    const sources = meta.sources || [];
    if (sources.length <= 1) return;
    const total = (meta.counts && Object.values(meta.counts).reduce((a, b) => a + b, 0)) || 0;
    const choices = [["", "All", total], ...sources.map(([id, label]) => [id, label, (meta.counts || {})[id] || 0])];
    for (const [id, label, count] of choices) {
      const b = document.createElement("button");
      b.type = "button";
      b.dataset.src = id;
      b.textContent = label;
      const n = document.createElement("span");
      n.className = "n";
      n.textContent = count.toLocaleString();
      b.append(n);
      b.addEventListener("click", () => {
        state.refSrc = id;
        state.shown = 0;
        syncRefSources();
        apply();
      });
      host.appendChild(b);
    }
    syncRefSources();
  }

  function syncRefSources() {
    for (const b of $("refsrc").children) {
      const on = b.dataset.src === state.refSrc;
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", String(on));
    }
  }

  // Every selection belongs to the library it was made in: a champion chosen
  // under League means nothing in Runeterra, so a switch starts clean.
  function resetFilters() {
    for (const k of Object.keys(state.sel)) state.sel[k].clear();
    for (const k of Object.keys(state.onlySel)) state.onlySel[k] = false;
    for (const p of state.panels) {
      const search = $(`ps${p.id}`);
      if (search) search.value = "";
      const sc = $(`sc${p.id}`);
      if (sc) sc.textContent = "";
    }
    $("fYear").value = "";
    if (!restoringFilters) {
      state.query = "";
      state.refQuery = "";
      state.refSrc = "";
      $("q").value = "";
    }
    if (boardmode()) {
      syncRefSources();
      $("grid").classList.add("refgrid");
    }
    closeLightbox();
  }

  async function load(key) {
    if (Object.hasOwn(BOARDS, key)) return loadBoardData(key);
    if (!Object.hasOwn(GAMES, key)) return;
    // Two quick clicks resolve out of order; only the last one may paint.
    const token = ++loadToken;
    const d = await fetchGame(key);
    if (token !== loadToken) return;
    state.game = key;
    state.skins = d.skins.map((rec, i) => precompute(rec, i));
    const dupes = (await fetchDupes())[key] || {};
    collapseVariants(dupes);
    // Each game crops artwork to its own native ratio; the CSS reads this.
    const [w, h] = d.meta.aspect || [1215, 717];
    document.documentElement.style.setProperty("--ar", `${w} / ${h}`);
    document.title = d.meta.label ? `${d.meta.label} Splash Reference` : "Splash Reference";
    showBrowse(key, d.meta);
    $("subbar").hidden = true;
    $("champstrip").hidden = false;
    $("fYear").hidden = false;
    $("grid").classList.remove("refgrid");
    setSortLabels(false);
    buildPanels(d.meta.tagGroups || []);
    resetFilters();
    buildIndex();
    buildSelects();
    renderPanels();
    restoreFilters();
    buildChampStrip();
    apply();
  }

  function buildSelects() {
    const years = [...new Set(state.skins.map((s) => s._year).filter((y) => y != null))].sort((a, b) => b - a);
    const ys = $("fYear");
    // Drop last game's years but keep the "Any year" placeholder from index.html.
    while (ys.options.length > 1) ys.remove(1);
    for (const y of years) {
      const o = document.createElement("option");
      o.value = String(y);
      o.textContent = String(y);
      ys.appendChild(o);
    }
  }

  // Panels are built from the catalogue, so a new tag group in build_data.py
  // needs no HTML here: meta.tagGroups names the groups and the sidebar renders
  // one panel each.
  function buildPanels(tagGroups, base = BASE_PANELS) {
    const host = $("panels");
    host.innerHTML = "";
    const panels = [...base, ...tagGroups.map(([kind, label]) => ({ kind, label, chips: true }))].map((p) => ({ ...p }));
    state.panels = panels;
    state.sel = {};
    for (const p of panels) {
      p.id = cap(p.kind);
      state.sel[p.kind] = new Set();
      state.onlySel[p.kind] = false;

      const box = document.createElement("details");
      box.className = "fpanel";
      box.id = `fp${p.id}`;
      if (p.open) box.open = true;

      const summary = document.createElement("summary");
      summary.textContent = p.label;
      const sc = document.createElement("span");
      sc.className = "sc";
      sc.id = `sc${p.id}`;
      summary.append(sc);

      const ctl = document.createElement("div");
      ctl.className = "pctl";
      const search = document.createElement("input");
      search.className = "psearch";
      search.id = `ps${p.id}`;
      search.type = "search";
      search.placeholder = "Search names, comma separated";
      // Shown only once something is selected, so the panel can collapse to
      // just the chosen names without leaving a useless control in the row.
      const only = document.createElement("button");
      only.className = "ponly";
      only.id = `po${p.id}`;
      only.textContent = "Only selected";
      only.title = "Hide everything except the selected names";
      only.setAttribute("aria-pressed", "false");
      only.hidden = true;
      const all = document.createElement("button");
      all.className = "pall";
      all.textContent = "Select all";
      const none = document.createElement("button");
      none.className = "pnone";
      none.textContent = "Clear";
      ctl.append(search, only, all, none);

      const grid = document.createElement("div");
      grid.className = "pgrid" + (p.tiles ? " tiles" : " pills") + (p.chips ? " chips" : "");
      grid.id = `pg${p.id}`;

      box.append(summary, ctl, grid);
      host.appendChild(box);

      grid.addEventListener("change", () => updateSel(p.kind));
      search.addEventListener("input", () => renderPanel(p.kind));
      only.addEventListener("click", () => toggleOnlySelected(p.kind));
      all.addEventListener("click", () => panelAll(p.kind));
      none.addEventListener("click", () => panelNone(p.kind));
      // A collapsed panel builds its grid on first open: the board has thousands
      // of directors and artists, and rendering them all up front is wasted DOM.
      box.addEventListener("toggle", () => {
        if (box.open) renderPanel(p.kind);
      });
    }
  }

  const tagValues = (s, kind) => (s.tags && s.tags[kind]) || [];

  function buildIndex() {
    const tags = {};
    for (const p of state.panels) if (p.chips) tags[p.kind] = new Map();
    state.items = {};
    if (!boardmode()) {
      const champs = new Map();
      const themes = new Map();
      const artists = new Map();
      for (const s of state.skins) {
        const c = champs.get(s.ch);
        if (c) c.count++; else champs.set(s.ch, { count: 1, rec: s });
        for (const t of s.set || []) {
          const th = themes.get(t);
          if (th) th.count++; else themes.set(t, { count: 1, rec: s });
        }
        for (const a of s.art || []) {
          const ar = artists.get(a);
          if (ar) ar.count++; else artists.set(a, { count: 1 });
        }
      }
      const entries = (map) => [...map.entries()].map(([name, v]) => ({ name, ...v }));
      state.items = {
        champs: entries(champs).sort((a, b) => a.name.localeCompare(b.name)),
        themes: entries(themes).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)),
        artists: entries(artists).sort((a, b) => a.name.localeCompare(b.name)),
      };
    }
    for (const kind of Object.keys(tags)) {
      const bucket = tags[kind];
      for (const s of state.skins) {
        for (const v of tagValues(s, kind)) bucket.set(v, (bucket.get(v) || 0) + 1);
      }
    }
    const entries = (map) => [...map.entries()].map(([name, count]) => ({ name, count }));
    for (const p of state.panels) {
      if (!p.chips) continue;
      state.items[p.kind] = entries(tags[p.kind])
        .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
    }
  }

  function renderPanels() {
    for (const p of state.panels) {
      const box = $(`fp${p.id}`);
      if (!box || box.open) renderPanel(p.kind);
    }
  }

  // The champion strip is the fast lane: one row of avatars that scrolls
  // sideways, multi-select like the panel, so a whole lane is two clicks.
  function buildChampStrip() {
    const host = $("champstrip");
    host.innerHTML = "";
    const all = document.createElement("button");
    all.type = "button";
    all.className = "champchip all";
    all.dataset.champ = "";
    all.title = "All champions";
    const allImg = document.createElement("span");
    allImg.className = "cimg";
    const allName = document.createElement("span");
    allName.textContent = "All";
    all.append(allImg, allName);
    all.addEventListener("click", () => {
      state.sel.champs.clear();
      $(`scChamps`).textContent = "";
      syncChampStrip();
      if ($("fpChamps") && $("fpChamps").open) renderPanel("champs");
      apply();
    });
    host.appendChild(all);

    for (const it of state.items.champs || []) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "champchip";
      b.dataset.champ = it.name;
      b.title = `${it.name} (${it.count})`;
      const wrap = document.createElement("span");
      wrap.className = "cimg";
      const img = document.createElement("img");
      img.loading = "lazy";
      setThumb(img, thumbAt(it.rec.t || it.rec.img, 120), it.rec.img);
      img.alt = it.name;
      wrap.appendChild(img);
      const nm = document.createElement("span");
      nm.textContent = it.name;
      b.append(wrap, nm);
      b.addEventListener("click", () => toggleChamp(it.name));
      host.appendChild(b);
    }
    syncChampStrip();
  }

  function toggleChamp(name) {
    const sel = state.sel.champs;
    if (sel.has(name)) sel.delete(name);
    else sel.add(name);
    const badge = $("scChamps");
    if (badge) badge.textContent = sel.size ? `(${sel.size})` : "";
    syncChampStrip();
    if ($("fpChamps") && $("fpChamps").open) renderPanel("champs");
    apply();
  }

  function syncChampStrip() {
    for (const b of $("champstrip").querySelectorAll(".champchip")) {
      const on = b.dataset.champ ? state.sel.champs.has(b.dataset.champ) : state.sel.champs.size === 0;
      b.classList.toggle("on", on);
    }
  }

  // Panel searches accept several names at once, separated by commas:
  // "briar, lux" lists every champion matching either.
  const searchTokens = (kind) =>
    $(`ps${cap(kind)}`).value.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean);

  // The reference board has thousands of directors and artists; a panel renders
  // the head of the list and leans on its search box instead of building 4k
  // checkboxes nobody scrolls to.
  const MAX_PANEL_ITEMS = 400;

  function renderPanel(kind) {
    const tokens = searchTokens(kind);
    const pgrid = $(`pg${cap(kind)}`);
    pgrid.innerHTML = "";
    const panel = state.panels.find((p) => p.kind === kind);
    const sel = state.sel[kind];
    // Deselecting the last name must fall back to the full list, so the empty
    // selection disables the toggle for this pass too.
    const only = state.onlySel[kind] && sel.size > 0;
    let shown = 0;
    let total = 0;
    for (const it of state.items[kind]) {
      if (only && !sel.has(it.name)) continue;
      if (tokens.length && !tokens.some((t) => it.name.toLowerCase().includes(t))) continue;
      total++;
      if (shown >= MAX_PANEL_ITEMS) continue;
      shown++;
      pgrid.appendChild(panel.tiles ? makeTile(it, sel) : makePill(it, sel));
    }
    if (total > shown) {
      const note = document.createElement("p");
      note.className = "pmore";
      note.textContent = `Showing ${shown} of ${total.toLocaleString()} — search above to narrow.`;
      pgrid.appendChild(note);
    }
    syncOnlySelected(kind);
    syncClear();
  }

  // The "Only selected" toggle keeps the panel to the chosen names. It is only
  // offered while something is selected, and turns itself off with the last
  // deselection so the panel never sticks in an empty state.
  function syncOnlySelected(kind) {
    if (!state.sel[kind].size) state.onlySel[kind] = false;
    const btn = $(`po${cap(kind)}`);
    if (!btn) return;
    const on = state.onlySel[kind];
    btn.hidden = state.sel[kind].size === 0;
    btn.classList.toggle("on", on);
    btn.setAttribute("aria-pressed", on ? "true" : "false");
  }

  function toggleOnlySelected(kind) {
    state.onlySel[kind] = !state.onlySel[kind];
    renderPanel(kind);
  }

  function makeTile(it, sel) {
    const label = document.createElement("label");
    label.className = "tile";
    label.title = `${it.name} (${it.count})`;
    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.value = it.name;
    cb.checked = sel.has(it.name);
    const name = document.createElement("span");
    name.className = "tn";
    name.textContent = it.name;
    const tick = document.createElement("span");
    tick.className = "tk";
    tick.textContent = "\u2713";
    label.append(cb, name, tick);
    const src = thumbAt(it.rec.t || it.rec.img, 420);
    if (src) {
      const img = document.createElement("img");
      img.loading = "lazy";
      setThumb(img, src, it.rec.img);
      img.alt = it.name;
      label.insertBefore(img, name);
    }
    return label;
  }

  function makePill(it, sel) {
    const label = document.createElement("label");
    label.className = "pill";
    label.title = it.name;
    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.value = it.name;
    cb.checked = sel.has(it.name);
    const name = document.createElement("span");
    name.textContent = it.name;
    const cnt = document.createElement("b");
    cnt.textContent = it.count;
    label.append(cb, name, cnt);
    return label;
  }

  function updateSel(kind) {
    const pgrid = $(`pg${cap(kind)}`);
    const next = new Set(state.sel[kind]);
    pgrid.querySelectorAll("input").forEach((i) => {
      if (i.checked) next.add(i.value);
      else next.delete(i.value);
    });
    state.sel[kind] = next;
    $(`sc${cap(kind)}`).textContent = next.size ? `(${next.size})` : "";
    if (kind === "champs") syncChampStrip();
    // While the panel is collapsed to the selection, a deselected name has to
    // leave immediately, so rebuild the grid instead of only updating counts.
    if (state.onlySel[kind]) renderPanel(kind);
    else syncOnlySelected(kind);
    apply();
  }

  function panelAll(kind) {
    $(`pg${cap(kind)}`).querySelectorAll("input").forEach((i) => { i.checked = true; });
    updateSel(kind);
  }

  function panelNone(kind) {
    $(`pg${cap(kind)}`).querySelectorAll("input").forEach((i) => { i.checked = false; });
    updateSel(kind);
  }

  function resetPanels() {
    for (const p of state.panels) {
      state.sel[p.kind] = new Set();
      state.onlySel[p.kind] = false;
      $(`sc${p.id}`).textContent = "";
    }
  }

  function activeFilterCount() {
    let n = 0;
    for (const p of state.panels) {
      if (state.sel[p.kind].size) n++;
      if ($(`ps${p.id}`) && $(`ps${p.id}`).value.trim()) n++;
    }
    if (state.query.trim()) n++;
    if (boardmode() && state.refSrc) n++;
    if ($("fYear").value) n++;
    if ($("fSort").value !== "new") n++;
    return n;
  }

  function hasActiveFilters() {
    return activeFilterCount() > 0;
  }

  // The clear button only exists while something is actually filtered, so it
  // cannot be clicked when there is nothing to reset.
  function syncClear() {
    const n = activeFilterCount();
    const clear = $("clearbtn");
    if (clear) clear.hidden = n === 0;
    const badge = $("filterCount");
    if (badge) {
      badge.textContent = n;
      badge.hidden = n === 0;
    }
    $("filterBtn").classList.toggle("has-filters", n > 0);
    $("qClear").hidden = !state.query;
  }

  // Filters live in the URL too: ?game=lol&f=vibe:Cute|kind:Monster&q=star
  // so a filtered view can be bookmarked or sent to someone.
  let restoringFilters = false;

  function writeFilterUrl() {
    if (restoringFilters) return;
    const p = new URLSearchParams(location.search);
    const q = state.query.trim();
    if (q) p.set("q", q);
    else p.delete("q");
    if (boardmode() && state.refSrc) p.set("src", state.refSrc);
    else p.delete("src");
    const sort = $("fSort").value;
    if (sort !== "new") p.set("sort", sort);
    else p.delete("sort");
    const year = $("fYear").value;
    if (year) p.set("y", year);
    else p.delete("y");
    const picked = [];
    for (const panel of state.panels) {
      for (const value of state.sel[panel.kind]) picked.push(`${panel.kind}:${value}`);
    }
    if (picked.length) p.set("f", picked.join("|"));
    else p.delete("f");
    history.replaceState(null, "", `${location.pathname}?${p}`);
  }

  function restoreFilters() {
    const p = new URLSearchParams(location.search);
    restoringFilters = true;
    const q = p.get("q");
    if (q) {
      state.query = q;
      $("q").value = q;
    }
    const src = p.get("src");
    if (src && boardmode()) {
      state.refSrc = src;
      syncRefSources();
    }
    const sort = p.get("sort");
    if (sort && $("fSort").querySelector(`option[value="${sort}"]`)) $("fSort").value = sort;
    const year = p.get("y");
    if (year && $("fYear").querySelector(`option[value="${year}"]`)) $("fYear").value = year;
    const f = p.get("f");
    if (f) {
      for (const pair of f.split("|")) {
        const cut = pair.indexOf(":");
        if (cut < 0) continue;
        const kind = pair.slice(0, cut);
        const value = pair.slice(cut + 1);
        if (state.sel[kind]) state.sel[kind].add(value);
      }
    }
    restoringFilters = false;
  }

  function apply() {
    syncClear();
    if (boardmode()) return applyRef();
    const year = $("fYear").value;
    const sort = $("fSort").value;
    const words = tokenize(state.query);

    // Within a panel the values are alternatives (OR); across panels every
    // chosen panel has to match (AND), so Kind=Monster + Vibe=Cute works.
    const base = state.skins.filter((s) => {
      if (s._dup) return false;
      for (const p of state.panels) {
        const sel = state.sel[p.kind];
        if (sel.size && !matches(s, p.kind, sel)) return false;
      }
      if (year && String(s._year) !== year) return false;
      return true;
    });
    // Exact search first: every word has to appear. If that finds nothing, fall
    // back to any word, so a half-remembered query still surfaces the record.
    const strict = words.length ? base.filter((s) => words.every((w) => wordHit(s, w))) : base;
    state.partialSearch = words.length > 0 && strict.length === 0;
    let list = strict.length || !words.length ? strict : base.filter((s) => words.some((w) => wordHit(s, w)));

    const cmpDate = (a, b) => {
      if (a === b) return 0;
      if (a == null) return 1;
      if (b == null) return -1;
      return a < b ? -1 : 1;
    };
    const byDate = (rev) => (a, b) => {
      const c = rev ? cmpDate(a._date, b._date) : cmpDate(b._date, a._date);
      return c || a._label.localeCompare(b._label);
    };
    switch (sort) {
      case "old": list.sort(byDate(true)); break;
      case "new": list.sort(byDate(false)); break;
      case "az": list.sort((a, b) => a.ch.localeCompare(b.ch) || a._label.localeCompare(b._label)); break;
      case "za": list.sort((a, b) => b.ch.localeCompare(a.ch) || a._label.localeCompare(b._label)); break;
    }

    state.filtered = list;
    state.shown = 0;
    grid.innerHTML = "";
    empty.hidden = list.length !== 0;
    const ep = empty.querySelector("p");
    if (ep) ep.textContent = "No skins match your filters.";
    more.hidden = true;
    $("drawerApply").textContent = `Show ${list.length.toLocaleString()} ${list.length === 1 ? "result" : "results"}`;
    writeFilterUrl();
    renderStep();
  }

  // The board filters like the game libraries (panels AND, values OR) plus one
  // free-text box over everything printed on the record, and a library chip.
  // Stills are grouped by their source video, so the wall reads as contact
  // sheets and "newest first" means newest *source*, not the item with the most
  // stills.
  function applyRef() {
    const words = tokenize(state.query);
    const sort = $("fSort").value;
    const base = state.skins.filter((s) => {
      if (state.refSrc && s._src !== state.refSrc) return false;
      for (const p of state.panels) {
        const sel = state.sel[p.kind];
        if (sel.size && !matches(s, p.kind, sel)) return false;
      }
      return true;
    });
    const strict = words.length ? base.filter((s) => words.every((w) => wordHit(s, w))) : base;
    state.partialSearch = words.length > 0 && strict.length === 0;
    const list = strict.length || !words.length ? strict : base.filter((s) => words.some((w) => wordHit(s, w)));

    const groups = new Map();
    for (const s of list) {
      const key = s._group || "paintings";
      let group = groups.get(key);
      if (!group) {
        group = { group: s._group || null, items: [] };
        groups.set(key, group);
      }
      group.items.push(s);
    }
    const grouped = [...groups.values()].filter((g) => g.group);
    const rest = [...groups.values()].filter((g) => !g.group);
    // A board can rank its source sets (the extracted frames lead any
    // ImagineMore stills). Sources without a `pri` all rank at zero.
    const pri = (g) => (g.group && g.group.pri) || 0;
    const fy = (g) => {
      const y = g.group ? yearOfText(g.group.y) : null;
      return y == null ? null : y;
    };
    // Undated sources go last in both directions rather than sorting as year 0.
    const dated = grouped.filter((g) => fy(g) != null);
    const undated = grouped.filter((g) => fy(g) == null);
    switch (sort) {
      case "old":
        dated.sort((a, b) => pri(a) - pri(b) || fy(a) - fy(b) || a.group.t.localeCompare(b.group.t));
        grouped.splice(0, grouped.length, ...dated, ...undated);
        break;
      case "az":
        grouped.sort((a, b) => a.group.t.localeCompare(b.group.t));
        break;
      case "za":
        grouped.sort((a, b) => b.group.t.localeCompare(a.group.t));
        break;
      default:
        dated.sort((a, b) => pri(a) - pri(b) || fy(b) - fy(a) || a.group.t.localeCompare(b.group.t));
        grouped.splice(0, grouped.length, ...dated, ...undated);
    }
    if (sort === "az" || sort === "za") {
      rest.sort((a, b) => a.items[0]._label.localeCompare(b.items[0]._label) * (sort === "az" ? 1 : -1));
    }
    const ordered = [...grouped, ...rest];
    state.refGroups = ordered;
    const flat = ordered.flatMap((g) => g.items);
    const nouns = BOARDS[state.game].noun;

    state.filtered = flat;
    state.refRows = layoutRefRows(flat);
    state.shown = 0;
    grid.innerHTML = "";
    empty.hidden = list.length !== 0;
    const ep = empty.querySelector("p");
    if (ep) ep.textContent = "Nothing on the board matches that.";
    more.hidden = true;
    $("refcount").textContent = `${flat.length.toLocaleString()} ${flat.length === 1 ? nouns[0] : nouns[1]}`;
    $("refcount").hidden = !state.query.trim() && !state.refSrc;
    $("drawerApply").textContent = `Show ${flat.length.toLocaleString()} ${flat.length === 1 ? "result" : "results"}`;
    writeFilterUrl();
    renderStep();
  }

  // --- Global search --------------------------------------------------------
  // One index over every catalogue, built on first open. Records keep a target
  // so a result can open the exact library and lightbox, not just a lookalike.
  async function loadGlobalIndex() {
    if (state.gIndex) return state.gIndex;
    if (state.gLoading) return state.gLoading;
    state.gLoading = (async () => {
      const [lol, wr, lor, wukong, phantom, ref] = await Promise.all([
        fetchGame("lol"),
        fetchGame("wr"),
        fetchGame("lor"),
        fetchBoard("wukong"),
        fetchBoard("phantom"),
        fetchBoard("ref"),
      ]);
      const out = [];
      const addSkins = (game, label, d) => {
        for (let i = 0; i < (d.skins || []).length; i++) {
          const r = precompute(d.skins[i], i, game);
          const desc = tokenize([r.cap, Object.values(r.sc || {}).flat().join(" ")].join(" "));
          out.push({
            lib: game,
            libLabel: label,
            label: `${r.ch} - ${r._label}`,
            sub: [(r.set || [])[0], (r.art || [])[0]].filter(Boolean).join(" \u00b7 "),
            img: r.img,
            thumb: r.t,
            words: r._words,
            padded: r._padded,
            descWords: new Set(desc),
            descPadded: " " + desc.join(" ") + " ",
            labelWords: new Set(tokenize(`${r.ch} ${r._label}`)),
            record: r,
            target: { game, champ: r.ch, skin: r.s },
          });
        }
      };
      const addBoard = (key, label, d) => {
        const groups = d.groups || d.films || [];
        for (let i = 0; i < (d.items || []).length; i++) {
          const r = precomputeRef(d.items[i], i, groups);
          const desc = tokenize([r._item.cap, Object.values(r._item.sc || {}).flat().join(" ")].join(" "));
          out.push({
            lib: key,
            libLabel: label,
            label: r._label,
            sub: [r.ch, r._date].filter(Boolean).join(" \u00b7 "),
            img: r.img,
            thumb: r.t,
            words: r._words,
            padded: r._padded,
            descWords: new Set(desc),
            descPadded: " " + desc.join(" ") + " ",
            labelWords: new Set(tokenize(r._label)),
            record: r,
            target: { board: key, key: r._key },
          });
        }
      };
      addSkins("lol", "League of Legends", lol);
      addSkins("wr", "Wild Rift", wr);
      addSkins("lor", "Legends of Runeterra", lor);
      addBoard("wukong", "Black Myth: Wukong", wukong);
      addBoard("phantom", "Phantom Blade Zero", phantom);
      addBoard("ref", "Reference", ref);
      state.gIndex = out;
      state.gLoading = null;
      return out;
    })();
    return state.gLoading;
  }

  // Every word that appears scores; records with all words and a label hit
  // outrank records with one stray word. This is deliberately not strict: a
  // half-remembered query should still surface something.
  function scoreGlobal(rec, words, phrase) {
    const bag = state.gDescOnly ? rec.descWords : rec.words;
    const padded = state.gDescOnly ? rec.descPadded : rec.padded;
    let hits = 0;
    let score = 0;
    for (const w of words) {
      if (setHit(bag, w)) {
        hits++;
        score += 1;
      }
    }
    if (!hits) return 0;
    if (hits === words.length) score += 5;
    if (phrase.length > 1 && padded.includes(" " + phrase + " ")) score += 6;
    // Titles are deliberately left out of descriptions-only mode.
    if (!state.gDescOnly) {
      for (const w of words) if (setHit(rec.labelWords, w)) score += 2;
    }
    return score;
  }

  function globalMatches(q) {
    const words = tokenize(q);
    if (!words.length) return [];
    const phrase = words.join(" ");
    const scored = [];
    for (const rec of state.gIndex || []) {
      if (state.gLib && rec.lib !== state.gLib) continue;
      const score = scoreGlobal(rec, words, phrase);
      if (score) scored.push({ rec, score });
    }
    scored.sort((a, b) => b.score - a.score || a.rec.label.localeCompare(b.rec.label));
    return scored.map((x) => x.rec);
  }

  function syncDescBtn() {
    const b = $("gallDesc");
    if (!b) return;
    b.classList.toggle("on", state.gDescOnly);
    b.setAttribute("aria-pressed", String(state.gDescOnly));
  }

  function renderGlobalLibs() {
    const host = $("gallLibs");
    host.innerHTML = "";    const counts = new Map();
    for (const r of state.gIndex || []) counts.set(r.lib, (counts.get(r.lib) || 0) + 1);
    const choices = [["", "All", state.gIndex ? state.gIndex.length : 0]]
      .concat(GLOBAL_LIBS.map((l) => [l.key, l.label, counts.get(l.key) || 0]));
    for (const [key, label, n] of choices) {
      const b = document.createElement("button");
      b.type = "button";
      b.dataset.lib = key;
      b.textContent = label;
      const c = document.createElement("span");
      c.className = "n";
      c.textContent = n.toLocaleString();
      b.append(c);
      b.classList.toggle("on", state.gLib === key);
      b.addEventListener("click", () => {
        state.gLib = key;
        renderGlobalLibs();
        renderGlobal();
      });
      host.appendChild(b);
    }
  }

  function globalCard(res, i) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "gcard";
    const img = document.createElement("img");
    img.loading = "lazy";
    setThumb(img, thumbAt(res.thumb || res.img, 360), res.img);
    img.alt = res.label;
    const meta = document.createElement("span");
    meta.className = "gmeta";
    const lib = document.createElement("span");
    lib.className = "glib";
    lib.textContent = res.libLabel;
    const label = document.createElement("span");
    label.className = "glabel";
    label.textContent = res.label;
    const sub = document.createElement("span");
    sub.className = "gsub";
    sub.textContent = res.sub || "";
    meta.append(lib, label, sub);
    b.append(img, meta);
    b.addEventListener("click", () => openGlobalPreview(i));
    return b;
  }

  function renderGlobalStep() {
    const host = $("gallGrid");
    const next = Math.min(state.gResults.length, state.gShown + 60);
    for (let i = state.gShown; i < next; i++) host.appendChild(globalCard(state.gResults[i], i));
    state.gShown = next;
    $("gallMore").hidden = state.gShown >= state.gResults.length;
  }

  const TAG_LABELS = {
    scene: "Scenes",
    setting: "Setting",
    atmosphere: "Light & weather",
    framing: "Framing",
    mood: "Mood",
    subject: "Subject",
    action: "Action",
    objects: "Objects",
    colors: "Colors",
    age: "Age",
    vibe: "Vibe",
    kind: "Kind",
    species: "Species",
    gender: "Gender",
    region: "Region",
    class: "Class",
    director: "Director",
    cinematographer: "Cinematography",
    designer: "Production design",
    genre: "Genre",
    country: "Country",
    artist: "Artist",
    movement: "Movement",
    decade: "Decade",
  };

  function renderGlobal() {
    const q = $("gallQ").value.trim();
    const status = $("gallStatus");
    if (!q) {
      $("gallGrid").innerHTML = "";
      $("gallMore").hidden = true;
      status.textContent = state.gIndex
        ? `Search ${state.gIndex.length.toLocaleString()} records across ${GLOBAL_LIBS.length} libraries.`
        : "Loading every library\u2026";
      return;
    }
    state.gResults = globalMatches(q);
    state.gShown = 0;
    $("gallGrid").innerHTML = "";
    const total = state.gResults.length;
    const libs = new Set(state.gResults.map((r) => r.lib)).size;
    status.textContent = total
      ? `${total.toLocaleString()} match${total === 1 ? "" : "es"} in ${libs} librar${libs === 1 ? "y" : "ies"}${state.gDescOnly ? " \u00b7 descriptions only" : ""}`
      : "No match. Try fewer or broader words.";
    renderGlobalStep();
  }

  // The search has its own viewer: clicking a result opens the frame large and
  // the arrows walk the result set, so the search stays the context. The
  // library is one button away, not the default.
  let gpvLastFocus = null;

  function openGlobalPreview(idx) {
    if (!state.gResults.length) return;
    state.gPreview = state.gResults;
    state.gIdx = idx;
    gpvLastFocus = document.activeElement;
    renderGlobalPreview();
    $("gpv").hidden = false;
    document.body.style.overflow = "hidden";
    $("gpvClose").focus();
  }

  function closeGlobalPreview() {
    const el = $("gpv");
    if (el.hidden) return;
    el.hidden = true;
    document.body.style.overflow = $("gall").hidden ? "" : "hidden";
    if (gpvLastFocus && document.contains(gpvLastFocus)) gpvLastFocus.focus();
    gpvLastFocus = null;
  }

  function stepGlobal(delta) {
    const n = state.gPreview.length;
    if (!n) return;
    state.gIdx = (state.gIdx + delta + n) % n;
    renderGlobalPreview();
  }

  function renderGlobalPreview() {
    const res = state.gPreview[state.gIdx];
    if (!res) return;
    const img = $("gpvImg");
    img.alt = res.label;
    const thumb = thumbAt(res.thumb || res.img, 1200);
    img.src = thumb || res.img;
    // Swap in the original once it decodes, like the library lightbox.
    const full = new Image();
    full.onload = () => {
      if (state.gPreview[state.gIdx] === res) img.src = full.src;
    };
    full.src = res.img;

    $("gpvLib").textContent = res.libLabel;
    $("gpvName").textContent = res.label;
    $("gpvSub").textContent = res.sub || "";
    $("gpvPos").textContent = `${state.gIdx + 1} / ${state.gPreview.length.toLocaleString()}`;

    const info = $("gpvInfo");
    info.innerHTML = "";
    const rec = res.record;
    if (rec) {
      const rows = [];
      for (const [k, v] of Object.entries(rec.tags || {})) {
        if (v && v.length) rows.push([TAG_LABELS[k] || k, v.join(", ")]);
      }
      if (rec._item && rec._item.ts != null) rows.push(["Timecode", timecode(rec._item.ts)]);
      const cap = rec.cap || (rec._item && rec._item.cap);
      if (cap) rows.push(["Caption", cap]);
      for (const [k, v] of rows) {
        const dt = document.createElement("dt");
        dt.textContent = k;
        const dd = document.createElement("dd");
        dd.textContent = v;
        info.append(dt, dd);
      }
    }
    $("gpvPrev").disabled = state.gPreview.length < 2;
    $("gpvNext").disabled = state.gPreview.length < 2;
  }

  async function openGlobal(q = "", previewIdx = null) {
    const el = $("gall");
    if (!el.hidden) return;
    el.hidden = false;
    document.body.style.overflow = "hidden";
    $("gallQ").value = q;
    $("gallQ").focus();
    syncDescBtn();
    renderGlobalLibs();
    renderGlobal();
    if (!state.gIndex) {
      try {
        await loadGlobalIndex();
      } catch (e) {
        $("gallStatus").textContent = "Could not load every library: " + e.message;
        return;
      }
      renderGlobalLibs();
      renderGlobal();
    }
    if (previewIdx != null && state.gResults.length) {
      openGlobalPreview(Math.max(0, Math.min(previewIdx, state.gResults.length - 1)));
    }
  }

  function closeGlobal() {
    closeGlobalPreview();
    const el = $("gall");
    if (el.hidden) return;
    el.hidden = true;
    document.body.style.overflow = lb.hidden ? "" : "hidden";
  }

  async function openGlobalResult(res) {
    closeGlobalPreview();
    closeGlobal();
    try {
      if (res.target.board) {
        await loadBoardData(res.target.board);
        const idx = state.filtered.findIndex((s) => s._key === res.target.key);
        if (idx >= 0) openLightbox(idx);
      } else {
        await load(res.target.game);
        let idx = state.filtered.findIndex((s) => s.ch === res.target.champ && s.s === res.target.skin);
        if (idx < 0) {
          // A byte-identical duplicate is hidden behind its primary card.
          const target = state.skins.find((s) => s.ch === res.target.champ && s.s === res.target.skin);
          if (target && target._dup) {
            const primary = state.skins.find((p) => p._also && p._also.includes(target));
            if (primary) idx = state.filtered.findIndex((s) => s._key === primary._key);
          }
        }
        if (idx >= 0) openLightbox(idx);
      }
    } catch (e) {
      toast("Failed to open: " + e.message);
    }
  }

  // Justified rows: each row is filled until the images would be shorter than
  // the target height, then scaled to exactly fill the width. That keeps the
  // artwork's own ratios (a 2.39:1 frame stays wide) and gives the board its
  // edge-to-edge look without leaving a ragged bottom.
  function layoutRefRows(list) {
    const cs = getComputedStyle(grid);
    const width =
      grid.clientWidth - parseFloat(cs.paddingLeft || 0) - parseFloat(cs.paddingRight || 0) || 1200;
    const target =
      width < 700
        ? ROW_TARGET_SMALL
        : state.density === "s"
          ? 190
          : state.density === "l"
            ? 360
            : ROW_TARGET;
    const rows = [];
    let i = 0;
    while (i < list.length) {
      const film = list[i]._group;
      let count = 1;
      while (i + count < list.length && list[i + count]._group === film) count++;
      if (film) rows.push({ type: "head", rec: list[i], count });
      let k = i;
      while (k < i + count) {
        let sum = 0;
        let j = k;
        let h = target;
        while (j < i + count) {
          sum += list[j]._ar;
          j++;
          h = (width - ROW_GAP * (j - k - 1)) / sum;
          if (h <= target) break;
        }
        rows.push({ type: "row", start: k, end: j, h: Math.max(80, Math.min(h, target * 1.6)) });
        k = j;
      }
      i += count;
    }
    return rows;
  }

  function matches(rec, kind, sel) {
    if (kind === "champs") return sel.has(rec.ch);
    if (kind === "themes") return (rec.set || []).some((t) => sel.has(t));
    if (kind === "artists") return (rec.art || []).some((a) => sel.has(a));
    return tagValues(rec, kind).some((v) => sel.has(v));
  }

  function renderStep() {
    if (boardmode()) return renderRefRows();
    const next = Math.min(state.filtered.length, state.shown + STEP);
    for (let i = state.shown; i < next; i++) grid.appendChild(makeCard(state.filtered[i], i));
    state.shown = next;
    more.hidden = state.shown >= state.filtered.length;
    sentinel().style.display = more.hidden ? "none" : "block";
  }

  function renderRefRows(max = state.shown + 12) {
    const rows = state.refRows;
    const next = Math.min(rows.length, max);
    for (let i = state.shown; i < next; i++) {
      const row = rows[i];
      if (row.type === "head") {
        grid.appendChild(makeRefHead(row));
        continue;
      }
      const el = document.createElement("div");
      el.className = "rrow";
      el.style.height = row.h + "px";
      for (let k = row.start; k < row.end; k++) el.appendChild(makeCard(state.filtered[k], k));
      grid.appendChild(el);
    }
    state.shown = next;
    more.hidden = state.shown >= rows.length;
    sentinel().style.display = more.hidden ? "none" : "block";
  }

  let sentinelEl = null;
  function sentinel() {
    if (!sentinelEl) {
      sentinelEl = document.createElement("div");
      sentinelEl.id = "sentinel";
      // A sibling of the grid, not a grid item: inside the grid it would take a
      // cell and push the next batch of cards out of alignment.
      grid.after(sentinelEl);
      new IntersectionObserver((es) => { if (es[0].isIntersecting && !more.hidden) renderStep(); }, { rootMargin: "900px" })
        .observe(sentinelEl);
    }
    return sentinelEl;
  }

  function resText(rec) {
    return rec.w && rec.h ? `${rec.w}\u00d7${rec.h}` : "";
  }

  function makeCard(rec, idx) {
    if (rec._ref) return makeRefCard(rec, idx);
    const card = document.createElement("button");
    card.type = "button";
    card.className = "card";
    card.dataset.idx = idx;
    card.setAttribute("aria-label", `${rec.ch} - ${rec._label}`);

    const imgWrap = document.createElement("span");
    imgWrap.className = "imgwrap";
    if (resText(rec)) {
      const res = document.createElement("span");
      res.className = "res";
      res.textContent = resText(rec);
      imgWrap.appendChild(res);
    }
    if (rec.img) {
      const img = document.createElement("img");
      img.loading = "lazy";
      setThumb(img, thumbAt(rec.t || rec.img, 420), rec.img);
      img.alt = `${rec._label} — ${rec.ch} splash art`;
      imgWrap.appendChild(img);
    } else {
      const ph = document.createElement("span");
      ph.className = "noart";
      ph.textContent = "No artwork on the wiki";
      imgWrap.appendChild(ph);
    }
    card.appendChild(imgWrap);

    const meta = document.createElement("span");
    meta.className = "meta";
    const name = document.createElement("span");
    name.className = "name";
    name.textContent = `${rec.ch} - ${rec._label}`;
    const sub = document.createElement("span");
    sub.className = "sub";
    const bits = [(rec.set || []).join(", ") || "", (rec.art || [])[0] || ""].filter(Boolean);
    if (rec._dupCount) bits.push(`Shared by ${rec._dupCount + 1} skins`);
    sub.textContent = bits.join(" · ");
    meta.append(name, sub);
    card.appendChild(meta);
    card.appendChild(buildSaveButton(rec));

    card.addEventListener("click", () => openLightbox(idx));
    card.addEventListener("mousedown", (e) => {
      if (e.button !== 1) return;
      e.preventDefault();
    });
    card.addEventListener("auxclick", (e) => {
      if (e.button !== 1) return;
      e.preventDefault();
      window.open(rec.img, "_blank", "noopener");
    });
    return card;
  }

  function makeRefHead(row) {
    const g = row.rec._group;
    const el = document.createElement("div");
    el.className = "rgroup";
    const title = document.createElement("h3");
    title.textContent = g.t;
    const meta = document.createElement("span");
    const by = (g.dir && g.dir[0]) || g.ch || "";
    meta.textContent = [g.y, by, g.len, `${row.count} still${row.count === 1 ? "" : "s"}`]
      .filter(Boolean)
      .join("  \u00b7  ");
    el.append(title, meta);
    // A game still's group header links straight to the upload it was cut from.
    if (row.rec._src === "game" && g.u) {
      const a = document.createElement("a");
      a.href = g.u;
      a.target = "_blank";
      a.rel = "noopener";
      a.textContent = "Watch source";
      el.append(a);
    }
    return el;
  }

  // A board tile: no chrome, no caption until hovered.
  function makeRefCard(rec, idx) {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "rcard";
    card.dataset.idx = idx;
    card.style.flex = `${rec._ar} 1 0`;
    card.setAttribute("aria-label", `${rec._label}${rec.ch ? " - " + rec.ch : ""}`);

    const img = document.createElement("img");
    img.loading = "lazy";
    setThumb(img, rec.t, rec.img);
    img.alt = rec._label;
    card.appendChild(img);

    const ov = document.createElement("span");
    ov.className = "rov";
    const t = document.createElement("span");
    t.className = "rt";
    const sub = document.createElement("span");
    sub.className = "rs";
    const group = rec._group;
    const isGame = rec._src === "game";
    if (isGame) {
      // The frame's whole identity is where it sits in the upload.
      t.textContent = timecode(rec._item.ts);
      sub.textContent = (rec.tags.channel || []).join(", ");
    } else if (!group) {
      t.textContent = rec._label;
      sub.textContent = [rec._item.cr, rec._item.y, rec._item.tag].filter(Boolean).join(" · ");
    }
    // Film stills need no per-tile caption: the group header above them already
    // names the film, the year and the director.
    if (!group || isGame) {
      ov.append(t, sub);
      card.appendChild(ov);
    }
    card.appendChild(buildSaveButton(rec));

    card.addEventListener("click", () => openLightbox(idx));
    card.addEventListener("mousedown", (e) => {
      if (e.button !== 1) return;
      e.preventDefault();
    });
    card.addEventListener("auxclick", (e) => {
      if (e.button !== 1) return;
      e.preventDefault();
      window.open(rec.img, "_blank", "noopener");
    });
    return card;
  }

  function loadLbImage(rec) {
    const img = $("lbImg");
    const bar = $("lbLoadBar");
    const noArt = $("lbNoArt");
    bar.classList.remove("done");
    curFull = rec.img;
    resetZoom();

    img.onload = null;
    img.onerror = null;

    if (!rec.img) {
      bar.classList.remove("active");
      img.hidden = true;
      img.removeAttribute("src");
      noArt.hidden = false;
      return;
    }
    img.hidden = false;
    noArt.hidden = true;

    const full = document.createElement("img");
    full.src = rec.img;
    full.onload = () => {
      bar.classList.add("done");
      setTimeout(() => bar.classList.remove("active", "done"), 2000);
      // The sharp copy replaces the thumbnail in place: same art, same aspect,
      // same element, so whatever zoom the reader already dialed in survives.
      img.src = full.src;
      remeasure();
    };
    // The 1200px thumb 404s on a renamed file while the original still loads,
    // so only the original's failure means the art is really gone.
    full.onerror = () => {
      bar.classList.remove("active");
      img.hidden = true;
      img.removeAttribute("src");
      noArt.hidden = false;
    };

    img.src = thumbAt(rec.t || rec.img, 1200);
    bar.classList.add("active");
  }

  // Images open in place and leave the URL alone; stepping keeps lightbox focus.
  let lastFocus = null;

  // Metadata is grouped so the eye can scan it: identity, artwork, dates.
  function renderInfo(info, groups) {
    info.innerHTML = "";
    for (const [title, rows] of groups) {
      const visible = rows.filter(([, v]) => v);
      if (!visible.length) continue;
      const head = document.createElement("dt");
      head.className = "lb-sec";
      head.textContent = title;
      info.appendChild(head);
      for (const [k, v] of visible) {
        const dd = document.createElement("dd");
        dd.textContent = v;
        if (!k) {
          dd.style.gridColumn = "1 / -1";
        } else {
          const dt = document.createElement("dt");
          dt.textContent = k;
          info.appendChild(dt);
        }
        if (k === "Resolution") dd.id = "lbRes";
        info.appendChild(dd);
      }
    }
  }

  function openLightbox(idx) {
    state.lbIdx = idx;
    const rec = state.filtered[idx];
    const label = rec._label;
    const wasHidden = lb.hidden;
    if (wasHidden) lastFocus = document.activeElement;

    if (rec._ref) return openRefLightbox(rec, idx, wasHidden);

    $("lbName").textContent = `${rec.ch} - ${label}`;
    $("lbChamp").textContent = rec.ch;
    $("lbPos").textContent = `${idx + 1} / ${state.filtered.length.toLocaleString()}`;

    const info = $("lbInfo");
    const t = rec.tags || {};
    renderInfo(info, [
      [
        "Champion",
        [
          ["Kind", (t.kind || []).join(", ")],
          ["Species", (t.species || []).join(", ")],
          ["Gender", (t.gender || []).join(", ")],
          ["Region", (t.region || []).join(", ")],
          ["Class", (t.class || []).join(", ")],
        ],
      ],
      [
        "Artwork",
        [
          ["Vibes", (t.vibe || []).join(", ")],
          ["Themes", (rec.set || []).join(", ")],
          ["Artists", (rec.art || []).join(", ")],
          ["Chromas", rec.cr > 0 ? `${rec.cr} chromas` : "None"],
          ["Also used by", rec._also ? rec._also.map((r) => `${r._label} (${r.ch})`).join(", ") : ""],
        ],
      ],
      [
        "Dates",
        [
          ["Artwork", rec.d],
          ["Release", rec.r],
          ["Resolution", resText(rec) ? `${resText(rec)} px` : ""],
        ],
      ],
    ]);

    // The side panel always starts on the newest artwork, so the highlighted
    // version button and the loaded image cannot drift apart.
    rec._curVer = 0;
    loadLbImage(rec);

    renderVersions(rec);
    renderNearby(idx);
    syncLbSave(rec);

    lb.hidden = false;
    document.body.style.overflow = "hidden";
    writeUrl(rec.ch, rec.s);
    if (wasHidden) $("lbClose").focus();
  }

  // The board's detail view reuses the splash lightbox: same zoom lens, same
  // arrow keys. Only the metadata block and the title differ.
  function openRefLightbox(rec, idx, wasHidden) {
    const g = rec._group;
    const tg = rec.tags || {};
    const isGame = rec._src === "game";
    $("lbName").textContent = rec._label;
    $("lbChamp").textContent = isGame
      ? (tg.studio || []).join(", ")
      : (tg.director || []).join(", ") || (tg.artist || []).join(", ");
    $("lbPos").textContent = `${idx + 1} / ${state.filtered.length.toLocaleString()}`;

    const scene = [
      "Scene",
      [
        ["Place", (tg.scene || []).join(", ")],
        ["Light", (tg.atmosphere || []).join(", ")],
        ["Mood", (tg.mood || []).join(", ")],
      ],
    ];
    const info = $("lbInfo");
    const groups = isGame
      ? [
          [
            "Game",
            [
              ["Title", rec._item.name || ""],
              ["Studio", (tg.studio || []).join(", ")],
              ["Released", rec._item.y],
              ["Aspect", rec._item.ar ? `${rec._item.ar}:1` : ""],
            ],
          ],
          [
            "Source frame",
            [
              ["Video", g && g.t],
              ["Channel", g && g.ch],
              ["Uploaded", g && g.up],
              ["Length", g && g.len],
              ["Timecode", timecode(rec._item.ts)],
            ],
          ],
          scene,
        ]
      : g
        ? [
            [
              "Film",
              [
                ["Director", (tg.director || []).join(", ")],
                ["Cinematography", (tg.cinematographer || []).join(", ")],
                ["Production design", (tg.designer || []).join(", ")],
                ["Genre", (tg.genre || []).join(", ")],
                ["Country", (tg.country || []).join(", ")],
                ["Year", g.y],
                ["Aspect", g.ar],
              ],
            ],
            scene,
          ]
        : [
            [
              "Artwork",
              [
                ["Artist", (tg.artist || []).join(", ")],
                ["Movement", (tg.movement || []).join(", ")],
                ["Year", rec._item.y],
              ],
            ],
            scene,
          ];
    if (rec._item.cap) groups.push(["Caption", [["", rec._item.cap]]]);
    renderInfo(info, groups);
    if (rec._page) {
      const dt = document.createElement("dt");
      dt.textContent = "Source";
      const dd = document.createElement("dd");
      const a = document.createElement("a");
      a.href = rec._page;
      a.target = "_blank";
      a.rel = "noopener";
      // The watch URL already ends in &t=<seconds>, so this lands on the frame.
      a.textContent = isGame ? `Jump to ${timecode(rec._item.ts)} on YouTube` : g ? "film-grab.com" : "imaginemore.art";
      dd.appendChild(a);
      info.append(dt, dd);
    }

    rec._curVer = 0;
    loadLbImage(rec);
    renderVersions(rec);
    renderNearby(idx);
    syncLbSave(rec);

    lb.hidden = false;
    document.body.style.overflow = "hidden";
    writeUrl(null, null);
    if (wasHidden) $("lbClose").focus();
  }

  function renderNearby(idx) {
    const host = $("lbNear");
    host.innerHTML = "";
    const total = state.filtered.length;
    if (total < 2) {
      $("lbNearSec").hidden = true;
      return;
    }
    $("lbNearSec").hidden = false;
    const start = Math.max(0, idx - 2);
    const end = Math.min(total, idx + 3);
    for (let i = start; i < end; i++) {
      const rec = state.filtered[i];
      const b = document.createElement("button");
      b.type = "button";
      b.className = "near" + (i === idx ? " on" : "");
      b.title = rec._label;
      const img = document.createElement("img");
      setThumb(img, thumbAt(rec.t || rec.img, 300), rec.img);
      img.alt = rec._label;
      b.appendChild(img);
      b.addEventListener("click", () => openLightbox(i));
      host.appendChild(b);
    }
  }

  function syncLbSave(rec) {
    const on = onBoard(rec._key);
    const btn = $("lbSave");
    btn.classList.toggle("on", on);
    btn.textContent = on ? "Saved" : "Save";
    btn.setAttribute("aria-pressed", String(on));
  }

  function renderVersions(rec) {
    const box = $("lbVersGrid");
    box.innerHTML = "";
    const vers = versions(rec);
    $("lbVers").hidden = vers.length <= 1;
    if (vers.length <= 1) return;
    vers.forEach((v, i) => {
      const b = document.createElement("button");
      b.className = "vbtn";
      if (i === rec._curVer) b.classList.add("on");
      b.title = v.l;
      const src = thumbAt(v.t || v.img, 420);
      if (src) {
        const im = document.createElement("img");
        im.loading = "lazy";
        setThumb(im, src, v.img);
        im.alt = v.l;
        b.append(im);
      }
      const sp = document.createElement("span");
      sp.textContent = v.l;
      const d = document.createElement("i");
      d.textContent = v.d || "";
      b.append(sp, d);
      b.addEventListener("click", () => setVersion(rec, i, b));
      box.appendChild(b);
    });
  }

  const versions = (rec) =>
    [{ l: "Newest", d: rec.d, img: rec.img, t: rec.t, w: rec.w, h: rec.h }, ...(rec.v || [])];

  function setVersion(rec, i, el) {
    const v = versions(rec)[i];
    if (!v) return;
    rec._curVer = i;
    loadLbImage(v);
    const res = $("lbRes");
    if (res) res.textContent = v.w && v.h ? `${v.w}\u00d7${v.h} px` : "";
    $("lbVersGrid").querySelectorAll(".vbtn").forEach((b) => b.classList.remove("on"));
    el.classList.add("on");
  }

  function closeLightbox() {
    if (state.lbIdx < 0) return;
    lb.hidden = true;
    document.body.style.overflow = "";
    state.lbIdx = -1;
    resetZoom();
    writeUrl(null);
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
    lastFocus = null;
  }

  function step(delta) {
    const nxt = (state.lbIdx + delta + state.filtered.length) % state.filtered.length;
    openLightbox(nxt);
  }

  // --- URL state -------------------------------------------------------------
  // A shared link opens the same game and skin: ?game=lor&champ=Jinx&skin=Project
  // The board shares a frame instead: ?game=ref&r=film:Bullet_Train_01.jpg
  function readUrl() {
    const p = new URLSearchParams(location.search);
    const game = p.get("game");
    const known = game && (Object.hasOwn(BOARDS, game) || Object.hasOwn(GAMES, game));
    return {
      game: known ? game : null,
      champ: p.get("champ"),
      skin: p.get("skin"),
      ref: p.get("r"),
      all: p.get("all"),
      g: p.get("g"),
      desc: p.get("desc"),
    };
  }

  function writeUrl(champ, skin) {
    const p = new URLSearchParams(location.search);
    p.set("game", state.game || DEFAULT_GAME);
    p.delete("champ");
    p.delete("skin");
    p.delete("r");
    p.delete("all");
    p.delete("g");
    p.delete("desc");
    if (champ && skin) {
      p.set("champ", champ);
      p.set("skin", skin);
    }
    if (boardmode() && state.lbIdx >= 0) p.set("r", state.filtered[state.lbIdx]._key);
    history.replaceState(null, "", `${location.pathname}?${p}`);
  }

  function syncUrl() {
    const u = readUrl();
    if (u.game && u.game !== state.game) {
      load(u.game).catch((e) => toast("Failed to load data: " + e.message));
      return;
    }
    const idx = boardmode()
      ? u.ref
        ? state.filtered.findIndex((s) => s._key === u.ref)
        : -1
      : u.champ && u.skin
        ? state.filtered.findIndex((s) => s.ch === u.champ && s.s === u.skin)
        : -1;
    if (idx >= 0) openLightbox(idx);
    else closeLightbox();
  }

  window.addEventListener("popstate", syncUrl);

  let toastTimer = null;
  function toast(msg) {
    const t = $("toast");
    t.textContent = msg;
    t.hidden = false;
    requestAnimationFrame(() => t.classList.add("show"));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.classList.remove("show"); }, 2600);
  }

  $("lbClose").addEventListener("click", closeLightbox);
  $("lbOpen").addEventListener("click", () => {
    if (curFull) window.open(curFull, "_blank", "noopener");
  });
  $("lbSave").addEventListener("click", () => {
    const rec = state.filtered[state.lbIdx];
    if (!rec) return;
    toggleSave(rec, null);
    syncLbSave(rec);
  });
  $("lbCopy").addEventListener("click", async () => {
    if (!curFull) return;
    try {
      await navigator.clipboard.writeText(curFull);
      toast("Image link copied");
    } catch {
      toast("Could not copy the link");
    }
  });
  $("lbPrev").addEventListener("click", () => step(-1));
  $("lbNext").addEventListener("click", () => step(1));
  lb.addEventListener("click", (e) => { if (e.target === lb) closeLightbox(); });

  function trapTab(e) {
    const items = [...lb.querySelectorAll("button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])")]
      .filter((el) => !el.disabled && el.offsetParent !== null);
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  document.addEventListener("keydown", (e) => {
    if (lb.hidden) return;
    if (e.key === "Escape") closeLightbox();
    else if (e.key === "ArrowLeft") step(-1);
    else if (e.key === "ArrowRight") step(1);
    else if (e.key === "i" || e.key === "I") $("lbInfoBtn").click();
    else if (e.key === "s" || e.key === "S") {
      const rec = state.filtered[state.lbIdx];
      if (rec) {
        toggleSave(rec, null);
        syncLbSave(rec);
      }
    }
    else if (e.key === "Tab") trapTab(e);
  });

  $("clearbtn").addEventListener("click", () => {
    for (const p of state.panels) $(`ps${p.id}`).value = "";
    resetPanels();
    $("fYear").value = "";
    $("fSort").value = "new";
    state.query = "";
    $("q").value = "";
    state.refSrc = "";
    if (boardmode()) syncRefSources();
    syncChampStrip();
    renderPanels();
    apply();
  });

  // One search box over every printed field: champion, skin, theme, artist,
  // crew, place, mood, caption. Re-filtering 35k records is cheap; rebuilding
  // the rows is not, hence the frame throttle.
  let searchRaf = 0;
  $("q").addEventListener("input", () => {
    state.query = $("q").value;
    if (searchRaf) return;
    searchRaf = requestAnimationFrame(() => {
      searchRaf = 0;
      syncClear();
      apply();
    });
  });
  $("qClear").addEventListener("click", () => {
    state.query = "";
    $("q").value = "";
    $("q").focus();
    syncClear();
    apply();
  });

  // --- Drawer -------------------------------------------------------------
  const drawer = $("drawer");
  const scrim = $("scrim");
  let drawerTimer = 0;

  function openDrawer() {
    clearTimeout(drawerTimer);
    drawer.classList.add("open");
    drawer.setAttribute("aria-hidden", "false");
    $("filterBtn").setAttribute("aria-expanded", "true");
    scrim.hidden = false;
    requestAnimationFrame(() => scrim.classList.add("on"));
    document.body.classList.add("locked");
  }

  function closeDrawer() {
    clearTimeout(drawerTimer);
    drawer.classList.remove("open");
    drawer.setAttribute("aria-hidden", "true");
    $("filterBtn").setAttribute("aria-expanded", "false");
    scrim.classList.remove("on");
    document.body.classList.remove("locked");
    drawerTimer = setTimeout(() => { scrim.hidden = true; }, 260);
  }

  function syncDrawerState() {
    if (state.view !== "browse") closeDrawer();
  }

  $("filterBtn").addEventListener("click", () => {
    if (drawer.classList.contains("open")) closeDrawer();
    else openDrawer();
  });
  $("drawerClose").addEventListener("click", closeDrawer);
  $("drawerApply").addEventListener("click", closeDrawer);
  scrim.addEventListener("click", () => {
    closeDrawer();
    closeBoard();
  });

  // --- Board panel ---------------------------------------------------------
  const board = $("board");

  function openBoard() {
    if (drawer.classList.contains("open")) closeDrawer();
    renderBoard();
    board.classList.add("open");
    board.setAttribute("aria-hidden", "false");
    $("boardBtn").setAttribute("aria-expanded", "true");
  }

  function closeBoard() {
    board.classList.remove("open");
    board.setAttribute("aria-hidden", "true");
    $("boardBtn").setAttribute("aria-expanded", "false");
  }

  // The board is not modal: you keep saving while it is open. Clicking the
  // library behind it closes it.
  document.addEventListener("pointerdown", (e) => {
    if (!board.classList.contains("open")) return;
    if (board.contains(e.target) || $("boardBtn").contains(e.target)) return;
    closeBoard();
  });

  $("boardBtn").addEventListener("click", () => {
    if (board.classList.contains("open")) closeBoard();
    else openBoard();
  });
  $("boardClose").addEventListener("click", closeBoard);
  $("boardClear").addEventListener("click", () => {
    if (!state.board.length) return;
    state.board = [];
    persistBoard();
    renderBoard();
  });
  $("boardCopy").addEventListener("click", async () => {
    if (!state.board.length) return;
    try {
      await navigator.clipboard.writeText(state.board.map((e) => e.img).join("\n"));
      toast(`${state.board.length} link${state.board.length === 1 ? "" : "s"} copied`);
    } catch {
      toast("Could not copy the links");
    }
  });

  $("density").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-density]");
    if (!b || b.dataset.density === state.density) return;
    state.density = b.dataset.density;
    applyDensity();
  });
  $("emptyClear").addEventListener("click", () => $("clearbtn").click());

  document.addEventListener("keydown", (e) => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
    if (!$("gpv").hidden) {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        stepGlobal(-1);
        return;
      }
      if (e.key === "ArrowRight") {
        e.preventDefault();
        stepGlobal(1);
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        closeGlobalPreview();
        return;
      }
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      const seed = state.view === "home" ? $("gqHome").value : state.query;
      openGlobal($("gall").hidden ? seed : $("gallQ").value);
      return;
    }
    if (e.key === "/" && !typing && state.view === "browse") {
      e.preventDefault();
      $("q").focus();
    }
    if (e.key === "/" && !typing && state.view === "home") {
      e.preventDefault();
      $("gqHome").focus();
    }
    if ((e.key === "b" || e.key === "B") && !typing && state.view === "browse") {
      e.preventDefault();
      if (board.classList.contains("open")) closeBoard();
      else openBoard();
    }
    if (e.key === "Escape" && !$("gall").hidden) {
      closeGlobal();
      return;
    }
    if (e.key === "Escape" && lb.hidden) {
      if (drawer.classList.contains("open")) closeDrawer();
      if (board.classList.contains("open")) closeBoard();
    }
  });

  // Tile density from the last session.
  for (const b of $("density").children) b.classList.toggle("on", b.dataset.density === state.density);
  grid.classList.add("d-" + state.density);
  syncBoard();

  // --- Home / browse ------------------------------------------------------
  const cards = $("libCards");
  for (const lib of LIBRARIES) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "libcard";
    b.dataset.lib = lib.id;
    const img = document.createElement("img");
    img.src = lib.cover.replace(/\/1200px-/, "/800px-");
    img.alt = "";
    img.loading = "lazy";
    const meta = document.createElement("span");
    meta.className = "libmeta";
    const left = document.createElement("span");
    const name = document.createElement("span");
    name.className = "libname";
    name.textContent = lib.name;
    left.append(name);
    const count = document.createElement("span");
    count.className = "libcount";
    count.textContent = lib.count.toLocaleString();
    meta.append(left, count);
    const go = document.createElement("span");
    go.className = "libgo";
    go.textContent = "\u2197";
    b.append(img, meta, go);
    cards.appendChild(b);
  }

  for (const b of document.querySelectorAll("[data-lib]")) {
    b.addEventListener("click", () => openLibrary(b.dataset.lib));
  }
  $("backHome").addEventListener("click", goHome);

  // Global search: home field, topbar button, Ctrl+K, and the overlay itself.
  const gqHome = $("gqHome");
  const runHomeSearch = () => openGlobal(gqHome.value.trim());
  $("gqHomeBtn").addEventListener("click", runHomeSearch);
  gqHome.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      runHomeSearch();
    }
  });
  $("gsearchBtn").addEventListener("click", () => openGlobal(state.query || ""));
  $("gallClose").addEventListener("click", closeGlobal);
  $("gall").addEventListener("click", (e) => {
    if (e.target === $("gall")) closeGlobal();
  });
  $("gallMore").addEventListener("click", renderGlobalStep);
  $("gpvClose").addEventListener("click", closeGlobalPreview);
  $("gpvPrev").addEventListener("click", () => stepGlobal(-1));
  $("gpvNext").addEventListener("click", () => stepGlobal(1));
  $("gpvOpen").addEventListener("click", () => {
    const res = state.gPreview[state.gIdx];
    if (res) openGlobalResult(res);
  });
  $("gpv").addEventListener("click", (e) => {
    if (e.target === $("gpv")) closeGlobalPreview();
  });
  $("gallDesc").addEventListener("click", () => {
    state.gDescOnly = !state.gDescOnly;
    try {
      localStorage.setItem("splash.gallDesc", state.gDescOnly ? "1" : "0");
    } catch {
      /* storage blocked: the toggle still works this session */
    }
    syncDescBtn();
    const p = new URLSearchParams(location.search);
    if (state.gDescOnly) p.set("desc", "1");
    else p.delete("desc");
    history.replaceState(null, "", `${location.pathname}?${p}`);
    renderGlobal();
  });
  try {
    state.gDescOnly = localStorage.getItem("splash.gallDesc") === "1";
  } catch {
    /* ignore */
  }
  syncDescBtn();
  let gRaf = 0;
  $("gallQ").addEventListener("input", () => {
    if (gRaf) return;
    gRaf = requestAnimationFrame(() => {
      gRaf = 0;
      renderGlobal();
    });
  });

  const lbInfoBtn = $("lbInfoBtn");
  lbInfoBtn.addEventListener("click", () => {
    const collapsed = $("lbMeta").classList.toggle("collapsed");
    lbInfoBtn.setAttribute("aria-pressed", String(!collapsed));
    lbInfoBtn.textContent = collapsed ? "Details" : "Hide details";
    remeasure();
  });

  const onResize = () => {
    if (window.innerWidth > 860) closeDrawer();
  };
  window.addEventListener("resize", onResize);
  onResize();

  // Row heights depend on the width, so a resize re-flows the board. The rows
  // already on screen are re-rendered to keep the reader roughly in place.
  let refResizeTimer = 0;
  window.addEventListener("resize", () => {
    if (!boardmode()) return;
    clearTimeout(refResizeTimer);
    refResizeTimer = setTimeout(() => {
      const keep = state.shown;
      state.refRows = layoutRefRows(state.filtered);
      state.shown = 0;
      grid.innerHTML = "";
      renderRefRows(Math.min(keep, state.refRows.length));
    }, 200);
  });

  $("fYear").addEventListener("change", apply);
  $("fSort").addEventListener("change", apply);
  more.addEventListener("click", renderStep);

  const lbImg = $("lbImg");
  const lbImgWrap = $("lbImgWrap");
  const lbStage = $("lbStage");
  const lbMeta = $("lbMeta");
  const lbZoom = $("lbZoom");

  // Zoom and pan. A wheel tick only moves a target; the frame loop eases the
  // picture toward it, so the view glides instead of stepping through hard 18%
  // jumps, and a fast wheel queues intent instead of stacking transforms. The
  // pan offset is rebuilt from the pixel under the cursor on every step, so the
  // point you point at stays under the pointer while the scale changes.
  const ZOOM_MIN = 1;
  const ZOOM_MAX = 8;
  const ZOOM_RATE = 0.002; // zoom ratio per pixel of wheel travel
  const PINCH_RATE = 0.006; // a trackpad pinch reports a far smaller delta
  const EASE_MS = 55; // time to close 63% of the distance to the target
  const GESTURE_GAP = 180; // a pause this long means the geometry is re-read

  let zoom = 1; // on screen right now
  let panX = 0;
  let panY = 0;
  let wantZoom = 1; // where the gesture is heading
  let wantX = 0;
  let wantY = 0;
  let box = null; // cached stage and artwork geometry
  let frame = 0;
  let lastTick = 0;
  let lastWheel = 0;
  let willIdle = 0;

  // The stage, not the artwork's own 100% rectangle, is the viewport: a zoomed
  // splash may grow into the letterbox and is clipped at the stage edge.
  function measure() {
    const stage = lbStage.getBoundingClientRect();
    const art = lbImgWrap.getBoundingClientRect();
    box = { stage, art };
  }

  function limits(z) {
    if (!box) measure();
    return {
      x: Math.max(0, (box.art.width * z - box.stage.width) / 2),
      y: Math.max(0, (box.art.height * z - box.stage.height) / 2),
    };
  }

  function clampX(x, z) {
    const lim = limits(z);
    return Math.max(-lim.x, Math.min(lim.x, x));
  }

  function clampY(y, z) {
    const lim = limits(z);
    return Math.max(-lim.y, Math.min(lim.y, y));
  }

  function applyZoom() {
    lbImg.style.transform = `translate3d(${panX.toFixed(2)}px, ${panY.toFixed(2)}px, 0) scale(${zoom.toFixed(4)})`;
    lbImg.classList.toggle("zoomed", zoom > 1.002);
    lbImg.classList.toggle("dragging", panning);
    lbZoom.hidden = !lbImg.getAttribute("src");
    const text = zoom > 1.002 ? `${Math.round(zoom * 100)}%  ·  drag to pan` : "100%  ·  scroll to zoom";
    if (lbZoom.textContent !== text) lbZoom.textContent = text;
  }

  function settle(now) {
    const dt = lastTick ? Math.min(64, now - lastTick) : 16;
    lastTick = now;
    const k = 1 - Math.exp(-dt / EASE_MS);
    zoom += (wantZoom - zoom) * k;
    panX += (wantX - panX) * k;
    panY += (wantY - panY) * k;
    const done =
      Math.abs(wantZoom - zoom) < 0.0015 && Math.abs(wantX - panX) < 0.4 && Math.abs(wantY - panY) < 0.4;
    if (done) {
      zoom = wantZoom;
      panX = wantX;
      panY = wantY;
      frame = 0;
      lastTick = 0;
    }
    applyZoom();
    if (done) {
      clearTimeout(willIdle);
      willIdle = setTimeout(() => lbImg.classList.remove("animating"), 160);
    } else {
      frame = requestAnimationFrame(settle);
    }
  }

  function kick() {
    lbImg.classList.add("animating");
    clearTimeout(willIdle);
    if (!frame) {
      lastTick = 0;
      frame = requestAnimationFrame(settle);
    }
  }

  function resetZoom() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    lastTick = 0;
    zoom = 1;
    panX = 0;
    panY = 0;
    wantZoom = 1;
    wantX = 0;
    wantY = 0;
    panning = false;
    clearTimeout(willIdle);
    lbImg.classList.remove("animating");
    applyZoom();
  }

  // Nudge the target, never the picture: the next frame carries the view there.
  function zoomBy(factor, clientX, clientY) {
    if (!box) measure();
    const next = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, wantZoom * factor));
    if (Math.abs(next - wantZoom) < 1e-4) return;
    const { stage } = box;
    const cx = clientX - (stage.left + stage.width / 2);
    const cy = clientY - (stage.top + stage.height / 2);
    const scale = next / wantZoom;
    wantX = cx - (cx - wantX) * scale;
    wantY = cy - (cy - wantY) * scale;
    wantZoom = next;
    wantX = clampX(wantX, next);
    wantY = clampY(wantY, next);
    kick();
  }

  // The stage changes width when the details panel collapses and the artwork
  // changes size when a sharper copy lands, so the cached geometry is dropped
  // whenever either can have moved.
  function remeasure() {
    box = null;
    if (zoom <= ZOOM_MIN) return;
    measure();
    panX = clampX(panX, zoom);
    panY = clampY(panY, zoom);
    wantX = clampX(wantX, wantZoom);
    wantY = clampY(wantY, wantZoom);
    if (!frame) applyZoom();
  }

  lb.addEventListener(
    "wheel",
    (e) => {
      if (lb.hidden || !lbImg.getAttribute("src")) return;
      let delta = e.deltaY;
      if (e.deltaMode === 1) delta *= 40; // lines
      else if (e.deltaMode === 2) delta *= lbStage.clientHeight; // pages

      // Shift is the way into the details panel: the plain wheel is the zoom.
      if (e.shiftKey) {
        const scroll = delta || e.deltaX;
        if (scroll && lbMeta.scrollHeight > lbMeta.clientHeight) {
          e.preventDefault();
          lbMeta.scrollTop += scroll;
        }
        return;
      }
      if (!delta) return; // a sideways swipe must not zoom either way
      e.preventDefault();
      const now = performance.now();
      if (now - lastWheel > GESTURE_GAP) measure();
      lastWheel = now;
      const factor = Math.min(2, Math.max(0.5, Math.exp(-delta * (e.ctrlKey ? PINCH_RATE : ZOOM_RATE))));
      zoomBy(factor, e.clientX, e.clientY);
    },
    { passive: false },
  );

  window.addEventListener("resize", remeasure);

  lbImg.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    if (wantZoom <= 1.002) return;
    e.preventDefault();
    measure();
    panning = true;
    panFromX = e.clientX;
    panFromY = e.clientY;
    // Grabbing the picture cancels a glide still in flight: from here the
    // pointer is in charge, one pixel of hand to one pixel of art.
    if (frame) {
      cancelAnimationFrame(frame);
      frame = 0;
      lastTick = 0;
    }
    zoom = wantZoom;
    panX = wantX;
    panY = wantY;
    lbImg.setPointerCapture(e.pointerId);
    applyZoom();
  });

  lbImg.addEventListener("pointermove", (e) => {
    if (!panning) return;
    panX = clampX(panX + e.clientX - panFromX, zoom);
    panY = clampY(panY + e.clientY - panFromY, zoom);
    panFromX = e.clientX;
    panFromY = e.clientY;
    wantX = panX;
    wantY = panY;
    applyZoom();
  });

  const endPan = () => {
    if (!panning) return;
    panning = false;
    applyZoom();
  };
  lbImg.addEventListener("pointerup", endPan);
  lbImg.addEventListener("pointercancel", endPan);

  lbImg.addEventListener("dblclick", (e) => {
    if (lb.hidden || !lbImg.getAttribute("src")) return;
    if (wantZoom > 1.002) resetZoom();
    else zoomBy(2.5, e.clientX, e.clientY);
  });

  lbImg.addEventListener("auxclick", (e) => {
    if (e.button !== 1 || lb.hidden || !curFull) return;
    e.preventDefault();
    window.open(curFull, "_blank", "noopener");
  });

  // --- Find similar --------------------------------------------------------
  // No backend. data/similar.json carries every tagged record plus the prompt,
  // which is generated from the same vocabulary the local tagger uses. You copy
  // the prompt into any chat, attach the painting, paste the JSON back, and the
  // matcher in similar.js ranks it here.
  const sim = $("sim");
  const SIM_LIBS = { lol: "LoL", wr: "Wild Rift", lor: "Runeterra", ref: "Reference", wukong: "Wukong", phantom: "Phantom Blade" };
  const SIM_FACETS = [
    ["light", "light"],
    ["expression", "expression"],
    ["head", "head"],
    ["mood", "mood"],
    ["colors", "palette"],
    ["shot", "framing"],
    ["place", "place"],
    ["setting", "setting"],
    ["people", "people"],
    ["age", "age"],
    ["skin_tone", "skin"],
    ["gender", "gender"],
  ];
  let simIndex = null;
  let simLoad = null;

  function loadSimilar() {
    if (simIndex) return Promise.resolve(simIndex);
    if (simLoad) return simLoad;
    setSimStatus("Loading the tag index, about 1.5 MB once…");
    simLoad = fetch("data/similar.json")
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((data) => {
        simIndex = window.Similar.build(data);
        $("simPrompt").value = data.prompt;
        $("simCopy").disabled = false;
        $("simGo").disabled = false;
        $("simHint").textContent =
          `Matching runs in this browser against ${data.tagged.toLocaleString()} tagged images.`;
        return simIndex;
      })
      .catch((e) => {
        simLoad = null;
        throw e;
      });
    return simLoad;
  }

  function openSim() {
    sim.hidden = false;
    document.body.style.overflow = "hidden";
    $("simClose").focus();
    loadSimilar().then(() => {
      if (sim.hidden) return;
      if (!$("simStatus").classList.contains("error")) setSimStatus("");
    }).catch((e) => setSimStatus("Could not load data/similar.json: " + e.message, "error"));
  }

  function closeSim() {
    sim.hidden = true;
    if (lb.hidden) document.body.style.overflow = "";
  }

  function setSimStatus(text, cls = "") {
    const el = $("simStatus");
    el.className = cls;
    el.textContent = text;
  }

  function pasteSimilar(text) {
    loadSimilar()
      .then((index) => {
        let tags;
        try {
          tags = window.Similar.parse(text);
        } catch (err) {
          setSimStatus("Could not read that JSON: " + err.message, "error");
          return;
        }
        let payload;
        const started = performance.now();
        try {
          payload = window.Similar.rank(index, tags, 12);
        } catch (err) {
          setSimStatus("That JSON broke the matcher: " + err.message, "error");
          return;
        }
        renderSimilar(payload, Math.round(performance.now() - started));
      })
      .catch((e) => setSimStatus("Could not load data/similar.json: " + e.message, "error"));
  }

  function renderSimilar(data, ms) {
    const q = data.query || {};
    const chips = $("simFacets");
    chips.innerHTML = "";
    for (const [key, label] of SIM_FACETS) {
      const value = q[key];
      if (!value || (Array.isArray(value) && !value.length)) continue;
      const chip = document.createElement("span");
      chip.className = "sim-chip";
      const b = document.createElement("b");
      b.textContent = label;
      chip.append(b, " " + (Array.isArray(value) ? value.join(", ") : value));
      chips.appendChild(chip);
    }
    if (q.caption) {
      const note = document.createElement("p");
      note.className = "sim-caption";
      note.textContent = q.caption;
      chips.appendChild(note);
    }

    const rows = $("simRows");
    rows.innerHTML = "";
    const groups = data.groups || [];
    const scanned = Number(data.tagged || 0).toLocaleString();
    if (!groups.length) {
      setSimStatus(
        "No row matched. The JSON may have no facet this catalogue knows, or only values that do not appear in it."
      );
    } else {
      setSimStatus(`Matched against ${scanned} tagged images in ${ms} ms.`);
    }

    if (data.missing && data.missing.length) {
      const missing = data.missing
        .map((f) => (SIM_FACETS.find(([key]) => key === f) || [f, f])[1])
        .join(", ");
      const note = document.createElement("p");
      note.className = "sim-note";
      note.textContent = `Not in the catalogue yet: ${missing}. The next tagging pass adds ${data.missing.length > 1 ? "them" : "it"}.`;
      rows.appendChild(note);
    }

    for (const group of groups) {
      const row = document.createElement("section");
      row.className = "sim-row";
      const head = document.createElement("div");
      head.className = "sim-row-head";
      const h = document.createElement("h3");
      h.textContent = group.label;
      const count = document.createElement("span");
      count.textContent = `${group.items.length} ${group.items.length === 1 ? "match" : "matches"}`;
      head.append(h, count);
      const strip = document.createElement("div");
      strip.className = "sim-strip";
      for (const item of group.items) strip.appendChild(simTile(item));
      row.append(head, strip);
      rows.appendChild(row);
    }
  }

  function simTile(item) {
    const rec = { _key: item.key, _label: item.label, ch: item.ch || "", img: item.img, t: item.thumb || item.img };
    const tile = document.createElement("div");
    tile.className = "sim-tile";

    const hit = document.createElement("button");
    hit.type = "button";
    hit.className = "sim-hit";
    hit.title = `${item.label}${item.ch ? " - " + item.ch : ""}`;
    const img = document.createElement("img");
    img.loading = "lazy";
    setThumb(img, thumbAt(item.thumb || item.img, 420), item.img);
    img.alt = item.label;
    const meta = document.createElement("span");
    meta.className = "sim-tile-meta";
    const name = document.createElement("span");
    name.className = "sim-tile-name";
    name.textContent = item.label;
    const sub = document.createElement("span");
    sub.className = "sim-tile-sub";
    sub.textContent = [SIM_LIBS[item.lib] || item.lib, item.ch].filter(Boolean).join(" · ");
    meta.append(name, sub);
    if (item.why && item.why.length) {
      const why = document.createElement("span");
      why.className = "sim-why";
      for (const tag of item.why) {
        const chip = document.createElement("span");
        chip.textContent = tag;
        why.appendChild(chip);
      }
      meta.appendChild(why);
    }
    hit.append(img, meta);
    hit.addEventListener("click", () => window.open(item.img, "_blank", "noopener"));

    const open = document.createElement("a");
    open.className = "sim-open";
    open.href = item.open;
    open.textContent = "Library";
    open.title = "Open in its library";

    const save = buildSaveButton(rec);
    save.addEventListener("click", () => {
      const on = onBoard(rec._key);
      save.classList.toggle("on", on);
      save.setAttribute("aria-pressed", String(on));
    });

    tile.append(hit, open, save);
    return tile;
  }

  $("findsimBtn").addEventListener("click", openSim);
  $("simClose").addEventListener("click", closeSim);
  sim.addEventListener("click", (e) => { if (e.target === sim) closeSim(); });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !sim.hidden) closeSim();
  });
  $("simCopy").addEventListener("click", () => {
    loadSimilar()
      .then(() => navigator.clipboard.writeText($("simPrompt").value))
      .then(() => toast("Prompt copied. Attach your image, paste it in a chat, then paste the JSON back."))
      .catch(() => {
        $("simPromptDetails").open = true;
        requestAnimationFrame(() => $("simPrompt").select());
        toast("Press Ctrl+C to copy the prompt");
      });
  });
  const runPaste = () => pasteSimilar($("simJson").value);
  $("simGo").addEventListener("click", runPaste);
  $("simJson").addEventListener("keydown", (e) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      runPaste();
    }
  });

  // Deep link: ?game=wr&champ=Jinx&skin=Project lands straight in that library.
  // ?all=wolf opens the cross-library search with that query.
  const startUrl = readUrl();
  if (startUrl.game) {
    load(startUrl.game)
      .then(syncUrl)
      .catch((e) => { toast("Failed to load data: " + e.message); });
  } else if (startUrl.all != null) {
    state.view = "home";
    if (startUrl.desc === "1") state.gDescOnly = true;
    const g = startUrl.g != null && startUrl.g !== "" ? Number(startUrl.g) : null;
    openGlobal(startUrl.all, Number.isFinite(g) ? g : null).catch((e) => toast("Failed to load search: " + e.message));
  } else {
    state.view = "home";
  }
})();
