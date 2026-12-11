/**
 * Preprocesses markdown so custom tags can act as markdown containers.
 *
 * CommonMark HTML-block rules are the constraint:
 *
 * 1. **Same-line content** (`<tag>**bold**</tag>`) is left alone. The parser
 *    treats the tag as inline HTML inside a paragraph, so nested markdown still
 *    runs as phrasing content. So is a tag that follows text on its line
 *    (`Note: <tag>a\nb</tag>`): padding it would end the paragraph after the
 *    opening tag and leave the tag empty. The same goes for a tag at the start
 *    of a line that continues a paragraph, and padding would also break a
 *    blockquote or a list item around the tag (see startsBlock). Self-closing
 *    tags (`<tag />`) are left alone too.
 *
 * 2. **Multi-line content** must interrupt the HTML block for nested markdown
 *    to parse. HTML blocks end at a blank line, the same shape used by
 *    containers like `<details>`:
 *
 *        <tag>
 *
 *        **bold** and lists work here
 *
 *        </tag>
 *
 *    This function normalizes multi-line custom tags that start a block (see
 *    startsBlock) into that shape: a blank line after the opening tag
 *    and before the closing tag (with a trailing blank line so later markdown
 *    is not absorbed).
 *
 * 3. **Internal blank lines** are replaced with HTML comments (`<!---->`) so
 *    that, if the block is ever treated as a contiguous HTML unit (e.g. by a
 *    lexer that has not yet seen the blank-line interrupt), the tag is not
 *    split across tokens. Empty comments are invisible once nested markdown
 *    is parsing between the open/close tags.
 *
 * 4. **Streaming / unclosed tags**: while the close tag has not arrived yet,
 *    the same blank-line interruption is applied after an opening tag that
 *    starts a block, so nested markdown can parse incrementally. Without
 *    this, incomplete tags stay a single raw HTML block and `**bold**` renders
 *    as literal text.
 *
 * 5. **Self-closing tags**: custom tags are unknown to the HTML spec, so
 *    rehype-raw treats `<tag ... />` as a non-void container and swallows
 *    following inline content. Rewriting to an explicit open+close pair keeps
 *    the tag empty and lets trailing text stay a sibling.
 *
 * `parseMarkdownIntoBlocks` re-merges the interrupted open/content/close
 * tokens so streaming still treats the whole custom tag as one block.
 *
 * 6. **Tags inside code** (fenced blocks, inline code spans) are ignored in
 *    every pass — they are examples being shown, not markup being used.
 *
 * 7. **Block tags interrupt paragraphs**: CommonMark lets an HTML block of a
 *    block-level tag (`<div>`, `<ul>`, …) interrupt a paragraph, but not one
 *    of an unknown tag, which stays inline HTML. A tag listed in `blockTags`
 *    whose opening tag stands alone on its line gets the block-level rule: a
 *    blank line is put before it so `**Materials**\n<checklist>` ends the
 *    paragraph and opens the container, instead of leaving it empty.
 */

import { createCodeRangeLookup, replaceOutsideCode } from "./code-ranges";

const LEADING_NEWLINES_RE = /^\n*/;
const TRAILING_NEWLINES_RE = /\n*$/;
const BLANK_LINE_RE = /\n\n/g;
const FENCE_RE = /^[ \t]*(`{3,}|~{3,})(.*)$/;
const REGEXP_METACHAR_RE = /[.*+?^${}()|[\]\\]/g;

// Containers nested deeper than this are left as raw text in their ancestor's
// body. Each padded level re-reads its body, so depth multiplies the work, and
// legitimate documents do not nest custom tags anywhere near this deep.
const MAX_CONTAINER_DEPTH = 256;

const escapeRegExp = (value: string): string =>
  value.replace(REGEXP_METACHAR_RE, "\\$&");

// Matches tag attribute list safely even when quoted attribute values contain `>`.
const TAG_ATTRS_PATTERN = `(?:"[^"]*"|'[^']*'|[^"'>])*`;

// A run that a tag may follow at the start of its line, or after the closing
// tag of a padded container, and still start a block: indentation, list
// markers, and closing tags. Not a blockquote marker: the blank lines padding
// adds carry no `>`, so they would end the quote.
const BLOCK_PREFIX_RE =
  /[ \t]*(?:(?:[*+-]|\d{1,9}[.)])[ \t]+|<\/[A-Za-z][^<>\n]*>[ \t]*)*/y;

