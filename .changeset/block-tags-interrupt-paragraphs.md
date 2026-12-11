---
"@lofcz/streamdown": patch
---

A tag listed in `blockTags` whose opening tag stands alone on the line right after a paragraph line now opens its container, like a block-level HTML tag. Before, `**Materials**\n<checklist>\n- a\n</checklist>` left the tag inline in the paragraph, so the container rendered empty and its body fell outside it.
