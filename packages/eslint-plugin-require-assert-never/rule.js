'use strict'

const defaults = {
	helperNames: ['assertNever'],
	unionsOnly: true,
}

const functionTypes = new Set(['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression'])

/** Whether any of the nodes calls one of the helpers, not counting calls inside nested functions. */
const callsHelper = (nodes, helperNames) => {
	const pending = [...nodes]

	while (pending.length > 0) {
		const node = pending.pop()

		if (!node || typeof node.type !== 'string' || functionTypes.has(node.type)) {
			continue
		}

		if (node.type === 'CallExpression' && node.callee.type === 'Identifier' && helperNames.includes(node.callee.name)) {
			return true
		}

		for (const key of Object.keys(node)) {
			if (key === 'parent') {
				continue
			}

			const value = node[key]

			if (Array.isArray(value)) {
				pending.push(...value)
			} else if (value && typeof value.type === 'string') {
				pending.push(value)
			}
		}
	}

	return false
}

/** TypeScript, when the project has it. The rule only needs it for type flags. */
const loadTypeScript = () => {
	try {
		return require('typescript')
	} catch {
		return null
	}
}

module.exports = {
	meta: {
		type: 'problem',
		docs: {
			description: 'Require a switch on a union to end with a default case that calls assertNever',
			url: 'https://github.com/curiosity26/eslint-guardrails/tree/main/packages/eslint-plugin-require-assert-never#readme',
		},
		schema: [
			{
				type: 'object',
				properties: {
					helperNames: { type: 'array', items: { type: 'string' }, minItems: 1, uniqueItems: true },
					unionsOnly: { type: 'boolean' },
				},
				additionalProperties: false,
			},
		],
		messages: {
			missingDefault:
				'End this switch with `default: return {{helper}}(...)`, so an unhandled member is a compile error and a runtime error.',
			defaultWithoutHelper:
				'This default case quietly handles members the switch does not name. Call `{{helper}}(...)` in it instead.',
		},
	},

	create(context) {
		const options = { ...defaults, ...(context.options[0] || {}) }
		const helper = options.helperNames[0]
		const sourceCode = context.sourceCode || context.getSourceCode()
		const services = sourceCode.parserServices || context.parserServices
		const hasTypes = Boolean(services && services.program && services.esTreeNodeToTSNodeMap)
		const ts = hasTypes ? loadTypeScript() : null

		// With `unionsOnly`, the rule needs type information to tell which switches are on unions.
		// Without it (a JavaScript file, or lint that isn't type-aware) the rule stays quiet rather than guess.
		if (options.unionsOnly && (!hasTypes || !ts)) {
			return {}
		}

		const literalLike = ts
			? ts.TypeFlags.BooleanLiteral | ts.TypeFlags.EnumLiteral | ts.TypeFlags.Null | ts.TypeFlags.Undefined
			: 0

		const isUnionOfLiterals = (node) => {
			const checker = services.program.getTypeChecker()
			const type = checker.getTypeAtLocation(services.esTreeNodeToTSNodeMap.get(node))

			return type.isUnion() && type.types.every((member) => member.isLiteral() || (member.flags & literalLike) !== 0)
		}

		return {
			SwitchStatement(node) {
				if (options.unionsOnly && !isUnionOfLiterals(node.discriminant)) {
					return
				}

				const defaultCase = node.cases.find((switchCase) => switchCase.test === null)

				if (!defaultCase) {
					context.report({ node, messageId: 'missingDefault', data: { helper } })
				} else if (!callsHelper(defaultCase.consequent, options.helperNames)) {
					context.report({ node: defaultCase, messageId: 'defaultWithoutHelper', data: { helper } })
				}
			},
		}
	},
}
