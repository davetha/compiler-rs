---
"@astrojs/compiler-rs": minor
---

Adds a `verify` option to `applyEdits` in `@astrojs/compiler-rs/edits`. With `{ verify: true }`, it also checks that nodes outside the edits keep their type, position and own data and that text stays text, and throws if the edits change how the code around them is parsed.
