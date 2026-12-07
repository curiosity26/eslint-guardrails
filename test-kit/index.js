'use strict'

// Shared helpers for the rule tests. Not published.
//
// The tests use ESLint's own RuleTester with flat-config options on every
// supported ESLint version: ESLint 8 ships it as FlatRuleTester.

const { after, describe, it } = require('node:test')

const eslintMajor = Number(require('eslint/package.json').version.split('.')[0])
const RuleTester =
	eslintMajor >= 9 ? require('eslint').RuleTester : require('eslint/use-at-your-own-risk').FlatRuleTester

RuleTester.describe = describe
RuleTester.it = it
RuleTester.itOnly = it.only
RuleTester.afterAll = after

const baseLanguageOptions = {
	ecmaVersion: 2022,
	sourceType: 'module',
	parserOptions: { ecmaFeatures: { jsx: true } },
}

/**
 * Loads @typescript-eslint/parser, or returns null when it isn't installed.
 * CI sets REQUIRE_TS_PARSER=1 so a missing parser fails instead of skipping tests.
 */
const loadTypeScriptParser = () => {
	try {
		return require('@typescript-eslint/parser')
	} catch (error) {
		if (process.env.REQUIRE_TS_PARSER === '1') {
			throw error
		}

		return null
	}
}

/** A tester for plain JavaScript and JSX. */
const createJsTester = () => new RuleTester({ languageOptions: baseLanguageOptions })

/** A tester for TypeScript and TSX syntax, or null when the parser isn't installed. */
const createTsTester = () => {
	const parser = loadTypeScriptParser()

	return parser ? new RuleTester({ languageOptions: { ...baseLanguageOptions, parser } }) : null
}

/**
 * A tester with type information, or null when the parser isn't installed.
 * `fixturesDir` holds a tsconfig.json that includes the file names the tests use.
 */
const createTypedTester = (fixturesDir) => {
	const parser = loadTypeScriptParser()

	if (!parser) {
		return null
	}

	return new RuleTester({
		languageOptions: {
			...baseLanguageOptions,
			parser,
			parserOptions: {
				...baseLanguageOptions.parserOptions,
				project: './tsconfig.json',
				tsconfigRootDir: fixturesDir,
			},
		},
	})
}

/** Registers a skipped test that says why, so a missing parser is visible in the output. */
const skipWithoutParser = (name) => {
	it(`${name} (skipped: @typescript-eslint/parser is not installed)`, { skip: true }, () => {})
}

module.exports = { createJsTester, createTsTester, createTypedTester, eslintMajor, skipWithoutParser }
