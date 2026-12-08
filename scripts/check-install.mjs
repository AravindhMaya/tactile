// Installs every block into a bare strict app, the way `shadcn add` would, and typechecks it.
// Catches files missing from the registry and imports that only work inside this repo.
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const app = join(root, ".install-check");
const compilerOptions = {
  target: "ES2022", lib: ["dom", "dom.iterable", "es2022"], jsx: "react-jsx", module: "esnext",
  moduleResolution: "bundler", strict: true, noEmit: true, skipLibCheck: true,
};
const { blocks } = JSON.parse(readFileSync(join(root, "lib/registry.json"), "utf8"));
let failed = false;

for (const name of readdirSync(join(root, "public/r"))) {
  if (name === "registry.json") continue;
  // One app per block, so a block can't lean on another block's files.
  rmSync(app, { recursive: true, force: true });
  mkdirSync(app, { recursive: true });
  for (const file of JSON.parse(readFileSync(join(root, "public/r", name), "utf8")).files) {
    mkdirSync(dirname(join(app, file.target)), { recursive: true });
    writeFileSync(join(app, file.target), file.content);
  }
  // The "In your app" example on the block page must compile against the installed files.
  writeFileSync(join(app, "components/Example.tsx"), blocks.find((b) => `${b.slug}.json` === name).inApp);
  // The AI SDK recipe is copied by people too, so it has to compile against the installed block.
  if (name === "approval-bar.json") for (const f of ["Chat.tsx", "route.ts"]) writeFileSync(join(app, "components", f), readFileSync(join(root, "recipes/ai-sdk", f), "utf8"));
  writeFileSync(join(app, "global.d.ts"), 'declare module "*.css";\n');
  writeFileSync(join(app, "tsconfig.json"), JSON.stringify({ compilerOptions: { ...compilerOptions, paths: { "@/*": ["./*"] } }, include: ["components", "global.d.ts"] }));
  try {
    execFileSync(join(root, "node_modules/.bin/tsc"), ["-p", app], { stdio: "pipe" });
    console.log(`ok   ${name}`);
  } catch (error) {
    failed = true;
    console.log(`FAIL ${name}\n${error.stdout}`);
  }
}
rmSync(app, { recursive: true, force: true });
process.exit(failed ? 1 : 0);
