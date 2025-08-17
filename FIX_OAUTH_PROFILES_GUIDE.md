# 🛠️ Guide de Correction des Problèmes OAuth User_Profiles

Ce guide vous aide à résoudre les problèmes de permissions et RLS avec la table `user_profiles` pour les utilisateurs OAuth (Google).

## 🎯 Problème Identifié

Le problème vient des **politiques RLS (Row Level Security)** qui empêchent les utilisateurs OAuth d'accéder à leur propre profil dans la table `user_profiles`. Cela se manifeste par :

- Erreurs de permissions lors de la récupération du profil
- Profils non créés automatiquement pour les nouveaux utilisateurs OAuth
- Timeouts et erreurs dans `fetchUserProfile()`

## 🔧 Solution Mise en Place

### 1. Migration SQL Corrective

**Fichier :** `fix-user-profiles-oauth.sql`

Cette migration :
- ✅ Corrige les politiques RLS problématiques
- ✅ Améliore la fonction de création automatique des profils
- ✅ Ajoute une fonction RPC pour contourner les problèmes de permissions
- ✅ Fournit un système de fallback robuste

### 2. AuthContext Amélioré

**Fichier :** `src/contexts/AuthContext.jsx`

Les améliorations apportées :
- ✅ Utilisation de la fonction RPC `get_or_create_user_profile()`
- ✅ Système de fallback à 3 niveaux pour éviter les blocages
- ✅ Profils par défaut temporaires si la base de données est inaccessible
- ✅ Gestion améliorée des métadonnées OAuth

## 📋 Étapes de Déploiement

### Étape 1 : Appliquer la Migration SQL

```bash
# Option A : Via Supabase CLI (recommandé)
supabase db push

# Option B : Via Dashboard Supabase
# Copiez le contenu de fix-user-profiles-oauth.sql
# Collez-le dans SQL Editor > New query
# Exécutez la requête
```

### Étape 2 : Vérifier les Politiques RLS

Connectez-vous au Dashboard Supabase et vérifiez :

1. **Authentication > Users** : Vérifiez vos utilisateurs OAuth
2. **Table Editor > user_profiles** : Vérifiez que la table existe
3. **SQL Editor** : Exécutez cette vérification :

```sql
-- Vérifier les politiques RLS
SELECT schemaname, tablename, policyname, roles, cmd, qual 
FROM pg_policies 
WHERE schemaname = 'public' AND tablename = 'user_profiles';

-- Vérifier que RLS est activé
SELECT schemaname, tablename, rowsecurity 
FROM pg_tables 
WHERE schemaname = 'public' AND tablename = 'user_profiles';

-- Tester la fonction RPC
SELECT * FROM get_or_create_user_profile();
```

### Étape 3 : Tester l'Authentification OAuth

1. **Démarrer l'application :**
   ```bash
   npm run dev
   ```

2. **Tester la connexion Google :**
   - Allez sur `http://localhost:5174/login`
   - Cliquez sur "Continuer avec Google"
   - Vérifiez la création/récupération du profil

### Étape 4 : Vérifications Post-Déploiement

#### A. Vérification Console

Ouvrez les DevTools (F12) et vérifiez les logs :

```
✅ [DEBUG] Profil récupéré/créé via RPC
✅ [DEBUG] Profil existant trouvé
🔧 [DEBUG] Profil par défaut temporaire créé
```

#### B. Vérification Base de Données

```sql
-- Compter les profils utilisateurs
SELECT COUNT(*) as total_profiles FROM user_profiles;

-- Voir les profils récents
SELECT id, email, full_name, school_name, created_at 
FROM user_profiles 
ORDER BY created_at DESC 
LIMIT 5;

-- Vérifier les utilisateurs OAuth spécifiquement
SELECT 
  u.email,
  u.raw_user_meta_data->>'provider' as provider,
  up.full_name,
  up.created_at as profile_created_at
FROM auth.users u
LEFT JOIN user_profiles up ON u.id = up.id
WHERE u.raw_user_meta_data->>'provider' = 'google'
ORDER BY u.created_at DESC;
```

## 🧪 Tests de Validation

### Test 1 : Nouvel Utilisateur OAuth

1. **Utiliser un compte Google non encore inscrit**
2. **Se connecter via OAuth**
3. **Vérifier :**
   - Création automatique du profil
   - Accès au dashboard
   - Données correctes dans user_profiles

### Test 2 : Utilisateur OAuth Existant

1. **Se connecter avec un compte Google déjà inscrit**
2. **Vérifier :**
   - Récupération du profil existant
   - Mise à jour de `last_login`
   - Pas de doublons créés

### Test 3 : Gestion des Erreurs

1. **Simuler une panne de base de données** (couper la connexion)
2. **Vérifier :**
   - Création d'un profil temporaire
   - Application qui ne crash pas
   - Reconnexion automatique

## 🔧 Fonctions de Debug

### Fonction RPC de Test

