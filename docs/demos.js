// Démos animées du site, communes au français et à l'anglais : les textes viennent de la page (data-*).
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

// Curseur factice des démonstrations : se déplace vers un élément ou un point, clique avec une onde.
function pointer(container) {
  const cursor = container.querySelector(".cursor");
  let x = 0, y = 0;
  const place = (px, py) => { x = px; y = py; cursor.style.transform = `translate(${x}px, ${y}px)`; };
  return {
    cursor, place,
    pos: () => ({ x, y }),
    // Repart d'un coin sans glisser, pour le début de chaque boucle.
    jump(fx, fy) {
      cursor.style.transition = "none";
      place(container.offsetWidth * fx, container.offsetHeight * fy);
      void cursor.offsetWidth; cursor.style.transition = "";
    },
    async move(el, fx = 0.5, fy = 0.5) {
      const d = container.getBoundingClientRect(), r = el.getBoundingClientRect();
      place(r.left - d.left + r.width * fx, r.top - d.top + r.height * fy);
      await wait(950);
    },
    async at(px, py) { place(px, py); await wait(950); },
    async click() {
      const ring = document.createElement("span");
      ring.className = "ripple"; ring.style.left = x + "px"; ring.style.top = y + "px";
      container.append(ring); setTimeout(() => ring.remove(), 600);
      cursor.classList.add("down"); await wait(140); cursor.classList.remove("down");
    },
  };
}

// Lance une boucle la première fois que la démo arrive à l'écran.
function loopWhenVisible(el, play) {
  new IntersectionObserver((entries, obs) => {
    if (!entries[0].isIntersecting) return;
    obs.disconnect();
    document.fonts.ready.then(async () => { for (;;) await play(); });
  }, { threshold: 0.35 }).observe(el);
}

// Réponse affichée d'un bloc en fondu, comme dans l'extension depuis la 1.4 (réponse complète, plus de flux).
async function stream(el, text) {
  el.textContent = text;
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
    el.animate([{ opacity: 0, filter: "blur(3px)" }, { opacity: 1, filter: "none" }], { duration: 300, easing: "ease-out" });
  await wait(300);
}

// Reformulation : la souris bascule le switch, reformule en ton professionnel, puis passe en décontracté.
(() => {
  const demo = document.querySelector(".r-demo");
  if (!demo) return;
  const $ = (s) => demo.querySelector(s);
  const app = $(".app"), mode = $(".d-mode:not(.d-tone)"), tone = $(".d-tone"), more = $(".d-more"), btn = $(".d-btn");
  const review = $(".d-review"), list = $(".d-changes"), out = $(".d-out");
  const TONES = { pro: JSON.parse(demo.dataset.pro), casual: JSON.parse(demo.dataset.casual) };
  // Une partie est soit du texte gardé, soit [avant, après] ; l'un des deux peut être vide.
  const after = (parts) => parts.map((p) => (typeof p === "string" ? p : p[1])).join("").replace(/ {2,}/g, " ").trim();
  function build(parts) {
    list.textContent = "";
    let i = 0;
    for (const p of parts) {
      if (typeof p === "string") { list.append(p); continue; }
      const span = document.createElement("span");
      for (const [tag, txt] of [["del", p[0]], ["ins", p[1]]]) {
        if (!txt) continue;
        const el = document.createElement(tag);
        el.textContent = txt; el.style.setProperty("--i", i);
        span.append(el);
      }
      list.append(span); i++;
    }
  }
  const flip = (row, on) => {
    row.classList.toggle("flip", on);
    row.querySelector("span:first-child").classList.toggle("on", !on);
    row.querySelector("span:last-child").classList.toggle("on", on);
  };

  // La maquette prend d'emblée la hauteur de son état le plus grand : sinon elle grandit en cours de boucle
  // et toute la suite de la page saute (c'était le cas en anglais, où la colonne de texte est plus courte).
  // shortcut: mesurée une fois (polices chargées), pas recalculée si la fenêtre change de largeur.
  const fit = () => {
    const was = { open: more.classList.contains("open"), list: [...list.childNodes], out: out.textContent };
    more.style.transition = "none"; more.classList.add("open");
    let tallest = 0;
    for (const parts of Object.values(TONES)) {
      build(parts); out.textContent = after(parts);
      tallest = Math.max(tallest, app.offsetHeight);
    }
    app.style.minHeight = tallest + "px";
    more.classList.toggle("open", was.open); void more.offsetHeight; more.style.transition = "";
    list.replaceChildren(...was.list); out.textContent = was.out;
  };
  document.fonts.ready.then(fit);

  if (reducedMotion) {
    flip(mode, true); more.classList.add("open"); btn.textContent = btn.dataset.rephrase;
    build(TONES.pro); review.classList.add("show"); out.textContent = after(TONES.pro);
    return;
  }

  const { cursor, move, click, jump } = pointer(demo);
  const press = async () => { await move(btn); btn.classList.add("press"); await click(); btn.classList.remove("press"); };
  async function rewrite(parts) {
    review.classList.remove("show"); app.classList.add("busy");
    await wait(600);
    await stream(out, after(parts));
    build(parts); void review.offsetWidth; review.classList.add("show");
    app.classList.remove("busy");
  }

  async function play() {
    flip(mode, false); flip(tone, false); more.classList.remove("open");
    btn.textContent = btn.dataset.fix; review.classList.remove("show"); out.textContent = "";
    jump(0.85, 0.95);
    app.classList.remove("fin");
    await wait(700);
    cursor.classList.remove("hide");

    await move(mode.querySelector(".d-switch")); await click();
    flip(mode, true); more.classList.add("open"); btn.textContent = btn.dataset.rephrase;
    await wait(1100);
    await press();
    await rewrite(TONES.pro);
    await wait(3200);

    await move(tone.querySelector(".d-switch")); await click();
    flip(tone, true);
    await wait(600);
    await press();
    await rewrite(TONES.casual);
    await wait(3400);

    cursor.classList.add("hide"); app.classList.add("fin");
    await wait(1200);
  }
  loopWhenVisible(demo, play);
})();

