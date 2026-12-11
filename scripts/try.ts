import { parseMemo } from '../src/parser'
const memo = process.argv.slice(2).join(' ')
console.log(JSON.stringify(parseMemo(memo, { today: '2026-12-10' }), null, 1))
