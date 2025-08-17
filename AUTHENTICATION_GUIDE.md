# 🔐 Guide d'Authentification EcolaManager

Guide complet pour configurer l'authentification avec Supabase, Google OAuth et la gestion des utilisateurs.

## 🎯 Fonctionnalités implémentées

### ✅ **Pages d'authentification**
- **Page de connexion** (`/login`) avec email/mot de passe et Google OAuth
- **Page d'inscription** (`/register`) avec formulaire complet
- **Tableau de bord** (`/dashboard`) pour les utilisateurs connectés
- **Routes protégées** avec redirection automatique

### ✅ **Gestion des utilisateurs**
- **Inscription automatique** avec statut "Directeur"
- **Essai gratuit de 14 jours** par défaut
- **Profil utilisateur complet** avec informations école
- **Suivi des abonnements** et dates d'expiration

## 🚀 Configuration Supabase

### 1. Créer les tables nécessaires

Exécutez ces scripts SQL dans votre dashboard Supabase :

```bash
# 1. Créer la table des contacts (déjà fait)
supabase/create_contacts_table.sql

# 2. Créer les tables utilisateurs et profils
supabase/create_user_tables.sql
```

### 2. Configurer Google OAuth

1. **Aller dans Authentication > Providers dans Supabase**
2. **Activer Google Provider**
3. **Créer un projet Google Cloud Console** :
   - Allez sur https://console.cloud.google.com
   - Créez un nouveau projet ou sélectionnez un existant
   - Activez l'API Google+ 

4. **Configurer OAuth Consent Screen** :
   - Type : Externe
   - Nom de l'application : EcolaManager
   - Email de support : votre email
   - Domaines autorisés : votre domaine

5. **Créer les credentials OAuth 2.0** :
   - Type : Application Web
   - Origines JavaScript autorisées : `http://localhost:5174`
   - URI de redirection : `https://votre-projet.supabase.co/auth/v1/callback`

6. **Copier les clés dans Supabase** :
   - Client ID Google
   - Client Secret Google

### 3. Variables d'environnement

Mettez à jour votre fichier `.env` :

```bash
# Supabase Configuration
VITE_SUPABASE_URL=https://votre-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=votre_anon_key_ici

# Google OAuth (optionnel - géré par Supabase)
VITE_GOOGLE_CLIENT_ID=votre_google_client_id
```

## 📊 Structure de la base de données

### Table `user_profiles`

```sql
user_profiles (
  id                    UUID (FK vers auth.users)
  email                 VARCHAR(255)
  full_name            VARCHAR(255)
  school_name          VARCHAR(255)
  status               VARCHAR(50) DEFAULT 'directeur'
  
  -- Abonnement
  subscription_plan    VARCHAR(50) DEFAULT 'test'
  subscription_status  VARCHAR(50) DEFAULT 'trial'
  trial_end_date      TIMESTAMPTZ (NOW() + 14 days)
  
  -- Métadonnées
  created_at          TIMESTAMPTZ
  updated_at          TIMESTAMPTZ
  preferences         JSONB
)
```

### Statuts disponibles
- **Utilisateur** : `directeur`, `gestionnaire`, `professeur`, `eleve`, `parent`
- **Plan** : `test`, `essentiel`, `professionnel`, `complet`
- **Statut abonnement** : `trial`, `active`, `expired`, `cancelled`

## 🔄 Flux d'authentification

### 1. Inscription
1. Utilisateur remplit le formulaire d'inscription
2. Supabase crée le compte dans `auth.users`
3. **Trigger automatique** crée le profil dans `user_profiles`
4. Profil initialisé avec :
   - Statut : "Directeur"
   - Plan : "Test" 
   - Durée : 14 jours d'essai
   - Date de fin : NOW() + 14 days

### 2. Connexion Google
1. Utilisateur clique sur "Continuer avec Google"
2. Redirection vers Google OAuth
3. Google redirige vers Supabase
4. **Si nouveau** : création automatique du profil
5. **Si existant** : connexion directe
6. Redirection vers `/dashboard`