// Indentation and a list item marker at the start of a line.
const LINE_LEAD_RE = /[ \t]*((?:[*+-]|\d{1,9}[.)])[ \t])?/y;

// Nothing but whitespace up to the end of the line.
const BLANK_REST_RE = /[ \t]*(?:\r?\n|$)/y;

// Indentation, blockquote and list item markers at the start of a line.
const LINE_MARKERS_RE =
  /^(?:[ \t]*(?:>|(?:[*+-]|\d{1,9}[.)])(?=[ \t]|$)))*[ \t]*/;

// A line, after its markers, that leaves no paragraph open for the next line
// to continue: a blank line, a heading, a thematic break or setext underline,
// a code fence, or a lone tag, which may be part of an HTML block.
const NO_PARAGRAPH_LINE_RE =
  /^(?:$|#{1,6}(?:[ \t]|$)|([*_-])(?:[ \t]*\1){2,}$|=+$|-+$|`{3,}|~{3,}|<\/?[A-Za-z](?:"[^"]*"|'[^']*'|[^"'>])*>$)/;

// Index of the last number in ascending `sorted` that is at most `value`.
const findLastAtMost = (sorted: number[], value: number): number => {
  let low = -1;
  let high = sorted.length - 1;
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    if (sorted[mid] <= value) {
      low = mid;
    } else {
      high = mid - 1;
    }
  }
  return low;
};

// An allowed tag pair with a multi-line body, as offsets into the markdown.
interface Container {
  children: Container[];
  closeEnd: number;
  closeStart: number;
  // Whether it starts a block by interrupting the paragraph above it, so a
  // blank line goes before the opening tag too.
  interrupts: boolean;
  open: number;
  openEnd: number;
  // Whether the opening tag starts a block, so the pair gets padded.
  padded: boolean;
}

/**
 * Fenced code blocks as `[start, end)` offsets: from the start of the opening
 * fence line to the end of the closing fence line (exclusive of its newline),
 * or to the end of the text while the fence is still open.
 */
const findFences = (text: string): [number, number][] => {
  const fences: [number, number][] = [];
  if (!(text.includes("```") || text.includes("~~~"))) {
    return fences;
  }

  let fenceStart = -1;
  let fenceChar = "";
  let fenceLength = 0;
  let lineStart = 0;

  while (lineStart <= text.length) {
    let lineEnd = text.indexOf("\n", lineStart);
    if (lineEnd === -1) {
      lineEnd = text.length;
    }
    const match = FENCE_RE.exec(text.slice(lineStart, lineEnd));

    if (match) {
      const run = match[1];
      const rest = match[2];
      if (fenceStart === -1) {
        // A backtick fence's info string cannot contain backticks.
        if (!(run[0] === "`" && rest.includes("`"))) {
          fenceStart = lineStart;
          fenceChar = run[0];
          fenceLength = run.length;
        }
      } else if (
        run[0] === fenceChar &&
        run.length >= fenceLength &&
        rest.trim() === ""
      ) {
        fences.push([fenceStart, lineEnd]);
        fenceStart = -1;
      }
    }

    lineStart = lineEnd + 1;
  }

  if (fenceStart !== -1) {
    fences.push([fenceStart, text.length]);
  }
  return fences;
};

const SELF_CLOSING_END_RE = /\/\s*>$/;
const SELF_CLOSING_LINE_END_RE = /\/>[ \t]*\n[ \t]*$/;

