// Builds the text behind "Copy prompt": everything an AI coding assistant
// (or a person) needs to add a block to a project by hand.
import { valuesToJsx, type Block, type Values } from "@/lib/blocks";

/** The shape of public/r/<slug>.json that the site reads back. */
export interface RegistryItem {
  name: string;
  title: string;
  description: string;
  dependencies?: string[];
  files: { path: string; type: string; target: string; content: string }[];
  cssVars?: { theme?: Record<string, string>; light?: Record<string, string>; dark?: Record<string, string> };
  css?: Record<string, Record<string, unknown>>;
}

export function mitNotice(block: Block): string {
  return `MIT License

Copyright (c) 2026 ${block.author}

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.`;
}

/** The global CSS a block needs: tokens (light + dark), Tailwind colour names, shared rules. */
type CssBlock = { [key: string]: string | CssBlock };

export function tokensCss(item: RegistryItem): string {
  const rule = (selector: string, body: CssBlock, indent = ""): string => {
    const inner = Object.entries(body)
      .map(([k, v]) => (typeof v === "string" ? `${indent}  ${k}: ${v};` : rule(k, v, indent + "  ")))
      .join("\n");
    return `${indent}${selector} {\n${inner}\n${indent}}`;
  };
  const vars = (obj: Record<string, string> = {}) =>
    Object.fromEntries(Object.entries(obj).map(([k, v]) => [`--${k}`, v]));

  const parts: string[] = [];
  for (const [selector, body] of Object.entries(item.css ?? {})) parts.push(rule(selector, body as CssBlock));
  if (item.cssVars?.theme) parts.push(rule("@theme inline", vars(item.cssVars.theme)));
  return parts.join("\n\n");
}

export function usageSnippet(block: Block, values: Values, importPath: string): string {
  const name = block.component;
  return `import ${name} from "${importPath}";

export default function Example() {
  return <${name} ${valuesToJsx(block, values)} />;
}`;
}

export function importPathFor(item: RegistryItem, component: string): string {
  const main = (item.files.find((f) => f.target.endsWith(`/${component}.tsx`)) ?? item.files[0])?.target ?? "";
  return "@/" + main.replace(/\.(tsx?)$/, "");
}

function lang(path: string) {
  if (path.endsWith(".css")) return "css";
  if (path.endsWith(".ts")) return "ts";
  return "tsx";
}

export function buildPrompt(block: Block, item: RegistryItem, values: Values, registryUrl: string): string {
  const deps = (item.dependencies ?? []).join(" ");
  const files = item.files;
  const folders = [...new Set(files.map((f) => f.target.split("/").slice(0, -1).join("/")))];
  const where = folders.length > 1 ? `Keep the files in these folders: ${folders.join("/, ")}/. They import each other with relative paths:` : `All files go in one folder, ${folders[0] ?? "components"}/, and import each other with relative paths:`;

  return `Add the "${block.name}" component (${block.description}) to this project.

It is free and open source under the MIT License. Keep this notice with the code:

${mitNotice(block)}

## 1. Install dependencies

npm install ${deps}

(This assumes Next.js or another React 19 app with Tailwind CSS v4 and the "@/*" import alias.
Shortcut instead of the steps below: npx shadcn@latest add ${registryUrl})

## 2. Create these files

${where}

${files.map((f) => `- ${f.target}`).join("\n")}

## 3. Add the design tokens to your global CSS (e.g. app/globals.css, after @import "tailwindcss")

\`\`\`css
${tokensCss(item)}
\`\`\`

How to map the tokens: ${block.name} only reads the --tactile-* custom properties
(page, bg, ink, muted, card, line, soft, hover, focus, font-digits). The Tailwind colour names
it uses (bg-tick-card, text-tick-ink, …) are mapped to them in the @theme block above.
To match your own design system, point the tokens at your variables instead of the hex values,
e.g. --tactile-ink: var(--foreground); --tactile-card: var(--card); --tactile-line: var(--border).
Dark mode is driven by data-theme="dark" on any ancestor (the component sets it on its own
wrapper from the "fill" prop), so it does not depend on a .dark class.

## 4. Use it

\`\`\`tsx
${usageSnippet(block, values, importPathFor(item, block.component))}
\`\`\`

In a real product, wire it to your own data like this:

\`\`\`tsx
${block.inApp}
\`\`\`

## 5. File contents

${files
  .map((f) => `### ${f.target}\n\n\`\`\`${lang(f.target)}\n${f.content.replace(/\n$/, "")}\n\`\`\``)
  .join("\n\n")}
`;
}
