# 🕵️ ENQUÊTE APPROFONDIE : Problèmes de chargement des données après connexion

## 📋 RÉSUMÉ EXÉCUTIF

L'enquête approfondie a révélé **plusieurs problèmes critiques** qui expliquent pourquoi les données ne se chargent parfois pas après la connexion de l'utilisateur.

## 🔍 PROBLÈMES IDENTIFIÉS

### 1. 🚨 PROBLÈME CRITIQUE : Row Level Security (RLS) sur user_profiles

**Symptôme :** `TypeError: fetch failed` sur la table `user_profiles`
**Cause :** Configuration RLS incorrecte ou manquante
**Impact :** Les profils utilisateurs ne peuvent pas être récupérés, créant un état incohérent

```javascript
// Test échoue avec : TypeError: fetch failed
const { data: profiles, error } = await supabase
  .from('user_profiles')
  .select('*');
```

### 2. ⚡ PROBLÈME DE PERFORMANCE : Timeouts multiples

**Symptômes identifiés dans AuthContext.jsx :**
- Timeout de sécurité à 10 secondes (ligne 100)
- Timeout du fetchUserProfile à 3 secondes (ligne 160)
- Multiples fallbacks de profils par défaut

**Problème :** Ces timeouts masquent les vrais problèmes de connectivité

### 3. 🔄 PROBLÈME DE RACE CONDITIONS

**Dans AuthContext.jsx :**
- Traitement manuel des tokens OAuth avec setTimeout (ligne 92)
- Multiple appels simultanés à fetchUserProfile
- Race conditions entre getSession() et onAuthStateChange

### 4. 🏗️ PROBLÈME ARCHITECTURAL : Fonction RPC manquante/non fonctionnelle

**Test échoue avec :** `"Utilisateur non authentifié"`
```javascript
const { data, error } = await supabase.rpc('get_or_create_user_profile');
// Retourne : error: "Utilisateur non authentifié"
```

### 5. 📊 PROBLÈME DE GESTION D'ÉTAT

**Dans useRealtimeData.js :**
- Pas de gestion des erreurs de permissions RLS
- Abonnements Realtime qui peuvent échouer silencieusement
- Pas de retry logic pour les échecs de connexion

## 🛠️ SOLUTIONS RECOMMANDÉES

### SOLUTION 1 : Corriger les politiques RLS

```sql
-- Vérifier les politiques existantes
SELECT * FROM pg_policies WHERE tablename = 'user_profiles';

-- Créer/Corriger les politiques RLS
CREATE POLICY "Users can read their own profile" ON user_profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile" ON user_profiles  
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can insert their own profile" ON user_profiles
  FOR INSERT WITH CHECK (auth.uid() = id);
```

### SOLUTION 2 : Améliorer la gestion des erreurs dans AuthContext

```javascript
const fetchUserProfile = async (userId) => {
  try {
    // Ajouter retry logic
    const maxRetries = 3;
    let lastError;
    
    for (let i = 0; i < maxRetries; i++) {
      try {
        const { data, error } = await supabase
          .from('user_profiles')
          .select('*')
          .eq('id', userId)
          .single();
          
        if (!error) {
          setUserProfile(data);
          return;
        }
        lastError = error;
        
        // Attendre avant retry
        await new Promise(resolve => setTimeout(resolve, 1000 * (i + 1)));
      } catch (err) {
        lastError = err;
      }
    }
    
    // Si tous les retries échouent, logger l'erreur et utiliser fallback
    console.error('Échec total de fetchUserProfile après 3 tentatives:', lastError);
    // ... fallback logic
  } catch (error) {
    console.error('Erreur critique dans fetchUserProfile:', error);
  }
};
```

### SOLUTION 3 : Créer une fonction RPC robuste

```sql
CREATE OR REPLACE FUNCTION get_or_create_user_profile()
RETURNS user_profiles
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  user_record user_profiles;
  current_user_id uuid;
BEGIN
  -- Récupérer l'ID de l'utilisateur authentifié
  current_user_id := auth.uid();
  
  IF current_user_id IS NULL THEN
    RAISE EXCEPTION 'Utilisateur non authentifié';
  END IF;
  
  -- Essayer de récupérer le profil existant
  SELECT * INTO user_record 
  FROM user_profiles 
  WHERE id = current_user_id;
  
  -- Si aucun profil trouvé, en créer un
  IF NOT FOUND THEN
    INSERT INTO user_profiles (
      id, 
      email, 
      full_name, 
      school_name,
      status,
      subscription_plan,
      subscription_status,
      trial_end_date,
      created_at,
      updated_at
    )
    SELECT 
      auth.uid(),
      au.email,
      COALESCE(au.raw_user_meta_data->>'full_name', 'Utilisateur'),
      'École (à configurer)',
      'directeur',
      'test',
      'trial',
      NOW() + INTERVAL '14 days',
      NOW(),
      NOW()
    FROM auth.users au
    WHERE au.id = current_user_id
    RETURNING * INTO user_record;
  END IF;
  
  RETURN user_record;
END;
$$;
```

