import { configDefaults, defineConfig, type Plugin } from 'vitest/config'
import fs from 'node:fs'
import { createHash } from 'node:crypto'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { CodeSplittingNameFunction } from 'rolldown'

// Preserve old shared circuit URLs in development; production has a built alias.
function serveCompatibilityEntry(): Plugin {
  return {
    name: 'compatibility-entry',
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        if (req.url?.split('?')[0] === '/circuitjs.html')
          req.url = req.url.replace('/circuitjs.html', '/index.html')
        next()
      })
    }
  }
}

// Serves the regression test circuits (../auto-tests, and ../tests that they're made
// from) at /auto-tests/ and /tests/, in the dev server and `vite preview`, for TestManager
function serveTestDirs(): Plugin {
  const tsRoot = path.dirname(fileURLToPath(import.meta.url))
  const dirs: Record<string, string> = {
    '/auto-tests/': path.resolve(tsRoot, 'tests/regression'),
    '/tests/': path.resolve(tsRoot, 'tests/fixtures'),
  }
  const middleware = (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    if (!req.url || req.method !== 'GET') return next()
    const urlPath = decodeURIComponent(req.url.split('?')[0]!)
    const prefix = Object.keys(dirs).find(p => urlPath.startsWith(p))
    if (!prefix) return next()
    const dir = dirs[prefix]!
    const filePath = path.join(dir, urlPath.slice(prefix.length))
    if (!filePath.startsWith(dir + path.sep)) return next()
    fs.stat(filePath, (err: NodeJS.ErrnoException | null, stat: fs.Stats) => {
      if (err || !stat.isFile()) return next()
      res.setHeader('Content-Type', 'text/plain')
      res.setHeader('Cache-Control', 'no-store')
      fs.createReadStream(filePath).pipe(res)
    })
  }
  return {
    name: 'serve-test-dirs',
    configureServer(server) { server.middlewares.use(middleware) },
    configurePreviewServer(server) { server.middlewares.use(middleware) },
  }
}

// Assets directory name, relative to build.outDir. The compiled JS/CSS bundle
// and the circuits/, locale/, and images/ resources all land here together
// (mirroring GWT's per-module output directory, e.g. war/circuitjs1/) so that
// ModuleBase.ts's runtime lookup of its own script URL finds them as
// siblings. This directory can be freely renamed at deploy time (e.g. to a
// per-version name like circuitjs81/) without touching any code, since
// nothing in the app hardcodes this name.
const assetsDir = 'circuitjs'

// Source locations are independent of deployed URLs. Use the same manifest in
// development and production so example circuits, catalogs and help stay accessible.
const runtimeResources = [
  { source: 'examples/circuits', dev: 'circuits', output: assetsDir + '/circuits', directory: true },
  { source: 'examples/setuplist.txt', dev: 'setuplist.txt', output: assetsDir + '/setuplist.txt' },
  { source: 'src/locales', dev: 'locale', output: assetsDir + '/locale', directory: true },
  { source: 'src/assets/images', dev: 'images', output: assetsDir + '/images', directory: true },
  { source: 'src/assets/font', dev: assetsDir + '/font', output: assetsDir + '/font', directory: true },
  { source: 'docs/help/about.html', dev: assetsDir + '/about.html', output: assetsDir + '/about.html' },
  { source: 'docs/help/doc', dev: 'doc', output: 'doc', directory: true },
  ...['customlogic.html', 'customfunction.html', 'customtransformer.html', 'diodecalc.html', 'subcircuits.html']
    .map(name => ({ source: 'docs/help/' + name, dev: name, output: name })),
  { source: 'examples/jsinterface.html', dev: 'jsinterface.html', output: 'jsinterface.html' },
  ...['iframe.html', 'manifest.json', 'icon128.png', 'icon512.png', 'icon1024.png']
    .map(name => ({ source: 'public/' + name, dev: name, output: name })),
] as { source: string; dev: string; output: string; directory?: boolean }[]

