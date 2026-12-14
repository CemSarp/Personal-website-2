import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { siteOrigin, sitePages } from './src/content/sitePages.js'

function metadata(path) {
  const { title, description } = sitePages[path]
  const url = siteOrigin + path
  return [
    `<title>${title}</title>`,
    `<link rel="canonical" href="${url}">`,
    `<meta name="description" content="${description}">`,
    `<meta property="og:title" content="${title}">`,
    `<meta property="og:description" content="${description}">`,
    `<meta property="og:url" content="${url}">`,
  ].join('\n    ')
}

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'portfolio-search-metadata',
      transformIndexHtml: {
        order: 'pre',
        handler(html, { server }) {
          return server ? html.replace('<!-- page-metadata -->', metadata('/')) : html
        },
      },
      generateBundle: {
        order: 'post',
        handler(_, bundle) {
          const shell = bundle['index.html']
          const html = shell.source
          for (const path of Object.keys(sitePages)) {
            const source = html.replace('<!-- page-metadata -->', metadata(path))
            if (path === '/') shell.source = source
            else this.emitFile({ type: 'asset', fileName: `_pages${path}.html`, source })
          }
          const urls = Object.keys(sitePages).map((path) => `  <url><loc>${siteOrigin + path}</loc></url>`)
          this.emitFile({
            type: 'asset',
            fileName: 'sitemap.xml',
            source: ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">', ...urls, '</urlset>'].join('\n') + '\n',
          })
        },
      },
    },
  ],
  worker: {
    rollupOptions: {
      output: { entryFileNames: 'assets/portfolio-model-worker-[hash].js' },
    },
  },
})