### 3. Gestion de session
- **Context React** pour l'état global
- **Routes protégées** avec `ProtectedRoute`
- **Persistance** automatique des sessions
- **Rechargement** : session restaurée automatiquement

## 🎛️ Utilisation dans le code

### Hook d'authentification

```jsx
import { useAuth } from '../contexts/AuthContext';

function MonComposant() {
  const { 
    user,              // Utilisateur Supabase
    userProfile,       // Profil complet
    loading,           // État de chargement
    signUp,            // Inscription
    signIn,            // Connexion
    signInWithGoogle,  // Connexion Google
    signOut,           // Déconnexion
    updateUserProfile  // Mise à jour profil
  } = useAuth();

  // Exemple : vérifier si l'essai expire bientôt
  const daysRemaining = useMemo(() => {
    if (!userProfile?.trial_end_date) return 0;
    const trialEnd = new Date(userProfile.trial_end_date);
    const now = new Date();
    const diffTime = trialEnd - now;
    return Math.max(0, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
  }, [userProfile]);

  return (
    <div>
      {user ? (
        <p>Bonjour {userProfile?.full_name}!</p>
        <p>Essai expire dans {daysRemaining} jours</p>
      ) : (
        <p>Non connecté</p>
      )}
    </div>
  );
}
```

### Route protégée

```jsx
import ProtectedRoute from '../components/ProtectedRoute';

<Route 
  path="/admin" 
  element={
    <ProtectedRoute>
      <AdminPage />
    </ProtectedRoute>
  } 
/>
```

## 📱 Pages disponibles

| Route | Description | Protection |
|-------|-------------|------------|
| `/` | Landing page | Publique |
| `/login` | Connexion | Publique |
| `/register` | Inscription | Publique |
| `/dashboard` | Tableau de bord | Protégée |

## 🎨 Fonctionnalités UI/UX

### ✨ **Animations**
- **Framer Motion** sur toutes les pages
- **Transitions** fluides entre états
- **Loading states** pour les formulaires
- **Feedback visuel** pour les erreurs/succès

### 📱 **Responsive Design**
- **Mobile-first** approach
- **Menu mobile** avec animations
- **Formulaires adaptés** à tous les écrans
- **Dashboard responsive**

### 🎯 **Expérience utilisateur**
- **Auto-focus** sur les champs
- **Validation temps réel**
- **Messages d'erreur clairs**
- **Indicateur de force du mot de passe**
- **Affichage/masquage** des mots de passe

## 🔧 Requêtes utiles

### Voir tous les utilisateurs en essai
```sql
SELECT full_name, email, trial_end_date 
FROM user_profiles 
WHERE subscription_status = 'trial'
ORDER BY trial_end_date;
```

### Essais qui expirent dans 3 jours
```sql
SELECT * FROM user_profiles 
WHERE subscription_status = 'trial' 
AND trial_end_date BETWEEN NOW() AND NOW() + INTERVAL '3 days';
```

### Convertir un utilisateur vers un plan payant
```sql
UPDATE user_profiles 
SET subscription_plan = 'professionnel',
    subscription_status = 'active',
    subscription_start_date = NOW(),
    subscription_end_date = NOW() + INTERVAL '1 month'
WHERE email = 'user@example.com';
```

## 🚨 Sécurité

### ✅ **Politiques RLS activées**
- Utilisateurs voient **seulement leur profil**
- **Pas d'accès** aux données d'autres utilisateurs
- **Trigger sécurisé** pour création de profils

### ✅ **Validation côté client et serveur**
- **Emails** vérifiés automatiquement
- **Mots de passe** minimum 6 caractères
- **Champs requis** validés

### ✅ **Session management**
- **Tokens JWT** gérés par Supabase
- **Expiration** automatique
- **Refresh** transparent

## 🎉 Prochaines étapes

1. **Personnalisation** des emails Supabase
2. **Mot de passe oublié** 
3. **Confirmation email** obligatoire
4. **Webhooks** pour les paiements
5. **Analytics** utilisateurs
6. **Notifications** push

---

✨ **Votre système d'authentification est maintenant complet et prêt pour la production !**
