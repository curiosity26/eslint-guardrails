'use strict'

const path = require('node:path')

const defaults = {
	maxValueExports: 1,
	allowTypeCompanions: true,
	ignorePatterns: ['^index\\.', '^types\\.', '\\.test\\.', '\\.spec\\.', '\\.stories\\.', '\\.config\\.', '\\.d\\.[cm]?ts$'],
}

const typeDeclarations = new Set(['TSTypeAliasDeclaration', 'TSInterfaceDeclaration'])
const namedValueDeclarations = new Set([
	'FunctionDeclaration',
	'TSDeclareFunction',
	'ClassDeclaration',
	'TSEnumDeclaration',
	'TSModuleDeclaration',
])

module.exports = {
	meta: {
		type: 'suggestion',
		docs: {
			description: 'Require a file to be named after the one thing it exports',
			url: 'https://github.com/curiosity26/eslint-guardrails/tree/main/packages/eslint-plugin-filename-matches-export#readme',
		},
		schema: [
			{
				type: 'object',
				properties: {
					maxValueExports: { type: 'integer', minimum: 1 },
					allowTypeCompanions: { type: 'boolean' },
					ignorePatterns: { type: 'array', items: { type: 'string' }, uniqueItems: true },
				},
				additionalProperties: false,
			},
		],
		messages: {
			mismatch: "This file exports `{{name}}`, so it should be named `{{name}}{{extension}}`, not `{{file}}`.",
			tooManyExports:
				'This file has {{count}} exports ({{names}}); the limit is {{max}}. Give each one its own file, named after it.',
		},
	},

	create(context) {
		const options = { ...defaults, ...(context.options[0] || {}) }
		const filename = context.filename || context.getFilename()
		const file = path.basename(filename)

		// Text that isn't a real file ("<input>", "<text>") has no name to check.
		if (file.startsWith('<') || options.ignorePatterns.some((pattern) => new RegExp(pattern).test(file))) {
			return {}
		}

		const firstDot = file.indexOf('.')
		const expected = firstDot === -1 ? file : file.slice(0, firstDot)
		const extension = firstDot === -1 ? '' : file.slice(firstDot)
		const values = new Map()
		const types = new Map()

		const add = (collection, name, node) => {
			// Overload signatures and a const that shares its type's name count once.
			if (!collection.has(name)) {
				collection.set(name, node)
			}
		}

		return {
			ExportNamedDeclaration(node) {
				// `export { x } from './x'` is a barrel re-export, which this rule leaves alone.
				if (node.source) {
					return
				}

				const declaration = node.declaration

				if (!declaration) {
					for (const specifier of node.specifiers) {
						const name = specifier.exported.name || specifier.exported.value
						const isType = node.exportKind === 'type' || specifier.exportKind === 'type'

						add(isType ? types : values, name, specifier)
					}

					return
				}

				if (declaration.type === 'VariableDeclaration') {
					for (const declarator of declaration.declarations) {
						if (declarator.id.type === 'Identifier') {
							add(values, declarator.id.name, declarator.id)
						}
					}
				} else if (typeDeclarations.has(declaration.type)) {
					add(types, declaration.id.name, declaration.id)
				} else if (namedValueDeclarations.has(declaration.type) && declaration.id && declaration.id.name) {
					add(values, declaration.id.name, declaration.id)
				}
			},

			ExportDefaultDeclaration(node) {
				const declaration = node.declaration
				const name =
					declaration.type === 'Identifier' ? declaration.name : declaration.id ? declaration.id.name : null

				add(values, name === null ? 'default' : name, node)
			},

			'Program:exit'(program) {
				const counted = new Map(values)

				if (!options.allowTypeCompanions) {
					for (const [name, node] of types) {
						add(counted, name, node)
					}
				}

				if (counted.size > options.maxValueExports) {
					context.report({
						node: program,
						messageId: 'tooManyExports',
						data: {
							count: counted.size,
							max: options.maxValueExports,
							names: [...counted.keys()].join(', '),
						},
					})
				}

				// The file is named after its one value export, or after its one type when it has no values.
				let subject = null

				if (values.size === 1) {
					subject = [...values.entries()][0]
				} else if (values.size === 0 && types.size === 1) {
					subject = [...types.entries()][0]
				}

				if (subject && subject[0] !== 'default' && subject[0] !== expected) {
					context.report({
						node: subject[1],
						messageId: 'mismatch',
						data: { name: subject[0], extension, file },
					})
				}
			},
		}
	},
}
