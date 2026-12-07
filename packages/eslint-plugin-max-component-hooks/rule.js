'use strict'

const defaults = {
	maxState: 2,
	maxEffects: 1,
	stateHooks: ['useState', 'useReducer'],
	effectHooks: ['useEffect', 'useLayoutEffect'],
}

const wrappers = new Set(['memo', 'forwardRef', 'observer'])

/** The last name in a callee: `useState` for both `useState()` and `React.useState()`. */
const calleeName = (callee) => {
	if (callee.type === 'Identifier') {
		return callee.name
	}

	if (callee.type === 'MemberExpression' && !callee.computed && callee.property.type === 'Identifier') {
		return callee.property.name
	}

	return null
}

/** The name a function is known by, looking through wrappers like `memo(...)`. */
const functionName = (node) => {
	if (node.id && node.id.name) {
		return node.id.name
	}

	let parent = node.parent

	while (parent && parent.type === 'CallExpression' && wrappers.has(calleeName(parent.callee))) {
		parent = parent.parent
	}

	if (parent && parent.type === 'VariableDeclarator' && parent.id.type === 'Identifier') {
		return parent.id.name
	}

	return null
}

module.exports = {
	meta: {
		type: 'suggestion',
		docs: {
			description: 'Limit how many state hooks and effects one component holds before the logic moves into a custom hook',
			url: 'https://github.com/curiosity26/eslint-guardrails/tree/main/packages/eslint-plugin-max-component-hooks#readme',
		},
		schema: [
			{
				type: 'object',
				properties: {
					maxState: { type: 'integer', minimum: 0 },
					maxEffects: { type: 'integer', minimum: 0 },
					stateHooks: { type: 'array', items: { type: 'string' }, uniqueItems: true },
					effectHooks: { type: 'array', items: { type: 'string' }, uniqueItems: true },
				},
				additionalProperties: false,
			},
		],
		messages: {
			tooManyState:
				'{{component}} calls {{count}} state hooks; the limit is {{max}}. Move the stateful logic into a custom hook.',
			tooManyEffects:
				'{{component}} has {{count}} effects; the limit is {{max}}. Move the effects into a custom hook.',
		},
	},

	create(context) {
		const options = { ...defaults, ...(context.options[0] || {}) }
		const functions = []

		const enter = (node) => {
			const name = functionName(node)

			functions.push({ name, isComponent: name !== null && /^[A-Z]/.test(name), state: 0, effects: 0 })
		}

		const exit = () => {
			functions.pop()
		}

		return {
			FunctionDeclaration: enter,
			FunctionExpression: enter,
			ArrowFunctionExpression: enter,
			'FunctionDeclaration:exit': exit,
			'FunctionExpression:exit': exit,
			'ArrowFunctionExpression:exit': exit,

			CallExpression(node) {
				const current = functions[functions.length - 1]

				if (!current || !current.isComponent) {
					return
				}

				const name = calleeName(node.callee)

				if (options.stateHooks.includes(name)) {
					current.state += 1

					if (current.state > options.maxState) {
						context.report({
							node,
							messageId: 'tooManyState',
							data: { component: current.name, count: current.state, max: options.maxState },
						})
					}
				} else if (options.effectHooks.includes(name)) {
					current.effects += 1

					if (current.effects > options.maxEffects) {
						context.report({
							node,
							messageId: 'tooManyEffects',
							data: { component: current.name, count: current.effects, max: options.maxEffects },
						})
					}
				}
			},
		}
	},
}
