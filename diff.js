// Diff mot à mot entre le texte saisi et la correction, pour montrer ce qui a changé.
// shortcut: LCS en O(n·m), lent au-delà de quelques milliers de mots ; passer à Myers si besoin.
function diffWords(before, after) {
  const A = before.split(/(\s+)/).filter(Boolean);
  const B = after.split(/(\s+)/).filter(Boolean);
  const n = A.length, m = B.length;
  const L = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1)); // L[i][j] = LCS de A[i..] et B[j..]
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--)
      L[i][j] = A[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);

  const out = [];
  const push = (type, text) => {
    const last = out[out.length - 1];
    if (last && last.type === type) last.text += text;
    else out.push({ type, text });
  };
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (A[i] === B[j]) { push("same", A[i]); i++; j++; }
    else if (L[i + 1][j] >= L[i][j + 1]) push("del", A[i++]);
    else push("ins", B[j++]);
  }
  while (i < n) push("del", A[i++]);
  while (j < m) push("ins", B[j++]);
  return out;
}

// Regroupe suppressions et ajouts voisins en corrections : texte inchangé (string) et corrections ({ from, to }).
function toChanges(parts) {
  const out = [];
  for (const { type, text } of parts) {
    if (type === "same") { out.push(text); continue; }
    let last = out[out.length - 1];
    if (typeof last !== "object") out.push((last = { from: "", to: "" }));
    last[type === "del" ? "from" : "to"] += text;
  }
  return out;
}

if (typeof module !== "undefined") module.exports = { diffWords, toChanges };
