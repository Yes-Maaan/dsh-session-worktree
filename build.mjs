import { readFile, writeFile } from 'node:fs/promises'
import { mountNativeTree } from './native.mjs'
import { worktreeViewModel } from './view.mjs'

const source = await readFile(new URL('./client-source.js', import.meta.url), 'utf8')
const marker = '/* workspace-view */'
if (source.split(marker).length !== 2) throw Error('Missing workspace view insertion point')
const client = source.replace(marker, () => `;(${mountNativeTree})(ctx, React, (${worktreeViewModel})(), { choose, icon, usePicker: useStore, activeId, send, t })`)
await writeFile(new URL('./client.js', import.meta.url), client)