// Every allowed pair with a multi-line body, in document order with an outer
// pair before the pairs it contains. One scan pairs each closing tag with the
// nearest unmatched opening tag of the same name, so an outer tag is not
// stopped at an inner tag's closing tag. Matching each tag name on its own
// does that, and then which pairs are seen depends on the allowedTags order.
// Tags inside fenced code are code text, not markup, so they are skipped.
const multilinePairs = (markdown: string, tagNames: string[]): Container[] => {
  const boundary = new RegExp(
    `<(/?)(${tagNames.map(escapeRegExp).join("|")})(?=[\\s>/])${TAG_ATTRS_PATTERN}>`,
    "gi"
  );
  const isInsideCode = createCodeRangeLookup(markdown);
  const pairs: Container[] = [];
  // One stack per tag name: a closing tag pairs with the nearest unmatched
  // opening tag of its own name, whatever other tags are open in between.
  const openStacks = new Map<string, { index: number; end: number }[]>();
  let lastNewline = -1;
  let nextNewline = markdown.indexOf("\n");

  for (const match of markdown.matchAll(boundary)) {
    if (isInsideCode(match.index)) {
      continue;
    }
    const name = match[2].toLowerCase();
    const isClose = match[1] === "/";
    const end = match.index + match[0].length;
    const isSelfClosing = !isClose && SELF_CLOSING_END_RE.test(match[0]);
    if (isSelfClosing) {
      continue;
    }
    let openStack = openStacks.get(name);
    if (!isClose) {
      if (!openStack) {
        openStack = [];
        openStacks.set(name, openStack);
      }
      openStack.push({ index: match.index, end });
      continue;
    }
    const opener = openStack?.pop();
    if (!opener) {
      continue;
    }
    const { index: open, end: openEnd } = opener;
    // Closing tags arrive in document order. Advance through newlines once,
    // rather than rescanning the remaining document for every inline pair.
    while (nextNewline !== -1 && nextNewline < match.index) {
      lastNewline = nextNewline;
      nextNewline = markdown.indexOf("\n", nextNewline + 1);
    }
    if (lastNewline >= open) {
      pairs.push({
        open,
        openEnd,
        closeStart: match.index,
        closeEnd: end,
        children: [],
        padded: false,
        interrupts: false,
      });
    }
  }

  return pairs.sort((a, b) => a.open - b.open || b.closeEnd - a.closeEnd);
};

/** How an opening tag relates to the block structure (see startsBlock). */
const NOT_BLOCK = 0;
const STARTS_BLOCK = 1;
// Starts a block that interrupts the paragraph on the line above.
const INTERRUPTS_PARAGRAPH = 2;
type BlockStart =
  | typeof NOT_BLOCK
  | typeof STARTS_BLOCK
  | typeof INTERRUPTS_PARAGRAPH;

const TAG_NAME_RE = /[A-Za-z][\w-]*/y;

