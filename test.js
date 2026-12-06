// Auto-test sans clé ni réseau : node test.js
const assert = require("assert");
const { correct, explain, errorMessage } = require("./gemini.js");
const { diffWords, toChanges } = require("./diff.js");

const reply = (status, body) => async (url, opts) => {
  reply.last = { url, opts };
  return new Response(body, { status });
};
const sse = (...texts) =>
  texts.map((t) => `data: ${JSON.stringify({ candidates: [{ content: { parts: [{ text: t }] } }] })}\r\n\r\n`).join("");

(async () => {
  global.fetch = reply(200, sse(" Je suis allé", " au marché. \n"));
  const seen = [];
  assert.strictEqual(await correct("je suis aller au marcher", "K", (t) => seen.push(t)), "Je suis allé au marché.");
  assert.deepStrictEqual(seen, [" Je suis allé", " Je suis allé au marché. \n"]);
  assert.match(reply.last.url, /:streamGenerateContent\?alt=sse$/);
  assert.strictEqual(reply.last.opts.headers["x-goog-api-key"], "K");

  global.fetch = reply(429, JSON.stringify({ error: { message: "Resource exhausted" } }));
  await assert.rejects(correct("x", "K"), (e) => /Quota gratuit/.test(e.message) && e.retryAfter === 60 && !e.daily);

  const quota = (quotaId, retryDelay) => JSON.stringify({ error: { message: "quota", details: [
    { "@type": "type.googleapis.com/google.rpc.QuotaFailure", violations: [{ quotaId }] },
    { "@type": "type.googleapis.com/google.rpc.RetryInfo", retryDelay },
  ] } });
  global.fetch = reply(429, quota("GenerateRequestsPerMinutePerProjectPerModel-FreeTier", "37.2s"));
  await assert.rejects(correct("x", "K"), (e) => e.retryAfter === 38 && !e.daily);
  global.fetch = reply(429, quota("GenerateRequestsPerDayPerProjectPerModel-FreeTier", "12s"));
  await assert.rejects(correct("x", "K"), (e) => e.daily && e.retryAfter > 0 && e.retryAfter <= 86400);

  global.fetch = reply(200, `data: ${JSON.stringify({ candidates: [] })}`); // sans saut de ligne final
  await assert.rejects(correct("x", "K"), /pas renvoyé de texte/);

  assert.match(errorMessage(400, "API key not valid"), /invalide/);

  assert.deepStrictEqual(diffWords("je suis aller au marcher", "Je suis allé au marché."), [
    { type: "del", text: "je" }, { type: "ins", text: "Je" },
    { type: "same", text: " suis " },
    { type: "del", text: "aller" }, { type: "ins", text: "allé" },
    { type: "same", text: " au " },
    { type: "del", text: "marcher" }, { type: "ins", text: "marché." },
  ]);
  assert.deepStrictEqual(diffWords("déjà correct", "déjà correct"), [{ type: "same", text: "déjà correct" }]);
  assert.deepStrictEqual(diffWords("", "Bonjour"), [{ type: "ins", text: "Bonjour" }]);

  assert.deepStrictEqual(toChanges(diffWords("je suis aller au marcher", "Je suis allé au marché.")), [
    { from: "je", to: "Je" }, " suis ", { from: "aller", to: "allé" }, " au ", { from: "marcher", to: "marché." },
  ]);

  const json = (v) => JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(v) }] } }] });
  global.fetch = reply(200, json(["Participe passé après être.", "Nom commun."]));
  const changes = [{ from: "aller", to: "allé" }, { from: "marcher", to: "marché" }];
  assert.deepStrictEqual(await explain("je suis aller au marcher", changes, "K"), ["Participe passé après être.", "Nom commun."]);
  assert.match(reply.last.url, /:generateContent$/);
  assert.match(JSON.parse(reply.last.opts.body).contents[0].parts[0].text, /« aller » → « allé »/);
  global.fetch = reply(200, json(["Une seule."])); // réponse trop courte : on complète
  assert.deepStrictEqual(await explain("x", changes, "K"), ["Une seule.", "Pas d'explication pour cette correction."]);
  console.log("OK");
})();
