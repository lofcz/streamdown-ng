import { act, render } from "@testing-library/react";
import type { Root } from "hast";
import rehypeRaw from "rehype-raw";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";
import { describe, expect, it } from "vitest";
import { Streamdown } from "../index";
import type { ExtraProps } from "../lib/markdown";
import { rehypeMarkdownInCustomTags } from "../lib/rehype/markdown-in-custom-tags";

type CustomComponentProps = Record<string, unknown> & ExtraProps;

const Box = (props: CustomComponentProps) => (
  <div data-testid="box">{props.children as React.ReactNode}</div>
);

const Row = (props: CustomComponentProps) => (
  <div data-testid="row">{props.children as React.ReactNode}</div>
);

const Badge = (props: CustomComponentProps) => (
  <span data-label={props.label as string} data-testid="badge">
    {props.children as React.ReactNode}
  </span>
);

const Card = (props: CustomComponentProps) => (
  <div data-testid="card">{props.children as React.ReactNode}</div>
);

const Grid = (props: CustomComponentProps) => (
  <div data-testid="grid">{props.children as React.ReactNode}</div>
);

const GridItem = (props: CustomComponentProps) => (
  <div data-testid="grid-item">{props.children as React.ReactNode}</div>
);

const Steps = (props: CustomComponentProps) => (
  <div data-testid="steps">{props.children as React.ReactNode}</div>
);

const Step = (props: CustomComponentProps) => (
  <div data-testid="step" data-title={props.title as string}>
    {props.children as React.ReactNode}
  </div>
);

