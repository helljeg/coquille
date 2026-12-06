// Fabrique le zip à envoyer aux boutiques (Chrome Web Store, Edge Add-ons, Firefox AMO) : node build.js
// Le même zip sert aux trois. Il exclut tout ce qui ne sert qu'au développement.
const { execSync } = require("child_process");
const fs = require("fs");

process.chdir(__dirname);
const manifest = fs.readFileSync("manifest.json", "utf8");
if (manifest.includes("REMPLACER")) {
  console.error("manifest.json contient encore REMPLACER : renseignez homepage_url (adresse du site) avant de publier.");
  process.exit(1);
}
const { version } = JSON.parse(manifest);
const ignore = "test.js bench.js build.js README.md graphify-out docs publication dist";
const run = (cmd) => execSync(cmd, { stdio: "inherit" }); // s'arrête à la première erreur

run("node test.js");
// Un avertissement est attendu : Firefox ignore background.service_worker (utilisé par Chrome) et lit background.scripts.
run(`npx --yes web-ext@8 lint --source-dir . --ignore-files ${ignore}`);
run(`npx --yes web-ext@8 build --source-dir . --artifacts-dir dist --ignore-files ${ignore} --filename coquille-${version}.zip --overwrite-dest`);
console.log(`Prêt : dist/coquille-${version}.zip`);
