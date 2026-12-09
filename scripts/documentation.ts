import fs from 'node:fs'
import path from 'node:path'
import MarkdownIt from 'markdown-it'
import type { Plugin } from 'vite'

const aboutSource = 'docs/help/about.md'
const aboutModule = 'virtual:circuit-about'

type Resource = { source: string; output: string; directory?: boolean }

export function documentation(root: string, assetsDir: string, resources: Resource[]): Plugin {
  const markdown = new MarkdownIt({ html: true })
  const aliases = new Map<string, string>([
    [assetsDir + '/about.html', aboutSource],
    ...['customfunction', 'customlogic', 'customtransformer', 'diodecalc', 'subcircuits']
      .map(name => [name + '.html', 'docs/help/' + name + '.md'] as const),
    ...['crystal', 'mosfet-beta', 'opampreal']
      .map(name => [name + '.html', 'docs/reference/' + name + '.md'] as const),
  ])

  // Resolve links from the source, then make them relative to the generated page.
  // Help aliases can sit at a different depth from their documentation pages.
  function render(source: string, output: string): string {
    const link = (url: string): string => {
      if (/^(?:[a-z][a-z\d+.-]*:|\/|#|\?)/i.test(url)) return url
      const match = /^([^?#]+)(.*)$/.exec(url)
      if (!match) return url
      const [, pathname, suffix] = match
      const target = path.posix.join(path.posix.dirname(source), pathname)
      const resource = resources.find(entry => entry.directory
        ? target.startsWith(entry.source + '/')
        : target === entry.source)
      const canonicalDocsLink = target.startsWith('docs/') && output.startsWith('docs/')
      const destination = resource && !canonicalDocsLink
        ? resource.output + target.slice(resource.source.length)
        : target.replace(/\.md$/, '.html')
      return path.posix.relative(path.posix.dirname(output), destination) + suffix
    }

    const env = {}
    const tokens = markdown.parse(fs.readFileSync(path.join(root, source), 'utf8'), env)
    for (const { children } of tokens) {
      for (const token of children ?? []) {
        const attribute = token.type === 'link_open' ? 'href' : token.type === 'image' ? 'src' : ''
        const url = attribute && token.attrGet(attribute)
        if (typeof url === 'string') token.attrSet(attribute, link(url))
      }
    }
    return markdown.renderer.render(tokens, markdown.options, env)
  }

  function page(source: string, output: string): string {
    const body = render(source, output)
    const title = (body.match(/<h1>(.*?)<\/h1>/)?.[1] ?? 'Circuit Simulator documentation').replace(/<[^>]*>/g, '')
    const aboutVersion = source === aboutSource
      ? '<script>document.querySelector(".ver").textContent = sessionStorage.getItem("versionString") ?? "...";</script>\n'
      : ''
    return '<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n' +
      '<meta name="viewport" content="width=device-width, initial-scale=1">\n' +
      '<title>' + title + '</title>\n' +
      '<style>body{font-family:system-ui,sans-serif;line-height:1.5;margin:2rem auto;padding:0 1rem;max-width:75ch;overflow-wrap:anywhere}' +
      'img{max-width:100%;height:auto}pre{overflow:auto;background:#eee;padding:.75rem}table{border-collapse:collapse}' +
      'th,td{border:1px solid #aaa;padding:.25rem .5rem}</style>\n' +
      '</head>\n<body>\n<main>\n' + body + '</main>\n' + aboutVersion + '</body>\n</html>\n'
  }

  return {
    name: 'markdown-documentation',
    resolveId(id) {
      if (id === aboutModule) return '\0' + id
    },
    load(id) {
      if (id !== '\0' + aboutModule) return
      this.addWatchFile(path.join(root, aboutSource))
      const body = render(aboutSource, assetsDir + '/about.html').replace(/^<h1>.*?<\/h1>\n/, '')
      return 'export default ' + JSON.stringify(body)
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!req.url || (req.method !== 'GET' && req.method !== 'HEAD')) return next()
        const pathname = new URL(req.url, 'http://localhost').pathname.slice(1)
        const output = pathname.endsWith('/') ? pathname + 'index.html' : pathname
        if (output === 'docs' || output === 'docs/reference') {
          res.writeHead(302, { Location: output.split('/').pop() + '/' }).end()
          return
        }
        const alias = aliases.get(output)
        if (!alias && (!output.startsWith('docs/') || !output.endsWith('.html'))) return next()
        const source = alias ?? output.replace(/\.html$/, '.md')
        if (!fs.existsSync(path.join(root, source))) return next()
        res.setHeader('Content-Type', 'text/html; charset=utf-8')
        res.end(req.method === 'HEAD' ? undefined : page(source, output))
      })
    },
    generateBundle() {
      const copy = (directory: string) => {
        for (const entry of fs.readdirSync(path.join(root, directory), { withFileTypes: true })) {
          const source = directory + '/' + entry.name
          if (entry.name.startsWith('.')) continue
          if (entry.isDirectory()) copy(source)
          else if (entry.isFile()) {
            const fileName = source.replace(/\.md$/, '.html')
            this.emitFile({
              type: 'asset',
              fileName,
              source: source.endsWith('.md') ? page(source, fileName) : fs.readFileSync(path.join(root, source)),
            })
          }
        }
      }
      copy('docs')
      for (const [fileName, source] of aliases)
        this.emitFile({ type: 'asset', fileName, source: page(source, fileName) })
    },
  }
}
