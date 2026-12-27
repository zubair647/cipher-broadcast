// Render the HTML docs to polished PDFs via Chrome (Puppeteer page.pdf()).
const puppeteer = require('puppeteer')
const fs = require('fs')
const path = require('path')
const os = require('os')

function chromePath() {
  const sys = [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium'
  ]
  for (const p of sys) if (fs.existsSync(p)) return p
  const base = path.join(os.homedir(), '.cache', 'puppeteer', 'chrome-headless-shell')
  try {
    for (const v of fs.readdirSync(base)) {
      const p = path.join(base, v, 'chrome-headless-shell-mac-arm64', 'chrome-headless-shell')
      if (fs.existsSync(p)) return p
    }
  } catch {}
  return undefined
}

const logo = fs.readFileSync(path.join(__dirname, '.logo.b64'), 'utf8')
const fontLink =
  '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Geist:wght@300;400;500;600;700&display=swap" rel="stylesheet">'

async function render(browser, htmlFile, pdfFile) {
  let html = fs.readFileSync(htmlFile, 'utf8').replace(/{{LOGO}}/g, logo).replace('<head>', '<head>' + fontLink)
  const page = await browser.newPage()
  await page.setContent(html, { waitUntil: 'networkidle0', timeout: 30000 }).catch(() => {})
  await page.evaluate(() => (document.fonts && document.fonts.ready) || Promise.resolve()).catch(() => {})
  await page.pdf({
    path: pdfFile,
    format: 'A4',
    printBackground: true,
    margin: { top: '13mm', bottom: '13mm', left: '13mm', right: '13mm' }
  })
  await page.close()
  console.log('wrote', path.basename(pdfFile))
}

;(async () => {
  const exe = chromePath()
  console.log('using chrome:', exe || '(puppeteer default)')
  const browser = await puppeteer.launch({
    executablePath: exe,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage']
  })
  await render(browser, path.join(__dirname, 'prd.html'), path.join(__dirname, 'CipherSchools-WhatsApp-Broadcast-PRD.pdf'))
  await render(
    browser,
    path.join(__dirname, 'functionality.html'),
    path.join(__dirname, 'CipherSchools-WhatsApp-Broadcast-Functionality.pdf')
  )
  await browser.close()
  console.log('done')
})().catch((e) => {
  console.error('render failed:', e)
  process.exit(1)
})
