import { defineConfig, normalizePath } from 'vite'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { loadCatalog } from './scripts/catalog.mjs'

const base = fileURLToPath(new URL('./content/', import.meta.url))
const moduleId = '\0virtual:atlas-catalog'
export default defineConfig({
  base: './',
  plugins: [{
    name: 'atlas-content',
    resolveId(id) { if (id === 'virtual:atlas-catalog') return moduleId },
    async load(id) {
      if (id !== moduleId) return
      // The dev server watches this directory itself; adding it here creates a browser import of a directory.
      if (this.environment.config.command === 'build') this.addWatchFile(base)
      return 'export default ' + JSON.stringify(await loadCatalog(base))
    },
    configureServer(server) {
      server.watcher.add(base)
      const folder = normalizePath(path.resolve(base)) + '/'
      const reload = (_event, file) => {
        if (!normalizePath(path.resolve(file)).startsWith(folder)) return
        const mod = server.moduleGraph.getModuleById(moduleId)
        if (mod) server.moduleGraph.invalidateModule(mod)
        server.ws.send({ type: 'full-reload' })
      }
      server.watcher.on('all', reload)
      server.httpServer?.once('close', () => server.watcher.off('all', reload))
    }
  }],
  build: { assetsInlineLimit: 65536, cssCodeSplit: false, modulePreload: false }
})
