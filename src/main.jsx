import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { AuthProvider } from './context/AuthContext'
import { AIProvider } from './context/AIContext'
import { MemoryProvider } from './context/MemoryContext'
import './styles/index.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <MemoryProvider>
          <AIProvider>
            <App />
          </AIProvider>
        </MemoryProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>
)

// Production only, so the dev server never serves stale cached files.
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch((e) => console.error('Service worker failed', e)))
}
