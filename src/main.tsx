import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

// /characters opens the character test page; every other address is the game.
// import() loads the test page only when it's asked for, so players never
// download it.
const isTestPage = window.location.pathname === '/characters'
const Page = isTestPage ? (await import('./screens/CharactersPage.tsx')).default : App

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Page />
  </StrictMode>,
)
