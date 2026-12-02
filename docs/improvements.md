# Open improvements

Recorded from the 2026-12-02 live pull. None of these are implemented.

1. Extractor node is named Claude Haiku Extractor Model, but the selected
   model value is `gpt-6.1-sol`. Confirm which model should run before the
   next test.
2. `sources_log.items_found` is written as `0` on both the success path and
   the empty path. It should be the count of lead rows appended for that
   source.
3. `Create Company (Twenty)` has an empty base URL and no credential. Leave
   it off until Twenty is ready.
4. The Drive folder holds three spreadsheets the workflow does not use
   (Sources, Tracker, Sources Log). Decide whether they are archives or
   whether the live workbook should stay the only file.
5. `sources_log` on the unused Sources Log file is still named `Untitled`.
6. No dedupe before `Append Leads Row`. A second run of the same page will
   append the same organization again.
7. `Read Sources` is capped at `sources!A1:E100`. Fine for 8 rows. Raise it
   before the registry grows past that.
