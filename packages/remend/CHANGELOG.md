# remend

## 1.4.8

### Patch Changes

- 553c633: Declare `sideEffects` in package manifests (`["*.css"]` for `@lofcz/streamdown` and `false` for all pure JS/TS workspace packages) so bundlers can tree-shake unused exports while preserving CSS imports.

## 1.4.7

### Patch Changes

- 8509205: Keep a streaming `-` or `=` inside a block quote from turning the quoted line above it into a heading. `> Steps:` followed by `> -` rendered as an `h2` until the list item after the dash arrived. Outside block quotes this was already handled. A `-` or `=` at the end of an unclosed code block no longer gets a zero-width space added to the code.
- f1b28ab: Sync with `vercel/streamdown@4e86b04`:

  - **Streamdown**: support `exactOptionalPropertyTypes` in public types, isolate processor caches by plugin function/callback/RegExp/Map/Set options, refresh custom components on unchanged Markdown, only rewrite `#fragment` links whose target raw-HTML ID was clobbered without quadratic streaming work, neutralize spreadsheet formulas and bound/escape Markdown/image/row-header table exports, pass `cause` to diagram `errorComponent`, add fullscreen copy callbacks, dialog focus management, Escape handling from focused controls, and page wheel scroll when pan/zoom controls are hidden, match code download extensions case-insensitively, count only letters for RTL detection, and linearize custom-tag pairing while leaving inline/self-closing tags unpadded.
  - **remend**: linear-time emphasis, link/image bracket, and bare-URL autolink scanning (with CJK punctuation boundary support), protect single tildes inside URLs and HTML attributes, close links around incomplete images, prevent partial list dashes after containers from turning into setext headings, preserve unfinished link destinations when holding pending inline markers, and support `exactOptionalPropertyTypes`.
  - **CJK**: split `www.` autolinks at CJK punctuation boundaries while preserving bold autolink restoration and explicit link text.
  - **Mermaid / Code / Math**: support `exactOptionalPropertyTypes` in plugin option types, and add `useMermaidDefaults` support in `@lofcz/streamdown-mermaid`.

## 1.4.6

### Patch Changes

- 644fac3: Complete unfinished links and images only in the current block: the paragraph, list item, heading or table row at the end of the text. An unclosed `[` or `](` in an earlier block no longer adds `](streamdown:incomplete-link)` to later text, or drops the text after it.

## 1.4.5

### Patch Changes

- f59996c: Heal emphasis the way CommonMark and GFM parse it

  - Closes only openers that exist, innermost first, within the paragraph, list item or link text that holds them. An open code span closes before the emphasis around it.
  - Leaves literal markers alone: `**Note:**This`, `*.ts`, `x**2`, `(+, -, *, /)`, fill-in blanks like `______`, and runs after an escaped marker like `\**`. A trailing backslash is escaped so it can't escape the closers.
  - Stops closing an opener once its line has ended and the next line has started, since models close emphasis on the line that opens it. A stray `*` in code written outside a fence, like `char *name`, no longer italicizes what follows.
  - Closes an inline code span only within its own block, and never with a closer that would start a fence. A `[` before a complete link stays literal instead of healing a second link.
  - The `bold`, `italic`, `boldItalic` and `strikethrough` options still apply, but the built-in handlers they controlled are now one `emphasis` handler at priority 30. Custom handlers ordered against the old priorities may need new ones.

- dfa3192: fix(remend): close an unterminated `$$` block based on the block that is still open, not the first `$$` in the text, so a single-line formula after earlier math (e.g. in a table cell) is closed on the same line

## 1.4.4

### Patch Changes

- ed6d761: Sync upstream and port PRs #630, #631, #632, #633, and #635 with regression fixes. Export typed default components; retain explicit links when disabling autolinks; validate CJK URL splits. Buffer pending inline markers only while streaming, preserve empty lists, and protect comparisons, generics, and escaped HTML syntax. Incrementally highlight completed code lines with exact, bounded result caching. Coalesce diagram rendering while respecting plugin/configuration changes and unmounts. Reduce animation style parsing, caret invalidation, and scroll layout reads without losing fork effects or asynchronous scroll viewports.

## 1.4.3

### Patch Changes

- 95bbc61: Stop the incomplete-HTML-tag handler from truncating math expressions.

  `handleIncompleteHtmlTag` guarded against code blocks but not math, so an ordinary
  comparison inside math — `$$ I = \sum_{j<k} p_j $$` — matched the incomplete-tag
  pattern and deleted everything from the `<` to the end of the string. The trailing
  `$$` was then auto-closed by the katex handler, so KaTeX rendered a parse error and
  the rest of the message never reached the DOM.

  The handler now skips candidates inside math blocks (`$`, `$$`, `\(`, `\[`), matching
  the guard the emphasis handlers already had. Because the pattern is leftmost-matching,
  it also walks forward to later candidates instead of bailing out, so a genuine
  incomplete tag after a math expression is still stripped.

  Ported from vercel/streamdown#617 by @torsello.

