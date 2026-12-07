'use strict'

const defaults = {
	guardPattern: '^(is|assert)[A-Z]',
	allowedParameterNames: ['error', 'err', 'e', 'cause', 'reason'],
	allowVariables: true,
	allowNested: true,
}

const functionTypes = new Set([
	'FunctionDeclaration',
	'FunctionExpression',
	'ArrowFunctionExpression',
	'TSDeclareFunction',
	'TSEmptyBodyFunctionExpression',
	'TSFunctionType',
	'TSMethodSignature',
])

const assertionTypes = new Set(['TSAsExpression', 'TSTypeAssertion', 'TSSatisfiesExpression'])

/** The name a function is known by: its own, or the variable or property it's assigned to. */
const functionName = (node) => {
	if (node.id && node.id.name) {
		return node.id.name
	}

	const parent = node.parent

	if (parent && parent.type === 'VariableDeclarator' && parent.id.type === 'Identifier') {
		return parent.id.name
	}

	if (parent && (parent.type === 'Property' || parent.type === 'MethodDefinition') && parent.key.type === 'Identifier') {
		return parent.key.name
	}

	return null
}

module.exports = {
	meta: {
		type: 'problem',
		docs: {
			description: "Allow `unknown` only as a type guard's parameter, a caught error, or a raw value on its way into a guard",
			url: 'https://github.com/curiosity26/eslint-guardrails/tree/main/packages/eslint-plugin-unknown-only-in-guards#readme',
		},
		schema: [
			{
				type: 'object',
				properties: {
					guardPattern: { type: 'string' },
					allowedParameterNames: { type: 'array', items: { type: 'string' }, uniqueItems: true },
					allowVariables: { type: 'boolean' },
					allowNested: { type: 'boolean' },
				},
				additionalProperties: false,
			},
		],
		messages: {
			parameter:
				"`{{name}}: unknown` is only for a type guard's parameter or a caught error. Give `{{name}}` its real type, or check it with a guard before it gets here.",
			returnType: "Don't return `unknown`. Check the value with a type guard and return its real type.",
			assertion: "Don't assert through `unknown`. Narrow the value with a type guard instead.",
			variable: "Don't hold a value as `unknown`. Pass it straight into a type guard.",
			other: "`unknown` is only for a type guard's parameter or a caught error. Use the value's real type here.",
		},
	},

	create(context) {
		const options = { ...defaults, ...(context.options[0] || {}) }
		const guardPattern = new RegExp(options.guardPattern)

		const isGuard = (fn) => {
			const returnType = fn.returnType && fn.returnType.typeAnnotation

			if (returnType && returnType.type === 'TSTypePredicate') {
				return true
			}

			const name = functionName(fn)

			return name !== null && guardPattern.test(name)
		}

		return {
			TSUnknownKeyword(node) {
				const annotation = node.parent

				if (assertionTypes.has(annotation.type)) {
					context.report({ node, messageId: 'assertion' })
					return
				}

				// `Record<string, unknown>`, `unknown[]`, `T extends unknown`: unknown inside another type.
				if (annotation.type !== 'TSTypeAnnotation') {
					if (!options.allowNested) {
						context.report({ node, messageId: 'other' })
					}

					return
				}

				const owner = annotation.parent

				if (functionTypes.has(owner.type) && owner.returnType === annotation) {
					context.report({ node, messageId: 'returnType' })
					return
				}

				// A parameter with a default value sits inside an AssignmentPattern.
				let binding = owner
				let holder = owner.parent

				if (holder && holder.type === 'AssignmentPattern') {
					binding = holder
					holder = holder.parent
				}

				if (holder && holder.type === 'CatchClause') {
					return
				}

				if (holder && holder.type === 'VariableDeclarator') {
					if (!options.allowVariables) {
						context.report({ node, messageId: 'variable' })
					}

					return
				}

				if (holder && functionTypes.has(holder.type) && holder.params && holder.params.includes(binding)) {
					const name = owner.type === 'Identifier' ? owner.name : 'this parameter'

					if (isGuard(holder) || options.allowedParameterNames.includes(name)) {
						return
					}

					context.report({ node, messageId: 'parameter', data: { name } })
					return
				}

				context.report({ node, messageId: 'other' })
			},
		}
	},
}
