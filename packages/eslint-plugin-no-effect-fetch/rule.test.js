'use strict'

const { createJsTester } = require('../../test-kit')
const rule = require('./rule')

createJsTester().run('no-effect-fetch', rule, {
	valid: [
		{
			name: 'an effect that does not fetch',
			code: `
				const Title = ({ text }) => {
					useEffect(() => { document.title = text }, [text])
					return null
				}
			`,
		},
		{
			name: 'fetching outside an effect',
			code: `
				const Save = () => {
					const onClick = () => fetch('/api/save', { method: 'POST' })
					return <button onClick={onClick}>Save</button>
				}
			`,
		},
		{
			name: 'a custom hook that owns its fetching',
			code: `
				const useItems = (id) => {
					useEffect(() => { fetchItems(id) }, [id])
				}
			`,
		},
		{
			name: 'a name that only looks similar',
			code: `
				const Box = () => {
					useEffect(() => { prefetchStyles(); refetch.length })
					return null
				}
			`,
		},
	],
	invalid: [
		{
			name: 'fetch in a component effect',
			code: `
				const List = ({ id }) => {
					useEffect(() => {
						fetch('/api/items/' + id).then(setItems)
					}, [id])
					return null
				}
			`,
			errors: [{ messageId: 'fetchInEffect', data: { name: 'fetch', owner: 'List' } }],
		},
		{
			name: 'a project fetch function inside an async helper in the effect',
			code: `
				function List({ id }) {
					useEffect(() => {
						const run = async () => { setItems(await fetchListItems(id)) }
						run()
					}, [id])
					return null
				}
			`,
			errors: [{ messageId: 'fetchInEffect', data: { name: 'fetchListItems', owner: 'List' } }],
		},
		{
			name: 'axios and a method named fetch',
			code: `
				const List = memo(() => {
					React.useEffect(() => {
						axios.get('/api')
						client.fetch('/api')
					})
					return null
				})
			`,
			errors: [
				{ messageId: 'fetchInEffect', data: { name: 'axios.get', owner: 'List' } },
				{ messageId: 'fetchInEffect', data: { name: 'client.fetch', owner: 'List' } },
			],
		},
		{
			name: 'custom hooks checked too when allowInHooks is off',
			code: `
				const useItems = (id) => {
					useEffect(() => { loadItems(id) }, [id])
				}
			`,
			options: [{ allowInHooks: false }],
			errors: [{ messageId: 'fetchInEffect', data: { name: 'loadItems', owner: 'useItems' } }],
		},
		{
			name: 'project-specific fetch names',
			code: `
				const List = () => {
					useEffect(() => { api.getItems() })
					return null
				}
			`,
			options: [{ fetchFunctions: ['^api\\.'] }],
			errors: [{ messageId: 'fetchInEffect', data: { name: 'api.getItems', owner: 'List' } }],
		},
	],
})
