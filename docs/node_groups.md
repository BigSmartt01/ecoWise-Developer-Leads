# Node groups

Re-apply these only after an approved re-import. One `setNodeGroups` call.
Do not invent extra groups around the language model, the IF nodes, or the
loop, because those connections are not a single entry and single exit.

## Setup & Config

id: `setup`

Reads the active crawl targets from the sources tab.

- Read Sources
- Build Active Source List

## Crawl & Flatten

id: `crawl`

Fetches one source page via local Crawl4AI and extracts clean page text, or
logs a crawl failure.

- Crawl4AI Fetch
- Flatten Crawl Result