function runtimeAssets(): Plugin {
  const root = path.dirname(fileURLToPath(import.meta.url))
  const mime: Record<string, string> = {
    '.txt': 'text/plain; charset=utf-8', '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
    '.png': 'image/png', '.svg': 'image/svg+xml', '.woff': 'font/woff',
    '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.eot': 'application/vnd.ms-fontobject',
    '.json': 'application/json',
  }
  return {
    name: 'runtime-assets',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!req.url || (req.method !== 'GET' && req.method !== 'HEAD')) return next()
        let url: string
        try { url = decodeURIComponent(req.url.split('?')[0]!).replace(/^\//, '') }
        catch { return next() }
        const resource = runtimeResources.find(r => r.directory ? url.startsWith(r.dev + '/') : url === r.dev)
        if (!resource) return next()
        const source = path.resolve(root, resource.source)
        const file = resource.directory ? path.resolve(source, url.slice(resource.dev.length + 1)) : source
        if (resource.directory && !file.startsWith(source + path.sep)) return next()
        fs.stat(file, (err, stat) => {
          if (err || !stat.isFile()) return next()
          res.setHeader('Content-Type', mime[path.extname(file)] || 'application/octet-stream')
          res.setHeader('Cache-Control', 'no-store')
          if (req.method === 'HEAD') return res.end()
          const stream = fs.createReadStream(file)
          stream.on('error', () => res.destroy())
          stream.pipe(res)
        })
      })
    },
    closeBundle() {
      if (!fs.existsSync(path.join(root, 'dist', 'index.html'))) return
      const tsRoot = root
      for (const resource of runtimeResources) {
        const target = path.join(root, 'dist', resource.output)
        fs.mkdirSync(path.dirname(target), { recursive: true })
        fs.cpSync(path.join(root, resource.source), target, { recursive: !!resource.directory })
      }
      // Preserve historical shared links; index.html is the canonical app entry.
      const dist = path.join(tsRoot, 'dist')
      fs.copyFileSync(path.join(dist, 'index.html'), path.join(dist, 'circuitjs.html'))
      // Generate the service worker for normal Pages deployments too.
      const walk = (dir: string): string[] => fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
        const file = path.join(dir, entry.name)
        return entry.isDirectory() ? walk(file) : entry.isFile() && !entry.name.startsWith('.') && !entry.name.endsWith('.py') ? [file] : []
      })
      const files = walk(dist).sort()
      const hash = createHash('sha256')
      for (const file of files) hash.update(path.relative(dist, file)).update(fs.readFileSync(file))
      const template = fs.readFileSync(path.join(tsRoot, 'scripts/service-worker.template.js'), 'utf8')
      hash.update(template)
      const names = files.map(file => path.relative(dist, file).split(path.sep).join('/'))
      const entryHtml = fs.readFileSync(path.join(dist, 'index.html'), 'utf8')
      const entryAssets = [...entryHtml.matchAll(/(?:src|href)="(?:\.\/)?(circuitjs\/[^"?#]+)"/g)].map(match => match[1])
      const shell = [...new Set(['index.html', 'manifest.json', 'circuitjs/setuplist.txt', ...entryAssets])]
      const lines = (entries: string[]) => entries.map(name => `  ${JSON.stringify(name)},`).join('\n')
      fs.writeFileSync(path.join(dist, 'service-worker.js'), template.replace('VERSION_PLACEHOLDER', hash.digest('hex').slice(0, 16)).replace('SHELL_FILES_GO_HERE', lines(shell)).replace('FILE_LIST_GOES_HERE', lines(names)))
    }
  }
}

// Puts everything the startup code imports statically (following imports
// from main.ts) into one chunk. Otherwise rolldown gives each startup module
// that a lazy chunk also imports its own chunk, so startup loads dozens of
// files. main.ts itself stays in the entry chunk: it awaits CirSim.init() at
// top level, which loads element chunks that import from the startup chunk,
// and they'd wait forever for a chunk still waiting on them.
function startupChunk(): CodeSplittingNameFunction {
  const tsRoot = path.dirname(fileURLToPath(import.meta.url))
  let startup: Set<string> | null = null
  return (id, ctx) => {
    if (startup == null) {
      const found = new Set<string>()
      const visit = (m: string) => {
        if (found.has(m))
          return
        found.add(m)
        ctx.getModuleInfo(m)?.importedIds.forEach(visit)
      }
      const main = path.join(tsRoot, 'src/main.ts')
      visit(main)
      found.delete(main)
      startup = found
    }
    return startup.has(id) ? 'circuitjs' : null
  }
}

export default defineConfig({
  base: './',
  plugins: [serveCompatibilityEntry(), serveTestDirs(), runtimeAssets()],
  server: {
    port: 5173,
    host: true,
    open: true
  },
  build: {
    assetsDir,
    copyPublicDir: false,
    rolldownOptions: {
      // index.html is the only page with app code. The other static
      // pages are copied by copyPublicAssets().
      input: {
        index: 'index.html',
      },
      output: {
        // Startup code is all imported statically, so it lands in the main
        // chunk. Only what's loaded on demand with import() is split off:
        // the KiCad and SPICE exporters, ZipWriter, and the element classes
        // registerElements.ts loads lazily.
        codeSplitting: {
          groups: [{ name: startupChunk() }],
        },
        // Several element classes look up their own class name at runtime
        // (CircuitElm.getClassName() uses this.constructor.name) to resolve
        // types via ElementFactory. Minifying away class names breaks that.
        minify: {
          mangle: {
            keepNames: { class: true, function: true }
          }
        }
      }
    }
  },
  test: {
    // Several digital-optimization regression tests run real circuits out
    // to millions of ticks (comparing against an always-correct baseline)
    // and legitimately take longer than vitest's 5000ms default.
    testTimeout: 60000,
    // the UI tests are run by Playwright (npm run test:ui), not vitest
    exclude: [...configDefaults.exclude, 'tests/ui/**', 'platforms/**'],
  }
})
