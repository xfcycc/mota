import { build } from 'vite'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

/** 使用同一个章节入口，内嵌脚本、样式及游戏图集。离线版不加载旧原型。 */
const root = fileURLToPath(new URL('../', import.meta.url))
process.chdir(root)
const throne = process.argv.includes('--throne')
const theater = process.argv.includes('--casefilm')
const camp = throne || process.argv.includes('--camp')
const battle = theater || process.argv.includes('--battle')
const input = battle ? 'src/battle/entry.ts' : 'src/chapter/entry.ts'
const bundle = await build({
  mode: theater ? 'casefilm' : camp ? 'camp' : 'production',
  define: throne ? {'import.meta.env.VITE_THRONE':JSON.stringify('1')} : undefined,
  build: {
    write: false,
    assetsInlineLimit: (file,content) => file.endsWith('.mp3') || file.includes('/art/guests/') || file.endsWith('/maps/f1.webp') || content.length < 2 * 1024 * 1024,
    cssCodeSplit: false,
    rollupOptions: {
      input,
      output: { format: 'iife', inlineDynamicImports: true },
    },
  },
})
const files = bundle.output
const entry = files.find(o => o.type === 'chunk' && o.isEntry)
const css = files.find(o => o.type === 'asset' && o.fileName.endsWith('.css'))
if (!entry || !css || files.length !== 2) throw Error('离线包存在尚未内嵌的资源，请检查构建清单')

const style = String(css.source).replace(/<\/style/gi, '<\\/style')
const script = entry.code.replace(/<\/script/gi, '<\\/script')
const html = (await readFile(battle ? 'battle.html' : 'index.html', 'utf8'))
  .replace('</head>', () => '<style>' + style + '</style></head>')
  .replace('<script type="module" src="/' + (battle ? input : 'src/main.ts') + '"></script>', () => '<script>' + script + '</script>')

const file = theater ? 'preview/ember-casefilm.html' : throne ? 'preview/ember-throne.html' : battle ? 'preview/ember-battle.html' : camp ? 'preview/ember-camp.html' : 'output/ember-kingdom.html'
await mkdir(camp || battle ? 'preview' : 'output', { recursive: true })
await writeFile(file, html)
console.log('已生成 ' + file)
