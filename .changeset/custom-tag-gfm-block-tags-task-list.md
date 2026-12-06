---
"@lofcz/streamdown": patch
---

Enable cached GFM and mixed-child Markdown parsing inside custom container tags, add `blockTags` to unwrap paragraph wrappers around custom block components (with streaming support for nested/self-closing custom tags and quoted `>` attributes), and expose `data-streamdown="task-list-item"` with `data-checked` on GFM task list items.
