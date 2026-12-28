import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

// The site's full address, for the link-preview tags in index.html (LinkedIn
// and other sites need https://... addresses, not /assets/...). When Vercel
// builds the site it sets VERCEL_PROJECT_PRODUCTION_URL to the production
// domain (e.g. the-last-commit.vercel.app, or your own domain if you add one).
// Anywhere else, such as `npm run build` on your computer, the local preview
// address is used instead.
const siteUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : 'http://localhost:4173'

// A tiny plugin: replaces every %SITE_URL% in index.html with that address.
const siteUrlPlugin: Plugin = {
  name: 'site-url',
  transformIndexHtml: (html) => html.replaceAll('%SITE_URL%', siteUrl),
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), siteUrlPlugin],
  optimizeDeps: { exclude: ['pyodide'] },
  worker: { format: 'es' },
})