describe("GFM and mixed children inside custom container tags", () => {
  it("renders GFM tables, task lists, strikethrough, and autolinks inside custom tags", () => {
    const md = `<box>
**Summary**

| A | B |
|---|---|
| 1 | 2 |

- [x] Done
- [ ] Todo

~~deprecated~~ https://example.com
</box>`;

    const { container } = render(
      <Streamdown
        allowedTags={{ box: [] }}
        components={{ box: Box }}
        mode="static"
      >
        {md}
      </Streamdown>
    );

    const box = container.querySelector('[data-testid="box"]');
    expect(box).toBeTruthy();
    expect(box?.querySelector('[data-streamdown="strong"]')?.textContent).toBe(
      "Summary"
    );
    expect(box?.querySelector('[data-streamdown="table"]')).toBeTruthy();
    expect(
      box?.querySelectorAll('[data-streamdown="task-list-item"]')
    ).toHaveLength(2);
    expect(box?.querySelector("del")?.textContent).toBe("deprecated");
    expect(box?.querySelector('[data-streamdown="link"]')).toBeTruthy();
  });

  it("parses GFM inside unpadded HTML-block custom tags via rehypeMarkdownInCustomTags", () => {
    // Nested inside <blockquote> or an outer HTML element without blank-line padding,
    // remark passes the custom tag's text through raw for rehypeMarkdownInCustomTags.
    const md = `<div>
<box>
| A | B |
|---|---|
| 1 | 2 |

- [x] Checked
- ~~Removed~~ https://example.com
</box>
</div>`;

    const { container } = render(
      <Streamdown
        allowedTags={{ box: [] }}
        components={{ box: Box }}
        mode="static"
      >
        {md}
      </Streamdown>
    );

    const box = container.querySelector('[data-testid="box"]');
    expect(box?.querySelector('[data-streamdown="table"]')).toBeTruthy();
    expect(
      box
        ?.querySelector('[data-streamdown="task-list-item"]')
        ?.getAttribute("data-checked")
    ).toBe("true");
    expect(box?.querySelector("del")?.textContent).toBe("Removed");
    expect(box?.querySelector('[data-streamdown="link"]')).toBeTruthy();
  });

  it("parses mixed text and element children without wrapping inline labels in <p>", () => {
    // Same-line <div><row> keeps CommonMark in HTML-block mode so <row> arrives at
    // rehypeMarkdownInCustomTags with mixed Text + <badge> Element children.
    const md = `<div><row>
**Editorial typography**
<badge>Design</badge>
</row></div>`;

    const { container } = render(
      <Streamdown
        allowedTags={{ badge: [], row: [] }}
        components={{ badge: Badge, row: Row }}
        mode="static"
      >
        {md}
      </Streamdown>
    );

    const row = container.querySelector('[data-testid="row"]');
    expect(row).toBeTruthy();
    const strong = row?.querySelector('[data-streamdown="strong"]');
    expect(strong?.textContent).toBe("Editorial typography");
    // Inline label next to <badge> must not be wrapped in a <p> block.
    expect(row?.querySelector("p")).toBeNull();
    expect(row?.querySelector('[data-testid="badge"]')?.textContent).toBe(
      "Design"
    );
  });

  it("preserves spacing around inline mixed text next to custom elements", () => {
    const md = "<div><row>**Label:** <badge>New</badge> *extra*</row></div>";

    const { container } = render(
      <Streamdown
        allowedTags={{ badge: [], row: [] }}
        components={{ badge: Badge, row: Row }}
        mode="static"
      >
        {md}
      </Streamdown>
    );

    const row = container.querySelector('[data-testid="row"]');
    expect(row?.querySelector("p")).toBeNull();
    expect(row?.textContent).toBe("Label: New extra");
  });

  it("handles mixed text + table + element children inside an unpadded container", () => {
    const schema = {
      ...defaultSchema,
      tagNames: [...(defaultSchema.tagNames ?? []), "box", "badge"],
    };
    const processor = unified()
      .use(rehypeSanitize, schema)
      .use(rehypeMarkdownInCustomTags, ["box", "badge"]);

    const hastInput: Root = {
      type: "root",
      children: [
        {
          type: "element",
          tagName: "box",
          properties: {},
          children: [
            {
              type: "text",
              value: "\n**Summary**\n\n| A | B |\n|---|---|\n| 1 | 2 |\n",
            },
            {
              type: "element",
              tagName: "badge",
              properties: {},
              children: [{ type: "text", value: "Tag" }],
            },
            { type: "text", value: "\n" },
          ],
        },
      ],
    };

    const result = processor.runSync(hastInput);
    const box = result.children[0];
    expect(box?.type).toBe("element");
    if (box?.type === "element") {
      const childTags = box.children
        .filter((c) => c.type === "element")
        .map((c) => c.tagName);
      expect(childTags).toEqual(["p", "table", "badge"]);
    }
  });

  it("handles mixed row + badge inside a blockquote without <p> wrapping", () => {
    const md = `> <row>
> **Editorial typography**
> <badge>Design</badge>
> </row>`;

    const { container } = render(
      <Streamdown
        allowedTags={{ badge: [], row: [] }}
        blockTags={["row"]}
        components={{ badge: Badge, row: Row }}
        mode="static"
      >
        {md}
      </Streamdown>
    );

    const row = container.querySelector('[data-testid="row"]');
    expect(row).toBeTruthy();
    expect(row?.closest("p")).toBeNull();
    expect(row?.querySelector("p")).toBeNull();
    expect(row?.querySelector('[data-streamdown="strong"]')?.textContent).toBe(
      "Editorial typography"
    );
    expect(row?.querySelector('[data-testid="badge"]')?.textContent).toBe(
      "Design"
    );
  });

  it("keeps pure whitespace text nodes and code/pre untouched", () => {
    const schema = {
      ...defaultSchema,
      tagNames: [...(defaultSchema.tagNames ?? []), "box", "badge"],
    };
    const processor = unified()
      .use(remarkParse)
      .use(remarkGfm)
      .use(remarkRehype, { allowDangerousHtml: true })
      .use(rehypeRaw)
      .use(rehypeSanitize, schema)
      .use(rehypeMarkdownInCustomTags, ["box", "badge"], []);

    const md =
      "<box>\n\n  <badge>OK</badge>\n\n</box>\n\n```html\n<box>\n**not-parsed**\n</box>\n```\n\n<pre><box>\n**inside-pre**\n</box></pre>";
    const tree = processor.runSync(processor.parse(md)) as Root;
    const pres = tree.children.filter(
      (c) => c.type === "element" && c.tagName === "pre"
    );
    expect(pres).toHaveLength(2);
    expect(JSON.stringify(pres[0])).toContain("**not-parsed**");
    expect(JSON.stringify(pres[0])).not.toContain('"tagName":"strong"');
    expect(JSON.stringify(pres[1])).toContain("**inside-pre**");
    expect(JSON.stringify(pres[1])).not.toContain('"tagName":"strong"');
  });
});

