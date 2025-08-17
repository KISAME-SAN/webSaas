# 🎓 EcolaManager - SaaS de Gestion Scolaire

Une landing page moderne pour le SaaS de gestion scolaire EcolaManager, conçue pour révolutionner la gestion des écoles privées en Afrique.

![EcolaManager](https://img.shields.io/badge/React-18.3.1-blue) ![Tailwind](https://img.shields.io/badge/TailwindCSS-3.4.0-blue) ![Framer Motion](https://img.shields.io/badge/Framer%20Motion-11.11.17-purple) ![Supabase](https://img.shields.io/badge/Supabase-Ready-green)

## ✨ Fonctionnalités

### 🎨 Design & UI/UX
- **Design moderne et créatif** avec palette de couleurs professionnelle
- **Animations fluides** avec Framer Motion
- **Responsive design** adapté à tous les écrans
- **Interface intuitive** avec navigation smooth scroll
- **Effets visuels avancés** : gradients, glass effect, shadows

### 📱 Sections de la Landing Page

1. **Header** - Navigation fixe avec menu mobile
2. **Hero Section** - Section d'accueil impactante avec statistiques
3. **Features Section** - 9 fonctionnalités clés du SaaS
4. **Pricing Section** - 3 plans d'abonnement détaillés
5. **About Section** - Histoire et valeurs de l'entreprise
6. **Contact Section** - Formulaire de contact intégré à Supabase
7. **Footer** - Informations complètes et newsletter

### 💰 Plans Tarifaires

| Plan | Prix | Fonctionnalités |
|------|------|------------------|
| **Essentiel** | 10,000 FCFA/mois | Directeur + Gestionnaire |
| **Professionnel** | 20,000 FCFA/mois | + Comptes Professeurs ⭐ |
| **Complet** | 35,000 FCFA/mois | + Parents + Élèves + Paiements |

## 🚀 Installation et Démarrage

### Prérequis
- Node.js 18+ 
- npm ou yarn
- Compte Supabase (optionnel)

### 1. Installation
```bash
npm install
```

### 2. Configuration Supabase (optionnel)
```bash
# Copier le fichier d'environnement
cp .env.example .env

# Ajouter vos clés Supabase dans .env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 3. Lancer le serveur de développement
```bash
npm run dev
```

L'application sera accessible sur `http://localhost:5173`

## 🔗 Supabase Setup

1. Connectez-vous à Supabase CLI :
```bash
npx supabase login
```

2. Exécutez le script SQL dans `supabase/create_contacts_table.sql` dans votre dashboard Supabase pour créer la table des contacts.

## 🎨 Technologies Utilisées

- **React 18.3.1** avec Vite
- **Tailwind CSS 3.4.0** 
- **Framer Motion** pour les animations
- **Lucide React** pour les icônes
- **Supabase** pour la base de données

---

**Fait avec ❤️ pour l'éducation en Afrique**

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
