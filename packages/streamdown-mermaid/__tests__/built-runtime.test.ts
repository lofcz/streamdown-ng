import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const STATIC_FROM_IMPORT = /from\s*["']mermaid["']/;
const STATIC_BARE_IMPORT = /import\s*["']mermaid["']/;
const DYNAMIC_IMPORT = /import\(\s*["']mermaid["']\s*\)/;

describe("published mermaid plugin", () => {
  it("keeps mermaid out of the entry's static imports", () => {
    const entry = readFileSync(
      resolve(import.meta.dirname, "../dist/index.js"),
      "utf8"
    );
    // A bundler can split mermaid into its own chunk only when the entry
    // reaches it through a dynamic import.
    expect(entry).not.toMatch(STATIC_FROM_IMPORT);
    expect(entry).not.toMatch(STATIC_BARE_IMPORT);
    expect(entry).toMatch(DYNAMIC_IMPORT);
  });
});
