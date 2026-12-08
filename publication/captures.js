// Pilote de captures.html (script séparé : les pages d'extension refusent les scripts en ligne).
(async () => {
  const vue = new URLSearchParams(location.search).get("vue") || "popup";
  const en = chrome.i18n.getMessage("lang") === "en";
  const DEMO = en ? {
    titre: ["Your mistakes, struck out in one click.", "Every correction is shown, and the rule explained on hover."],
    texte: "their going too the park tomorow and they wants to bring there dog.",
    corrige: "They're going to the park tomorrow and they want to bring their dog.",
    survol: 3,
    rangs: ["sujet_verbe", "homophones", "orthographe", "majuscules", "pluriel", "conjugaison", "ponctuation"],
    regles: { their: ["homophones", "“They're” means “they are”; “their” shows possession."], too: ["homophones", "“To” goes before a place; “too” means “also”."],
      tomorow: ["orthographe", "“Tomorrow” is spelled with a double r."], wants: ["sujet_verbe", "The verb agrees with its plural subject, “they”."],
      there: ["homophones", "“Their” shows possession; “there” is a place."] },
    exemples: { homophones: [["their", "they're"], ["there", "their"], ["its", "it's"]], sujet_verbe: [["wants", "want"], ["was", "were"]], orthographe: [["tomorow", "tomorrow"]] },
    historique: [["their going too the park tomorow.", "They're going to the park tomorrow."], ["i seen him on monday.", "I saw him on Monday."]],
    // Réponse réelle de Gemini en ton professionnel.
    reformulation: ["Correct, or rewrite.", "Flip a switch and Coquille rewrites your sentences in the tone you choose: professional or casual.",
      "hey, just wanted to let you know the meeting got moved to thursday. can you tell me if thats ok with you ?",
      "I am writing to inform you that the meeting has been rescheduled for Thursday. Could you please confirm if this adjustment is convenient for you?"],
    fenetre: ["Always at hand.", "Open Coquille in its own window: it no longer closes when you click elsewhere.",
      "Hi Anna,\n\nplease find attach the document you asked for.\n\nBest,",
      "Hi Anna,\n\nPlease find attached the document you asked for.\n\nBest,"],
  } : {
    titre: ["Vos fautes, biffées en un clic.", "Chaque correction est montrée, et la règle expliquée au survol."],
    texte: "je suis aller au marcher hier et j'ai acheter des pomme pour mes enfant qui adore sa.",
    corrige: "Je suis allé au marché hier et j'ai acheté des pommes pour mes enfants qui adorent ça.",
    survol: 1,
    rangs: ["er_e", "homophones", "pp_etre", "accents", "sujet_verbe", "pluriel", "majuscules"],
    regles: { je: ["majuscules", "Une phrase commence par une majuscule."], aller: ["er_e", "Après l'auxiliaire « être », on emploie le participe passé, pas l'infinitif."],
      marcher: ["orthographe", "Ici, « marché » est un nom : le lieu où l'on fait ses courses."], acheter: ["er_e", "Après « avoir », on emploie le participe passé en -é."],
      pomme: ["pluriel", "Après « des », le nom se met au pluriel."], enfant: ["pluriel", "Après « mes », le nom se met au pluriel."],
      adore: ["sujet_verbe", "Le verbe s'accorde avec « enfants », au pluriel."], "sa.": ["homophones", "« Ça » remplace « cela » ; « sa » est un déterminant."] },
    exemples: { er_e: [["aller", "allé"], ["acheter", "acheté"], ["mangé", "manger"]], homophones: [["sa", "ça"], ["a", "à"], ["on", "ont"]], pp_etre: [["parti", "parties"]] },
    historique: [["je suis aller au marcher hier.", "Je suis allé au marché hier."], ["les filles sont parti a la plage", "Les filles sont parties à la plage."]],
    reformulation: ["Corriger, ou reformuler.", "Un switch, et Coquille réécrit vos phrases dans le ton choisi : professionnel ou décontracté.",
      "salut, je voulais te dire que la réunion elle est décalé a jeudi. tu peux me confirmer si sa te va ?",
      "Je t'informe que la réunion est reportée à jeudi. Pourrais-tu me confirmer si cela te convient ?"],
    fenetre: ["Toujours sous la main.", "Détachez Coquille dans sa propre fenêtre : elle ne se ferme plus quand vous cliquez ailleurs.",
      "Bonjour,\n\nje vous joint le document demandé.\n\nCordialement,",
      "Bonjour,\n\nJe vous joins le document demandé.\n\nCordialement,"],
  };
  const SCENE = DEMO[vue]; // vues reformulation et fenêtre : [titre, sous-titre, texte, résultat]

  // Données de démonstration : clé factice, 30 jours de bilan, exemples et historique.
  const stats = {}, rules = DEMO.rangs; // règles du bilan de démonstration, de la plus fréquente à la moins fréquente
  for (let i = 0; i < 30; i++) {
    if (i % 4 === 3) continue;
    const day = new Date(); day.setDate(day.getDate() - i);
    const fautes = {};
    rules.forEach((r, j) => { const n = (i * 7 + j * 3) % (9 - j); if (n > 2) fautes[r] = n - 2; });
    stats[day.toLocaleDateString("sv")] = { textes: 1 + (i % 3), fautes };
  }
  const examples = Object.fromEntries(Object.entries(DEMO.exemples).map(([r, l]) => [r, l.map(([from, to]) => ({ from, to, date: Date.now() }))]));
  const history = DEMO.historique.map(([original, corrected], i) => ({ date: Date.now() - (i + 1) * 36e5, original, corrected }));
  await chrome.storage.local.clear();
  await chrome.storage.session.clear();
  await chrome.storage.local.set({ apiKey: "cle-de-demonstration", stats, examples, history, autoCopy: false,
    rephrase: vue === "reformulation", clearOnBlur: vue === "fenetre" });

  const frame = document.createElement("iframe");
  const titre = (SCENE || DEMO.titre).map((s) => s.replace(/ ([:;?!])/g, " $1")); // espace insécable avant « : » en français
  if (vue === "popup" || vue === "reformulation") {
    document.body.innerHTML = `<div><h1>${titre[0]}</h1><p>${titre[1]}</p></div>`;
    frame.src = "../popup.html";
    frame.style.cssText = "width: 360px; height: 560px"; // largeur réelle de la fenêtre (body de popup.html)
  } else if (vue === "fenetre") {
    // Mise en scène de la fenêtre détachée : vrai popup avec la classe « fenetre », dans un cadre de fenêtre.
    document.body.innerHTML = `<div><h1>${titre[0]}</h1><p>${titre[1]}</p></div>
      <div class="win"><div class="bar"><b>Coquille</b><span>–&nbsp;&nbsp;▢&nbsp;&nbsp;✕</span></div></div>`;
    frame.src = "../popup.html";
    frame.style.cssText = "width: 440px; height: 600px; border-radius: 0; box-shadow: none";
    document.querySelector(".win").append(frame);
  } else {
    document.body.className = "full";
    frame.src = vue === "bilan" ? "../bilan.html" : "../tuto.html";
  }
  if (!frame.isConnected) document.body.append(frame);

  frame.onload = () => {
    const w = frame.contentWindow, d = frame.contentDocument;
    // Chrome sans fenêtre fige le temps des animations : on les affiche directement dans leur état final.
    d.head.insertAdjacentHTML("beforeend", "<style>*, *::before { animation-duration: 0s !important; animation-delay: 0s !important; transition: none !important; }</style>");
    if (vue === "tuto") return ["next", "next"].forEach((id) => d.getElementById(id).click()); // étape 3
    if (vue === "bilan") return setTimeout(() => d.querySelector(".rule")?.click(), 500);
    // Popup : Gemini simulé, correction (ou reformulation) puis survol d'une faute.
    if (vue === "fenetre") {
      d.body.classList.add("fenetre");
      d.getElementById("detach").hidden = true; // comme dans la vraie fenêtre
    }
    w.correct = async () => (SCENE ? SCENE[3] : DEMO.corrige);
    w.explain = async (original, changes) => changes.map((c) => {
      const [rule, text] = DEMO.regles[c.from.trim()] || ["autre", ""];
      return { rule, text };
    });
    setTimeout(async () => {
      d.getElementById("input").spellcheck = false; // pas de vagues rouges du navigateur sur la photo
      d.getElementById("input").value = SCENE ? SCENE[2] : DEMO.texte;
      await w.fix();
      setTimeout(() => {
        if (vue === "popup") d.querySelectorAll(".change")[DEMO.survol]?.dispatchEvent(new w.MouseEvent("mouseover", { bubbles: true }));
        setTimeout(() => {
          // fix() fait défiler jusqu'au panneau : on remet la page et la fenêtre en haut avant la photo.
          w.scrollTo(0, 0); window.scrollTo(0, 0);
          frame.style.height = Math.min(vue === "fenetre" ? 680 : 770, Math.ceil(d.body.getBoundingClientRect().bottom + 4)) + "px"; // la fenêtre épouse son contenu
        }, 300);
      }, 300);
    }, 300);
  };
})();