const createLineScanner = (
  markdown: string,
  blockTagNames: ReadonlySet<string> | undefined
) => {
  const prefixEnds = new Map<number, number>();
  // remark drops a byte order mark at the start of the document.
  const firstLineStart = markdown.startsWith("\uFEFF") ? 1 : 0;
  let lineStarts: number[] | undefined;

  const lineStartOf = (index: number): number => {
    if (!lineStarts) {
      lineStarts = [firstLineStart];
      for (
        let newline = markdown.indexOf("\n");
        newline !== -1;
        newline = markdown.indexOf("\n", newline + 1)
      ) {
        lineStarts.push(newline + 1);
      }
    }
    return lineStarts[findLastAtMost(lineStarts, index)];
  };

  // Where the block prefix run that begins at `start` ends.
  const prefixEnd = (start: number): number => {
    let end = prefixEnds.get(start);
    if (end === undefined) {
      BLOCK_PREFIX_RE.lastIndex = start;
      end = start + (BLOCK_PREFIX_RE.exec(markdown)?.[0].length ?? 0);
      prefixEnds.set(start, end);
    }
    return end;
  };

  // Whether the line that starts at `lineStart` continues a paragraph on the
  // line above. `paddedEnd` is as in startsBlock: padding puts a blank line
  // after that closing tag, so a line above that ends with it ends the
  // paragraph.
  const continuesParagraph = (lineStart: number, paddedEnd: number) => {
    if (lineStart <= firstLineStart) {
      return false;
    }
    const above = lineStartOf(lineStart - 1);
    const line = markdown.slice(above, lineStart - 1).trimEnd();
    return (
      above + line.length !== paddedEnd &&
      !NO_PARAGRAPH_LINE_RE.test(line.replace(LINE_MARKERS_RE, ""))
    );
  };

  // A block tag (see blockTagNames) alone on its line, indented by at most
  // three spaces like any CommonMark block start, may interrupt a paragraph.
  const interruptsParagraph = (
    index: number,
    openEnd: number,
    lineStart: number
  ): boolean => {
    if (!blockTagNames?.size || index - lineStart > 3) {
      return false;
    }
    if (markdown.slice(lineStart, index).trim() !== "") {
      return false;
    }
    BLANK_REST_RE.lastIndex = openEnd;
    if (!BLANK_REST_RE.test(markdown)) {
      return false;
    }
    TAG_NAME_RE.lastIndex = index + 1;
    const name = TAG_NAME_RE.exec(markdown)?.[0].toLowerCase();
    return name !== undefined && blockTagNames.has(name);
  };

  /**
   * Whether the opening tag at `index`, ending at `openEnd`, starts a block. It
   * does when only a block prefix run (see BLOCK_PREFIX_RE) precedes it on its
   * line, or separates it from the closing tag of a padded container: padding
   * puts a blank line after that closing tag. `paddedEnd` is the nearest
   * padded closing tag end at or before `index`; a padded close further back
   * would have to reach the tag through it, so it settles the second case.
   * Otherwise the tag follows text, which makes it inline HTML rather than a
   * container. Two more cases keep a tag at the start of its line inline:
   *
   * - The line continues a paragraph (a soft line break). CommonMark does not
   *   let an HTML block of this kind interrupt a paragraph, so padding would
   *   only end the paragraph after the opening tag and leave the tag empty. A
   *   list marker before the tag starts a new item instead, and a block tag
   *   alone on its line interrupts the paragraph (INTERRUPTS_PARAGRAPH).
   * - The line is indented or a list item, and text follows the opening tag.
   *   Padding would move that text to a new line without the item's indent,
   *   which ends the list.
   */
  const startsBlock = (
    index: number,
    openEnd: number,
    paddedEnd: number,
    paddedOpenEnd = -1
  ): BlockStart => {
    if (paddedOpenEnd >= 0 && prefixEnd(paddedOpenEnd) === index) {
      return STARTS_BLOCK;
    }
    const lineStart = lineStartOf(index);
    if (paddedEnd > lineStart && prefixEnd(paddedEnd) === index) {
      return STARTS_BLOCK;
    }
    if (prefixEnd(lineStart) !== index) {
      return NOT_BLOCK;
    }
    LINE_LEAD_RE.lastIndex = lineStart;
    const [lead = "", listMarker] = LINE_LEAD_RE.exec(markdown) ?? [];
    BLANK_REST_RE.lastIndex = openEnd;
    if (lead && !BLANK_REST_RE.test(markdown)) {
      return NOT_BLOCK;
    }
    if (listMarker !== undefined || !continuesParagraph(lineStart, paddedEnd)) {
      return STARTS_BLOCK;
    }
    return interruptsParagraph(index, openEnd, lineStart)
      ? INTERRUPTS_PARAGRAPH
      : NOT_BLOCK;
  };

  return startsBlock;
};

/**
 * Builds the tree of multi-line containers and decides which are padded. A
 * container only depends on containers that close before it opens, and those
 * are already decided when containers are visited in document order. A pair
 * that crosses an open container (`<a>\n<b>\n</a>\n</b>`) cannot nest, so it
 * is left as is, and so is a pair nested deeper than MAX_CONTAINER_DEPTH.
 */
