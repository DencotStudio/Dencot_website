import { readFileSync, writeFileSync, rmSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const htmlPath = resolve(root, 'dist/index.html')
const serverEntry = resolve(root, 'dist/server/entry-server.js')

const { render } = await import(pathToFileURL(serverEntry).href)
const appHtml = render()
const html = readFileSync(htmlPath, 'utf8')
const marker = '<div id="root"></div>'

if (!html.includes(marker)) {
  throw new Error('Could not find the empty root in dist/index.html')
}

writeFileSync(htmlPath, html.replace(marker, `<div id="root">${appHtml}</div>`))
rmSync(resolve(root, 'dist/server'), { recursive: true, force: true })
