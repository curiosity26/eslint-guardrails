'use strict'

const defaults = {
	requireResultType: true,
	allowSimpleReturn: true,
	bannedNames: ['useData', 'useHelper', 'useHelpers', 'useUtil', 'useUtils', 'useStuff', 'useLogic'],
}

const isFunction = (node) =>
	node &&
	(node.type === 'FunctionDeclaration' ||
		node.type === 'FunctionExpression' ||
		node.type === 'ArrowFunctionExpression')

const simpleTypes = new Set([
	'TSStringKeyword',
	'TSNumberKeyword',
	'TSBooleanKeyword',
	'TSBigIntKeyword',
	'TSVoidKeyword',
	'TSNullKeyword',
	'TSUndefinedKeyword',
	'TSLiteralType',
	'TSTupleType',
])

/** Whether a return type needs no name of its own: a primitive, a tuple, or an array or union of those. */
const isSimple = (type) => {
	if (simpleTypes.has(type.type)) {
		return true
	}

	if (type.type === 'TSArrayType') {
		return isSimple(type.elementType)
	}

	if (type.type === 'TSTypeOperator' && type.typeAnnotation) {
		return isSimple(type.typeAnnotation)
	}

	if (type.type === 'TSUnionType') {
		return type.types.every(isSimple)
	}

	return false
}

const referenceName = (type) => {
	if (type.type !== 'TSTypeReference') {
		return null
	}

	return type.typeName.type === 'Identifier' ? type.typeName.name : type.typeName.right.name
}

module.exports = {
	meta: {
		type: 'suggestion',
		docs: {
			description: 'Require exported hooks to be named for their domain and to return a named result type',
			url: 'https://github.com/curiosity26/eslint-guardrails/tree/main/packages/eslint-plugin-hook-naming#readme',
		},
		schema: [
			{
				type: 'object',
				properties: {
					requireResultType: { type: 'boolean' },
					allowSimpleReturn: { type: 'boolean' },
					bannedNames: { type: 'array', items: { type: 'string' }, uniqueItems: true },
				},
				additionalProperties: false,
			},
		],
		messages: {
			bannedName: '`{{name}}` says nothing about what the hook is for. Name it after its domain, like `useDataList`.',
			missingResultType: '`{{name}}` needs an explicit return type named `{{expected}}`.',
			wrongResultType: "`{{name}}` should return a type named `{{expected}}`, not `{{actual}}`.",
		},
	},

	create(context) {
		const options = { ...defaults, ...(context.options[0] || {}) }
		const filename = context.filename || context.getFilename()
		const isTypeScript = /\.[cm]?tsx?$/.test(filename)
		const sourceCode = context.sourceCode || context.getSourceCode()

		const check = (name, fn, nameNode) => {
			if (!/^use[A-Z0-9]/.test(name)) {
				return
			}

			if (options.bannedNames.includes(name)) {
				context.report({ node: nameNode, messageId: 'bannedName', data: { name } })
			}

			// Return types only exist in TypeScript files.
			if (!options.requireResultType || !isTypeScript) {
				return
			}

			const expected = `${name[0].toUpperCase()}${name.slice(1)}Result`
			const returnType = fn.returnType && fn.returnType.typeAnnotation

			if (!returnType) {
				context.report({ node: nameNode, messageId: 'missingResultType', data: { name, expected } })
				return
			}

			if (referenceName(returnType) === expected) {
				return
			}

			if (options.allowSimpleReturn && isSimple(returnType)) {
				return
			}

			context.report({
				node: returnType,
				messageId: 'wrongResultType',
				data: { name, expected, actual: sourceCode.getText(returnType) },
			})
		}

		return {
			ExportNamedDeclaration(node) {
				const declaration = node.declaration

				if (!declaration) {
					return
				}

				if (declaration.type === 'FunctionDeclaration' && declaration.id) {
					check(declaration.id.name, declaration, declaration.id)
				} else if (declaration.type === 'VariableDeclaration') {
					for (const declarator of declaration.declarations) {
						if (declarator.id.type === 'Identifier' && isFunction(declarator.init)) {
							check(declarator.id.name, declarator.init, declarator.id)
						}
					}
				}
			},
		}
	},
}
