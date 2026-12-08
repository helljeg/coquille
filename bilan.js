// Page « Mon bilan » : lit ce que le popup enregistre dans storage.local et se redessine à chaque changement.
const dayKey = (d) => d.toLocaleDateString("sv"); // AAAA-MM-JJ à l'heure locale, comme dans popup.js

// Totaux et série quotidienne sur la période ("7", "30" ou "tout"). Fonction pure, testée dans test.js.
function aggregate(stats, period, now = new Date()) {
  const first = Object.keys(stats).sort()[0];
  const span = period === "tout"
    ? (first ? Math.round((new Date(dayKey(now)) - new Date(first)) / 864e5) + 1 : 1)
    : Number(period);
  const fautes = {};
  let textes = 0, total = 0;
  const daily = [];
  for (let i = span - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const key = dayKey(d);
    const s = stats[key] || { textes: 0, fautes: {} };
    let n = 0;
    for (const [rule, c] of Object.entries(s.fautes)) { fautes[rule] = (fautes[rule] || 0) + c; n += c; }
    textes += s.textes;
    total += n;
    daily.push({ key, textes: s.textes, fautes: n });
  }
  return { textes, total, fautes, daily };
}

if (typeof module !== "undefined") module.exports = { aggregate };

if (typeof document !== "undefined") {
  const $ = (id) => document.getElementById(id);
  const num = (n) => n.toLocaleString(t("lang"), { maximumFractionDigits: 1 });
  function build(tag, props, children) {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  }
  let period = "30";
  let data = {};
  const open = new Set(); // règles dépliées, gardées d'un rendu à l'autre

  // Barres et colonnes partent de zéro puis prennent leur taille : l'animation suit chaque changement.
  const grow = (fn) => requestAnimationFrame(() => requestAnimationFrame(fn));

  function renderTiles(agg) {
    $("tTextes").textContent = num(agg.textes);
    $("tFautes").textContent = num(agg.total);
    $("tMoyenne").textContent = agg.textes ? num(agg.total / agg.textes) : "0";
    const top = Object.entries(agg.fautes).sort((a, b) => b[1] - a[1])[0];
    $("tTop").textContent = top ? RULES.find((r) => r.id === top[0]).label : "–";
  }

  function renderRules(agg) {
    const ranked = RULES.filter((r) => agg.fautes[r.id]).sort((a, b) => agg.fautes[b.id] - agg.fautes[a.id]);
    $("empty").hidden = ranked.length > 0;
    const max = ranked.length ? agg.fautes[ranked[0].id] : 1;
    const bars = [];
    $("rules").replaceChildren(...ranked.map((r) => {
      const n = agg.fautes[r.id];
      const bar = build("span", { className: "bar" }, []);
      bars.push([bar, (n / max) * 100]);
      const btn = build("button", {
        className: "rule",
        title: t("ruleShare", tn("mistakesCount", n, num(n)), Math.round((n / agg.total) * 100)),
      }, [
        build("span", { className: "name" }, [r.label]),
        build("span", { className: "track" }, [bar]),
        build("span", { className: "count" }, [num(n)]),
      ]);
      btn.setAttribute("aria-expanded", open.has(r.id));
      btn.setAttribute("aria-label", t("ruleCount", r.label, tn("mistakesCount", n, num(n))));
      const li = build("li", {}, [btn]);
      if (open.has(r.id)) li.append(detail(r));
      btn.addEventListener("click", () => {
        if (open.has(r.id)) { open.delete(r.id); li.querySelector(".detail")?.remove(); }
        else { open.add(r.id); li.append(detail(r)); }
        btn.setAttribute("aria-expanded", open.has(r.id));
      });
      return li;
    }));
    grow(() => bars.forEach(([bar, w]) => { bar.style.width = `${w}%`; }));
  }

  function detail(rule) {
    const examples = (data.examples?.[rule.id] || []).map((e) => build("li", {}, [
      ...(e.from ? [build("del", {}, [e.from])] : []),
      ...(e.to ? [build("ins", {}, [e.to])] : []),
    ]));
    return build("div", { className: "detail" }, [
      build("p", {}, [rule.rappel]),
      build("p", { className: "astuce" }, [build("b", {}, [t("tip")]), rule.astuce]),
      ...(examples.length ? [build("ul", { className: "examples", ariaLabel: t("yourExamples") }, examples)] : []),
    ]);
  }

  function renderTrend(agg) {
    // Au-delà de 60 jours, une colonne par semaine pour garder des colonnes lisibles.
    const step = agg.daily.length > 60 ? 7 : 1;
    const buckets = [];
    for (let i = 0; i < agg.daily.length; i += step) {
      const part = agg.daily.slice(i, i + step);
      buckets.push({ key: part[0].key, textes: part.reduce((s, d) => s + d.textes, 0), fautes: part.reduce((s, d) => s + d.fautes, 0) });
    }
    const label = (key) => new Date(key + "T12:00").toLocaleDateString(t("lang"), step === 1 ? { weekday: "short", day: "numeric", month: "short" } : { day: "numeric", month: "short" });
    const name = (b) => (step === 1 ? label(b.key) : t("weekOf", label(b.key)));
    $("trendHint").textContent = t(step === 1 ? "bilanPerDay" : "bilanPerWeek");
    const max = Math.max(1, ...buckets.map((b) => b.fautes));
    const cols = buckets.map((b) => {
      const fill = build("span", {}, []);
      const col = build("div", { className: "col" + (b.fautes ? "" : " zero") }, [fill]);
      col.addEventListener("pointerenter", () => showTip(col, b, name(b)));
      col.addEventListener("pointerleave", () => { $("tooltip").hidden = true; });
      return [col, fill, (b.fautes / max) * 100];
    });
    $("trend").replaceChildren(...cols.map(([c]) => c));
    $("axis").replaceChildren(build("span", {}, [label(buckets[0].key)]), build("span", {}, [t("today")]));
    grow(() => cols.forEach(([, fill, h]) => { fill.style.height = `${h}%`; }));
    $("trendTable").replaceChildren(...buckets.slice().reverse().map((b) =>
      build("tr", {}, [build("td", {}, [name(b)]), build("td", {}, [num(b.textes)]), build("td", {}, [num(b.fautes)])])));
  }

  function showTip(col, b, title) {
    const tip = $("tooltip");
    tip.replaceChildren(build("b", {}, [title]), build("br", {}, []),
      `${tn("mistakesCount", b.fautes, num(b.fautes))} · ${tn("textsCount", b.textes, num(b.textes))}`);
    const card = col.closest(".card").getBoundingClientRect();
    const r = col.querySelector("span").getBoundingClientRect(); // le haut de la colonne remplie
    tip.style.left = `${r.left + r.width / 2 - card.left}px`;
    tip.style.top = `${r.top - card.top}px`;
    tip.hidden = false;
  }

  function renderHistory() {
    const history = data.history || [];
    const q = $("search").value.trim().toLowerCase();
    const shown = q ? history.filter((h) => (h.original + "\n" + h.corrected).toLowerCase().includes(q)) : history;
    $("historyHint").textContent = data.keepHistory === false
      ? t("historyOff")
      : !history.length ? t("historyEmpty")
      : q && !shown.length ? t("historyNoMatch")
      : t("bilanHistoryHint");
    $("history").replaceChildren(...shown.map((h) => {
      const text = build("div", { className: "text" }, toChanges(diffWords(h.original, h.corrected)).map((it) =>
        typeof it === "string" ? it : build("span", {}, [
          ...(it.from ? [build("del", {}, [it.from])] : []),
          ...(it.to ? [build("ins", {}, [it.to])] : []),
        ])));
      const copy = build("button", { className: "ghost copy" }, [t("copy")]);
      copy.setAttribute("aria-label", t("copyLabel"));
      copy.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(h.corrected);
          $("status").textContent = t("copiedSentence");
        } catch {
          $("status").textContent = t("copyFailed");
        }
      });
      const date = new Date(h.date);
      return build("li", {}, [
        build("time", { dateTime: date.toISOString() }, [date.toLocaleString(t("lang"), { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })]),
        text, copy,
      ]);
    }));
    $("clearHistory").disabled = !history.length;
  }

  function render() {
    const agg = aggregate(data.stats || {}, period);
    $("paused").hidden = data.trackStats !== false;
    $("reset").disabled = !Object.keys(data.stats || {}).length;
    renderTiles(agg);
    renderRules(agg);
    renderTrend(agg);
    renderHistory();
  }

  const KEYS = ["stats", "examples", "history", "trackStats", "keepHistory"];
  const load = async () => { data = await chrome.storage.local.get(KEYS); render(); };
  load();
  // Une correction faite dans le popup pendant que la page est ouverte apparaît aussitôt.
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && KEYS.some((k) => k in changes)) load();
  });

  document.querySelectorAll("[data-period]").forEach((b) => b.addEventListener("click", () => {
    period = b.dataset.period;
    document.querySelectorAll("[data-period]").forEach((x) => x.setAttribute("aria-pressed", x === b));
    render();
  }));
  $("search").addEventListener("input", renderHistory);
  $("clearHistory").addEventListener("click", () => {
    if (confirm(t("confirmClearHistory"))) chrome.storage.local.remove("history");
  });
  $("reset").addEventListener("click", () => {
    if (confirm(t("confirmReset"))) chrome.storage.local.remove(["stats", "examples"]);
  });
}
