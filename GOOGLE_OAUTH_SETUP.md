# 🔐 Configuration Google OAuth pour EcolaManager

Ce guide explique comment configurer Google OAuth pour permettre l'inscription et la connexion avec Google.

## 📋 Prérequis

- Projet Supabase configuré
- Accès au Dashboard Supabase
- Compte Google Developer

## 🚀 Étapes de Configuration

### 1. Créer un Projet Google Cloud

1. Rendez-vous sur [Google Cloud Console](https://console.cloud.google.com/)
2. Créez un nouveau projet ou sélectionnez un existant
3. Nommez-le : `EcolaManager-Auth`

### 2. Activer l'API Google OAuth

1. Dans Google Cloud Console, allez dans **APIs & Services** > **Library**
2. Recherchez "Google+ API" ou "Google Identity"
3. Cliquez sur **Enable**

### 3. Créer les Identifiants OAuth

1. Allez dans **APIs & Services** > **Credentials**
2. Cliquez sur **+ CREATE CREDENTIALS** > **OAuth 2.0 Client IDs**
3. Choisissez **Web application**
4. Configurez les URLs :

**Nom** : `EcolaManager Web Client`

**Authorized JavaScript origins** :
```
http://localhost:5174
https://votre-domaine.com (pour production)
```

**Authorized redirect URIs** :
```
https://syyzarstnvnerknzgxik.supabase.co/auth/v1/callback
http://localhost:5174/auth/callback
```

5. Cliquez sur **CREATE**
6. Copiez le **Client ID** et **Client Secret**

### 4. Configurer Supabase Dashboard

1. Connectez-vous à votre [Dashboard Supabase](https://app.supabase.com)
2. Sélectionnez votre projet EcolaManager
3. Allez dans **Authentication** > **Settings** > **Auth Providers**
4. Trouvez **Google** et cliquez sur **Configure**

**Activez Google Provider :**
- **Enabled** : ✅ Coché
- **Client ID** : Collez votre Google Client ID
- **Client Secret** : Collez votre Google Client Secret
- **Redirect URL** : `https://syyzarstnvnerknzgxik.supabase.co/auth/v1/callback`

5. Cliquez sur **Save**

### 5. Tester la Configuration

Utilisez la CLI Supabase pour tester la configuration :

```bash
# Tester la configuration OAuth
supabase auth --help

# Vérifier les providers actifs
supabase projects api-keys --project-ref syyzarstnvnerknzgxik
```

### 6. Mettre à Jour les Variables d'Environnement (Optionnel)

Dans votre `.env` local, vous pouvez ajouter :

```bash
# Google OAuth (optionnel pour debug)
VITE_GOOGLE_CLIENT_ID=your_google_client_id_here
```

## 🧪 Test de Fonctionnement

### Méthode 1 : Via l'Interface

1. Démarrez l'app : `npm run dev`
2. Allez sur `http://localhost:5174/login`
3. Cliquez sur "Continuer avec Google"
4. Vérifiez que la redirection fonctionne

### Méthode 2 : Via la Console

```javascript
// Test dans la console du navigateur
import { supabase } from './src/lib/supabase.js';

const { data, error } = await supabase.auth.signInWithOAuth({
  provider: 'google',
  options: {
    redirectTo: `${window.location.origin}/dashboard`
  }
});

console.log(data, error);
```

## ⚠️ Résolution de Problèmes

### Erreur : "provider is not enabled"

**Cause** : Google OAuth pas activé dans Supabase

**Solution** :
1. Vérifiez que Google est **activé** dans Authentication > Settings
2. Vérifiez que Client ID et Client Secret sont corrects
3. Attendez 2-3 minutes pour la propagation

### Erreur : "redirect_uri_mismatch"

**Cause** : L'URL de redirection ne correspond pas

**Solution** :
1. Vérifiez les URLs dans Google Cloud Console
2. Ajoutez `https://syyzarstnvnerknzgxik.supabase.co/auth/v1/callback`
3. Ajoutez aussi `http://localhost:5174/auth/callback` pour le dev

### Erreur : "invalid_client"

**Cause** : Client ID ou Secret incorrect

**Solution** :
1. Régénérez les identifiants dans Google Cloud Console
2. Mettez à jour dans Supabase Dashboard
3. Attendez quelques minutes

## 🎯 Configuration Avancée

### Personnaliser les Données Récupérées

Dans le Dashboard Supabase > Authentication > Settings :

**Additional scopes** (optionnel) :
```
profile email
```

### Gestion des Domaines en Production

Pour la production, ajoutez votre domaine :

**Google Cloud Console** :
- Authorized origins : `https://ecolamanager.com`
- Redirect URIs : `https://syyzarstnvnerknzgxik.supabase.co/auth/v1/callback`

## 📊 Surveillance et Analytics

### Logs d'Authentification

Dans Supabase Dashboard > Authentication > Logs, surveillez :
- Connexions Google réussies
- Erreurs de configuration
- Tentatives de connexion échouées

### Métriques Utilisateurs

Dans Supabase Dashboard > Authentication > Users :
- Nombre d'utilisateurs Google vs Email
- Taux de conversion
- Activité par provider

## ✅ Checklist de Vérification

- [ ] Projet Google Cloud créé
- [ ] API Google Identity activée  
- [ ] Identifiants OAuth créés avec bonnes URLs
- [ ] Google Provider activé dans Supabase
- [ ] Client ID et Secret configurés
- [ ] URLs de redirection correctes
- [ ] Test de connexion réussi
- [ ] Gestion d'erreur implémentée

---

🎉 **Google OAuth est maintenant configuré pour EcolaManager !**

Les utilisateurs peuvent maintenant s'inscrire et se connecter avec leur compte Google, ce qui simplifie grandement le processus d'onboarding.
