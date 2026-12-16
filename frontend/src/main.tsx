// main.tsx
// Punto de entrada de React: monta el componente App dentro del <div id="root">
// de index.html. BrowserRouter habilita la navegacion entre paginas (rutas).
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.tsx'
import './index.css'

// El "!" le dice a TypeScript que el elemento existe seguro (esta en index.html)
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
