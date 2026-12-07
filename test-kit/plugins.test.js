'use strict'

// Checks every package the same way: its shape as a plugin, its package.json,
// and that a real ESLint run accepts its recommended config.

const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { describe, it } = require('node:test')

const { eslintMajor } = require('.')

const root = path.join(__dirname, '..')
const packagesDir = path.join(root, 'packages')
const packages = fs.readdirSync(packagesDir).filter((name) => name.startsWith('eslint-plugin-'))

const FlatESLint = eslintMajor >= 9 ? require('eslint').ESLint : require('eslint/use-at-your-own-risk').FlatESLint

describe('every plugin package', () => {
	it('exists', () => {
		assert.ok(packages.length > 0)
	})

	for (const folder of packages) {
		const dir = path.join(packagesDir, folder)
		const ruleName = folder.replace('eslint-plugin-', '')
		const namespace = `@curiosity26/${ruleName}`
		const ruleId = `${namespace}/${ruleName}`
		const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'))
		const plugin = require(dir)

		describe(folder, () => {
			it('is named after its folder and holds exactly one rule, named after the package', () => {
				assert.equal(manifest.name, `@curiosity26/${folder}`)
				assert.deepEqual(Object.keys(plugin.rules), [ruleName])
				assert.equal(plugin.meta.name, manifest.name)
				assert.equal(plugin.meta.version, manifest.version)
			})

			it('publishes the files it needs and declares ESLint 8, 9 and 10 as peers', () => {
				for (const file of manifest.files) {
					assert.ok(fs.existsSync(path.join(dir, file)), `${file} is listed in "files" but missing`)
				}

				assert.ok(fs.existsSync(path.join(dir, 'README.md')), 'README.md is missing')
				assert.equal(manifest.main, 'index.js')
				assert.equal(manifest.peerDependencies.eslint, '^8.57.0 || ^9.0.0 || ^10.0.0')
				assert.equal(manifest.publishConfig.access, 'public')
			})

			it('has rule metadata: a description, a docs link, messages and an options schema', () => {
				const { meta } = plugin.rules[ruleName]

				assert.ok(meta.docs.description.length > 0)
				assert.ok(meta.docs.url.includes(folder))
				assert.ok(Object.keys(meta.messages).length > 0)
				assert.ok(Array.isArray(meta.schema))
				assert.equal(meta.schema[0].additionalProperties, false)
			})

			it('documents every option in its README', () => {
				const readme = fs.readFileSync(path.join(dir, 'README.md'), 'utf8')

				for (const option of Object.keys(plugin.rules[ruleName].meta.schema[0].properties)) {
					assert.ok(readme.includes(`| \`${option}\` |`), `README.md doesn't document the "${option}" option`)
				}
			})

			it('has recommended configs that turn the rule on as a warning', () => {
				assert.deepEqual(plugin.configs.recommended.rules, { [ruleId]: 'warn' })
				assert.equal(plugin.configs.recommended.plugins[namespace], plugin)
				assert.deepEqual(plugin.configs['recommended-legacy'], { plugins: [namespace], rules: { [ruleId]: 'warn' } })
			})

			it('loads in a real ESLint run with its recommended flat config', async () => {
				const eslint = new FlatESLint({
					cwd: root,
					overrideConfigFile: true,
					overrideConfig: [plugin.configs.recommended],
				})
				const [result] = await eslint.lintText('export const answer = 42\n', { filePath: path.join(root, 'answer.js') })

				assert.equal(result.fatalErrorCount, 0)
				assert.ok(result.messages.every((message) => message.ruleId === null || message.ruleId === ruleId))
			})
		})
	}
})
