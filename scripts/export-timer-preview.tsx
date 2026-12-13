import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { buildSync } from 'esbuild'
import { toMerged } from 'es-toolkit'
import { createTranslator } from 'next-intl'
import { renderToString } from 'react-dom/server'
import { locales } from '../src/shared/config/i18n/locales'
import { timerPreviewData } from '../src/widgets/landing/lib/timerPreview'
import TimerPreview from '../src/widgets/landing/ui/TimerPreview'

// pnpm preview:html es  →  build/nexustimer-preview-es.html
const locale = process.argv[2] ?? 'en'
if (!locales.some((item) => item === locale)) throw new Error('Expected one of ' + locales.join(', '))
const messages = (code: string) => JSON.parse(readFileSync(`messages/${code}.json`, 'utf8'))
const t = createTranslator({ locale, messages: toMerged(messages('en'), messages(locale)) })
const data = timerPreviewData(t)
const capture = readFileSync('public/landing/desk2.webp').toString('base64')
const styles = readFileSync('src/widgets/landing/ui/timer-preview.css', 'utf8').replace(
  '/landing/desk2.webp',
  'data:image/webp;base64,' + capture
)
const markup = renderToString(<TimerPreview {...data} />)
const toggle = renderToString(
  <button id="theme" aria-label={t('Index.Settings-menu.theme')}>
    <span>☀ {t('Index.Settings-menu.light')}</span>
    <span>☾ {t('Index.Settings-menu.dark')}</span>
  </button>
)

// Hydrate the same markup from disk, without Next.js, a web server or a CDN.
const [client] = buildSync({
  stdin: {
    contents: `
      import {hydrateRoot} from 'react-dom/client'
      import TimerPreview from './src/widgets/landing/ui/TimerPreview'
      hydrateRoot(document.getElementById('preview'), <TimerPreview {...${JSON.stringify(data)}} />)
      document.getElementById('theme').onclick = () => document.documentElement.classList.toggle('dark')
    `,
    resolveDir: process.cwd(),
    loader: 'tsx'
  },
  jsx: 'automatic',
  define: { 'process.env.NODE_ENV': '"production"' },
  bundle: true,
  minify: true,
  write: false
}).outputFiles

const html = `<!doctype html>
<html lang="${locale}" class="dark">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>NexusTimer · 3×3</title>
<style>
* {box-sizing:border-box}
body {margin:0;min-height:100svh;display:grid;place-items:center;background:#dceafa;color:#102341;font-family:system-ui,sans-serif}
.dark body {background:#080f20;color:#f0f6ff}
main {width:min(1208px,94vw);padding:18px 0}
#theme {display:block;margin:0 0 14px auto;padding:10px 18px;font:inherit;color:inherit;background:transparent;border:1px solid currentColor;border-radius:999px;cursor:pointer}
.dark #theme span:last-child,html:not(.dark) #theme span:first-child {display:none}
${styles}
</style>
<main>${toggle}<div id="preview">${markup}</div></main>
<script>${client.text.replaceAll('</script', '<\\/script')}</script>
</html>`
mkdirSync('build', { recursive: true })
const path = `build/nexustimer-preview-${locale}.html`
writeFileSync(path, html)
console.log(path)
