import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

// Test pages have their own address; every other address is the game.
// import() loads a test page only when it's asked for, so players never
// download it.
async function choosePage() {
  // Developer-only: `import.meta.env.DEV` is false in the built version, so Vite
  // leaves this page out of the live site completely.
  if (import.meta.env.DEV && window.location.pathname === '/panels') {
    return (await import('./screens/PanelsPage.tsx')).default
  }
  switch (window.location.pathname) {
    case '/characters':
      return (await import('./screens/CharactersPage.tsx')).default
    case '/panel-test':
      return (await import('./screens/PanelTestPage.tsx')).default
    default:
      return App
  }
}
const Page = await choosePage()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Page />
  </StrictMode>,
)