describe("blockTags paragraph unwrapping", () => {
  it("unwraps <p> around blockTags without changing img or block code behavior", () => {
    const md = `<card>Solo card</card>

![Alt](https://example.com/a.png)

\`\`\`ts
const x = 1;
\`\`\`

Regular paragraph.`;

    const { container } = render(
      <Streamdown
        allowedTags={{ card: [] }}
        blockTags={["card"]}
        components={{ card: Card }}
        mode="static"
      >
        {md}
      </Streamdown>
    );

    const card = container.querySelector('[data-testid="card"]');
    expect(card).toBeTruthy();
    expect(card?.closest("p")).toBeNull();
    expect(
      container.querySelector('[data-streamdown="image-wrapper"]')?.closest("p")
    ).toBeNull();
    expect(
      container.querySelector('[data-streamdown="code-block"]')?.closest("p")
    ).toBeNull();
    expect(container.querySelector("p")?.textContent).toBe(
      "Regular paragraph."
    );
  });

  it("unwraps <p> when multiple sibling blockTags or inline elements share a paragraph", () => {
    const md = `<grid>
<card>One</card>
<card>Two</card>
</grid>`;

    const { container } = render(
      <Streamdown
        allowedTags={{ card: [], grid: [] }}
        blockTags={["grid", "card"]}
        components={{ card: Card, grid: Grid }}
        mode="static"
      >
        {md}
      </Streamdown>
    );

    const grid = container.querySelector('[data-testid="grid"]');
    const cards = grid?.querySelectorAll('[data-testid="card"]');
    expect(cards).toHaveLength(2);
    expect(grid?.querySelector("p")).toBeNull();
    expect(cards?.[0]?.parentElement).toBe(grid);
    expect(cards?.[1]?.parentElement).toBe(grid);
  });

  it("handles nested chained containers, self-closing badges, and quoted > attributes", () => {
    const md = `<grid><grid-item><card>
**Hello**

- one
</card></grid-item></grid>

<grid>
<badge label="a > b" />
<card>
**Body**

- item 1
</card>
</grid>`;

    const { container } = render(
      <Streamdown
        allowedTags={{ badge: ["label"], card: [], grid: [], "grid-item": [] }}
        blockTags={["grid", "grid-item", "card"]}
        components={{
          badge: Badge,
          card: Card,
          grid: Grid,
          "grid-item": GridItem,
        }}
        mode="static"
      >
        {md}
      </Streamdown>
    );

    const grids = container.querySelectorAll('[data-testid="grid"]');
    expect(grids).toHaveLength(2);
    expect(grids[0]?.querySelector("p [data-testid='grid-item']")).toBeNull();
    expect(
      grids[0]?.querySelector('[data-testid="card"] [data-streamdown="strong"]')
        ?.textContent
    ).toBe("Hello");
    expect(grids[0]?.querySelector('[data-testid="card"] ul')).toBeTruthy();

    expect(
      grids[1]
        ?.querySelector('[data-testid="badge"]')
        ?.getAttribute("data-label")
    ).toBe("a > b");
    const secondCard = grids[1]?.querySelector('[data-testid="card"]');
    expect(secondCard?.closest("p")).toBeNull();
    expect(
      secondCard?.querySelector('[data-streamdown="strong"]')?.textContent
    ).toBe("Body");
    expect(secondCard?.querySelector("ul li")?.textContent).toBe("item 1");
  });
});

