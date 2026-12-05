---
"@lofcz/remend": patch
"@lofcz/streamdown": patch
"@lofcz/streamdown-ascii": patch
"@lofcz/streamdown-cjk": patch
"@lofcz/streamdown-code": patch
"@lofcz/streamdown-math": patch
"@lofcz/streamdown-mermaid": patch
"@lofcz/streamdown-openscad": patch
"@lofcz/streamdown-plantuml": patch
"@lofcz/streamdown-smiles": patch
"@lofcz/streamdown-vega": patch
---

Declare `sideEffects` in package manifests (`["*.css"]` for `@lofcz/streamdown` and `false` for all pure JS/TS workspace packages) so bundlers can tree-shake unused exports while preserving CSS imports.
