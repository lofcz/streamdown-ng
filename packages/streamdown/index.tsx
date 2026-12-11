"use client";

import {
  type AriaAttributes,
  type ComponentProps,
  type ComponentType,
  type CSSProperties,
  createElement,
  type JSX,
  memo,
  useDeferredValue,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { harden } from "rehype-harden";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
import remarkGfm from "remark-gfm";
import remend, { type RemendOptions } from "remend";
import type { Pluggable } from "unified";
import type { AnimateOptions, AnimatePlugin } from "./lib/animate.js";
import { useAnimationEngine } from "./lib/animation-engine";
import { BlockIncompleteContext } from "./lib/block-incomplete-context";
import { createBlockKeyTracker } from "./lib/block-keys";
import { components as builtinComponents } from "./lib/components";
import { defaultRaw } from "./lib/default-raw";
import { detectTextDirection } from "./lib/detect-direction";
import { type IconMap, IconProvider } from "./lib/icon-context";
import { hasIncompleteCodeFence, hasTable } from "./lib/incomplete-code-utils";
import {
  type Components,
  type ExtraProps,
  Markdown,
  type Options,
} from "./lib/markdown.js";
import {
  type IncrementalParseState,
  parseMarkdownIntoBlocks,
  parseMarkdownIntoBlocksIncremental,
} from "./lib/parse-blocks.js";
import { PluginContext } from "./lib/plugin-context";
import type {
  AnimationEngine,
  PluginConfig,
  ThemeInput,
} from "./lib/plugin-types.js";
import { PrefixContext } from "./lib/prefix-context";
import {
  preprocessCustomTags,
  rewriteSelfClosingCustomTags,
} from "./lib/preprocess-custom-tags";
import { preprocessLiteralTagContent } from "./lib/preprocess-literal-tag-content";
import { rehypeBlockDirection } from "./lib/rehype/block-direction";
import { rehypeDataOnlyTags } from "./lib/rehype/data-only-tags";
import { rehypeLiteralTagContent } from "./lib/rehype/literal-tag-content";
import { rehypeMarkdownInCustomTags } from "./lib/rehype/markdown-in-custom-tags";
import {
  collectRawHtmlIds,
  rehypeProtectIdentifiers,
} from "./lib/rehype/protect-identifiers";
import { remarkCodeMeta } from "./lib/remark/code-meta";
import {
  extractCallouts,
  remarkContainerAlerts,
} from "./lib/remark/container-alerts";
import { remarkDisableAutolinkProtocols } from "./lib/remark/disable-autolink-protocols";
import { remarkGithubAlerts } from "./lib/remark/github-alerts";
import { remarkInlineOrderedMarker } from "./lib/remark/inline-ordered-marker";
import {
  type CalloutIconResolver,
  type CalloutStyleResolver,
  type ControlsConfig,
  type DiagramOptions,
  type LinkSafetyConfig,
  type ListStylePreset,
  type MermaidOptions,
  type OpenScadOptions,
  type PlantUmlOptions,
  type PortalTarget,
  type ScrollableComponent,
  type SmilesOptions,
  StreamdownContext,
  type StreamdownContextType,
  type VegaOptions,
} from "./lib/streamdown-context";
import {
  defaultTranslations,
  type StreamdownTranslations,
  TranslationsContext,
} from "./lib/translations-context";
import { useAnimationDrain } from "./lib/use-animation-drain";
import { useBlockAnimation } from "./lib/use-block-animation";
import { useCaretHost } from "./lib/use-caret-host";
import { useSmoothStream } from "./lib/use-smooth-stream";
import { createCn } from "./lib/utils";

export type { AnimateOptions, AnimationEffect } from "./lib/animate.js";
// biome-ignore lint/performance/noBarrelFile: "required"
export { createAnimateCursor, createAnimatePlugin } from "./lib/animate.js";
export { useIsCodeFenceIncomplete } from "./lib/block-incomplete-context";
export { CodeBlock } from "./lib/code-block";
export { CodeBlockContainer } from "./lib/code-block/container";
export { CodeBlockCopyButton } from "./lib/code-block/copy-button";
export { CodeBlockDownloadButton } from "./lib/code-block/download-button";
export { CodeBlockHeader } from "./lib/code-block/header";
export { CodeBlockSkeleton } from "./lib/code-block/skeleton";
export { detectTextDirection } from "./lib/detect-direction";
export type { IconMap } from "./lib/icon-context";
export type {
  AllowElement,
  Components,
  ExtraProps,
  UrlTransform,
} from "./lib/markdown.js";
export { defaultUrlTransform } from "./lib/markdown.js";
export type { IncrementalParseState } from "./lib/parse-blocks.js";
export {
  parseMarkdownIntoBlocks,
  parseMarkdownIntoBlocksIncremental,
} from "./lib/parse-blocks.js";
export type {
  AnimationEngine,
  BundledLanguage,
  BundledTheme,
  CjkPlugin,
  CodeHighlighterPlugin,
  CustomRenderer,
  CustomRendererProps,
  DiagramPlugin,
  HighlightOptions,
  HighlightResult,
  HighlightToken,
  MathPlugin,
  PlantUmlConfig,
  PlantUmlInstance,
  PlantUmlPlugin,
  PluginConfig,
  SmilesConfig,
  SmilesInstance,
  SmilesPlugin,
  SvgDiagramPlugin,
  ThemeInput,
  ThemeRegistrationAny,
  VegaConfig,
  VegaInstance,
  VegaPlugin,
} from "./lib/plugin-types.js";
export { DefaultScrollable } from "./lib/scrollable";
export type {
  CalloutIconResolver,
  CalloutStyleResolver,
  ControlsConfig,
  CopyControlConfig,
  DiagramErrorComponentProps,
  DiagramOptions,
  DownloadControlConfig,
  LinkSafetyConfig,
  LinkSafetyModalProps,
  MermaidErrorComponentProps,
  MermaidOptions,
  OpenScadErrorComponentProps,
  OpenScadOptions,
  OpenScadWarningComponentProps,
  PlantUmlErrorComponentProps,
  PlantUmlOptions,
  PortalTarget,
  ScrollableComponent,
  ScrollableProps,
  SmilesErrorComponentProps,
  SmilesOptions,
  StreamdownContextType,
  TableCopyFormat,
  VegaErrorComponentProps,
  VegaOptions,
} from "./lib/streamdown-context";
export { StreamdownContext } from "./lib/streamdown-context";
export {
  TableCopyDropdown,
  type TableCopyDropdownProps,
} from "./lib/table/copy-dropdown";
export {
  TableDownloadButton,
  type TableDownloadButtonProps,
  TableDownloadDropdown,
  type TableDownloadDropdownProps,
} from "./lib/table/download-dropdown";
export {
  type CSVSeparator,
  escapeMarkdownTableCell,
  extractTableDataFromElement,
  type TableData,
  tableDataToCSV,
  tableDataToMarkdown,
  tableDataToTSV,
} from "./lib/table/utils";
export {
  createTikzPlugin,
  type TikzImage,
  type TikzPluginOptions,
} from "./lib/tikz";
export type { StreamdownTranslations } from "./lib/translations-context";
export {
  defaultTranslations,
  useTranslations,
} from "./lib/translations-context";

/**
 * Element component typed against the real intrinsic props + `ExtraProps`.
 * Avoids `Components[K]`, whose string index signature collapses props into a
 * useless intersection (e.g. HTMLHeadingElement & SVGSymbolElement).
 */
type DefaultElementComponent<K extends keyof JSX.IntrinsicElements> =
  ComponentType<JSX.IntrinsicElements[K] & ExtraProps>;

/**
 * Built-in Streamdown components with known keys required.
 * Prefer composing these inside custom `components` overrides instead of
 * re-applying default styles by hand.
 */
export interface DefaultComponents {
  a: DefaultElementComponent<"a">;
  blockquote: DefaultElementComponent<"blockquote">;
  code: DefaultElementComponent<"code">;
  h1: DefaultElementComponent<"h1">;
  h2: DefaultElementComponent<"h2">;
  h3: DefaultElementComponent<"h3">;
  h4: DefaultElementComponent<"h4">;
  h5: DefaultElementComponent<"h5">;
  h6: DefaultElementComponent<"h6">;
  hr: DefaultElementComponent<"hr">;
  img: DefaultElementComponent<"img">;
  li: DefaultElementComponent<"li">;
  ol: DefaultElementComponent<"ol">;
  p: DefaultElementComponent<"p">;
  pre: DefaultElementComponent<"pre">;
  section: DefaultElementComponent<"section">;
  strong: DefaultElementComponent<"strong">;
  sub: DefaultElementComponent<"sub">;
  sup: DefaultElementComponent<"sup">;
  table: DefaultElementComponent<"table">;
  tbody: DefaultElementComponent<"tbody">;
  td: DefaultElementComponent<"td">;
  th: DefaultElementComponent<"th">;
  thead: DefaultElementComponent<"thead">;
  tr: DefaultElementComponent<"tr">;
  ul: DefaultElementComponent<"ul">;
}

export const defaultComponents = builtinComponents as DefaultComponents;

// Matches lowercase HTML / custom tag names (first char is a-z)
const LOWERCASE_TAG_PATTERN = /^[a-z]/;

// Patterns for HTML indentation normalization
// Matches if content starts with an HTML tag (possibly with leading whitespace)
const HTML_BLOCK_START_PATTERN = /^[ \t]*<[\w!/?-]/;
// Matches 4+ spaces/tabs before HTML tags at line starts
const HTML_LINE_INDENT_PATTERN = /(^|\n)[ \t]{4,}(?=<[\w!/?-])/g;

/**
 * Normalizes indentation in HTML blocks to prevent Markdown parsers from
 * treating indented HTML tags as code blocks (4+ spaces = code in Markdown).
 *
 * Useful when rendering AI-generated HTML content with nested tags that
 * are indented for readability.
 *
 * @param content - The raw HTML/Markdown string to normalize
 * @returns The normalized string with reduced indentation before HTML tags
 */
export const normalizeHtmlIndentation = (content: string): string => {
  if (typeof content !== "string" || content.length === 0) {
    return content;
  }
  // Only process if content starts with an HTML-like tag (possibly indented)
  if (!HTML_BLOCK_START_PATTERN.test(content)) {
    return content;
  }
  // Remove 4+ spaces/tabs before HTML tags at line starts
  return content.replace(HTML_LINE_INDENT_PATTERN, "$1");
};

export type AllowedTags = Record<string, string[]>;

export type StreamdownProps = Options & {
  mode?: "static" | "streaming" | undefined;
  /**
   * Text direction. `"ltr"` / `"rtl"` force a single direction.
   * `"auto"` detects direction per block: in streaming mode via parsed
   * markdown blocks, in static mode via a rehype pass on each semantic
   * block (headings, paragraphs, list items, table cells, etc.).
   * Detection uses a content-majority strong-character count with
   * first-strong as the tie-breaker; fenced/inline code is excluded from
   * the evidence and code blocks are always rendered LTR.
   */
  dir?: "auto" | "ltr" | "rtl" | undefined;
  BlockComponent?: React.ComponentType<BlockProps> | undefined;
  parseMarkdownIntoBlocksFn?: ((markdown: string) => string[]) | undefined;
  parseIncompleteMarkdown?: boolean | undefined;
  /** Normalize HTML block indentation to prevent 4+ spaces being treated as code blocks. @default false */
  normalizeHtmlIndentation?: boolean | undefined;
  className?: string | undefined;
  shikiTheme?: [ThemeInput, ThemeInput] | undefined;
  mermaid?: MermaidOptions | undefined;
  openscad?: OpenScadOptions | undefined;
  plantuml?: PlantUmlOptions | undefined;
  smiles?: SmilesOptions | undefined;
  vega?: VegaOptions | undefined;
  /** Per-engine options for extra SVG diagrams registered via `plugins.diagrams`. */
  diagrams?: Record<string, DiagramOptions> | undefined;
  /**
   * Max height for fenced code blocks. Numbers are treated as px.
   * Set to `0` or `Infinity` to disable. @default 400
   */
  codeBlockMaxHeight?: number | string | undefined;
  controls?: ControlsConfig | undefined;
  isAnimating?: boolean | undefined;
  /** Component used for horizontal-scroll regions (code body, table). Defaults to a plain div — override to plug in a custom scrollbar (e.g. OverlayScrollbars) declaratively. */
  scrollable?: ScrollableComponent | undefined;
  /**
   * Max height for tables. Numbers are treated as px.
   * Set to `0` or `Infinity` to disable. @default 300
   */
  tableMaxHeight?: number | string | undefined;
  animated?: boolean | AnimateOptions | undefined;
  /**
   * Pace bursty streams. Text that arrives in large chunks is revealed a word
   * at a time at the rate it has been arriving, instead of all at once.
   * Adds roughly one chunk interval of display latency. Uses `isAnimating`
   * to know when the stream ends. Until the held-back text is shown,
   * Streamdown stays in streaming mode (caret, animation, incomplete-Markdown
   * handling) even if `mode` is `"static"`, and `onAnimationEnd` waits for
   * it. @default false
   */
  smooth?: boolean | undefined;
  caret?: keyof typeof carets | undefined;
  /** Bullet style cycling for nested unordered lists. @default "hierarchical" */
  listStyle?: ListStylePreset | undefined;
  /** Icon resolver for custom callouts (`>>> (icon)[Title]{color}`). Return null/undefined for a blank placeholder. */
  calloutIcon?: CalloutIconResolver | undefined;
  /** Style resolver for custom callouts — computes the tinted background + accent border/title color. */
  calloutStyle?: CalloutStyleResolver | undefined;
  plugins?: PluginConfig | undefined;
  remend?: RemendOptions | undefined;
  linkSafety?: LinkSafetyConfig | undefined;
  /**
   * DOM node for Streamdown overlays, or a function returning one.
   * Defaults to `document.body`.
   */
  portal?: PortalTarget | undefined;
  /** Custom tags to allow through sanitization with their permitted attributes */
  allowedTags?: AllowedTags | undefined;
  /**
   * Custom tag names rendered as block-level elements (`<div>`, `<section>`, etc.)
   * that must not be wrapped inside a `<p>`. When any child of a paragraph
   * matches a tag in `blockTags`, `MemoParagraph` unwraps the `<p>` wrapper.
   */
  blockTags?: string[] | undefined;
  /**
   * Fallback component for HTML tags or `allowedTags` entries that have no
   * matching key in the `components` map. Built-in and explicit `components`
   * entries always win — this does not replace the default Tailwind renderers.
   *
   * When set, it applies to:
   * - Custom tags declared via `allowedTags` that have no matching key in
   *   `components`.
   * - Standard HTML tags absent from both the built-in map and `components`
   *   (e.g. `<span>`, `<em>`, `<div>`, `<br>`).
   *
   * @example
   * ```tsx
   * // Render missing map entries / allowedTags via a pass-through
   * <Streamdown
   *   allowedTags={{ mention: ["user_id"] }}
   *   fallbackComponent={({ node, children, ...props }) =>
   *     createElement(node!.tagName, props, children)
   *   }
   * >
   *   {markdown}
   * </Streamdown>
   * ```
   */
  fallbackComponent?:
    | React.ComponentType<Record<string, unknown> & ExtraProps>
    | undefined;
  /**
   * Tags whose children should be treated as plain text (no markdown parsing).
   * Useful for mention/entity tags in AI UIs where child content is a data
   * label rather than prose. Requires the tag to also be listed in `allowedTags`.
   *
   * @example
   * ```tsx
   * <Streamdown
   *   allowedTags={{ mention: ['user_id'] }}
   *   literalTagContent={['mention']}
   * >
   *   {`<mention user_id="123">@_some_username_</mention>`}
   * </Streamdown>
   * ```
   */
  literalTagContent?: string[] | undefined;
  /**
   * Tags whose parsed children are lifted into a JSON `data-content`
   * attribute and removed from the tree — the element renders with NO visible
   * output of its own. For custom tags that carry structured PAYLOAD rather
   * than prose (e.g. `<suggestions>` with a list of options): map the tag in
   * `components`, read `props["data-content"]`, and render arbitrary UI from
   * the data. Requires the tag to also be listed in `allowedTags` (so both the
   * wrapper and its child tags survive sanitization). Do not combine with
   * `literalTagContent` for the same tag. These tags are excluded from the
   * custom-tag markdown sandwich so nested child elements stay intact.
   *
   * @example
   * ```tsx
   * <Streamdown
   *   allowedTags={{ suggestions: [], suggestion: ["message"] }}
   *   dataOnlyTags={["suggestions"]}
   *   components={{ suggestions: SuggestionsList }}
   * >
   *   {`<suggestions>\n<suggestion message="Summarize it">Summarize</suggestion>\n</suggestions>`}
   * </Streamdown>
   * ```
   */
  dataOnlyTags?: string[];
  /**
   * Disable GFM autolinking for specific URL protocols (e.g. bare email
   * addresses become `mailto:` autolinks). Accepts protocol names with or
   * without a trailing colon, case-insensitive (`"mailto"` and `"mailto:"`
   * are equivalent). Only affects literal autolinks created by `remark-gfm`
   * (bare URLs/emails) — explicit markdown links (`[text](url)`) are left
   * as links.
   *
   * @example
   * ```tsx
   * <Streamdown disableAutolinkProtocols={["mailto"]}>
   *   {"Contact us at hello@example.com"}
   * </Streamdown>
   * ```
   */
  disableAutolinkProtocols?: string[] | undefined;
  /** Override UI strings for i18n / custom labels */
  translations?: Partial<StreamdownTranslations> | undefined;
  /** Custom icons to override the default icons used in controls */
  icons?: Partial<IconMap> | undefined;
  /** Tailwind CSS prefix to prepend to all utility classes (e.g. `"tw"` produces `tw:flex` instead of `flex`). Enables Tailwind v4's `prefix()` support. Note: user-supplied `className` values are also prefixed. */
  prefix?: string | undefined;
  /** Show line numbers in code blocks. @default true */
  lineNumbers?: boolean | undefined;
  /**
   * Code fence languages rendered verbatim as plain monospace text, without
   * syntax highlighting, line numbers or controls. Useful for ASCII / Unicode
   * box-drawing diagrams where column alignment matters.
   * Custom renderers and diagram plugins take precedence for matching languages.
   * @default []
   */
  codeBlockRawLanguages?: string[] | undefined;
  /** Called when isAnimating transitions from false to true. Suppressed in mode="static". */
  onAnimationStart?: (() => void) | undefined;
  /** Called when isAnimating transitions from true to false. Suppressed in mode="static". */
  onAnimationEnd?: (() => void) | undefined;
  /** `data-*` attributes, like `aria-*` attributes, are set on the root element. */
  [dataAttribute: `data-${string}`]:
    | string
    | number
    | bigint
    | boolean
    | null
    | undefined;
} & AriaAttributes;

const defaultSanitizeSchema = {
  ...defaultSchema,
  // Prefix native DOM identifiers after payload extraction instead. This
  // keeps footnotes prefixed once and custom component identifier props intact.
  clobberPrefix: "",
  protocols: {
    ...defaultSchema.protocols,
    // `streamdown:` is the remend sentinel scheme for incomplete links/images
    // during streaming (streamdown:incomplete-link / incomplete-image).
    href: [...(defaultSchema.protocols?.href ?? []), "tel", "streamdown"],
    src: [...(defaultSchema.protocols?.src ?? []), "streamdown"],
  },
  attributes: {
    ...defaultSchema.attributes,
    // Keep remark-math's math-display / math-inline markers. Default schema only
    // allows /^language-./ on <code>; extra className allowlist entries do NOT
    // OR together (hast-util-sanitize), so use one regex covering both.
    // Without math-display, rehype-katex always uses displayMode:false.
    code: [
      "metastring",
      ["className", /^(language-.+|math-display|math-inline)$/],
    ],
    div: [
      ...(defaultSchema.attributes?.div ?? []),
      [
        "className",
        /^(markdown-alert|markdown-alert-(note|tip|important|warning|caution)|sdm-callout)$/,
      ],
      // Custom container callouts (`>>> [Title]{color}`) — emitted by
      // remarkContainerAlerts; the body markdown is re-parsed by MemoCallout.
      "dataCalloutTitle",
      "dataCalloutColor",
      "dataCalloutIcon",
      "dataCalloutBody",
    ],
    p: [
      ...(defaultSchema.attributes?.p ?? []),
      ["className", /^markdown-alert-title$/],
      // HAST camelCase form of the alert-kind marker emitted by
      // remarkGithubAlerts (`data-alert-type`), used to localize the title.
      "dataAlertType",
    ],
    // GitHub alert title icons (octicons) emitted by remarkGithubAlerts.
    svg: [
      ...(defaultSchema.attributes?.svg ?? []),
      "className",
      "viewBox",
      "width",
      "height",
      "fill",
      "ariaHidden",
    ],
    // HAST camelCase form of `fill-rule` for per-path evenodd (warning icon).
    path: [...(defaultSchema.attributes?.path ?? []), "d", "fillRule"],
  },
  tagNames: [...(defaultSchema.tagNames ?? []), "svg", "path"],
};

export const defaultRehypePlugins: Record<string, Pluggable> = {
  ...(defaultRaw ? { raw: defaultRaw } : {}),
  sanitize: [rehypeSanitize, defaultSanitizeSchema],
  harden: [
    harden,
    {
      allowedImagePrefixes: ["*"],
      allowedLinkPrefixes: ["*"],
      allowedProtocols: ["*"],
      defaultOrigin: undefined,
      allowDataImages: true,
    },
  ],
} as const;

export const defaultRemarkPlugins: Record<string, Pluggable> = {
  gfm: [remarkGfm, {}],
  githubAlerts: remarkGithubAlerts,
  // Runs after githubAlerts so `>` blockquotes (GFM alerts) and `>>>`
  // callouts don't conflict — both transform blockquote nodes.
  containerAlerts: remarkContainerAlerts,
  codeMeta: remarkCodeMeta,
  inlineOrderedMarker: remarkInlineOrderedMarker,
} as const;

// Stable plugin arrays for cache efficiency - created once at module level
const defaultRehypePluginsArray = Object.values(defaultRehypePlugins);
const defaultRemarkPluginsArray = Object.values(defaultRemarkPlugins);

/** Cache sanitize stacks by `allowedTags` object identity so Block memo's
 * rehypePlugins reference check stays stable across Streamdown instances. */
const allowedTagsRehypeCache = new WeakMap<object, Pluggable[]>();

function rehypePluginsForAllowedTags(
  allowedTags: Record<string, string[]>
): Pluggable[] {
  const cached = allowedTagsRehypeCache.get(allowedTags);
  if (cached) {
    return cached;
  }
  const extendedSchema = {
    ...defaultSanitizeSchema,
    tagNames: [
      ...(defaultSanitizeSchema.tagNames ?? []),
      ...Object.keys(allowedTags),
    ],
    attributes: {
      ...defaultSanitizeSchema.attributes,
      ...allowedTags,
    },
  };
  const plugins: Pluggable[] = [
    ...(defaultRaw ? [defaultRaw] : []),
    [rehypeSanitize, extendedSchema],
    defaultRehypePlugins.harden,
  ];
  allowedTagsRehypeCache.set(allowedTags, plugins);
  return plugins;
}

const carets = {
  block: " ▋",
  circle: " ●",
};

/**
 * Built-in list bullet style presets for nested unordered lists.
 * - `"flat"` — all levels use disc
 * - `"hierarchical"` — disc → circle → square, cycling
 */
export type { ListStylePreset } from "./lib/streamdown-context";

const defaultShikiTheme: [ThemeInput, ThemeInput] = [
  "github-light",
  "github-dark",
];

const defaultLinkSafetyConfig: LinkSafetyConfig = {
  enabled: true,
};

const decoratorIds = new WeakMap<
  NonNullable<import("./lib/animate.js").AnimationEffect["decorate"]>,
  number
>();
let nextDecoratorId = 0;

const getAnimatedKey = (
  animated: StreamdownProps["animated"],
  smooth: boolean
): string => {
  if (!animated) {
    return "";
  }
  let options = animated === true ? "true" : JSON.stringify(animated);
  const effect = typeof animated === "object" ? animated.animation : undefined;
  if (typeof effect === "object" && effect.decorate) {
    let id = decoratorIds.get(effect.decorate);
    if (id === undefined) {
      id = ++nextDecoratorId;
      decoratorIds.set(effect.decorate, id);
    }
    options += `:decorate:${id}`;
  }
  // Block plugins bake in a stagger default that depends on smooth.
  return smooth ? `${options}:smooth` : options;
};

/** Options for one block's animate plugin; maxBacklogMs goes to the timeline. */
const getBlockAnimateOptions = (
  animated: StreamdownProps["animated"],
  smooth: boolean
): AnimateOptions => {
  const { maxBacklogMs: _, ...options }: AnimateOptions =
    typeof animated === "object" ? animated : {};
  // Smooth already spaces words out; a stagger would queue them a second
  // time behind the reveal.
  return { ...options, stagger: options.stagger ?? (smooth ? 0 : undefined) };
};

const createMarkdownInCustomTagsPluggable = (
  markdownContainerTagNames: string[],
  literalTagContent: string[] | undefined,
  blockTagsList: string[] | undefined
): Pluggable =>
  blockTagsList
    ? [
        rehypeMarkdownInCustomTags,
        markdownContainerTagNames,
        literalTagContent ?? [],
        blockTagsList,
      ]
    : [
        rehypeMarkdownInCustomTags,
        markdownContainerTagNames,
        literalTagContent ?? [],
      ];

export type BlockProps = Options & {
  content: string;
  shouldParseIncompleteMarkdown: boolean;
  shouldNormalizeHtmlIndentation: boolean;
  index: number;
  /** Whether this block is incomplete (still being streamed) */
  isIncomplete: boolean;
  /** Resolved text direction for this block */
  dir?: "ltr" | "rtl" | undefined;
  /** Animate plugin instance for tracking previous content length */
  animatePlugin?: AnimatePlugin | null | undefined;
};

const sameComponents = (
  prev: Options["components"],
  next: Options["components"]
): boolean => {
  if (prev === next) {
    return true;
  }
  const prevKeys = Object.keys(prev ?? {});
  return (
    prevKeys.length === Object.keys(next ?? {}).length &&
    prevKeys.every(
      (key) => Object.hasOwn(next ?? {}, key) && prev?.[key] === next?.[key]
    )
  );
};

const MAX_SAME_VALUE_DEPTH = 4;

const isPlainObject = (value: unknown): value is Record<string, unknown> => {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  // React elements, memo/forwardRef components and similar tagged objects are
  // compared by reference.
  if ("$$typeof" in value) {
    return false;
  }
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
};

// Structural equality for config-like props (mermaid, controls, remend, icons,
// allowedTags, plugin arrays) so inline literals like `mermaid={{ ... }}` or
// `remarkPlugins={[[plugin, opts]]}` don't defeat memoization, while a real
// change still re-renders. Functions, components and DOM nodes use identity.
const sameValue = (
  prev: unknown,
  next: unknown,
  depth = MAX_SAME_VALUE_DEPTH
): boolean => {
  if (Object.is(prev, next)) {
    return true;
  }
  if (depth <= 0) {
    return false;
  }
  if (Array.isArray(prev) && Array.isArray(next)) {
    return (
      prev.length === next.length &&
      prev.every((item, index) => sameValue(item, next[index], depth - 1))
    );
  }
  if (isPlainObject(prev) && isPlainObject(next)) {
    const prevKeys = Object.keys(prev);
    return (
      prevKeys.length === Object.keys(next).length &&
      prevKeys.every(
        (key) =>
          Object.hasOwn(next, key) && sameValue(prev[key], next[key], depth - 1)
      )
    );
  }
  return false;
};

export const Block = memo(
  // Destructure internal props to prevent them from leaking to the DOM
  ({
    content,
    shouldParseIncompleteMarkdown: _,
    shouldNormalizeHtmlIndentation,
    index: __,
    isIncomplete,
    dir,
    animatePlugin: animatePluginProp,
    ...props
  }: BlockProps) => {
    // After rehype paints, commit the new char count so the *next* render
    // treats already-visible text as settled. Commit lives outside the render
    // body so StrictMode double-invoke cannot wipe and re-seed prevContentLength
    // (#570 secondary). The plugin seeds prevContentLength from its own
    // committedCharCount at the start of every rehype run.
    //
    // Span teardown on settle (#570 primary) is handled by the markup
    // comparators: the span-free reparse produces different `children`, so
    // sameRenderedProps commits it — no Markdown remount key needed.
    useLayoutEffect(() => {
      animatePluginProp?.commit();
    });
    // Note: remend is applied to the trailing block only (in Streamdown), so we
    // don't need to apply it again here
    const normalizedContent =
      typeof content === "string" && shouldNormalizeHtmlIndentation
        ? normalizeHtmlIndentation(content)
        : content;

    const inner = <Markdown {...props}>{normalizedContent}</Markdown>;

    return (
      <BlockIncompleteContext.Provider value={isIncomplete}>
        {dir ? (
          <div dir={dir} style={{ display: "contents" }}>
            {inner}
          </div>
        ) : (
          inner
        )}
      </BlockIncompleteContext.Provider>
    );
  },
  (prevProps, nextProps) => {
    // Deep comparison for better memoization
    if (prevProps.content !== nextProps.content) {
      return false;
    }
    if (
      prevProps.shouldNormalizeHtmlIndentation !==
      nextProps.shouldNormalizeHtmlIndentation
    ) {
      return false;
    }
    if (prevProps.index !== nextProps.index) {
      return false;
    }

    if (prevProps.isIncomplete !== nextProps.isIncomplete) {
      return false;
    }

    if (prevProps.dir !== nextProps.dir) {
      return false;
    }

    if (!sameComponents(prevProps.components, nextProps.components)) {
      return false;
    }

    // Check if rehypePlugins changed (reference comparison)
    if (prevProps.rehypePlugins !== nextProps.rehypePlugins) {
      return false;
    }

    // Check if remarkPlugins changed (reference comparison)
    if (prevProps.remarkPlugins !== nextProps.remarkPlugins) {
      return false;
    }

    // Animate plugin presence toggles with isAnimating — must re-render so
    // settled blocks drop their data-sd-animate spans (#570).
    if (!!prevProps.animatePlugin !== !!nextProps.animatePlugin) {
      return false;
    }

    return true;
  }
);

Block.displayName = "Block";

// TypeScript accepts any `data-*` or `aria-*` prop on a component, so these
// have to be picked out of the rest props to reach the DOM.
const getRootAttributes = (props: object): Record<string, unknown> => {
  const attributes: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(props)) {
    if (name.startsWith("data-") || name.startsWith("aria-")) {
      attributes[name] = value;
    }
  }
  return attributes;
};

