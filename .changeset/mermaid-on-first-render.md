---
"@lofcz/streamdown-mermaid": minor
---

Load Mermaid on the first diagram render. Importing the plugin and configuring it no longer pull the `mermaid` package into the page's initial bundle; it is imported when a diagram is first drawn, and a failed import is tried again on the next render. Each render also gives Mermaid the configuration of the plugin that draws it, so plugins with different themes no longer inherit each other's.
