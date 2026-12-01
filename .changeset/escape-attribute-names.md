---
"@astrojs/compiler-binding": patch
"@astrojs/compiler-rs": patch
---

Fixes `parse()` throwing a `SyntaxError` when a tag or attribute name contains a quote, backslash or control character, such as the attribute `quoted"` in `<a title="yo "quoted">`.
