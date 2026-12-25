// Keeps one design source for every app: tokens, Tailwind theme and fonts
// live in packages/ui. Fails if an app defines its own copy or stops
// loading the shared one. Run: node scripts/check-design-source.mjs
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const root = new URL("..", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const read = (p) => readFileSync(join(root, p), "utf8");
const walk = (dir) =>
  readdirSync(join(root, dir)).flatMap((f) => {
    const p = `${dir}/${f}`;
    return statSync(join(root, p)).isDirectory() ? walk(p) : [p];
  });

const names = new Set([...read("packages/ui/src/tokens.css").matchAll(/^\s*(--[\w-]+):/gm)].map((m) => m[1]));
if (names.size === 0) throw new Error("No tokens found in packages/ui/src/tokens.css");

const problems = [];
const apps = readdirSync(join(root, "apps")).filter((a) => a.endsWith("-web"));
for (const app of apps) {
  const layout = read(`apps/${app}/src/app/layout.tsx`);
  if (!/@sportspulse\/ui\/(theme|tokens)\.css/.test(layout)) problems.push(`${app}: root layout does not load the shared theme`);
  if (!layout.includes("@sportspulse/ui/fonts")) problems.push(`${app}: root layout does not use the shared fonts`);
  if (!/presets:\s*\[preset\]/.test(read(`apps/${app}/tailwind.config.ts`))) problems.push(`${app}: tailwind.config.ts does not use the shared preset`);
  for (const file of walk(`apps/${app}/src`)) {
    if (!/\.(css|tsx?)$/.test(file)) continue;
    const text = read(file);
    if (/from ["']next\/font/.test(text)) problems.push(`${file}: loads its own font; use @sportspulse/ui/fonts`);
    if (file.endsWith(".css"))
      for (const m of text.matchAll(/^\s*(--[\w-]+):/gm))
        if (names.has(m[1])) problems.push(`${file}: redefines ${m[1]}; change packages/ui/src/tokens.css instead`);
  }
}
if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log(`Design source OK: ${apps.length} apps share ${names.size} tokens, one Tailwind theme and one font file.`);
