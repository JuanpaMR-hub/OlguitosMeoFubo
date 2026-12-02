(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const gallery = $("gallery");
  const emptyMsg = $("empty");
  const search = $("search");
  const viewer = $("viewer");
  const player = $("player");

  let videos = [];     // todos los videos (ordenados, más nuevos primero)
  let visible = [];    // videos que se muestran (tras filtrar)
  let current = -1;    // índice en `visible` del video abierto

  // ---------- Utilidades ----------
  const parseDate = (s) => {
    const [y, m, d] = s.split("-").map(Number);
    return new Date(y, m - 1, d);
  };

  const fmtDay = (s) =>
    parseDate(s).toLocaleDateString("es-CL", {
      weekday: "long", day: "numeric", month: "long", year: "numeric",
    });

  const fmtDur = (sec) => {
    if (!isFinite(sec)) return "";
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  const filename = (v) => {
    const ext = (v.src.split("?")[0].match(/\.\w+$/) || [".mp4"])[0];
    const base = (v.title || "video").replace(/[^\w\-áéíóúñÁÉÍÓÚÑ ]+/g, "").trim().replace(/\s+/g, "-");
    return `${v.date}-${base}${ext}`;
  };

  // ---------- Carga ----------
  async function init() {
    try {
      const res = await fetch("videos.json", { cache: "no-cache" });
      if (!res.ok) throw new Error(res.status);
      videos = await res.json();
    } catch (e) {
      gallery.innerHTML = "";
      emptyMsg.textContent = "No se pudo cargar videos.json";
      emptyMsg.hidden = false;
      return;
    }
    videos.sort((a, b) =>
      b.date.localeCompare(a.date) || (a.title || "").localeCompare(b.title || ""));
    render();
  }

  // ---------- Render ----------
  const lazy = "IntersectionObserver" in window
    ? new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          if (!en.isIntersecting) return;
          const vid = en.target;
          vid.src = vid.dataset.src;
          lazy.unobserve(vid);
        });
      }, { rootMargin: "300px" })
    : null;

  function render() {
    const q = search.value.trim().toLowerCase();
    visible = videos.filter((v) => !q || (v.title || "").toLowerCase().includes(q));

    gallery.innerHTML = "";
    emptyMsg.hidden = visible.length > 0;
    if (!visible.length) return;

    // Agrupar por fecha
    const groups = new Map();
    visible.forEach((v, i) => {
      if (!groups.has(v.date)) groups.set(v.date, []);
      groups.get(v.date).push(i);
    });

    groups.forEach((indexes, date) => {
      const section = document.createElement("section");
      section.className = "day";
      section.innerHTML =
        `<h2 class="day__title">${fmtDay(date)}<small>${indexes.length} video${indexes.length > 1 ? "s" : ""}</small></h2>`;

      const grid = document.createElement("div");
      grid.className = "grid";

      indexes.forEach((i) => grid.appendChild(makeCard(visible[i], i)));
      section.appendChild(grid);
      gallery.appendChild(section);
    });
  }

  function makeCard(v, index) {
    const btn = document.createElement("button");
    btn.className = "card";
    btn.type = "button";
    btn.setAttribute("aria-label", `Reproducir ${v.title || "video"}`);

    const vid = document.createElement("video");
    vid.muted = true;
    vid.playsInline = true;
    vid.preload = "metadata";
    if (v.poster) vid.poster = v.poster;
    // #t=0.5 hace que el navegador muestre un frame como miniatura
    vid.dataset.src = `${v.src}#t=0.5`;
    vid.addEventListener("loadedmetadata", () => {
      dur.textContent = fmtDur(vid.duration);
    });

    const dur = document.createElement("span");
    dur.className = "card__dur";

    const play = document.createElement("span");
    play.className = "card__play";
    play.textContent = "▶";

    const title = document.createElement("span");
    title.className = "card__title";
    title.textContent = v.title || "";

    btn.append(vid, play, title, dur);
    btn.addEventListener("click", () => openViewer(index));

    if (lazy) lazy.observe(vid); else vid.src = vid.dataset.src;
    return btn;
  }

  // ---------- Visor ----------
  function openViewer(i) {
    if (i < 0 || i >= visible.length) return;
    current = i;
    const v = visible[i];

    $("viewer-title").textContent = v.title || "Video";
    $("viewer-date").textContent = fmtDay(v.date);
    $("btn-prev").hidden = i === 0;
    $("btn-next").hidden = i === visible.length - 1;

    player.src = v.src;
    if (v.poster) player.poster = v.poster; else player.removeAttribute("poster");

    viewer.hidden = false;
    document.body.classList.add("no-scroll");
    player.play().catch(() => {});
  }

  function closeViewer() {
    player.pause();
    player.removeAttribute("src");
    player.load();
    viewer.hidden = true;
    document.body.classList.remove("no-scroll");
    current = -1;
  }

  async function download() {
    const v = visible[current];
    if (!v) return;
    const btn = $("btn-download");
    const name = filename(v);

    const saveBlob = (blob) => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = name;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    };

    const sameOrigin = new URL(v.src, location.href).origin === location.origin;

    if (sameOrigin) {
      // Descarga directa (no carga el archivo en memoria)
      const a = document.createElement("a");
      a.href = v.src; a.download = name;
      document.body.appendChild(a); a.click(); a.remove();
      return;
    }

    // Origen externo: intentar con fetch+blob; si el servidor no permite CORS, abrir el enlace
    btn.disabled = true;
    const old = btn.textContent;
    btn.textContent = "Descargando…";
    try {
      const res = await fetch(v.src);
      if (!res.ok) throw new Error();
      saveBlob(await res.blob());
    } catch {
      window.open(v.src, "_blank", "noopener");
    } finally {
      btn.disabled = false;
      btn.textContent = old;
    }
  }

  // ---------- Eventos ----------
  $("btn-close").addEventListener("click", closeViewer);
  $("btn-prev").addEventListener("click", () => openViewer(current - 1));
  $("btn-next").addEventListener("click", () => openViewer(current + 1));
  $("btn-download").addEventListener("click", download);

  document.addEventListener("keydown", (e) => {
    if (viewer.hidden) return;
    if (e.key === "Escape") closeViewer();
    else if (e.key === "ArrowLeft") openViewer(current - 1);
    else if (e.key === "ArrowRight") openViewer(current + 1);
  });

  // Al terminar un video, pasar al siguiente
  player.addEventListener("ended", () => {
    if (current < visible.length - 1) openViewer(current + 1);
  });

  let t;
  search.addEventListener("input", () => {
    clearTimeout(t);
    t = setTimeout(render, 150);
  });

  init();
})();
