import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parse } from '@astrojs/compiler-rs';

function attributeNames(input: string): string[] {
	const { ast } = parse(input);
	const element = ast.body.find((n: any) => n.type === 'JSXElement');
	return element.openingElement.attributes.map((a: any) =>
		a.name.type === 'JSXNamespacedName'
			? `${a.name.namespace.name}:${a.name.name.name}`
			: a.name.name,
	);
}

describe('parse: attribute names that need JSON escaping', () => {
	it('keeps a quote that ends a value early as part of the next attribute name', () => {
		const result = parse('<A title="yo "quoted">x</A>');
		assert.equal(result.diagnostics.length, 0);
		assert.deepEqual(attributeNames('<A title="yo "quoted">x</A>'), ['title', 'quoted"']);
	});

	it('handles quotes, backslashes and control characters', () => {
		assert.deepEqual(attributeNames('<div c"d=\'2\' x\u0001y="1" e\nf>t</div>'), [
			'c"d',
			'x\u0001y',
			'e',
			'f',
		]);
		assert.deepEqual(attributeNames('<div a\\b="1">t</div>'), ['a\\b']);
	});

	it('handles namespaced attribute names', () => {
		assert.deepEqual(attributeNames('<div q:w"e="1" />'), ['q:w"e']);
	});

	// Shorthand attributes are named after their expression's source text, as in the Go compiler.
	it('names shorthand attributes after their source text', () => {
		assert.deepEqual(attributeNames('<div {{ a: "x" }} />'), ['{ a: "x" }']);
		assert.deepEqual(attributeNames('<div {"a"} />'), ['"a"']);
		assert.deepEqual(attributeNames('<div {a\n+ b} />'), ['a\n+ b']);
		assert.deepEqual(attributeNames('<div {\\u{61}} />'), ['\\u{61}']);
	});

	it('handles non-ASCII attribute names', () => {
		assert.deepEqual(attributeNames('<div data-😀="😀" é="1">x</div>'), ['data-😀', 'é']);
	});
});

function tagName(input: string): string {
	const { ast } = parse(input);
	const name = ast.body.find((n: any) => n.type === 'JSXElement').openingElement.name;
	return name.type === 'JSXMemberExpression'
		? `${name.object.name}.${name.property.name}`
		: name.name;
}

describe('parse: component tag names that need JSON escaping', () => {
	it('keeps backslashes in component and member tag names', () => {
		assert.equal(tagName('<Foo\\x>x</Foo\\x>'), 'Foo\\x');
		assert.equal(tagName('<Foo\\b />'), 'Foo\\b');
		assert.equal(tagName('<Foo\\"a />'), 'Foo\\"a');
		assert.equal(tagName('<A\\n.b />'), 'A\\n.b');
	});

	it('keeps backslashes in tag names inside expressions', () => {
		const { ast } = parse('<div>{<B\\x />}</div>');
		const div = ast.body.find((n: any) => n.type === 'JSXElement');
		const inner = div.children.find((c: any) => c.type === 'JSXExpressionContainer').expression;
		assert.equal(inner.openingElement.name.name, 'B\\x');
	});
});