// Fenêtre détachée : on détache, on déplace, on agrandit jusqu'à la limite, on clique ailleurs (la saisie se vide), on recolle.
(() => {
  const demo = document.querySelector(".w-demo");
  if (!demo) return;
  const $ = (s) => demo.querySelector(s);
  const desk = $(".w-desk"), win = $(".w-win"), title = $(".w-title"), field = $(".w-field"), text = $(".w-text");
  const out = $(".w-out"), btn = $(".w-btn"), page = $(".w-page .w-line");
  const T = demo.dataset;
  const geo = (l, t, w, h) => Object.assign(win.style, { left: l + "px", top: t + "px", width: w + "px", height: h + "px" });

  let W, H, popup;
  function reset() {
    W = desk.clientWidth; H = desk.clientHeight;
    popup = { w: W * 0.4, h: H * 0.62 };
    win.style.transition = "none";
    win.classList.remove("detached", "blur", "clearing", "limit");
    geo(W - popup.w - 10, 38, popup.w, popup.h);
    text.textContent = T.text1; out.textContent = T.fixed1;
    void win.offsetWidth; win.style.transition = "";
  }

  reset();
  if (reducedMotion) { win.classList.add("detached"); geo(W * 0.08, H * 0.18, W * 0.5, H * 0.7); return; }

  const { cursor, move, at, click, jump, pos } = pointer(demo);
  const hold = (on) => cursor.classList.toggle("down", on);

  async function play() {
    jump(0.5, 0.95);
    desk.classList.remove("fin");
    await wait(700);
    cursor.classList.remove("hide");

    // Détacher : la fenêtre prend sa barre de titre.
    await move($(".w-detach")); await click();
    win.classList.add("detached");
    await wait(900);

    // Déplacer par la barre de titre : fenêtre et curseur glissent ensemble.
    await move(title, 0.35, 0.5);
    const l = W * 0.06, t = H * 0.17, dx = pos().x - parseFloat(win.style.left), dy = pos().y - parseFloat(win.style.top);
    hold(true); geo(l, t, popup.w, popup.h); await at(l + dx, t + dy); hold(false);
    await wait(400);

    // Agrandir par le coin : la fenêtre s'arrête à sa taille maximale, le curseur continue.
    await at(l + popup.w - 5, t + popup.h - 5);
    hold(true); geo(l, t, W * 0.56, H * 0.74); await at(Math.min(W * 0.82, l + W * 0.72), Math.min(H * 0.96, t + H * 0.84)); hold(false);
    win.classList.add("limit"); await wait(700); win.classList.remove("limit");
    await wait(500);

    // Clic dans la page : la fenêtre perd le focus et se vide.
    await move(page, 0.85, 0.5); await click();
    win.classList.add("blur", "clearing");
    await wait(450);
    text.textContent = ""; out.textContent = ""; win.classList.remove("clearing");
    await wait(1300);

    // Retour : on colle le texte suivant et on corrige.
    await move(field, 0.3, 0.4); await click();
    win.classList.remove("blur"); field.classList.add("focus");
    const chip = document.createElement("kbd");
    chip.className = "w-paste"; chip.textContent = T.paste;
    chip.style.left = pos().x + 16 + "px"; chip.style.top = pos().y + 14 + "px";
    demo.append(chip); setTimeout(() => chip.remove(), 1000);
    await wait(350);
    text.textContent = T.text2;
    await wait(700);
    field.classList.remove("focus");
    await move(btn); btn.classList.add("press"); await click(); btn.classList.remove("press");
    await wait(400);
    await stream(out, T.fixed2);
    await wait(2600);

    cursor.classList.add("hide"); desk.classList.add("fin");
    await wait(700);
    reset();
    await wait(500);
  }
  loopWhenVisible(demo, play);
})();