describe("streaming nested and self-closing custom tags", () => {
  it("streams nested <steps><step> and <grid><grid-item><card> cleanly", async () => {
    const md1 = `<steps>
<step title="1 > 0">
**First**

- a
</step>
<step title="Two">
**Sec`;

    const { container, rerender } = render(
      <Streamdown
        allowedTags={{ step: ["title"], steps: [] }}
        blockTags={["steps", "step"]}
        components={{ step: Step, steps: Steps }}
        isAnimating
        mode="streaming"
      >
        {md1}
      </Streamdown>
    );

    await act(() => Promise.resolve());

    const steps = container.querySelectorAll('[data-testid="step"]');
    expect(steps).toHaveLength(2);
    expect(steps[0]?.getAttribute("data-title")).toBe("1 > 0");
    expect(
      steps[0]?.querySelector('[data-streamdown="strong"]')?.textContent
    ).toBe("First");
    // Unclosed second step still heals bold content mid-stream.
    expect(
      steps[1]?.querySelector('[data-streamdown="strong"]')?.textContent
    ).toBe("Sec");

    const md2 = `<grid><grid-item><card>
**Hel`;
    rerender(
      <Streamdown
        allowedTags={{ card: [], grid: [], "grid-item": [] }}
        blockTags={["grid", "grid-item", "card"]}
        components={{ card: Card, grid: Grid, "grid-item": GridItem }}
        isAnimating
        mode="streaming"
      >
        {md2}
      </Streamdown>
    );
    await act(() => Promise.resolve());

    const card = container.querySelector('[data-testid="card"]');
    expect(card).toBeTruthy();
    expect(card?.closest("p")).toBeNull();
    expect(card?.querySelector('[data-streamdown="strong"]')?.textContent).toBe(
      "Hel"
    );
  });

  it("keeps outer unclosed same-name tag streaming when inner self-closing tag appears", async () => {
    const md = `<box>
<box id="x" />
**streaming**`;

    const { container } = render(
      <Streamdown
        allowedTags={{ box: ["id"] }}
        blockTags={["box"]}
        components={{ box: Box }}
        isAnimating
        mode="streaming"
      >
        {md}
      </Streamdown>
    );

    await act(() => Promise.resolve());

    const boxes = container.querySelectorAll('[data-testid="box"]');
    expect(boxes.length).toBeGreaterThanOrEqual(1);
    expect(
      boxes[0]?.querySelector('[data-streamdown="strong"]')?.textContent
    ).toBe("streaming");
  });
});

const Checklist = (props: CustomComponentProps) => (
  <div data-testid="checklist">{props.children as React.ReactNode}</div>
);

describe("blockTags interrupting a paragraph", () => {
  it.each([
    "static",
    "streaming",
  ] as const)("opens a block tag that stands on the line after a paragraph (%s)", async (mode) => {
    const md =
      "**Materials**\n<checklist>\n- [ ] Stone\n- [ ] Scales\n</checklist>\n\nDone.";
    const { container } = render(
      <Streamdown
        allowedTags={{ checklist: [] }}
        blockTags={["checklist"]}
        components={{ checklist: Checklist }}
        mode={mode}
      >
        {md}
      </Streamdown>
    );
    await act(() => Promise.resolve());

    const checklist = container.querySelector('[data-testid="checklist"]');
    expect(checklist?.querySelectorAll("li")).toHaveLength(2);
    expect(checklist?.textContent).not.toContain("Materials");
    expect(container.textContent).toContain("Materials");
    expect(container.textContent).toContain("Done.");
  });
});
