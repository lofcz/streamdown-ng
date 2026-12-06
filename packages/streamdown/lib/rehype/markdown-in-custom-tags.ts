/**
 * rehype plugin — re-parses text content of custom tag elements as Markdown.
 *
 * When a custom tag contains multiline content (e.g. `<ai-thinking>\n**bold**</ai-thinking>`),
 * the CommonMark parser treats the entire block as an HTML block, passing the
 * inner content through as raw text rather than parsing it as Markdown. This
 * plugin corrects that by finding affected elements and replacing their
 * text-only children with a proper Markdown-parsed HAST subtree.
 *
 * Runs after rehype-raw and rehype-sanitize so that custom elements already
 * exist as proper HAST nodes. Must NOT be applied to tags listed in
 * `literalTagContent` (those intentionally suppress Markdown parsing).
 */

import type { Comment, Element, ElementContent, Root, Text } from "hast";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import type { Plugin } from "unified";
import { unified } from "unified";
import { visitParents } from "unist-util-visit-parents";

const SKIP_ANCESTOR_TAGS = new Set(["code", "pre"]);
const MARKDOWN_SYNTAX_RE = /[*_~`[\]#|>]|(?:^|\n)[ \t]*(?:[-*+]|\d+[.)])[ \t]/;
const BLANK_LINE_RE = /\n[ \t]*\n/;
const LEADING_WHITESPACE_RE = /^[ \t\r\n]*/;
const TRAILING_WHITESPACE_RE = /[ \t\r\n]*$/;
const LEADING_NEWLINES_RE = /^\n+/;
const TRAILING_NEWLINES_RE = /\n+$/;

// Hoisted singleton processor: avoids allocating a unified pipeline per custom tag on every render.
const markdownProcessor = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkRehype, { allowDangerousHtml: true });

/** Returns true when every child of the element is a text or comment node. */
const hasOnlyTextChildren = (node: Element): boolean =>
  node.children.every(
    (child) => child.type === "text" || child.type === "comment"
  );

/** Collect raw text from an element's text/comment children. */
const collectRawText = (node: Element): string =>
  node.children
    .map((child) => (child.type === "text" ? (child as Text).value : ""))
    .join("");

/**
 * Re-parse `markdown` text as a Markdown HAST subtree, stripping the root
 * wrapper so the children can be spliced directly into the parent element.
 */
const parseMarkdownToHast = (markdown: string): ElementContent[] => {
  const mdast = markdownProcessor.parse(markdown);
  // runSync transforms mdast → hast
  const hast = markdownProcessor.runSync(mdast) as Root;
  return hast.children as ElementContent[];
};

const isEmptyComment = (child: ElementContent): child is Comment =>
  child.type === "comment" && child.value === "";

/**
 * Check whether a text segment contains a blank line separating paragraphs
 * or blocks, ignoring outer container newlines at the edges of the parent.
 */
const segmentHasBlankLine = (
  segment: string,
  atStart: boolean,
  atEnd: boolean
): boolean => {
  let inner = segment;
  if (atStart) {
    inner = inner.replace(LEADING_NEWLINES_RE, "");
  }
  if (atEnd) {
    inner = inner.replace(TRAILING_NEWLINES_RE, "");
  }
  return BLANK_LINE_RE.test(inner);
};

/**
 * Parse a single text segment inside a mixed-children container.
 * When the segment has no blank lines and compiles to a single `<p>`, unwrap
 * the `<p>` and preserve outer whitespace so inline labels next to sibling
 * elements (e.g. `<badge>`) stay inline.
 */
const parseMixedSegment = (
  segment: string,
  atStart: boolean,
  atEnd: boolean
): ElementContent[] => {
  const parsed = parseMarkdownToHast(segment);
  if (
    parsed.length === 1 &&
    parsed[0]?.type === "element" &&
    parsed[0].tagName === "p" &&
    !segmentHasBlankLine(segment, atStart, atEnd)
  ) {
    const leading = LEADING_WHITESPACE_RE.exec(segment)?.[0] ?? "";
    const trailing = TRAILING_WHITESPACE_RE.exec(segment)?.[0] ?? "";
    const result: ElementContent[] = [];
    if (leading) {
      result.push({ type: "text", value: leading });
    }
    result.push(...parsed[0].children);
    if (trailing && trailing.length < segment.length) {
      result.push({ type: "text", value: trailing });
    }
    return result;
  }
  return parsed;
};

/**
 * Transform text segments inside an element that has both element children
 * and text children, leaving element children and pure whitespace intact.
 */
const transformMixedChildren = (
  children: ElementContent[]
): ElementContent[] => {
  const next: ElementContent[] = [];
  let changed = false;
  let index = 0;

  while (index < children.length) {
    const child = children[index];
    if (!(child.type === "text" || isEmptyComment(child))) {
      next.push(child);
      index += 1;
      continue;
    }

    // Group adjacent text and `<!---->` placeholder comments back into one
    // segment so blank-line-separated blocks (e.g. heading + GFM table) parse together.
    const runStart = index;
    let segment = "";
    while (
      index < children.length &&
      (children[index].type === "text" || isEmptyComment(children[index]))
    ) {
      const part = children[index];
      if (part.type === "text") {
        segment += part.value;
      }
      index += 1;
    }

    if (!(segment.trim() && MARKDOWN_SYNTAX_RE.test(segment))) {
      for (let k = runStart; k < index; k += 1) {
        next.push(children[k]);
      }
      continue;
    }

    changed = true;
    next.push(
      ...parseMixedSegment(segment, runStart === 0, index === children.length)
    );
  }

  return changed ? next : children;
};

export const rehypeMarkdownInCustomTags: Plugin<
  [string[], string[]?, string[]?],
  Root
> =
  (tagNames, literalTagNames = [], blockTagNames = []) =>
  (tree: Root) => {
    if (!tagNames || tagNames.length === 0) {
      return;
    }
    const tagSet = new Set(tagNames.map((t) => t.toLowerCase()));
    const literalSet = new Set(
      (literalTagNames ?? []).map((t) => t.toLowerCase())
    );
    const blockSet = new Set((blockTagNames ?? []).map((t) => t.toLowerCase()));

    visitParents(tree, "element", (node: Element, ancestors) => {
      const tag = node.tagName.toLowerCase();
      if (!tagSet.has(tag) || literalSet.has(tag)) {
        return;
      }

      // Never re-parse inside <code> / <pre>. Tags inside a <p> are inline HTML
      // whose phrasing content remark already parsed — skip unless this tag is
      // declared in `blockTags` (where MemoParagraph will unwrap the outer <p>).
      const isBlockTag = blockSet.has(tag);
      if (
        ancestors.some((ancestor) => {
          if (ancestor.type !== "element") {
            return false;
          }
          const ancestorTag = ancestor.tagName.toLowerCase();
          return (
            SKIP_ANCESTOR_TAGS.has(ancestorTag) ||
            (!isBlockTag && ancestorTag === "p")
          );
        })
      ) {
        return;
      }

      if (hasOnlyTextChildren(node)) {
        const rawText = collectRawText(node);
        // Skip if no newlines — single-line content is already parsed inline.
        if (!rawText.includes("\n")) {
          return;
        }
        node.children = parseMarkdownToHast(rawText);
        return;
      }

      node.children = transformMixedChildren(node.children);
    });
  };
