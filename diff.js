// Diff mot à mot entre le texte saisi et la correction, pour montrer ce qui a changé.
// Les blancs (espaces, retours à la ligne) ne sont jamais une correction : deux blancs sont égaux, et c'est celui
// de la correction qui est gardé, pour que le panneau montre les retours à la ligne du texte corrigé.
// shortcut: LCS en O(n·m), lent au-delà de quelques milliers de mots ; passer à Myers si besoin.
const isBlank = (s) => /^\s+$/.test(s);
const same = (a, b) => a === b || (isBlank(a) && isBlank(b));

function diffWords(before, after) {
  const A = before.split(/(\s+)/).filter(Boolean);
  const B = after.split(/(\s+)/).filter(Boolean);
  const n = A.length, m = B.length;
  const L = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1)); // L[i][j] = LCS de A[i..] et B[j..]
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--)
      L[i][j] = same(A[i], B[j]) ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);

  const out = [];
  const push = (type, text) => {
    const last = out[out.length - 1];
    if (last && last.type === type) last.text += text;
    else out.push({ type, text });
  };
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (same(A[i], B[j])) { push("same", B[j]); i++; j++; }
    else if (L[i + 1][j] >= L[i][j + 1]) push("del", A[i++]);
    else push("ins", B[j++]);
  }
  while (i < n) push("del", A[i++]);
  while (j < m) push("ins", B[j++]);
  return out;
}

// Regroupe suppressions et ajouts voisins en corrections : texte inchangé (string) et corrections ({ from, to }).
// Les blancs au bord d'une correction en sortent : supprimés, ils disparaissent ; ajoutés, ils restent du texte simple
// (sinon un retour à la ligne s'affichait barré ou souligné). Un blanc supprimé laisse une espace simple s'il le faut
// pour que le mot barré ne colle pas à son voisin (« réunion elle est » → « réunion ~~elle~~ est », pas « ~~elle~~est »).
function toChanges(parts) {
  const out = [];
  const last = () => out[out.length - 1];
  const plain = (s) => {
    if (!s) return;
    if (typeof last() === "string") out[out.length - 1] += s;
    else out.push(s);
  };
  let dropped = false; // la correction en cours a perdu un blanc à sa fin
  for (const { type, text } of parts) {
    if (type === "same") {
      if (dropped && typeof last() === "object" && !/^\s/.test(text)) plain(" ");
      dropped = false;
      plain(text);
      continue;
    }
    const [, lead, core, trail] = text.match(/^(\s*)([\s\S]*?)(\s*)$/);
    if (type === "ins") plain(lead);
    else if (lead && typeof last() === "string" && !/\s$/.test(last())) plain(" ");
    if (core) {
      let change = last();
      if (typeof change !== "object") out.push((change = { from: "", to: "" }));
      change[type === "del" ? "from" : "to"] += core;
      dropped = false;
    }
    if (type === "ins") plain(trail);
    else if (trail) dropped = true;
  }
  return out;
}

// Reformulation : deux changements séparés par un petit mot (« to », « de ») ou un blanc n'en font qu'un, sinon une phrase réécrite
// devient une mosaïque de bouts barrés et soulignés. Pas en correction : chaque faute y garde sa règle.
function mergeClose(items) {
  const out = [];
  for (const it of items) {
    const [a, gap] = out.slice(-2);
    if (typeof it === "object" && typeof a === "object" && typeof gap === "string" && !gap.includes("\n") && /^\S{0,3}$/.test(gap.trim())) {
      out.splice(-2, 2, { from: (a.from + gap + it.from).trim(), to: (a.to + gap + it.to).trim() });
    } else out.push(it);
  }
  return out;
}

if (typeof module !== "undefined") module.exports = { diffWords, toChanges, mergeClose };
