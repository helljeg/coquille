// Fabrique les zips à envoyer aux boutiques : node build.js
// Un zip par famille de navigateurs, chacun avec le manifest qu'il attend, pour qu'aucune boutique n'affiche d'avertissement :
//   coquille-<v>.zip         Chrome Web Store (manifest complet, comme le dossier)
//   coquille-<v>-firefox.zip Firefox AMO      (sans background.service_worker, que Firefox ignore avec un avertissement)
//   coquille-<v>-edge.zip    Edge Add-ons     (sans background.scripts, qu'Edge refuse, ni réglages Firefox)
// Ils excluent tout ce qui ne sert qu'au développement.
const { execSync } = require("child_process");
const fs = require("fs");

process.chdir(__dirname);
const manifest = fs.readFileSync("manifest.json", "utf8");
if (manifest.includes("REMPLACER")) {
  console.error("manifest.json contient encore REMPLACER : renseignez homepage_url (adresse du site) avant de publier.");
  process.exit(1);
}
const { version } = JSON.parse(manifest);
const ignore = "test.js bench.js bench-qualite.md e2e build.js README.md graphify-out docs publication dist";
const run = (cmd) => execSync(cmd, { stdio: "inherit" }); // s'arrête à la première erreur

run("node test.js");
run(`npx --yes web-ext@8 build --source-dir . --artifacts-dir dist --ignore-files ${ignore} --filename coquille-${version}.zip --overwrite-dest`);
console.log(`Prêt pour Chrome : dist/coquille-${version}.zip`);

// Copie du dossier avec un manifest retouché, puis zip (et lint pour Firefox, dont web-ext est le validateur).
const skip = ignore.split(" ").concat(".claude");
function variant(name, edit, lint = false) {
  const dir = `dist/${name}`;
  fs.rmSync(dir, { recursive: true, force: true });
  for (const f of fs.readdirSync(".")) if (!skip.includes(f)) fs.cpSync(f, `${dir}/${f}`, { recursive: true });
  const m = JSON.parse(manifest);
  edit(m);
  fs.writeFileSync(`${dir}/manifest.json`, JSON.stringify(m, null, 2));
  if (lint) run(`npx --yes web-ext@8 lint --source-dir ${dir}`);
  run(`npx --yes web-ext@8 build --source-dir ${dir} --artifacts-dir dist --filename coquille-${version}-${name}.zip --overwrite-dest`);
  fs.rmSync(dir, { recursive: true });
  console.log(`Prêt pour ${name} : dist/coquille-${version}-${name}.zip`);
}

variant("firefox", (m) => { delete m.background.service_worker; }, true);
variant("edge", (m) => { delete m.background.scripts; delete m.browser_specific_settings; });