## 1.4.2

### Patch Changes

- 4c0ea94: Preserve complete italic emphasis when a closing asterisk is followed by word text.

## 1.4.1

### Patch Changes

- f6e7b94: Fix crash on iOS 16.0-16.2 / Safari < 16.3 by compiling lookbehind regexes only after a one-time constructor probe (#519). Engines that support lookbehind keep the native pattern; older JSCore falls back to a consuming capture. `remark-gfm` now resolves to `@lofcz/remark-gfm`, which pulls in the lookbehind-safe autolink-literal fork.
- 1ee2732: Preserve complete italic emphasis when a closing asterisk is followed by word text.

## 1.4.0

### Minor Changes

- 219edd2: Rework code-region detection and double-underscore counting.

  A shared single-pass scanner now classifies fences and inline code spans, replacing the per-character rescans that made healing quadratic on delimiter-heavy input. Fence and span detection follows CommonMark, so `~~~` fences, list-indented fences, CRLF line endings, and multi-backtick spans are all recognized, and content inside code is never healed as prose.

  Double underscores are counted per maximal run with flanking rules, so identifiers containing `__` (like `snake__case`) no longer invent or swallow emphasis closers.

  Healing is now idempotent. Healed output re-heals to itself, including the incomplete-image placeholder (this fork keeps replacing incomplete images with a placeholder rather than removing them) and any whitespace that precedes it.

## 1.3.1

### Patch Changes

- 5c920c5: Incomplete images during streaming now render a loading placeholder instead of being removed entirely. Incomplete images (e.g. `![alt](https://exampl`) are replaced with `![alt](streamdown:incomplete-image)` by remend, and the streamdown `ImageComponent` renders an animated skeleton for this special URL. This mirrors the existing behavior for incomplete links (`streamdown:incomplete-link`).
- 4ac4beb: Treat LaTeX paren and bracket math as protected math contexts during emphasis completion.

## 1.3.0

### Minor Changes

- e50b0c4: Add opt-in inline KaTeX completion (`$formula` → `$formula$`) via a new `inlineKatex` option that defaults to `false` to avoid ambiguity with currency symbols. Also fixes block KaTeX completion when streaming produces a partial closing `$`.
- 716a5f0: Escape single `~` between word characters to prevent false strikethrough rendering (e.g. `20~25°C` no longer renders as strikethrough). Adds a new `singleTilde` option (enabled by default) that can be disabled via `{ singleTilde: false }`.

## 1.2.2

### Patch Changes

- a725579: Fix emphasis completion handlers incorrectly closing bold/italic/strikethrough markers that appear inside complete inline code spans (e.g. `` `**bold` `` no longer gets a stray `**` appended outside the backticks).

## 1.2.1

### Patch Changes

- 6374fbf: Fix stray asterisks stemming from mermaid diagrams

## 1.2.0

### Minor Changes

- 3e6a77d: Handle incomplete HTML tags

### Patch Changes

- c347b53: Fix whitespace-bound asterisks
- 6b42a85: Remove CJS builds
- 4fffb9f: Repair comparison operators in list items

## 1.1.0

### Minor Changes

- 3376255: Allow for custom handlers

### Patch Changes

- add8eda: Make incomplete link protocol customizable
- 19dae64: handle half-complete markdown formatting markers
- 1d4a3c7: Fix bold completion

## 1.0.2

### Patch Changes

- 104798e: Make remend configurable
- 6769e7a: Fix trailing space issues
- 217b128: fix: Code block output contains extra \_\_
- 68109f2: Fix setext heading issues
- e0ee74e: fix: Inline code block containing $$ is incorrectly completed
- 45f0f4d: Improve support for horizontal rules
- b8c8c79: fix: should not add closing markers to overlapping bold and italic
  fix: should handle code block with incomplete inline code after
  fix: should not add closing markers to overlapping bold and italic
  fix: should close nested underscore italic before bold
- 68f29c0: should not add trailing underscore for images with underscores in URL (#284)
- e7eca51: fix incorrect bold-italic nesting auto-completion
- d708864: Fix asterisks inside math blocks being incorrectly treated as italic markers

## 1.0.2-canary.0

### Patch Changes

- 104798e: Make remend configurable
- 6769e7a: Fix trailing space issues
- 217b128: fix: Code block output contains extra \_\_
- 68109f2: Fix setext heading issues
- e0ee74e: fix: Inline code block containing $$ is incorrectly completed
- 45f0f4d: Improve support for horizontal rules
- b8c8c79: fix: should not add closing markers to overlapping bold and italic
  fix: should handle code block with incomplete inline code after
  fix: should not add closing markers to overlapping bold and italic
  fix: should close nested underscore italic before bold
- 68f29c0: should not add trailing underscore for images with underscores in URL (#284)
- e7eca51: fix incorrect bold-italic nesting auto-completion
- d708864: Fix asterisks inside math blocks being incorrectly treated as italic markers

## 1.0.1

### Patch Changes

- d3ed120: Split out Remend
