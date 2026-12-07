'use strict'

const { name, version } = require('./package.json')
const rule = require('./rule')

const ruleName = 'unknown-only-in-guards'
const namespace = '@curiosity26/unknown-only-in-guards'
const ruleId = `${namespace}/${ruleName}`

const plugin = {
	meta: { name, version },
	rules: { [ruleName]: rule },
	configs: {},
}

// Flat config (ESLint 9 and later, and ESLint 8 with flat config turned on).
plugin.configs.recommended = {
	plugins: { [namespace]: plugin },
	rules: { [ruleId]: 'warn' },
}

// .eslintrc config (ESLint 8).
plugin.configs['recommended-legacy'] = {
	plugins: [namespace],
	rules: { [ruleId]: 'warn' },
}

module.exports = plugin