const parseContainers = (
  markdown: string,
  tagNames: string[],
  blockTagNames: ReadonlySet<string> | undefined
) => {
  const startsBlock = createLineScanner(markdown, blockTagNames);
  const roots: Container[] = [];
  const stack: Container[] = [];
  const paddedEnds: number[] = [];
  let paddedEnd = -1;

  const close = (container: Container) => {
    if (container.padded) {
      paddedEnds.push(container.closeEnd);
      paddedEnd = Math.max(paddedEnd, container.closeEnd);
    }
  };

  for (const pair of multilinePairs(markdown, tagNames)) {
    let parent = stack.at(-1);
    while (parent && parent.closeEnd <= pair.open) {
      close(parent);
      stack.pop();
      parent = stack.at(-1);
    }
    if (
      (parent && pair.closeEnd > parent.closeStart) ||
      stack.length >= MAX_CONTAINER_DEPTH
    ) {
      continue;
    }
    const parentPaddedOpenEnd = parent?.padded ? parent.openEnd : -1;
    const start = startsBlock(
      pair.open,
      pair.openEnd,
      paddedEnd,
      parentPaddedOpenEnd
    );
    pair.padded = start !== NOT_BLOCK;
    pair.interrupts = start === INTERRUPTS_PARAGRAPH;
    (parent ? parent.children : roots).push(pair);
    stack.push(pair);
  }
  for (const container of stack) {
    close(container);
  }
  paddedEnds.sort((a, b) => a - b);

  return {
    roots,
    startsBlock: (
      index: number,
      openEnd: number,
      paddedOpenEnd = -1
    ): BlockStart => {
      const i = findLastAtMost(paddedEnds, index);
      return startsBlock(
        index,
        openEnd,
        i === -1 ? -1 : paddedEnds[i],
        paddedOpenEnd
      );
    },
  };
};

/**
 * Replaces blank lines with `<!---->` placeholders, except inside fenced code
 * blocks. A comment inside a fence is not markup, it is literal code text, so
 * it would show up in the rendered code. Blank lines inside a fence cannot end
 * the surrounding HTML block anyway.
 */
