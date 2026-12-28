import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

// Test pages have their own address; every other address is the game.
// import() loads a test page only when it's asked for.
async function choosePage() {
  // Developer-only: `import.meta.env.DEV` is true under `npm run dev` and false
  // in the built version (`npm run build`, what Vercel deploys). In the built
  // version this whole block can never run, so Vite leaves the test pages out
  // completely: on the live site /panels, /characters and /panel-test are just
  // the game.
  if (import.meta.env.DEV) {
    switch (window.location.pathname) {
      case '/panels':
        return (await import('./screens/PanelsPage.tsx')).default
      case '/characters':
        return (await import('./screens/CharactersPage.tsx')).default
      case '/panel-test':
        return (await import('./screens/PanelTestPage.tsx')).default
    }
  }
  return App
}
const Page = await choosePage()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Page />
  </StrictMode>,
)
