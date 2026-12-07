'use strict'

const defaults = {
	ownPatterns: ['^\\.{1,2}(/|$)', '^@/', '^~/'],
	allow: [],
	mockFunctions: ['vi.mock', 'vi.doMock', 'jest.mock', 'jest.doMock'],
}

/** The dotted name of a callee, like `vi.mock`, or null when it isn't a plain name. */
const fullName = (callee) => {
	if (callee.type === 'Identifier') {
		return callee.name
	}

	if (callee.type === 'MemberExpression' && !callee.computed && callee.property.type === 'Identifier') {
		const object = fullName(callee.object)

		return object === null ? null : `${object}.${callee.property.name}`
	}

	return null
}

/** The module path a mock call names: a string, a plain template, or `import('...')`. */
const modulePath = (argument) => {
	if (!argument) {
		return null
	}

	if (argument.type === 'ImportExpression') {
		return modulePath(argument.source)
	}

	if (argument.type === 'Literal' && typeof argument.value === 'string') {
		return argument.value
	}

	if (argument.type === 'TemplateLiteral' && argument.expressions.length === 0) {
		return argument.quasis[0].value.cooked
	}

	return null
}

module.exports = {
	meta: {
		type: 'problem',
		docs: {
			description: 'Disallow mocking modules the project owns',
			url: 'https://github.com/curiosity26/eslint-guardrails/tree/main/packages/eslint-plugin-no-mock-own-modules#readme',
		},
		schema: [
			{
				type: 'object',
				properties: {
					ownPatterns: { type: 'array', items: { type: 'string' }, uniqueItems: true },
					allow: { type: 'array', items: { type: 'string' }, uniqueItems: true },
					mockFunctions: { type: 'array', items: { type: 'string' }, uniqueItems: true },
				},
				additionalProperties: false,
			},
		],
		messages: {
			ownModule:
				"Don't mock '{{path}}': it's the project's own code. Replace only what's outside the project's control, such as the network, the clock, or a native module.",
		},
	},

	create(context) {
		const options = { ...defaults, ...(context.options[0] || {}) }
		const own = options.ownPatterns.map((pattern) => new RegExp(pattern))
		const allowed = options.allow.map((pattern) => new RegExp(pattern))

		return {
			CallExpression(node) {
				if (!options.mockFunctions.includes(fullName(node.callee))) {
					return
				}

				const path = modulePath(node.arguments[0])

				if (path === null || !own.some((pattern) => pattern.test(path))) {
					return
				}

				if (allowed.some((pattern) => pattern.test(path))) {
					return
				}

				context.report({ node: node.arguments[0], messageId: 'ownModule', data: { path } })
			},
		}
	},
}
