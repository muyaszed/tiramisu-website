// Builds the one-file site (index.html) from src/.
// Usage: node build.mjs     (needs Node 18+, no installs)
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const SRC = "src";
const read = (p) => readFileSync(join(SRC, p), "utf8");
const mime = (p) => (p.endsWith(".webp") ? "image/webp" : "image/jpeg");
const dataUri = (p) => "data:" + mime(p) + ";base64," + readFileSync(join(SRC, p)).toString("base64");
const inlineImages = (s) => s.replace(/(["'])(images\/[\w.-]+\.(?:jpe?g|webp))\1/g, (_, q, p) => q + dataUri(p) + q);

let html = read("index.html");
html = html.replace('<link rel="stylesheet" href="css/strata.css">', () => "<style>\n" + read("css/strata.css") + "</style>");
html = html.replace('<script src="js/config.js"></script>', () => "<script>\n" + inlineImages(read("js/config.js")) + "</script>");
html = html.replace('<script src="js/strata.js"></script>', () => "<script>\n" + read("js/strata.js") + "</script>");
html = inlineImages(html);

if (/src="(css|js)\//.test(html) || /["']images\//.test(html)) throw new Error("Something was not inlined");
writeFileSync("index.html", html);
console.log(`Built index.html (${(html.length / 1024).toFixed(0)} KB)`);