### SOLUTION 4 : Améliorer useRealtimeData

```javascript
export const useRealtimeData = (table, filter, deps = []) => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [retryCount, setRetryCount] = useState(0);
  
  const fetchWithRetry = useCallback(async (maxRetries = 3) => {
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        setError(null);
        let query = supabase.from(table).select('*');
        
        if (filter) {
          Object.entries(filter).forEach(([key, value]) => {
            query = query.eq(key, value);
          });
        }

        const { data: fetchedData, error: fetchError } = await query;
        
        if (fetchError) {
          // Gestion spéciale des erreurs RLS
          if (fetchError.code === 'PGRST301' || fetchError.message.includes('RLS')) {
            console.warn(`RLS error on ${table}, user might not have access`);
            setData([]);
            setLoading(false);
            return;
          }
          throw fetchError;
        }
        
        setData(fetchedData || []);
        setRetryCount(0);
        return;
        
      } catch (err) {
        console.warn(`Tentative ${attempt}/${maxRetries} échouée pour ${table}:`, err);
        
        if (attempt === maxRetries) {
          setError(err.message);
          console.error(`Échec définitif du chargement de ${table}:`, err);
        } else {
          // Attente exponentielle
          await new Promise(resolve => setTimeout(resolve, 1000 * Math.pow(2, attempt - 1)));
        }
      }
    }
  }, [table, filter]);
  
  // ... reste du hook
};
```

## 📈 MONITORING ET DEBUGGING

### Script de monitoring à ajouter

```javascript
// monitoring.js
export const DataLoadingMonitor = {
  logDataLoad: (component, table, success, duration, error = null) => {
    const logData = {
      component,
      table,
      success,
      duration,
      error: error?.message,
      timestamp: new Date().toISOString(),
      userId: auth.user?.id
    };
    
    console.log(`📊 DataLoad ${success ? '✅' : '❌'}`, logData);
    
    // Envoyer aux logs si nécessaire
    if (!success) {
      supabase.from('debug_logs').insert([logData]).then();
    }
  }
};
```

## 🎯 PLAN D'ACTION PRIORITAIRE

### Phase 1 : CRITIQUE (À faire immédiatement)
1. ✅ Corriger les politiques RLS sur `user_profiles`
2. ✅ Réparer/créer la fonction `get_or_create_user_profile`
3. ✅ Tester la connectivité avec des utilisateurs réels

### Phase 2 : PERFORMANCE (Cette semaine)
1. 🔄 Implémenter le retry logic dans AuthContext
2. 🔄 Améliorer la gestion d'erreurs dans useRealtimeData
3. 🔄 Ajouter le monitoring des chargements de données

### Phase 3 : ROBUSTESSE (Semaine prochaine)
1. 📊 Implémenter des métriques de performance
2. 🏗️ Refactoriser les race conditions dans l'auth
3. 🔍 Ajouter des tests d'intégration

## 💡 DÉTECTION PRÉCOCE

### Indicateurs à surveiller :
- Timeouts fréquents (> 3 secondes)
- Profils par défaut créés en masse
- Erreurs RLS dans les logs
- États de loading qui persistent
- Échecs silencieux des abonnements Realtime

## 🔧 OUTILS DE DEBUG RECOMMANDÉS

1. **Console logs structurés** avec timestamps
2. **Supabase Dashboard** pour monitoring des queries
3. **Browser DevTools Network tab** pour les requêtes qui échouent
4. **React DevTools Profiler** pour les re-renders excessifs

## 📞 CONCLUSION

Le problème principal est **architectural** : les politiques RLS et la fonction RPC ne sont pas configurées correctement, créant des échecs silencieux qui sont masqués par de nombreux fallbacks et timeouts.

**La solution prioritaire** est de corriger la configuration Supabase plutôt que d'ajouter plus de code de contournement dans l'application.
