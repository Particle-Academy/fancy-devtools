/// <reference types="vite/client" />
import { describe, expect, it } from "vitest";

/**
 * The panel's palette follows the kit's theme. Each `--fdt-*` variable reads a
 * `--fancy-*` token (the `-dark` roles, because the panel is always dark) and
 * falls back to the exact colour it painted, so a host that sets nothing sees
 * nothing change and a host can still set `--fdt-*` directly.
 *
 * The scan is the alignment dashboard's Design card
 * (`.ai/tools/alignment-dashboard/collect.mjs`, `scanColours`).
 */
const PALETTE =
  "slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose";
const CLASS_RE = new RegExp(
  `(?<![\\w-])(?:[a-z-]+:)*(?:bg|text|border(?:-[trblxy])?|ring(?:-offset)?|outline|divide|from|via|to|fill|stroke|shadow|accent|caret|decoration|placeholder)-(?:${PALETTE})-(?:50|[1-9]00|950)(?:\\/\\d{1,3})?(?![\\w-])`,
  "g",
);
const HEX_RE = /(?<![\w&#])#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})(?![\w])/g;
const COLOR_PROP_RE = /\bcolor=["']([a-z]+)["']/g;

function literalsIn(source: string): string[] {
  const text = source
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/(^|[^:"'`\\])\/\/[^\n]*/g, "$1")
    .replace(/var\(\s*(--fancy-[a-z0-9-]+)\s*,[^)]*\)/g, "var($1)");
  const props = [...text.matchAll(COLOR_PROP_RE)].filter((m) => PALETTE.split("|").includes(m[1] as string)).map((m) => m[0]);
  return [...(text.match(CLASS_RE) ?? []), ...(text.match(HEX_RE) ?? []), ...props];
}

/** Every scanned source file's text, keyed "src/...", read through Vite (no node types here). */
const SOURCES = Object.fromEntries(
  Object.entries(
    import.meta.glob<string>(["../src/**/*.{ts,tsx,css}", "!../src/**/*.{test,spec}.{ts,tsx}", "!../src/**/*.d.ts", "!../src/**/*.colors.ts"], {
      query: "?raw",
      import: "default",
      eager: true,
    }),
  ).map(([path, text]) => [path.replace(/^\.\.\//, ""), text]),
);

/**
 * Literals the scan still sees, each with its reason. A stale entry fails too.
 * The panel's drop shadows: black at an alpha, and the kit has no shadow token.
 */
const ALLOWED = ["src/styles.css: #0008", "src/styles.css: #000b"];

const css = SOURCES["src/styles.css"] ?? "";

describe("theme tokens", () => {
  it.each([
    ["--fdt-line", "var(--fancy-border-dark,#263241)"],
    ["--fdt-muted", "var(--fancy-text-muted-dark,#8a9aab)"],
    ["--fdt-accent", "var(--fancy-p-info-400,#66e0c2)"],
    ["--fdt-warning", "var(--fancy-p-warning-300,#f2c96d)"],
    ["--fdt-error", "var(--fancy-error-dark,#ff7587)"],
    ["--fdt-text", "var(--fancy-text-dark,#e7edf4)"],
  ])("%s reads a kit token with its old colour as fallback", (name, value) => {
    expect(css).toContain(`${name}:${value}`);
  });

  it("no source file paints a fixed colour", () => {
    expect(Object.keys(SOURCES)).toContain("src/styles.css");
    const found = Object.entries(SOURCES).flatMap(([file, text]) => literalsIn(text).map((hit) => `${file}: ${hit}`));
    expect(found.filter((x) => !ALLOWED.includes(x))).toEqual([]);
    expect(ALLOWED.filter((x) => !found.includes(x))).toEqual([]);
  });
});