const sameRootAttributes = (
  prevProps: StreamdownProps,
  nextProps: StreamdownProps
): boolean => {
  const prevAttributes = getRootAttributes(prevProps);
  const nextAttributes = getRootAttributes(nextProps);
  const names = Object.keys(prevAttributes);
  return (
    names.length === Object.keys(nextAttributes).length &&
    names.every(
      (name) =>
        Object.hasOwn(nextAttributes, name) &&
        prevAttributes[name] === nextAttributes[name]
    )
  );
};

// Counts changes of engine. Its functions are its identity, so an engine
// object re-created on every render around the same functions keeps the
// plugins it made, and only an engine with other functions replaces them.
const useAnimationEngineVersion = (
  engine: AnimationEngine | undefined
): number => {
  const state = useRef<{
    engine: AnimationEngine | undefined;
    version: number;
  }>({ engine: undefined, version: 0 }).current;
  if (
    engine &&
    state.engine &&
    (engine.createBlockPlugin !== state.engine.createBlockPlugin ||
      engine.createTimeline !== state.engine.createTimeline)
  ) {
    state.version += 1;
  }
  if (engine) {
    state.engine = engine;
  }
  return state.version;
};

export const Streamdown = memo(
  ({
    children,
    mode: modeProp = "streaming",
    dir,
    parseIncompleteMarkdown: shouldParseIncompleteMarkdown = true,
    normalizeHtmlIndentation: shouldNormalizeHtmlIndentation = false,
    components,
    rehypePlugins = defaultRehypePluginsArray,
    remarkPlugins = defaultRemarkPluginsArray,
    className,
    shikiTheme,
    mermaid,
    openscad,
    plantuml,
    smiles,
    vega,
    diagrams,
    codeBlockMaxHeight = 400,
    controls = true,
    isAnimating: isAnimatingProp = false,
    scrollable,
    tableMaxHeight = 300,
    animated,
    smooth = false,
    BlockComponent = Block,
    parseMarkdownIntoBlocksFn = parseMarkdownIntoBlocks,
    caret,
    listStyle = "hierarchical",
    calloutIcon,
    calloutStyle,
    plugins,
    remend: remendOptions,
    linkSafety = defaultLinkSafetyConfig,
    portal,
    lineNumbers = true,
    codeBlockRawLanguages,
    allowedTags,
    blockTags,
    fallbackComponent,
    literalTagContent,
    dataOnlyTags,
    disableAutolinkProtocols,
    translations,
    icons: iconOverrides,
    prefix,
    onAnimationStart,
    onAnimationEnd,
    ...props
  }: StreamdownProps) => {
    // All hooks must be called before any conditional returns
    const generatedId = useId();
    const rootAttributes = getRootAttributes(props);

    const {
      text: smoothed,
      isAnimating,
      mode,
    } = useSmoothStream({
      children,
      isAnimating: isAnimatingProp,
      mode: modeProp,
      smooth,
    });

    const prefixedCn = useMemo(() => createCn(prefix), [prefix]);

    // null means "first render" — distinguishes from false so we can fire
    // onAnimationStart on mount when isAnimating={true} without firing
    // onAnimationEnd on mount when isAnimating={false}.
    const prevIsAnimatingRef = useRef<boolean | null>(null);

    // Store callbacks in refs so the effect doesn't re-run when they change
    const onAnimationStartRef = useRef(onAnimationStart);
    const onAnimationEndRef = useRef(onAnimationEnd);
    onAnimationStartRef.current = onAnimationStart;
    onAnimationEndRef.current = onAnimationEnd;

    useEffect(() => {
      if (mode === "static") {
        return;
      }

      const prev = prevIsAnimatingRef.current;
      prevIsAnimatingRef.current = isAnimating;

      // First render: only fire start (never end, since there's no prior state to end)
      if (prev === null) {
        if (isAnimating) {
          onAnimationStartRef.current?.();
        }
        return;
      }

      if (isAnimating && !prev) {
        onAnimationStartRef.current?.();
      } else if (!isAnimating && prev) {
        onAnimationEndRef.current?.();
      }
    }, [isAnimating, mode]);

    const allowedTagNames = useMemo(
      () => (allowedTags ? Object.keys(allowedTags) : []),
      [allowedTags]
    );

    // Payload tags must stay a single HTML block so nested child tags survive
    // as elements for rehypeDataOnlyTags. Literal tags must also stay a single
    // HTML block: the blank-line sandwich would let GFM parse their body, which
    // leaves entity-encoded punctuation after a bare URL (e.g. `&#93;` after
    // `https://…`) undecoded. See vercel/streamdown#615.
    const markdownContainerTagNames = useMemo(() => {
      if (!(dataOnlyTags?.length || literalTagContent?.length)) {
        return allowedTagNames;
      }
      const skip = new Set(
        [...(dataOnlyTags ?? []), ...(literalTagContent ?? [])].map((t) =>
          t.toLowerCase()
        )
      );
      return allowedTagNames.filter((t) => !skip.has(t.toLowerCase()));
    }, [allowedTagNames, dataOnlyTags, literalTagContent]);

    // Keep inline blockTags arrays from invalidating context or processor keys.
    const blockTagsKey = blockTags?.length
      ? JSON.stringify(blockTags.map((tag) => tag.toLowerCase()))
      : "";
    const blockTagsList = useMemo<string[] | undefined>(
      () => (blockTagsKey ? (JSON.parse(blockTagsKey) as string[]) : undefined),
      [blockTagsKey]
    );

    // Track raw (pre-remend) block parses so append-only streams can reuse
    // settled prefix blocks instead of re-lexing the entire document.
    const incrementalParseRef = useRef<IncrementalParseState | null>(null);

    // Tag preprocess only — do NOT remend the full document here.
    // Remending before block-split rewrites earlier incomplete markers as the
    // stream continues (e.g. `**bold` → `**bold**` then `**bold text**`), which
    // changes settled block content every token, defeats Block memo, and forces
    // a full Markdown re-parse + DOM rebuild of the entire message.
    const processedChildren = useMemo(() => {
      if (typeof children !== "string") {
        return "";
      }
      let result = smoothed;

      // Escape markdown metacharacters inside literal-tag-content tags so that
      // children are rendered as plain text rather than parsed as markdown.
      // This must run BEFORE preprocessCustomTags so that the HTML comments
      // (<!---->) inserted to preserve blank lines are not themselves escaped.
      if (literalTagContent && literalTagContent.length > 0) {
        result = preprocessLiteralTagContent(result, literalTagContent);
      }

      // Normalize multi-line custom tags BEFORE expanding self-closing tags:
      // unexpanded `<tag />` stays distinct from `</tag>` during unclosed-tag
      // tracking and still terminates paragraphs cleanly for sibling tags.
      // dataOnlyTags and literalTagContent are excluded — they carry payload /
      // raw text, not prose.
      if (markdownContainerTagNames.length > 0) {
        result = preprocessCustomTags(
          result,
          markdownContainerTagNames,
          blockTagsList
        );
      }

      // Self-closing rewrite still applies to literal/data-only tags: rehype-raw
      // treats unknown `<tag />` as a container and swallows following text.
      // The blank-line sandwich above stays off for those tags (see #615).
      if (allowedTagNames.length > 0) {
        result = rewriteSelfClosingCustomTags(result, allowedTagNames);
      }

      // Extract `>>> ... <<<` callouts into single-line placeholder <div>s.
      // Must run BEFORE the streaming block-splitter (parseMarkdownIntoBlocks),
      // which would otherwise split a container at a list/blank line and
      // truncate the body. This rewrite is idempotent and append-stable, so
      // settled blocks stay byte-identical and the incremental cache holds.
      result = extractCallouts(result);

      return result;
    }, [
      allowedTagNames,
      blockTagsList,
      children,
      markdownContainerTagNames,
      literalTagContent,
      smoothed,
    ]);

    const blockState = useMemo(() => {
      // Static Markdown is parsed once by <Markdown> below. Splitting it into
      // streaming blocks here duplicates parsing for every historical message.
      if (mode === "static") {
        incrementalParseRef.current = null;
        return { blocks: [], sourceBlocks: [] };
      }
      const prev = mode === "streaming" ? incrementalParseRef.current : null;
      const parsed = parseMarkdownIntoBlocksIncremental(
        processedChildren,
        prev,
        parseMarkdownIntoBlocksFn
      );
      incrementalParseRef.current = mode === "streaming" ? parsed : null;

      if (
        !(mode === "streaming" && shouldParseIncompleteMarkdown) ||
        parsed.blocks.length === 0
      ) {
        return { blocks: parsed.blocks, sourceBlocks: parsed.blocks };
      }

      // Close incomplete markers on the open trailing block only. Settled
      // prefix blocks stay byte-identical across tokens so Block memo holds.
      const lastIdx = parsed.blocks.length - 1;
      const last = parsed.blocks[lastIdx];
      const remended = remend(last, {
        ...remendOptions,
        pendingInlineMarkers:
          isAnimating && remendOptions?.pendingInlineMarkers,
      });
      if (remended === last) {
        return { blocks: parsed.blocks, sourceBlocks: parsed.blocks };
      }
      const next = parsed.blocks.slice();
      next[lastIdx] = remended;
      return { blocks: next, sourceBlocks: parsed.blocks };
    }, [
      processedChildren,
      parseMarkdownIntoBlocksFn,
      mode,
      shouldParseIncompleteMarkdown,
      remendOptions,
      isAnimating,
    ]);

    // Stable key derived from animated option values. This prevents the
    // plugin from being recreated when the user passes an inline object
    // literal (e.g. animated={{ animation: 'fadeIn' }}) whose reference
    // changes on every parent render.
    const animatedKey = useMemo(
      () => getAnimatedKey(animated, smooth),
      [animated, smooth]
    );

    const animationEngine = useAnimationEngine(
      Boolean(animatedKey) && mode !== "static",
      plugins?.animate
    );
    const engineVersion = useAnimationEngineVersion(animationEngine);
    const animationKey = animatedKey ? `${animatedKey}#${engineVersion}` : "";
    const { containerRef: animationContainerRef, animateText } =
      useAnimationDrain(isAnimating, animationKey, mode, smoothed);

    // Defer the blocks reference during streaming so React can drop intermediate
    // values under load. Replaces the previous useState+useEffect+startTransition
    // dance, which fired setDisplayBlocks on every render where `blocks` was a new
    // ref and could exceed React's 50-nested-update limit (React #185) when SSE
    // tokens arrived in bursts faster than commit time. animatePlugin path keeps
    // the synchronous path because the plugin reads block content per-render.
    const deferredBlockState = useDeferredValue(blockState);
    // Keep sync path while animating so per-block plugins see freshest content;
    // otherwise defer settled/structural work under load (React #185) — but never
    // visually lag the open trailing block. When the settled prefix is unchanged
    // between deferred and fresh arrays, render the latest tip immediately.
    const { blocks: blocksToRender, sourceBlocks: blocksToKey } =
      useMemo(() => {
        const blocks = blockState.blocks;
        const deferredBlocks = deferredBlockState.blocks;
        if (mode !== "streaming" || animationEngine) {
          return blockState;
        }
        if (deferredBlocks === blocks || deferredBlocks.length === 0) {
          return blockState;
        }
        const deferredLen = deferredBlocks.length;
        const freshLen = blocks.length;
        if (freshLen === 0) {
          return deferredBlockState;
        }
        // Structure changed (new settled boundary) — use fresh blocks entirely.
        if (deferredLen !== freshLen) {
          return blockState;
        }
        for (let i = 0; i < deferredLen - 1; i += 1) {
          if (deferredBlocks[i] !== blocks[i]) {
            return blockState;
          }
        }
        // Same settled prefix — swap in the fresh open tip so the UI never lags.
        const merged = deferredBlocks.slice();
        merged[deferredLen - 1] = blocks[freshLen - 1];
        return { blocks: merged, sourceBlocks: blockState.sourceBlocks };
      }, [blockState, deferredBlockState, mode, animationEngine]);

    // Pre-compute per-block text directions when dir="auto" so detection
    // runs once per block change rather than on every render pass.
    const blockDirections = useMemo(
      () =>
        dir === "auto" ? blocksToRender.map(detectTextDirection) : undefined,
      [blocksToRender, dir]
    );

    // Keys follow blocks by content (see createBlockKeyTracker): stable
    // across token appends AND across head inserts/removes, so nodes below
    // an edit keep their identity instead of being rewritten in place. Track
    // source blocks so remend's generated closing markers cannot rekey them.
    const [trackBlockKeys] = useState(() => createBlockKeyTracker(generatedId));
    const blockKeys = useMemo(
      () => trackBlockKeys(blocksToKey),
      [blocksToKey, trackBlockKeys]
    );
    // Stable key derived from translations values so inline objects don't
    // defeat memoization (same pattern used for `animated` above).
    const translationsKey = useMemo(
      () => (translations ? JSON.stringify(translations) : ""),
      [translations]
    );

    // biome-ignore lint/correctness/useExhaustiveDependencies: keyed by translationsKey for value equality
    const translationsValue = useMemo(
      () => ({
        ...defaultTranslations,
        ...translations,
        mermaidChart:
          translations?.mermaidChart ??
          translations?.mermaidAriaLabel ??
          defaultTranslations.mermaidChart,
        mermaidRenderFailed:
          translations?.mermaidRenderFailed ??
          translations?.errorMermaid ??
          defaultTranslations.mermaidRenderFailed,
      }),
      [translationsKey]
    );

    // Memoize merged components to avoid recreating on every render
    const mergedComponents = useMemo(() => {
      const { inlineCode, ...userComponents } = components ?? {};

      const merged: Record<string, unknown> = {
        ...defaultComponents,
        ...userComponents,
      };

      if (inlineCode) {
        const BlockCode = merged.code as
          | ComponentType<ComponentProps<"code"> & ExtraProps>
          | undefined;
        merged.code = (props: ComponentProps<"code"> & ExtraProps) => {
          const isInline = !("data-block" in props);
          if (isInline) {
            return createElement(inlineCode, props);
          }
          return BlockCode ? createElement(BlockCode, props) : null;
        };
      }

      if (fallbackComponent) {
        // Eagerly register fallbackComponent for allowedTags entries that have
        // no explicit component in the user-supplied `components` map.
        if (allowedTags) {
          for (const tag of Object.keys(allowedTags)) {
            if (!Object.hasOwn(merged, tag)) {
              merged[tag] = fallbackComponent;
            }
          }
        }

        // Wrap in a Proxy so any other tag not explicitly covered (e.g. HTML
        // tags absent from defaultComponents like <span>, <em>, <div>)
        // also uses fallbackComponent instead of rendering as a bare intrinsic
        // element. hast-util-to-jsx-runtime resolves components via
        // hasOwnProperty (own.call), so we intercept getOwnPropertyDescriptor
        // as well as get to satisfy both the presence check and the lookup.
        const fallbackDesc: PropertyDescriptor = {
          configurable: true,
          enumerable: false,
          value: fallbackComponent,
          writable: false,
        };
        return new Proxy(merged as Components, {
          getOwnPropertyDescriptor(target, prop) {
            const ownProp = Object.getOwnPropertyDescriptor(target, prop);
            if (ownProp) {
              return ownProp;
            }
            // Intercept lowercase HTML / custom tag names only.
            if (typeof prop === "string" && LOWERCASE_TAG_PATTERN.test(prop)) {
              return fallbackDesc;
            }
            return;
          },
          get(target, prop, receiver) {
            if (
              typeof prop === "string" &&
              LOWERCASE_TAG_PATTERN.test(prop) &&
              !Object.hasOwn(target, prop)
            ) {
              return fallbackComponent;
            }
            return Reflect.get(target, prop, receiver);
          },
        });
      }

      return merged as Components;
    }, [components, fallbackComponent, allowedTags]);

    // Merge plugin remark plugins (math, cjk)
    // Order: CJK before -> default (remarkGfm) -> CJK after -> math
    const mergedRemarkPlugins = useMemo(() => {
      let result: Pluggable[] = [];
      // CJK plugins that must run BEFORE remarkGfm (e.g., remark-cjk-friendly)
      if (plugins?.cjk) {
        result = [...result, ...plugins.cjk.remarkPluginsBefore];
      }
      // Default plugins (includes remarkGfm)
      result = [...result, ...remarkPlugins];
      // Optionally strip GFM autolink-literal links for disabled protocols
      // (e.g. mailto). Runs right after remarkGfm since it inspects the
      // link nodes remarkGfm's autolink-literal extension creates. Skipped
      // entirely when unset so default behavior/pipeline is unchanged.
      if (disableAutolinkProtocols && disableAutolinkProtocols.length > 0) {
        result = [
          ...result,
          [remarkDisableAutolinkProtocols, disableAutolinkProtocols],
        ];
      }
      // CJK plugins that must run AFTER remarkGfm (e.g., autolink boundary)
      if (plugins?.cjk) {
        result = [...result, ...plugins.cjk.remarkPluginsAfter];
      }
      // Math plugins
      if (plugins?.math) {
        result = [...result, plugins.math.remarkPlugin];
      }
      return result;
    }, [remarkPlugins, plugins?.math, plugins?.cjk, disableAutolinkProtocols]);

    // Raw HTML ids are clobbered per block; share them document-wide so links
    // in one streaming block still reach targets declared in another.
    const rawHtmlIdsKey = useMemo(
      () => JSON.stringify([...collectRawHtmlIds(processedChildren)]),
      [processedChildren]
    );
    const componentTagsKey = useMemo(
      () =>
        JSON.stringify(
          allowedTagNames.filter(
            (tag) =>
              !defaultSchema.tagNames?.includes(tag) &&
              mergedComponents[tag] &&
              typeof mergedComponents[tag] !== "string"
          )
        ),
      [allowedTagNames, mergedComponents]
    );
    const protectIdentifiersPlugin = useMemo<Pluggable>(() => {
      const documentIds: ReadonlySet<string> = new Set<string>(
        JSON.parse(rawHtmlIdsKey)
      );
      const componentTags: string[] = JSON.parse(componentTagsKey);
      // Capture the lookup in a stable plugin instead of plugin options:
      // processor cache keys must not serialize every ID for every block.
      return () => rehypeProtectIdentifiers({ componentTags, documentIds });
    }, [rawHtmlIdsKey, componentTagsKey]);

    const blockTagsSet = useMemo<ReadonlySet<string> | undefined>(
      () => (blockTagsList ? new Set<string>(blockTagsList) : undefined),
      [blockTagsList]
    );

    const mergedRehypePlugins = useMemo(() => {
      let result = rehypePlugins;

      // extend sanitization schema with allowedTags. only works with default plugins. if user provides a custom sanitize plugin, they can pass in the custom allowed tags via the plugins object.
      if (
        allowedTags &&
        Object.keys(allowedTags).length > 0 &&
        rehypePlugins === defaultRehypePluginsArray
      ) {
        result = rehypePluginsForAllowedTags(allowedTags);
      }

      // Re-parse text content of custom tags as Markdown. This fixes the case
      // where a custom tag with multiline content is parsed as an HTML block by
      // CommonMark, which passes inner content through as raw text instead of
      // Markdown. We skip tags listed in literalTagContent (those intentionally
      // suppress Markdown parsing) and dataOnlyTags (structured payload).
      if (markdownContainerTagNames.length > 0) {
        result = [
          ...result,
          createMarkdownInCustomTagsPluggable(
            markdownContainerTagNames,
            literalTagContent,
            blockTagsList
          ),
        ];
      }

      if (literalTagContent && literalTagContent.length > 0) {
        result = [...result, [rehypeLiteralTagContent, literalTagContent]];
      }

      if (dataOnlyTags && dataOnlyTags.length > 0) {
        result = [...result, [rehypeDataOnlyTags, dataOnlyTags]];
      }

      if (plugins?.math) {
        result = [...result, plugins.math.rehypePlugin];
      }
      // Animate plugins are attached per-block in getBlockPlugins() so each
      // block owns its prevContentLength while sharing one timeline.

      if (dir === "auto" && mode === "static") {
        result = [...result, rehypeBlockDirection];
      }

      if (rehypePlugins === defaultRehypePluginsArray) {
        result = [...result, protectIdentifiersPlugin];
      }

      return result;
    }, [
      rehypePlugins,
      plugins?.math,
      allowedTags,
      blockTagsList,
      markdownContainerTagNames,
      literalTagContent,
      dataOnlyTags,
      dir,
      mode,
      protectIdentifiersPlugin,
    ]);

    // Keep inline language arrays from invalidating every context consumer.
    const rawLanguagesKey = codeBlockRawLanguages?.length
      ? JSON.stringify(codeBlockRawLanguages)
      : "";

    // Combined context value - single object reduces React tree overhead
    const contextValue = useMemo<StreamdownContextType>(
      () => ({
        blockTags: blockTagsSet,
        calloutIcon,
        calloutStyle,
        codeBlockMaxHeight,
        codeBlockRawLanguages: rawLanguagesKey
          ? JSON.parse(rawLanguagesKey)
          : undefined,
        shikiTheme:
          shikiTheme ?? plugins?.code?.getThemes() ?? defaultShikiTheme,
        controls,
        isAnimating,
        lineNumbers,
        listStyle,
        mode,
        mermaid,
        openscad,
        plantuml,
        smiles,
        vega,
        diagrams,
        linkSafety,
        portal,
        scrollable,
        tableMaxHeight,
        components: mergedComponents,
        remarkPlugins: mergedRemarkPlugins,
        rehypePlugins: mergedRehypePlugins,
      }),
      [
        blockTagsSet,
        calloutIcon,
        calloutStyle,
        codeBlockMaxHeight,
        rawLanguagesKey,
        shikiTheme,
        controls,
        isAnimating,
        lineNumbers,
        listStyle,
        mode,
        mermaid,
        openscad,
        plantuml,
        smiles,
        vega,
        diagrams,
        linkSafety,
        portal,
        scrollable,
        plugins?.code,
        tableMaxHeight,
        mergedComponents,
        mergedRemarkPlugins,
        mergedRehypePlugins,
      ]
    );

    const style = useMemo(
      () =>
        caret && isAnimating
          ? ({
              "--streamdown-caret": `"${carets[caret]}"`,
            } as CSSProperties)
          : undefined,
      [caret, isAnimating]
    );

    const shouldHideCaret = useMemo(() => {
      const last = blocksToRender.at(-1);
      return Boolean(
        isAnimating && last && (hasIncompleteCodeFence(last) || hasTable(last))
      );
    }, [isAnimating, blocksToRender]);
    const { showCaret } = useCaretHost(shouldHideCaret, animationContainerRef);

    const getBlockPlugins = useBlockAnimation({
      animatedKey,
      animateText,
      animationKey,
      basePlugins: mergedRehypePlugins,
      blockKeys,
      engine: animationEngine,
      engineVersion,
      maxBacklogMs:
        typeof animated === "object" ? animated.maxBacklogMs : undefined,
      options: getBlockAnimateOptions(animated, smooth),
    });

    // Static mode: simple rendering without streaming features
    if (mode === "static") {
      return (
        <TranslationsContext.Provider value={translationsValue}>
          <PluginContext.Provider value={plugins ?? null}>
            <StreamdownContext.Provider value={contextValue}>
              <IconProvider icons={iconOverrides}>
                <PrefixContext.Provider value={prefixedCn}>
                  <div
                    {...rootAttributes}
                    className={prefixedCn(
                      // Use [&>*] arbitrary variant syntax for Tailwind v3 + v4 compat (v3 lacks the *: variant)
                      "space-y-4 whitespace-normal [&>*:first-child]:mt-0 [&>*:last-child]:mb-0",
                      className
                    )}
                    dir={dir === "auto" ? undefined : dir}
                  >
                    <Markdown
                      components={mergedComponents}
                      rehypePlugins={mergedRehypePlugins}
                      remarkPlugins={mergedRemarkPlugins}
                      {...props}
                    >
                      {processedChildren}
                    </Markdown>
                  </div>
                </PrefixContext.Provider>
              </IconProvider>
            </StreamdownContext.Provider>
          </PluginContext.Provider>
        </TranslationsContext.Provider>
      );
    }

    // Streaming mode: parse into blocks with memoization and incomplete markdown handling
    return (
      <TranslationsContext.Provider value={translationsValue}>
        <PluginContext.Provider value={plugins ?? null}>
          <StreamdownContext.Provider value={contextValue}>
            <IconProvider icons={iconOverrides}>
              <PrefixContext.Provider value={prefixedCn}>
                <div
                  {...rootAttributes}
                  className={prefixedCn(
                    // Use [&>*] arbitrary variant syntax for Tailwind v3 + v4 compat (v3 lacks the *: variant)
                    "space-y-4 whitespace-normal [&>*:first-child]:mt-0 [&>*:last-child]:mb-0",
                    caret && showCaret
                      ? "[&>*:last-child:not([data-sd-caret-hidden])]:after:inline [&>*:last-child:not([data-sd-caret-hidden])]:after:align-baseline [&>*:last-child:not([data-sd-caret-hidden])]:after:content-[var(--streamdown-caret)]"
                      : null,
                    className
                  )}
                  data-streamdown="container"
                  ref={animationContainerRef}
                  style={style}
                >
                  {blocksToRender.length === 0 && caret && isAnimating && (
                    <span />
                  )}
                  {blocksToRender.map((block, index) => {
                    const isLastBlock = index === blocksToRender.length - 1;
                    const isIncomplete =
                      isAnimating &&
                      isLastBlock &&
                      hasIncompleteCodeFence(block);
                    const { blockAnimatePlugin, blockRehypePlugins } =
                      getBlockPlugins(index);
                    return (
                      <BlockComponent
                        animatePlugin={blockAnimatePlugin}
                        components={mergedComponents}
                        content={block}
                        dir={
                          blockDirections?.[index] ??
                          (dir !== "auto" ? dir : undefined)
                        }
                        index={index}
                        isIncomplete={isIncomplete}
                        key={blockKeys[index]}
                        rehypePlugins={blockRehypePlugins}
                        remarkPlugins={mergedRemarkPlugins}
                        shouldNormalizeHtmlIndentation={
                          shouldNormalizeHtmlIndentation
                        }
                        shouldParseIncompleteMarkdown={
                          shouldParseIncompleteMarkdown
                        }
                        {...props}
                      />
                    );
                  })}
                </div>
              </PrefixContext.Provider>
            </IconProvider>
          </StreamdownContext.Provider>
        </PluginContext.Provider>
      </TranslationsContext.Provider>
    );
  },
  (prevProps, nextProps) =>
    prevProps.children === nextProps.children &&
    sameComponents(prevProps.components, nextProps.components) &&
    prevProps.shikiTheme === nextProps.shikiTheme &&
    prevProps.isAnimating === nextProps.isAnimating &&
    prevProps.animated === nextProps.animated &&
    prevProps.smooth === nextProps.smooth &&
    prevProps.mode === nextProps.mode &&
    prevProps.plugins === nextProps.plugins &&
    prevProps.className === nextProps.className &&
    prevProps.linkSafety === nextProps.linkSafety &&
    prevProps.lineNumbers === nextProps.lineNumbers &&
    JSON.stringify(prevProps.codeBlockRawLanguages) ===
      JSON.stringify(nextProps.codeBlockRawLanguages) &&
    prevProps.codeBlockMaxHeight === nextProps.codeBlockMaxHeight &&
    prevProps.tableMaxHeight === nextProps.tableMaxHeight &&
    prevProps.calloutIcon === nextProps.calloutIcon &&
    prevProps.calloutStyle === nextProps.calloutStyle &&
    prevProps.normalizeHtmlIndentation === nextProps.normalizeHtmlIndentation &&
    prevProps.literalTagContent === nextProps.literalTagContent &&
    prevProps.dataOnlyTags === nextProps.dataOnlyTags &&
    prevProps.disableAutolinkProtocols === nextProps.disableAutolinkProtocols &&
    JSON.stringify(prevProps.translations) ===
      JSON.stringify(nextProps.translations) &&
    prevProps.prefix === nextProps.prefix &&
    prevProps.dir === nextProps.dir &&
    prevProps.fallbackComponent === nextProps.fallbackComponent &&
    prevProps.parseIncompleteMarkdown === nextProps.parseIncompleteMarkdown &&
    prevProps.BlockComponent === nextProps.BlockComponent &&
    prevProps.parseMarkdownIntoBlocksFn ===
      nextProps.parseMarkdownIntoBlocksFn &&
    prevProps.caret === nextProps.caret &&
    prevProps.portal === nextProps.portal &&
    prevProps.listStyle === nextProps.listStyle &&
    prevProps.scrollable === nextProps.scrollable &&
    sameValue(prevProps.mermaid, nextProps.mermaid) &&
    sameValue(prevProps.openscad, nextProps.openscad) &&
    sameValue(prevProps.plantuml, nextProps.plantuml) &&
    sameValue(prevProps.smiles, nextProps.smiles) &&
    sameValue(prevProps.vega, nextProps.vega) &&
    sameValue(prevProps.diagrams, nextProps.diagrams) &&
    sameValue(prevProps.controls, nextProps.controls) &&
    sameValue(prevProps.remarkPlugins, nextProps.remarkPlugins) &&
    sameValue(prevProps.rehypePlugins, nextProps.rehypePlugins) &&
    sameValue(prevProps.allowedTags, nextProps.allowedTags) &&
    sameValue(prevProps.blockTags, nextProps.blockTags) &&
    sameValue(prevProps.icons, nextProps.icons) &&
    sameValue(prevProps.remend, nextProps.remend) &&
    sameRootAttributes(prevProps, nextProps)
);
Streamdown.displayName = "Streamdown";
