'use strict'

const { createJsTester } = require('../../test-kit')
const rule = require('./rule')

createJsTester().run('max-component-hooks', rule, {
	valid: [
		{
			name: 'a component with two state hooks and one effect',
			code: `
				const Counter = () => {
					const [count, setCount] = useState(0)
					const [step, setStep] = useReducer(reducer, 1)
					useEffect(() => {}, [])
					return <button>{count}</button>
				}
			`,
		},
		{
			name: 'a custom hook may hold as much state as it needs',
			code: `
				const useForm = () => {
					const [a] = useState(0)
					const [b] = useState(0)
					const [c] = useState(0)
					useEffect(() => {})
					useEffect(() => {})
				}
			`,
		},
		{
			name: 'hook calls in a nested function do not count against the component',
			code: `
				function Panel() {
					const [a] = useState(0)
					const [b] = useState(0)
					const helper = () => useState(0)
					return null
				}
			`,
		},
		{
			name: 'raised limits',
			code: `
				const Wide = () => {
					useState(0); useState(0); useState(0)
					useEffect(() => {}); useEffect(() => {})
					return null
				}
			`,
			options: [{ maxState: 3, maxEffects: 2 }],
		},
	],
	invalid: [
		{
			name: 'a third state hook',
			code: `
				const Counter = () => {
					const [a] = useState(0)
					const [b] = React.useState(0)
					const [c] = useState(0)
					return null
				}
			`,
			errors: [{ messageId: 'tooManyState', data: { component: 'Counter', count: 3, max: 2 } }],
		},
		{
			name: 'a second effect, in a function declaration',
			code: `
				function List() {
					useEffect(() => {})
					useLayoutEffect(() => {})
					return null
				}
			`,
			errors: [{ messageId: 'tooManyEffects', data: { component: 'List', count: 2, max: 1 } }],
		},
		{
			name: 'a component wrapped in memo',
			code: `
				const Row = memo(() => {
					useState(0); useState(0); useState(0)
					return null
				})
			`,
			errors: [{ messageId: 'tooManyState' }],
		},
		{
			name: 'a project hook counted as state',
			code: `
				const Form = () => {
					useField('a'); useField('b')
					return null
				}
			`,
			options: [{ maxState: 1, stateHooks: ['useField'] }],
			errors: [{ messageId: 'tooManyState', data: { component: 'Form', count: 2, max: 1 } }],
		},
	],
})
