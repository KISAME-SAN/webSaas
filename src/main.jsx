import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// Supprimer les avertissements de développement non critiques
import { suppressDevWarnings } from './utils/devUtils.js'
suppressDevWarnings();

// Message informatif pour les développeurs
if (import.meta.env.DEV) {
  console.log('🚀 EcolaManager - Mode Développement');
  console.log('✨ Changement de thème corrigé - testez le menu utilisateur!');
  console.log('🔇 Avertissements Supabase/Chrome masqués pour une console plus propre');
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
