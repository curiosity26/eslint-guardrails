'use strict'

const defaults = {
	suffix: 'Props',
	requireExport: true,
	componentTypes: ['FC', 'FunctionComponent'],
}

const isFunction = (node) =>
	node &&
	(node.type === 'FunctionDeclaration' ||
		node.type === 'FunctionExpression' ||
		node.type === 'ArrowFunctionExpression')

/** The last name of a type reference: `FC` for both `FC` and `React.FC`. */
const referenceName = (type) => {
	if (!type || type.type !== 'TSTypeReference') {
		return null
	}

	return type.typeName.type === 'Identifier' ? type.typeName.name : type.typeName.right.name
}

/** The type arguments of a reference. Older typescript-eslint versions call them typeParameters. */
const typeArguments = (type) => {
	const container = type.typeArguments || type.typeParameters

	return container ? container.params : []
}

module.exports = {
	meta: {
		type: 'suggestion',
		docs: {
			description: "Require a component's props type to be named after the component and exported from its file",
			url: 'https://github.com/curiosity26/eslint-guardrails/tree/main/packages/eslint-plugin-props-type-naming#readme',
		},
		schema: [
			{
				type: 'object',
				properties: {
					suffix: { type: 'string', minLength: 1 },
					requireExport: { type: 'boolean' },
					componentTypes: { type: 'array', items: { type: 'string' }, uniqueItems: true },
				},
				additionalProperties: false,
			},
		],
		messages: {
			wrongName: "The props type for `{{component}}` should be named `{{expected}}`, not `{{actual}}`.",
			inlineProps: 'Give the props of `{{component}}` a named type, `{{expected}}`, and export it from this file.',
			notExported: 'Export `{{expected}}` from this file, next to `{{component}}`.',
		},
	},

	create(context) {
		const options = { ...defaults, ...(context.options[0] || {}) }
		const filename = context.filename || context.getFilename()
		const isJsxFile = /\.[jt]sx$/.test(filename)
		const exportedTypes = new Set()
		const components = []

		/** The annotated type of a function's first parameter, when it has one. */
		const firstParameterType = (fn) => {
			const parameter = fn.params[0]

			return parameter && parameter.typeAnnotation ? parameter.typeAnnotation.typeAnnotation : null
		}

		return {
			ExportNamedDeclaration(node) {
				if (node.source) {
					return
				}

				const declaration = node.declaration

				if (declaration && (declaration.type === 'TSTypeAliasDeclaration' || declaration.type === 'TSInterfaceDeclaration')) {
					exportedTypes.add(declaration.id.name)
				}

				for (const specifier of node.specifiers) {
					exportedTypes.add(specifier.local.name)
				}
			},

			VariableDeclarator(node) {
				if (node.id.type !== 'Identifier' || !/^[A-Z]/.test(node.id.name)) {
					return
				}

				const annotation = node.id.typeAnnotation && node.id.typeAnnotation.typeAnnotation

				if (options.componentTypes.includes(referenceName(annotation))) {
					const props = typeArguments(annotation)[0]

					if (props) {
						components.push({ name: node.id.name, props, node: node.id })
					}

					return
				}

				// Without an FC annotation, an uppercase function only counts as a component in a JSX file.
				if (isJsxFile && isFunction(node.init)) {
					const props = firstParameterType(node.init)

					if (props) {
						components.push({ name: node.id.name, props, node: node.id })
					}
				}
			},

			FunctionDeclaration(node) {
				if (!isJsxFile || !node.id || !/^[A-Z]/.test(node.id.name)) {
					return
				}

				const props = firstParameterType(node)

				if (props) {
					components.push({ name: node.id.name, props, node: node.id })
				}
			},

			'Program:exit'() {
				for (const component of components) {
					const expected = `${component.name}${options.suffix}`
					const data = { component: component.name, expected }

					if (component.props.type === 'TSTypeLiteral') {
						context.report({ node: component.props, messageId: 'inlineProps', data })
						continue
					}

					const actual = referenceName(component.props)

					if (actual === null) {
						continue
					}

					if (actual !== expected) {
						context.report({ node: component.props, messageId: 'wrongName', data: { ...data, actual } })
					} else if (options.requireExport && !exportedTypes.has(actual)) {
						context.report({ node: component.props, messageId: 'notExported', data })
					}
				}
			},
		}
	},
}
