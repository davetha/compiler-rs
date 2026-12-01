//! JSON escaping for `JSXIdentifier` names before ESTree serialization.
//!
//! oxc serializes `JSXIdentifier::name` verbatim between quotes (`#[estree(json_safe)]`),
//! which only holds for JSX identifiers. Astro tag and attribute names follow HTML rules
//! and may contain `"`, `\` or control characters (`<a title="x"y">` has an attribute
//! named `y"`), so those names are replaced with their JSON-escaped form. `JSON.parse`
//! then yields the original name. Component tag names (`<Foo\x>`) are `IdentifierReference`s
//! serialized through the same field, so those are rewritten too.

use oxc_allocator::Allocator;
use oxc_ast::ast::{AstroRoot, IdentifierReference, JSXIdentifier};
use oxc_ast_visit::VisitMut;
use oxc_estree::{CompactTSSerializer, ESTree};
use oxc_span::{Atom, Ident};

/// Rewrites every `JSXIdentifier` and `IdentifierReference` name in `root` that JSON cannot hold verbatim.
///
/// The rewritten AST is only fit for ESTree serialization.
pub fn escape<'a>(root: &mut AstroRoot<'a>, allocator: &'a Allocator) {
    EscapeJsxNames { allocator }.visit_astro_root(root);
}

struct EscapeJsxNames<'a> {
    allocator: &'a Allocator,
}

impl<'a> VisitMut<'a> for EscapeJsxNames<'a> {
    fn visit_jsx_identifier(&mut self, it: &mut JSXIdentifier<'a>) {
        if let Some(escaped) = json_escaped(it.name.as_str()) {
            it.name = Atom::from(self.allocator.alloc_str(&escaped));
        }
    }

    // JS-lexed names never need escaping; only JSX tag names like `<Foo\x>` reach here.
    fn visit_identifier_reference(&mut self, it: &mut IdentifierReference<'a>) {
        if let Some(escaped) = json_escaped(it.name.as_str()) {
            it.name = Ident::from(self.allocator.alloc_str(&escaped));
        }
    }
}

/// `s` as JSON string contents without the surrounding quotes, or `None` if it needs no escaping.
fn json_escaped(s: &str) -> Option<String> {
    if !s.bytes().any(|b| b < 0x20 || b == b'"' || b == b'\\') {
        return None;
    }
    let mut serializer = CompactTSSerializer::new(false);
    s.serialize(&mut serializer);
    let quoted = serializer.into_string();
    Some(quoted[1..quoted.len() - 1].to_string())
}
