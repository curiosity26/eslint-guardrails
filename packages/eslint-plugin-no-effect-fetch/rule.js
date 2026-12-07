'use strict'

const defaults = {
	fetchFunctions: ['^fetch$', '^fetch[A-Z]', '^load[A-Z]', '^axios(\\.|$)'],
	effectHooks: ['useEffect', 'useLayoutEffect'],
	allowInHooks: true,
}

const wrappers = new Set(['memo', 'forwardRef', 'observer'])

const isFunction = (node) =>
	node.type === 'FunctionDeclaration' ||
	node.type === 'FunctionExpression' ||
	node.type === 'ArrowFunctionExpression'

/** The dotted name of a callee, like `axios.get`, or null when it isn't a plain name. */
const fullName = (callee) => {
	if (callee.type === 'Identifier') {
		return callee.name
	}

	if (callee.type === 'MemberExpression' && !callee.computed && callee.property.type === 'Identifier') {
		const object = fullName(callee.object)

		return object === null ? callee.property.name : `${object}.${callee.property.name}`
	}

	return null
}

const lastName = (name) => (name === null ? null : name.slice(name.lastIndexOf('.') + 1))

/** The name a function is known by, looking through wrappers like `memo(...)`. */
const functionName = (node) => {
	if (node.id && node.id.name) {
		return node.id.name
	}

	let parent = node.parent

	while (parent && parent.type === 'CallExpression' && wrappers.has(lastName(fullName(parent.callee)))) {
		parent = parent.parent
	}

	if (parent && parent.type === 'VariableDeclarator' && parent.id.type === 'Identifier') {
		return parent.id.name
	}

	return null
}

/** The name of the nearest named function around a node. */
const ownerName = (node) => {
	for (let parent = node.parent; parent; parent = parent.parent) {
		if (isFunction(parent)) {
			const name = functionName(parent)

			if (name !== null) {
				return name
			}
		}
	}

	return null
}

module.exports = {
	meta: {
		type: 'problem',
		docs: {
			description: "Disallow fetching data inside a component's effect",
			url: 'https://github.com/curiosity26/eslint-guardrails/tree/main/packages/eslint-plugin-no-effect-fetch#readme',
		},
		schema: [
			{
				type: 'object',
				properties: {
					fetchFunctions: { type: 'array', items: { type: 'string' }, uniqueItems: true },
					effectHooks: { type: 'array', items: { type: 'string' }, uniqueItems: true },
					allowInHooks: { type: 'boolean' },
				},
				additionalProperties: false,
			},
		],
		messages: {
			fetchInEffect:
				"Don't fetch with {{name}}() inside an effect in {{owner}}. Read the data with use() under Suspense, or call a hook that owns the fetching.",
		},
	},

	create(context) {
		const options = { ...defaults, ...(context.options[0] || {}) }
		const patterns = options.fetchFunctions.map((pattern) => new RegExp(pattern))
		const effectCallbacks = new Map()
		const activeOwners = []

		const enter = (node) => {
			if (effectCallbacks.has(node)) {
				activeOwners.push(effectCallbacks.get(node))
			}
		}

		const exit = (node) => {
			if (effectCallbacks.has(node)) {
				activeOwners.pop()
			}
		}

		return {
			FunctionDeclaration: enter,
			FunctionExpression: enter,
			ArrowFunctionExpression: enter,
			'FunctionDeclaration:exit': exit,
			'FunctionExpression:exit': exit,
			'ArrowFunctionExpression:exit': exit,

			CallExpression(node) {
				const name = fullName(node.callee)
				const last = lastName(name)

				if (options.effectHooks.includes(last)) {
					const owner = ownerName(node)
					const callback = node.arguments[0]

					if (owner === null || !callback || !isFunction(callback)) {
						return
					}

					const isComponent = /^[A-Z]/.test(owner)
					const isHook = /^use[A-Z0-9]/.test(owner)

					if (isComponent || (isHook && !options.allowInHooks)) {
						effectCallbacks.set(callback, owner)
					}

					return
				}

				if (activeOwners.length === 0 || name === null) {
					return
				}

				if (patterns.some((pattern) => pattern.test(name) || pattern.test(last))) {
					context.report({
						node,
						messageId: 'fetchInEffect',
						data: { name, owner: activeOwners[activeOwners.length - 1] },
					})
				}
			},
		}
	},
}