```sql
-- Tester manuellement la création de profil
SELECT * FROM public.ensure_user_profile('USER_ID_HERE');

-- Voir tous les profils d'un utilisateur
SELECT * FROM user_profiles WHERE id = 'USER_ID_HERE';

-- Debug des métadonnées OAuth
SELECT 
  id,
  email,
  raw_user_meta_data,
  raw_user_meta_data->>'full_name' as extracted_name,
  raw_user_meta_data->>'provider' as provider
FROM auth.users 
WHERE raw_user_meta_data->>'provider' = 'google';
```

### JavaScript Debug Console

```javascript
// Tester la fonction RPC depuis la console du navigateur
const { data, error } = await supabase.rpc('get_or_create_user_profile');
console.log('Profil RPC:', data, error);

// Vérifier l'utilisateur actuel
const { data: { user } } = await supabase.auth.getUser();
console.log('Utilisateur actuel:', user);

// Tester l'accès direct à user_profiles
const { data, error } = await supabase
  .from('user_profiles')
  .select('*')
  .eq('id', user.id)
  .single();
console.log('Accès direct profil:', data, error);
```

## ⚠️ Résolution des Problèmes Courants

### Problème : "insufficient_privilege"

**Cause :** Politiques RLS trop restrictives

**Solution :**
```sql
-- Réappliquer les politiques correctives
DROP POLICY IF EXISTS "users_can_insert_own_profile" ON user_profiles;
CREATE POLICY "users_can_insert_own_profile" ON user_profiles
    FOR INSERT 
    WITH CHECK (auth.uid() = id OR auth.uid() IS NULL);
```

### Problème : "Function not found: get_or_create_user_profile"

**Cause :** Migration non appliquée

**Solution :**
1. Exécuter le fichier `fix-user-profiles-oauth.sql` complet
2. Vérifier les permissions : `GRANT EXECUTE ON FUNCTION public.get_or_create_user_profile() TO authenticated;`

### Problème : Profils en double

**Cause :** Trigger et création manuelle simultanés

**Solution :**
```sql
-- Nettoyer les doublons (garder le plus récent)
WITH ranked_profiles AS (
  SELECT id, email, created_at,
    ROW_NUMBER() OVER (PARTITION BY id ORDER BY created_at DESC) as rn
  FROM user_profiles
)
DELETE FROM user_profiles 
WHERE id IN (
  SELECT id FROM ranked_profiles WHERE rn > 1
);
```

### Problème : Métadonnées OAuth manquantes

**Cause :** Google ne fournit pas toutes les données

**Solution :**
Le système crée automatiquement des valeurs par défaut :
- `full_name` : "Utilisateur" si vide
- `school_name` : "École (à configurer)"

## 📊 Monitoring et Métriques

### Requêtes de Monitoring

```sql
-- Statistiques des profils OAuth
SELECT 
  COUNT(*) as total_oauth_users,
  COUNT(CASE WHEN up.id IS NOT NULL THEN 1 END) as profiles_created,
  COUNT(CASE WHEN up.id IS NULL THEN 1 END) as missing_profiles
FROM auth.users u
LEFT JOIN user_profiles up ON u.id = up.id
WHERE u.raw_user_meta_data->>'provider' = 'google';

-- Profils créés récemment
SELECT 
  DATE(created_at) as date,
  COUNT(*) as profiles_created
FROM user_profiles 
WHERE created_at >= NOW() - INTERVAL '7 days'
GROUP BY DATE(created_at)
ORDER BY date DESC;

-- Erreurs de connexion récentes (si vous avez une table de logs)
SELECT * FROM auth_logs 
WHERE event_type = 'oauth_failure' 
AND created_at >= NOW() - INTERVAL '1 day'
ORDER BY created_at DESC;
```

## ✅ Checklist de Validation

- [ ] Migration SQL appliquée avec succès
- [ ] Politiques RLS mises à jour
- [ ] Fonction RPC `get_or_create_user_profile()` créée
- [ ] AuthContext.jsx mis à jour
- [ ] Tests avec nouveaux utilisateurs OAuth réussis
- [ ] Tests avec utilisateurs OAuth existants réussis
- [ ] Pas d'erreurs dans la console
- [ ] Profils créés automatiquement
- [ ] Dashboard accessible après connexion OAuth
- [ ] Données utilisateur correctement affichées

## 🎉 Résultat Attendu

Après application de cette correction :

1. **✅ Connexion OAuth fluide** - Plus de blocages ou timeouts
2. **✅ Profils créés automatiquement** - Nouveaux utilisateurs ont leur profil
3. **✅ Gestion d'erreurs robuste** - L'app fonctionne même avec des problèmes de DB
4. **✅ Performance améliorée** - Moins de requêtes et timeouts
5. **✅ UX cohérente** - Tous les utilisateurs ont la même expérience

---

## 📞 Support

Si vous rencontrez encore des problèmes après cette correction :

1. **Vérifiez les logs de la console** (F12)
2. **Examinez les logs Supabase** (Dashboard > Logs)
3. **Testez les fonctions SQL** individuellement
4. **Vérifiez les permissions** et politiques RLS

Cette solution corrige les problèmes de permissions RLS OAuth et assure une authentification Google fluide et robuste ! 🚀