// A nested tag padded before its parent already has the blank lines this
// replacement would add. Mark a doubled newline that follows or precedes a tag
// so only the parent's own blank lines become placeholders.
const ALREADY_PADDED_RE =
  /(?<=<(?:[^"'<>\n]|"[^"\n]*"|'[^'\n]*')*>)\n\n|\n\n(?=<)/g;

const replaceBlankLines = (text: string): string => {
  const protect = (value: string): string =>
    value.replace(ALREADY_PADDED_RE, (run) => run.replace("\n\n", "\n\0"));
  const restore = (value: string): string => value.replaceAll("\0", "\n");

  const replace = (value: string): string =>
    restore(protect(value).replace(BLANK_LINE_RE, "\n<!---->\n"));

  let result = "";
  let cursor = 0;
  for (const [start, end] of findFences(text)) {
    result += replace(text.slice(cursor, start)) + text.slice(start, end);
    cursor = end;
  }
  return result + replace(text.slice(cursor));
};

const normalizeClosedTag = (
  open: string,
  content: string,
  close: string
): string => {
  // Inline/same-line tags keep working as phrasing content.
  if (!content.includes("\n")) {
    return open + content + close;
  }

  // Preserve blank-line placeholders so the tag cannot be silently split
  // if any consumer still treats the body as raw HTML text.
  const fixedContent = replaceBlankLines(content);

  // Blank-line sandwich: interrupt the HTML block after open / before close
  // so nested markdown (emphasis, lists, …) can parse.
  const paddedContent = fixedContent
    .replace(LEADING_NEWLINES_RE, "\n\n")
    .replace(TRAILING_NEWLINES_RE, "\n\n");

  // Trailing blank line after the close tag ends the HTML block so
  // subsequent markdown (headings, paragraphs, etc.) is not absorbed.
  return `${open}${paddedContent}${close}\n\n`;
};

/**
 * Compute starting offsets of unclosed opening tags using per-tag-name stacks,
 * so closed inner tags never mask an unclosed outer tag of the same name.
 */
const findUnclosedOpenStarts = (
  markdown: string,
  tagNames: string[],
  isInsideCode: (index: number) => boolean
): Set<number> => {
  const boundary = new RegExp(
    `<(/?)(${tagNames.map(escapeRegExp).join("|")})(?=[\\s>/])${TAG_ATTRS_PATTERN}>`,
    "gi"
  );
  const openStacks = new Map<string, number[]>();

  for (const match of markdown.matchAll(boundary)) {
    if (isInsideCode(match.index)) {
      continue;
    }
    const isClose = match[1] === "/";
    if (!isClose && SELF_CLOSING_END_RE.test(match[0])) {
      continue;
    }
    const name = match[2].toLowerCase();
    let stack = openStacks.get(name);
    if (isClose) {
      stack?.pop();
    } else {
      if (!stack) {
        stack = [];
        openStacks.set(name, stack);
      }
      stack.push(match.index);
    }
  }

  const unclosed = new Set<number>();
  for (const indices of openStacks.values()) {
    for (const idx of indices) {
      unclosed.add(idx);
    }
  }
  return unclosed;
};

interface UnclosedTagEmission {
  emitted: string;
  nextIndex: number;
  padded: boolean;
}

const resolveUnclosedOpenTag = (
  markdown: string,
  fullOpen: string,
  openEnd: number,
  nestedOpenTagRe: RegExp,
  nonSpace: RegExp
): UnclosedTagEmission => {
  if (openEnd === markdown.length) {
    return { emitted: fullOpen, nextIndex: openEnd, padded: false };
  }
  if (markdown.startsWith("\n\n", openEnd)) {
    return { emitted: `${fullOpen}\n\n`, nextIndex: openEnd + 2, padded: true };
  }
  if (markdown[openEnd] !== "\n") {
    const nestedMatch =
      markdown.indexOf("\n", openEnd) !== -1
        ? nestedOpenTagRe.exec(markdown.slice(openEnd))
        : null;
    if (nestedMatch && !SELF_CLOSING_END_RE.test(nestedMatch[0])) {
      return { emitted: `${fullOpen}\n\n`, nextIndex: openEnd, padded: true };
    }
    return { emitted: fullOpen, nextIndex: openEnd, padded: false };
  }
  nonSpace.lastIndex = openEnd + 1;
  if (!nonSpace.test(markdown)) {
    return { emitted: fullOpen, nextIndex: openEnd, padded: false };
  }
  return { emitted: `${fullOpen}\n\n`, nextIndex: openEnd + 1, padded: true };
};

/**
 * For unclosed opening tags that start a block (still streaming), ensure a
 * blank line follows the open tag when body content has started on a later
 * line. That ends the HTML block so the body can parse as markdown before the
 * close tag arrives. Internal blank lines are also replaced with `<!---->` for
 * consistency.
 */
const normalizeUnclosedOpenTags = (
  markdown: string,
  tagNames: string[],
  blockTagNames: ReadonlySet<string> | undefined
): string => {
  const escapedTags = tagNames.map(escapeRegExp).join("|");
  const openOnly = new RegExp(
    `<(${escapedTags})(?=[\\s>/])${TAG_ATTRS_PATTERN}>`,
    "gi"
  );
  const nestedOpenTagRe = new RegExp(
    `^[ \\t]*<(${escapedTags})(?=[\\s>/])${TAG_ATTRS_PATTERN}>`,
    "i"
  );
  let startsBlock:
    | ((index: number, openEnd: number, paddedOpenEnd?: number) => BlockStart)
    | undefined;
  let unclosedStarts: Set<number> | undefined;
  const isInsideCode = createCodeRangeLookup(markdown);
  const nonSpace = /\S/g;

  let result = "";
  let lastIndex = 0;
  let paddedOpenEnd = -1;

  for (
    let match = openOnly.exec(markdown);
    match !== null;
    match = openOnly.exec(markdown)
  ) {
    const fullOpen = match[0];
    const openEnd = match.index + fullOpen.length;

    // Skip self-closing tags and tags shown inside code.
    if (SELF_CLOSING_END_RE.test(fullOpen) || isInsideCode(match.index)) {
      continue;
    }

    startsBlock ??= parseContainers(
      markdown,
      tagNames,
      blockTagNames
    ).startsBlock;
    const start = startsBlock(match.index, openEnd, paddedOpenEnd);
    if (start === NOT_BLOCK) {
      continue;
    }

    unclosedStarts ??= findUnclosedOpenStarts(markdown, tagNames, isInsideCode);
    if (!unclosedStarts.has(match.index)) {
      continue;
    }

    // Append preceding markdown, then separate from a preceding lone
    // self-closing tag (`<badge />\n<card>`) so CommonMark closes its `<p>`.
    result +=
      lastIndex === 0
        ? markdown.slice(0, match.index)
        : replaceBlankLines(markdown.slice(lastIndex, match.index + 1)).slice(
            0,
            -1
          );
    if (
      start === INTERRUPTS_PARAGRAPH ||
      SELF_CLOSING_LINE_END_RE.test(result)
    ) {
      result += "\n";
    }

    const step = resolveUnclosedOpenTag(
      markdown,
      fullOpen,
      openEnd,
      nestedOpenTagRe,
      nonSpace
    );
    result += step.emitted;
    lastIndex = step.nextIndex;
    if (step.padded) {
      paddedOpenEnd = step.nextIndex;
      openOnly.lastIndex = step.nextIndex;
    }
  }

  if (lastIndex === 0) {
    return markdown;
  }

  return result + replaceBlankLines(markdown.slice(lastIndex));
};

// Pad a range, and the containers nested inside it. Children are padded first,
// so the text a container reads as its body already contains their padding.
const padRange = (
  markdown: string,
  from: number,
  to: number,
  containers: Container[]
): string => {
  let result = "";
  let cursor = from;
  for (const container of containers) {
    const { open, openEnd, closeStart, closeEnd } = container;
    const openTag = markdown.slice(open, openEnd);
    const closeTag = markdown.slice(closeStart, closeEnd);
    const inner = padRange(markdown, openEnd, closeStart, container.children);
    const before = markdown.slice(cursor, open);
    const separator =
      container.padded &&
      (container.interrupts || SELF_CLOSING_LINE_END_RE.test(result + before))
        ? "\n"
        : "";
    result +=
      before +
      separator +
      (container.padded
        ? normalizeClosedTag(openTag, inner, closeTag)
        : openTag + inner + closeTag);
    cursor = closeEnd;
  }
  return result + markdown.slice(cursor, to);
};

const normalizeClosedTags = (
  markdown: string,
  tagNames: string[],
  blockTagNames: ReadonlySet<string> | undefined
): string => {
  const { roots } = parseContainers(markdown, tagNames, blockTagNames);
  if (!roots.length) {
    return markdown;
  }
  return padRange(markdown, 0, markdown.length, roots);
};

/**
 * Rewrite `<tag ... />` to `<tag ...></tag>` so rehype-raw does not treat
 * unknown custom tags as non-void containers that swallow following text.
 */
export const rewriteSelfClosingCustomTags = (
  markdown: string,
  tagNames: string[]
): string => {
  if (!tagNames.length) {
    return markdown;
  }

  let result = markdown;

  for (const tagName of tagNames) {
    const selfClosingPattern = new RegExp(
      `<${escapeRegExp(tagName)}(?=[\\s>/])((?:"[^"]*"|'[^']*'|[^"'>])*)\\/>`,
      "gi"
    );
    result = replaceOutsideCode(
      result,
      selfClosingPattern,
      (_match, attrs) => `<${tagName}${attrs}></${tagName}>`
    );
  }

  return result;
};

export const preprocessCustomTags = (
  markdown: string,
  tagNames: string[],
  blockTags?: string[]
): string => {
  if (!tagNames.length) {
    return markdown;
  }

  // Only container tags can be padded, so only those interrupt a paragraph.
  const containerNames = new Set(tagNames.map((name) => name.toLowerCase()));
  const blockTagNames = blockTags?.length
    ? new Set(
        blockTags
          .map((name) => name.toLowerCase())
          .filter((name) => containerNames.has(name))
      )
    : undefined;

  return normalizeUnclosedOpenTags(
    normalizeClosedTags(markdown, tagNames, blockTagNames),
    tagNames,
    blockTagNames
  );
};
