'use strict'

const defaults = {
	mutableConstructors: ['Map', 'Set', 'WeakMap', 'WeakSet', 'Array'],
}

/** Looks through TypeScript wrappers like `new Map() as Cache` and `value satisfies T`. */
const unwrap = (node) => {
	let current = node

	while (current && /^TS(As|Satisfies|NonNull)Expression$|^TSTypeAssertion$/.test(current.type)) {
		current = current.expression
	}

	return current
}

module.exports = {
	meta: {
		type: 'problem',
		docs: {
			description: 'Disallow mutable state at the top level of a module',
			url: 'https://github.com/curiosity26/eslint-guardrails/tree/main/packages/eslint-plugin-no-module-state#readme',
		},
		schema: [
			{
				type: 'object',
				properties: {
					mutableConstructors: { type: 'array', items: { type: 'string' }, uniqueItems: true },
				},
				additionalProperties: false,
			},
		],
		messages: {
			mutableBinding:
				"Module-level `{{kind}} {{name}}` is mutable state that outlives the component tree. Keep it in a component, a provider, or a store.",
			mutableValue:
				'Module-level `{{name}}` holds a {{constructor}} that outlives the component tree. Keep it in a component, a provider, or a store.',
		},
	},

	create(context) {
		const options = { ...defaults, ...(context.options[0] || {}) }

		return {
			Program(program) {
				for (const statement of program.body) {
					const declaration = statement.type === 'ExportNamedDeclaration' ? statement.declaration : statement

					if (!declaration || declaration.type !== 'VariableDeclaration' || declaration.declare) {
						continue
					}

					for (const declarator of declaration.declarations) {
						const name = declarator.id.type === 'Identifier' ? declarator.id.name : 'the destructured value'

						if (declaration.kind === 'let' || declaration.kind === 'var') {
							context.report({
								node: declarator,
								messageId: 'mutableBinding',
								data: { kind: declaration.kind, name },
							})
							continue
						}

						const init = unwrap(declarator.init)

						if (
							init &&
							init.type === 'NewExpression' &&
							init.callee.type === 'Identifier' &&
							options.mutableConstructors.includes(init.callee.name)
						) {
							context.report({
								node: declarator,
								messageId: 'mutableValue',
								data: { name, constructor: init.callee.name },
							})
						}
					}
				}
			},
		}
	},
}
