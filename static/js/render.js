/* =====================================================================
 * render.js  ·  Config-driven renderer for the research project page.
 *
 * This file is the UI layer. It contains NO paper-specific content:
 * every piece of text, link, figure, and table is read at runtime from
 * config.json (the data layer). To change the page, edit config.json;
 * you should rarely need to touch this file.
 *
 * Supported section/block types (see config.schema.json for the full
 * contract): text, list, figure, table, callout, subtitle, html, group, video.
 * ===================================================================== */
(function () {
  "use strict";

  var app = document.getElementById("app");
  var CONFIG_PATH = (app && app.getAttribute("data-config")) || "config.json";

  /* ---------- tiny DOM helper ---------- */
  function h(tag, attrs, children) {
    var e = document.createElement(tag);
    if (attrs) {
      for (var k in attrs) {
        if (!Object.prototype.hasOwnProperty.call(attrs, k)) continue;
        var v = attrs[k];
        if (v == null) continue;
        if (k === "class") e.className = v;
        else if (k === "html") e.innerHTML = v;
        else if (k === "text") e.textContent = v;
        else e.setAttribute(k, v);
      }
    }
    appendChildren(e, children);
    return e;
  }

  function appendChildren(e, children) {
    if (children == null) return;
    if (!Array.isArray(children)) children = [children];
    children.forEach(function (c) {
      if (c == null) return;
      e.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
  }

  function alignClass(a) {
    if (a === "left") return "has-text-left";
    if (a === "center") return "has-text-centered";
    return "has-text-justified";
  }


  /* ---------- <head> / SEO / citation meta ---------- */
  function setMetaTag(attr, name, content) {
    if (content == null || content === "") return;
    var sel = "meta[" + attr + '="' + name + '"]';
    var m = document.head.querySelector(sel);
    if (!m) {
      m = document.createElement("meta");
      m.setAttribute(attr, name);
      document.head.appendChild(m);
    }
    m.setAttribute("content", content);
  }

  function addMetaTag(attr, name, content) {
    if (content == null || content === "") return;
    var m = document.createElement("meta");
    m.setAttribute(attr, name);
    m.setAttribute("content", content);
    document.head.appendChild(m);
  }

  function setFavicon(href) {
    var l = document.head.querySelector('link[rel="icon"]');
    if (!l) {
      l = document.createElement("link");
      l.setAttribute("rel", "icon");
      document.head.appendChild(l);
    }
    l.setAttribute("href", href);
  }

  function applyHead(cfg) {
    var site = cfg.site || {};
    if (site.title) document.title = site.title;
    if (site.lang) document.documentElement.setAttribute("lang", site.lang);
    setMetaTag("name", "description", site.description);
    setMetaTag("name", "keywords", site.keywords);
    if (site.favicon) setFavicon(site.favicon);
    // Google Scholar / citation meta
    setMetaTag("name", "citation_title", site.title);
    (cfg.authors || []).forEach(function (a) {
      addMetaTag("name", "citation_author", a.name);
    });
    if (site.publicationDate) setMetaTag("name", "citation_publication_date", site.publicationDate);
    if (site.venue) setMetaTag("name", "citation_conference_title", site.venue);
  }

  /* ---------- hero ---------- */
  function buildHero(cfg) {
    var site = cfg.site || {};
    var col = h("div", { "class": "column has-text-centered" });

    col.appendChild(h("h1", { "class": "title is-2 publication-title", html: site.title || "" }));
    if (site.venue) col.appendChild(h("h2", { "class": "publication-venue-line", html: site.venue }));

    var affs = cfg.affiliations || [];
    var multiAff = affs.length > 1;

    var authors = cfg.authors || [];
    if (authors.length) {
      var aDiv = h("div", { "class": "is-size-5 publication-authors" });
      authors.forEach(function (a, i) {
        var block = h("span", { "class": "author-block" });
        if (a.url) block.appendChild(h("a", { href: a.url, target: "_blank", rel: "noopener" }, a.name));
        else block.appendChild(document.createTextNode(a.name));
        if (multiAff && a.affiliations && a.affiliations.length)
          block.appendChild(h("sup", { html: a.affiliations.join(",") }));
        if (a.note) block.appendChild(h("sup", { html: a.note }));
        aDiv.appendChild(block);
        // Exactly two authors are joined with "and"; three or more use commas.
        if (i < authors.length - 1)
          aDiv.appendChild(document.createTextNode(authors.length === 2 ? " and " : ", "));
      });
      col.appendChild(aDiv);
    }

    if (affs.length) {
      var afDiv = h("div", { "class": "is-size-5 publication-affiliations" });
      affs.forEach(function (af, i) {
        var span = h("span", { "class": "affiliation-block" });
        if (multiAff) span.appendChild(h("sup", { html: String(af.id) + " " }));
        span.appendChild(document.createTextNode(af.name));
        afDiv.appendChild(span);
        if (i < affs.length - 1) afDiv.appendChild(document.createTextNode("   "));
      });
      col.appendChild(afDiv);
    }

    var links = (cfg.links || []).filter(function (l) { return l.enabled !== false && l.url; });
    if (links.length) {
      var lc = h("div", { "class": "publication-links" });
      links.forEach(function (l) {
        var a = h("a", {
          href: l.url,
          "class": "external-link button is-normal is-rounded is-dark",
          target: "_blank",
          rel: "noopener"
        }, [
          h("span", { "class": "icon" }, h("i", { "class": l.icon || "fas fa-link" })),
          h("span", null, l.label || l.type || "Link")
        ]);
        lc.appendChild(h("span", { "class": "link-block" }, a));
      });
      col.appendChild(lc);
    }

    return h("section", { "class": "hero" },
      h("div", { "class": "hero-body" },
        h("div", { "class": "container is-max-desktop" },
          h("div", { "class": "columns is-centered" }, col))));
  }

  /* ---------- generic section wrapper ---------- */
  function sectionWrap(col, opts) {
    opts = opts || {};
    var attrs = { "class": "section" };
    if (opts.tightTop) attrs.style = "padding-top:0";
    if (opts.id) attrs.id = opts.id;
    return h("section", attrs,
      h("div", { "class": "container is-max-desktop" },
        h("div", { "class": "columns is-centered" }, col)));
  }

  /* ---------- block renderers (append into a column) ---------- */
  function appendBody(col, node) {
    switch (node.type) {
      case "text":
        col.appendChild(h("div", { "class": "content " + alignClass(node.align), html: "<p>" + (node.body || "") + "</p>" }));
        break;
      case "list":
        var listTag = node.ordered === false ? "ul" : "ol";
        var list = h(listTag, { "class": "contrib-list " + alignClass(node.align || "left") });
        (node.items || []).forEach(function (it) { list.appendChild(h("li", { html: it })); });
        col.appendChild(list);
        break;
      case "figure":
        col.appendChild(buildFigure(node));
        break;
      case "table":
        col.appendChild(buildTable(node));
        break;
      case "callout":
        var cls = "callout" + (node.variant ? " callout-" + node.variant : "");
        col.appendChild(h("div", { "class": cls, html: node.body || "" }));
        break;
      case "subtitle":
        col.appendChild(h("h3", { "class": "title is-4 has-text-left", html: node.text || node.title || "" }));
        break;
      case "video":
        (Array.isArray(node.videos) ? node.videos : (node.url ? [{ url: node.url, caption: node.caption }] : []))
          .forEach(function (v) {
            if (!v || v.enabled === false || !v.url) return;
            if (v.title) col.appendChild(h("h3", { "class": "title is-4 has-text-centered", html: v.title }));
            col.appendChild(buildVideoEmbed(v.url));
            if (v.caption) col.appendChild(h("p", { "class": "fig-caption has-text-centered", html: v.caption }));
          });
        break;
      case "road3d":
        col.appendChild(buildRoad3d(node));
        break;
      case "clips":
        col.appendChild(buildClips(node));
        break;
      case "html":
        col.appendChild(h("div", { "class": "content " + alignClass(node.align), html: node.body || "" }));
        break;
      case "group":
        (node.blocks || []).forEach(function (b) { if (b && b.enabled !== false) appendBody(col, b); });
        break;
      default:
        if (node.body) col.appendChild(h("div", { "class": "content", html: node.body }));
    }
  }

  function buildSection(section, opts) {
    if (section.enabled === false) return null;
    var col = h("div", { "class": "column is-four-fifths" });
    if (section.title && section.type !== "subtitle")
      col.appendChild(h("h2", { "class": "title is-3 has-text-centered", html: section.title }));
    appendBody(col, section);
    return sectionWrap(col, opts);
  }

  /* ---------- video embed (YouTube / Vimeo / mp4) ---------- */
  function toYouTubeEmbed(url) {
    if (!url) return url;
    var m = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/|v\/))([A-Za-z0-9_-]{6,})/);
    return m ? "https://www.youtube.com/embed/" + m[1] : url;
  }

  function buildVideoEmbed(url) {
    var wrap = h("div", { "class": "publication-video" });
    if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(url)) {
      var v = h("video", { controls: "", playsinline: "", preload: "metadata" });
      v.appendChild(h("source", { src: url }));
      wrap.appendChild(v);
    } else {
      wrap.appendChild(h("iframe", {
        src: toYouTubeEmbed(url),
        title: "Embedded video",
        frameborder: "0",
        allow: "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share",
        referrerpolicy: "strict-origin-when-cross-origin",
        allowfullscreen: ""
      }));
    }
    return wrap;
  }

  /* ---------- draggable 3D road surface ----------
   * Reads { x, y, scenes: [{ label, image, end, z, pred, gt }] }: heights z on the
   * x (forward) by y (left) grid and lanes as [x, y, z] points, all in metres. */
  function buildRoad3d(node) {
    var frag = document.createDocumentFragment();
    var bar = h("div", { "class": "clip-tabs", role: "group", "aria-label": "Choose a road" });
    var img = h("img", { alt: "Input image with predicted lanes" });
    var cv = h("canvas", { tabindex: "0", role: "img" });
    frag.appendChild(bar);
    frag.appendChild(h("div", { "class": "road3d" }, [img, cv]));
    if (node.caption) frag.appendChild(h("p", { "class": "fig-caption", html: node.caption }));
    var ctx = cv.getContext("2d");
    var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var data, scene, lim, yaw = -0.5, pitch = 0.3, touched = false, visible = false, last = 0, clock = 0, looping = false;

    // Height colour: blue below the car, light grey level with it, orange above.
    function colour(z) {
      var k = Math.max(-1, Math.min(1, z / lim)), a = Math.abs(k), to = k < 0 ? [47, 111, 176] : [217, 96, 15];
      return "rgb(" + [232, 234, 237].map(function (v, i) { return Math.round(v + (to[i] - v) * a); }).join(",") + ")";
    }

    function draw() {
      if (!scene) return;
      var W = cv.clientWidth, H = cv.clientHeight, r = window.devicePixelRatio || 1;
      if (!W || !H) return;
      if (cv.width !== Math.round(W * r)) cv.width = Math.round(W * r);
      if (cv.height !== Math.round(H * r)) cv.height = Math.round(H * r);
      ctx.setTransform(r, 0, 0, r, 0, 0);
      ctx.clearRect(0, 0, W, H);
      var cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), D = 72;
      function view(p) {
        // Stretched for reading (stated in the caption): width 2x and height 4x against length.
        var X = (p[0] - 51) * 0.5, Y = p[1], Z = (p[2] - scene.end / 2) * 2;
        var right = -X * sy - Y * cy, ahead = X * cy - Y * sy;
        return [right, Z * cp + ahead * sp, ahead * cp - Z * sp + D];
      }
      // Fit the whole road for the current angle.
      var box = [[3, 12, 0], [3, -12, 0], [100, 12, 0], [100, -12, 0], [100, 12, scene.end], [100, -12, scene.end]].map(function (p) {
        var v = view(p); return [v[0] / v[2], v[1] / v[2]];
      });
      var xs = box.map(function (b) { return b[0]; }), ys = box.map(function (b) { return b[1]; });
      var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
      var f = Math.min((W - 60) / (x1 - x0), (H - 96) / (y1 - y0));
      function at(p) {
        var v = view(p);
        return [W / 2 + (v[0] / v[2] - (x0 + x1) / 2) * f, H / 2 + 14 - (v[1] / v[2] - (y0 + y1) / 2) * f, v[2]];
      }
      function path(pts, close) {
        ctx.beginPath();
        pts.forEach(function (p, i) { var q = at(p); if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); });
        if (close) ctx.closePath();
      }
      ctx.lineJoin = ctx.lineCap = "round";
      path([[3, 12, 0], [100, 12, 0], [100, -12, 0], [3, -12, 0]], true);
      ctx.fillStyle = "rgba(100,110,125,0.07)"; ctx.fill();
      ctx.setLineDash([5, 4]); ctx.strokeStyle = "#8a94a3"; ctx.lineWidth = 1; ctx.stroke(); ctx.setLineDash([]);

      var gx = data.x, gy = data.y, z = scene.z, quads = [];
      for (var i = 0; i < gx.length - 1; i++) for (var j = 0; j < gy.length - 1; j++) {
        var c = [[gx[i], gy[j], z[i][j]], [gx[i], gy[j + 1], z[i][j + 1]], [gx[i + 1], gy[j + 1], z[i + 1][j + 1]], [gx[i + 1], gy[j], z[i + 1][j]]];
        quads.push([view([(gx[i] + gx[i + 1]) / 2, (gy[j] + gy[j + 1]) / 2, c[0][2]])[2], c]);
      }
      quads.sort(function (a, b) { return b[0] - a[0]; });
      quads.forEach(function (q) {
        path(q[1], true);
        ctx.fillStyle = colour((q[1][0][2] + q[1][1][2] + q[1][2][2] + q[1][3][2]) / 4); ctx.fill();
        ctx.strokeStyle = "rgba(70,80,95,0.28)"; ctx.lineWidth = 0.7; ctx.stroke();
      });
      function lanes(list, col, w) {
        list.forEach(function (l) { path(l, false); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(); });
      }
      lanes(scene.gt, "#fa9696", W < 420 ? 4 : 6);
      lanes(scene.pred, "#148c3c", W < 420 ? 1.8 : 2.4);

      // Height of the road 100 m ahead, measured from the flat ground.
      var g = at([100, 0, 0]), e = at([100, 0, scene.end]);
      ctx.font = "600 13px 'Noto Sans', sans-serif"; ctx.fillStyle = "#1a1a1a"; ctx.textAlign = "center";
      if (Math.abs(scene.end) >= 1) {
        ctx.strokeStyle = "#1a1a1a"; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(g[0], g[1]); ctx.lineTo(e[0], e[1]); ctx.stroke();
      }
      var txt = (scene.end > 0 ? "+" : "\u2212") + Math.abs(scene.end).toFixed(1) + " m at 100 m";
      var tx = Math.max(62, Math.min(W - 62, e[0]));
      var ty = Math.min(e[1], g[1]) - 14;
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 5; ctx.strokeText(txt, tx, ty); ctx.fillText(txt, tx, ty);
      var s = at([3, 0, z[0][6]]);
      ctx.font = "12px 'Noto Sans', sans-serif"; ctx.fillStyle = "#4a5568";
      ctx.fillText("car", Math.max(16, Math.min(W - 16, s[0])), s[1] + 24);

      // Colour key
      var kw = 90, kx = W - kw - 40, ky = 14, gr = ctx.createLinearGradient(kx, 0, kx + kw, 0);
      gr.addColorStop(0, colour(-lim)); gr.addColorStop(0.5, colour(0)); gr.addColorStop(1, colour(lim));
      ctx.fillStyle = gr; ctx.fillRect(kx, ky, kw, 8);
      ctx.fillStyle = "#4a5568"; ctx.font = "11px 'Noto Sans', sans-serif";
      ctx.fillText("\u2212" + lim, kx, ky + 21); ctx.fillText("0", kx + kw / 2, ky + 21); ctx.fillText("+" + lim + " m", kx + kw, ky + 21);
    }

    function tick(t) {
      if (touched || still || !visible) { looping = false; return; }
      if (last) clock += Math.min(t - last, 100) / 1000;
      last = t;
      yaw = -0.5 - 0.35 * Math.sin(clock * 0.5);
      draw();
      requestAnimationFrame(tick);
    }
    function wake() { if (!looping && visible && !touched && !still) { looping = true; last = 0; requestAnimationFrame(tick); } }
    function turn(dx, dy) {
      touched = true;
      yaw += dx * 0.008;
      pitch = Math.max(0.03, Math.min(1.45, pitch + dy * 0.006));
      draw();
    }
    var from = null;
    cv.addEventListener("pointerdown", function (e) { from = [e.clientX, e.clientY]; touched = true; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener("pointermove", function (e) { if (!from) return; turn(e.clientX - from[0], e.clientY - from[1]); from = [e.clientX, e.clientY]; });
    ["pointerup", "pointercancel"].forEach(function (n) { cv.addEventListener(n, function () { from = null; }); });
    cv.addEventListener("keydown", function (e) {
      var d = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, 12], ArrowDown: [0, -12] }[e.key];
      if (d) { e.preventDefault(); turn(d[0], d[1]); }
    });

    fetch(node.data).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (d) {
      data = d;
      function show(s) {
        scene = s;
        if (!touched) pitch = s.end < 0 ? 0.55 : 0.3;   // look down into a descent
        lim = Math.max(1, Math.ceil(Math.max.apply(null, s.z.map(function (row) { return Math.max.apply(null, row.map(Math.abs)); }))));
        img.src = s.image;
        cv.setAttribute("aria-label", "3D view of the predicted road: " + s.label + ", " + s.end + " metres at 100 metres ahead. Use the arrow keys to rotate.");
        draw();
      }
      d.scenes.forEach(function (s, i) {
        var b = h("button", { type: "button", "aria-pressed": i ? "false" : "true", text: s.label });
        b.addEventListener("click", function () {
          Array.prototype.forEach.call(bar.children, function (o) { o.setAttribute("aria-pressed", String(o === b)); });
          show(s);
        });
        bar.appendChild(b);
      });
      show(d.scenes[0]);
      if ("ResizeObserver" in window) new ResizeObserver(draw).observe(cv);
      if ("IntersectionObserver" in window) new IntersectionObserver(function (es) {
        visible = es[es.length - 1].isIntersecting; wake();
      }, { threshold: 0.2 }).observe(cv);
    }).catch(function () { cv.style.display = "none"; img.src = "static/images/rpp_surface.png"; });
    return frag;
  }

  /* ---------- looping clips, optionally with tabs ----------
   * One <video>; a tab swaps its source, so only the clip on show is loaded.
   * It plays while visible, and never starts by itself under reduced motion. */
  function buildClips(node) {
    var items = node.items || [];
    var frag = document.createDocumentFragment();
    if (!items.length) return frag;
    var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var v = h("video", { "class": "clip", loop: "", playsinline: "", preload: "none" });
    // The control sits below the clip: native controls would cover the bird's-eye view.
    var toggle = h("button", { type: "button", "class": "clip-toggle", text: "Play" });
    toggle.addEventListener("click", function () { if (v.paused) v.play(); else v.pause(); });
    v.muted = true;
    var visible = false, paused = false, auto = false;
    function play() {
      if (still || paused || !visible) return;
      var p = v.play();
      if (p && p.catch) p.catch(function () {});
    }
    v.addEventListener("pause", function () { if (!auto && !v.ended) paused = true; auto = false; toggle.textContent = "Play"; });
    v.addEventListener("play", function () { paused = false; auto = false; toggle.textContent = "Pause"; });
    function show(it) {
      auto = !v.paused;
      v.style.aspectRatio = it.ratio || "16/9";
      v.poster = it.poster || "";
      v.setAttribute("aria-label", it.alt || it.label || "Video");
      v.src = it.src;
      play();
    }
    if (items.length > 1) {
      var bar = h("div", { "class": "clip-tabs", role: "group", "aria-label": "Choose a clip" });
      items.forEach(function (it, i) {
        var b = h("button", { type: "button", "aria-pressed": i ? "false" : "true", text: it.label });
        b.addEventListener("click", function () {
          Array.prototype.forEach.call(bar.children, function (o) { o.setAttribute("aria-pressed", String(o === b)); });
          paused = false;
          show(it);
        });
        bar.appendChild(b);
      });
      frag.appendChild(bar);
    }
    frag.appendChild(v);
    frag.appendChild(toggle);
    if (node.caption) frag.appendChild(h("p", { "class": "fig-caption", html: node.caption }));
    show(items[0]);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) {
        visible = es[es.length - 1].isIntersecting;
        if (visible) play();
        else if (!v.paused) { auto = true; v.pause(); }
      }, { threshold: 0.25 }).observe(v);
    }
    return frag;
  }

  /* ---------- figure with graceful placeholder ---------- */
  function buildFigure(node) {
    var frag = document.createDocumentFragment();
    var width = node.width || "100%";
    var img = h("img", {
      src: node.image,
      alt: node.alt || "",
      style: "width:" + width + ";display:block;margin:0 auto;"
    });
    img.addEventListener("error", function () {
      var ph = h("div", { "class": "figure-placeholder", style: "max-width:" + width },
        [
          h("div", { "class": "figure-placeholder-icon", html: "&#x1F5BC;" }),
          h("div", { "class": "figure-placeholder-title", text: node.alt || "Figure" }),
          h("div", { "class": "figure-placeholder-note", text: "Missing image: " + node.image })
        ]);
      if (img.parentNode) img.parentNode.replaceChild(ph, img);
    });
    frag.appendChild(img);
    if (node.caption) frag.appendChild(h("p", { "class": "fig-caption", html: node.caption }));
    return frag;
  }

  /* ---------- table ---------- */
  function buildTable(t) {
    var frag = document.createDocumentFragment();
    var wrap = h("div", { "class": "table-wrap" });
    var table = h("table", { "class": "results-table" });
    if (t.caption) table.appendChild(h("caption", { html: t.caption }));

    var cols = t.columns || [];
    var thead = h("thead");
    var trh = h("tr");
    cols.forEach(function (c) {
      trh.appendChild(h("th", { "class": c.align === "left" ? "t-left" : null, html: c.header || "" }));
    });
    thead.appendChild(trh);
    table.appendChild(thead);

    var tbody = h("tbody");
    (t.rows || []).forEach(function (r) {
      var tr = h("tr", { "class": r["class"] || null });
      (r.cells || []).forEach(function (cell, idx) {
        var val, cellClass = null;
        if (cell && typeof cell === "object") { val = cell.v; cellClass = cell["class"] || null; }
        else { val = (cell == null ? "" : String(cell)); }
        var colAlign = (cols[idx] && cols[idx].align === "left") ? "t-left" : null;
        var klass = [colAlign, cellClass].filter(Boolean).join(" ") || null;
        tr.appendChild(h("td", { "class": klass, html: val }));
      });
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    wrap.appendChild(table);
    frag.appendChild(wrap);
    if (t.legend) frag.appendChild(h("p", { "class": "table-legend", html: t.legend }));
    return frag;
  }

  /* ---------- abstract ---------- */
  function buildAbstract(cfg) {
    var ab = cfg.abstract;
    if (!ab || !ab.body) return null;
    var col = h("div", { "class": "column is-four-fifths" });
    col.appendChild(h("h2", { "class": "title is-3 has-text-centered", html: ab.title || "Abstract" }));
    col.appendChild(h("div", { "class": "content has-text-justified", html: "<p>" + ab.body + "</p>" }));
    return sectionWrap(col, {});
  }

  /* ---------- poster ---------- */
  function buildPoster(cfg) {
    var p = cfg.poster || {};
    if (!p.enabled || !p.file) return null;
    var col = h("div", { "class": "column is-four-fifths has-text-centered" });
    col.appendChild(h("hr"));
    col.appendChild(h("h2", { "class": "title is-3", html: p.title || "Poster" }));
    var pdf = h("div", { "class": "publication-pdf" });
    pdf.appendChild(h("iframe", { src: p.file, frameborder: "0", loading: "lazy" }));
    col.appendChild(pdf);
    col.appendChild(h("p", { "class": "fig-caption has-text-centered",
      html: 'If the poster does not display, <a href="' + p.file + '" target="_blank" rel="noopener">open it directly</a>.' }));
    return sectionWrap(col, {});
  }

  /* ---------- bibtex ---------- */
  var COPY_SVG =
    '<svg height="100%" viewBox="0 0 36 36" width="100%">' +
    '<path d="M21.9,8.3H11.3c-0.9,0-1.7,.8-1.7,1.7v12.3h1.7V10h10.6V8.3z M24.6,11.8h-9.7c-1,0-1.8,.8-1.8,1.8v12.3' +
    'c0,1,.8,1.8,1.8,1.8h9.7c1,0,1.8-0.8,1.8-1.8V13.5C26.3,12.6,25.5,11.8,24.6,11.8z M24.6,25.9h-9.7V13.5h9.7V25.9z"></path>' +
    '</svg>';

  function showToast(msg) {
    var t = h("div", { "class": "copy-toast", text: msg });
    document.body.appendChild(t);
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 1500);
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { showToast("BibTeX copied to clipboard!"); })
        .catch(function () { showToast("Copy failed. Select the text manually."); });
    } else {
      showToast("Copy not supported. Select the text manually.");
    }
  }

  function buildBibtex(cfg) {
    var b = cfg.bibtex;
    if (!b || !b.entry || b.enabled === false) return null;
    var col = h("div", { "class": "column is-four-fifths", style: "position:relative" });
    col.appendChild(h("h2", { "class": "title", html: b.title || "BibTeX" }));
    var content = h("div", { "class": "content has-text-justified", style: "position:relative" });
    var pre = h("pre");
    var code = h("code", { id: "bibtexContent" });
    code.textContent = b.entry;
    pre.appendChild(code);
    content.appendChild(pre);
    var copy = h("div", { "class": "copy-icon", title: "Copy to clipboard", html: COPY_SVG });
    copy.addEventListener("click", function () { copyText(b.entry); });
    content.appendChild(copy);
    col.appendChild(content);
    return h("section", { "class": "section", id: "BibTeX" },
      h("div", { "class": "container is-max-desktop" },
        h("div", { "class": "columns is-centered has-text-centered" }, col)));
  }

  /* ---------- footer ---------- */
  function buildFooter(cfg) {
    var f = cfg.footer || {};
    var content = h("div", { "class": "content has-text-centered" });
    var any = false;
    if (f.showLinks) {
      var links = (cfg.links || []).filter(function (l) { return l.enabled !== false && l.url; });
      if (links.length) {
        var p = h("p", { "class": "footer-icons" });
        links.forEach(function (l) {
          p.appendChild(h("a", { href: l.url, "class": "icon-link", target: "_blank", rel: "noopener", title: l.label || l.type },
            h("i", { "class": l.icon || "fas fa-link" })));
        });
        content.appendChild(p);
        any = true;
      }
    }
    if (f.text) { content.appendChild(h("p", { "class": "footer-note", html: f.text })); any = true; }
    if (!any) return null;
    return h("footer", { "class": "footer" },
      h("div", { "class": "container" },
        h("div", { "class": "columns is-centered" },
          h("div", { "class": "column is-8" }, content))));
  }

  /* ---------- orchestration ---------- */
  function render(cfg) {
    applyHead(cfg);
    var frag = document.createDocumentFragment();
    frag.appendChild(buildHero(cfg));
    if (cfg.lead && cfg.lead.length) {
      var lead = buildSection({ type: "group", blocks: cfg.lead }, { tightTop: true });
      if (lead) frag.appendChild(lead);
    }
    var abs = buildAbstract(cfg);
    if (abs) frag.appendChild(abs);
    (cfg.sections || []).forEach(function (s) {
      var sec = buildSection(s, {});
      if (sec) frag.appendChild(sec);
    });
    var poster = buildPoster(cfg);
    if (poster) frag.appendChild(poster);
    var bib = buildBibtex(cfg);
    if (bib) frag.appendChild(bib);
    var foot = buildFooter(cfg);
    if (foot) frag.appendChild(foot);
    app.innerHTML = "";
    app.appendChild(frag);
  }

  function showError(err) {
    var isFile = location.protocol === "file:";
    var box = h("section", { "class": "section" },
      h("div", { "class": "container is-max-desktop" },
        h("div", { "class": "notification config-error" }, [
          h("h2", { "class": "title is-4", text: "Could not load config.json" }),
          isFile
            ? h("div", null, [
                h("p", { html: "The page was opened directly from the file system, so the browser blocked loading <code>config.json</code> (CORS on the <code>file://</code> protocol)." }),
                h("p", { html: "Start a tiny local server from the project folder, then reload:" }),
                h("pre", { text: "python -m http.server 8000" }),
                h("p", { html: "and open <a href=\"http://localhost:8000\">http://localhost:8000</a>. Deploying to GitHub Pages works without this step." })
              ])
            : h("p", { text: "Details: " + (err && err.message ? err.message : String(err)) })
        ])));
    app.innerHTML = "";
    app.appendChild(box);
  }

  function init() {
    if (!app) return;
    fetch(CONFIG_PATH, { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status + " for " + CONFIG_PATH); return r.json(); })
      .then(render)
      .catch(showError);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
