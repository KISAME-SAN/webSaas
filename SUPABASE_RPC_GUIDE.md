# 🚀 Guide des Fonctions RPC Supabase - EcolaManager

Ce guide explique comment utiliser les fonctions RPC (Remote Procedure Call) créées pour EcolaManager avec la CLI Supabase.

## 📋 Table des Matières

1. [Fonctions disponibles](#-fonctions-disponibles)
2. [Utilisation dans React](#-utilisation-dans-react)
3. [Exemples pratiques](#-exemples-pratiques)
4. [Gestion des erreurs](#-gestion-des-erreurs)
5. [Migrations créées](#-migrations-créées)

## 🎯 Fonctions Disponibles

### **1. Formulaire de Contact**

#### `submit_contact()`
Soumet un contact depuis le formulaire public (contourne RLS).

**Paramètres:**
- `contact_name` (requis) : Nom complet
- `contact_email` (requis) : Email valide
- `contact_school` (optionnel) : Nom de l'école
- `contact_phone` (optionnel) : Téléphone
- `contact_message` (requis) : Message

**Accès:** 🌐 Public (anonyme + authentifié)

```javascript
const { data, error } = await supabase.rpc('submit_contact', {
  contact_name: 'Jean Dupont',
  contact_email: 'jean@exemple.com',
  contact_school: 'École Saint-Joseph',
  contact_phone: '+221 77 123 45 67',
  contact_message: 'Bonjour, je souhaite une démo...'
});
```

#### `get_all_contacts()`
Récupère tous les contacts avec pagination.

**Paramètres:**
- `limit_count` (défaut: 50) : Nombre de résultats
- `offset_count` (défaut: 0) : Décalage pour pagination

**Accès:** 🔒 Authentifié uniquement

#### `update_contact_status()`
Met à jour le statut d'un contact.

**Paramètres:**
- `contact_id` (requis) : UUID du contact
- `new_status` (requis) : 'new', 'en_cours', 'traite'

**Accès:** 🔒 Authentifié uniquement

### **2. Gestion Utilisateurs**

#### `get_user_profile()`
Récupère le profil complet de l'utilisateur connecté.

**Retourne:**
- Informations personnelles
- Plan d'abonnement
- Jours d'essai restants
- Préférences

**Accès:** 🔒 Authentifié (son propre profil)

#### `update_user_preferences()`
Met à jour les préférences utilisateur.

**Paramètres:**
- `new_preferences` (JSONB) : Nouvelles préférences

#### `upgrade_subscription()`
Met à niveau un abonnement utilisateur.

**Paramètres:**
- `new_plan` : 'essentiel', 'professionnel', 'complet'
- `payment_method_name` (optionnel) : Méthode de paiement

### **3. Statistiques & Analytics**

#### `get_contacts_stats()`
Retourne les statistiques des contacts.

**Retourne:**
- Total des contacts
- Contacts nouveaux
- Contacts traités
- Contacts cette semaine/mois

#### `search_contacts()`
Recherche avancée dans les contacts.

**Paramètres:**
- `search_term` (optionnel) : Terme de recherche
- `status_filter` (optionnel) : Filtrer par statut
- `limit_count` (défaut: 50) : Limite
- `offset_count` (défaut: 0) : Offset

### **4. Fonctions Utilitaires**

#### `is_trial_expired()`
Vérifie si l'essai d'un utilisateur a expiré.

#### `get_trial_days_remaining()`
Calcule les jours d'essai restants.

#### `mark_expired_trials()`
Marque tous les essais expirés (fonction de maintenance).

## 💻 Utilisation dans React

### Service Contact Mis à Jour

```javascript
// src/services/contactService.js
export const submitContact = async (contactData) => {
  try {
    const { data, error } = await supabase.rpc('submit_contact', {
      contact_name: contactData.name,
      contact_email: contactData.email,
      contact_school: contactData.school || null,
      contact_phone: contactData.phone || null,
      contact_message: contactData.message
    });

    if (error) throw error;
    return { success: true, data };
  } catch (error) {
    return { success: false, error: error.message };
  }
};
```

### Hook pour Profil Utilisateur

```javascript
// src/hooks/useUserProfile.js
import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

export const useUserProfile = () => {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProfile = async () => {
      const { data, error } = await supabase.rpc('get_user_profile');
      
      if (error) {
        console.error('Erreur profil:', error);
      } else {
        setProfile(data[0]); // RPC retourne un array
      }
      setLoading(false);
    };

    fetchProfile();
  }, []);

  return { profile, loading };
};
```

### Composant Statistiques Dashboard

```javascript
// src/components/ContactsStats.jsx
import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

const ContactsStats = () => {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    const fetchStats = async () => {
      const { data, error } = await supabase.rpc('get_contacts_stats');
      
      if (!error) {
        setStats(data[0]);
      }
    };

    fetchStats();
  }, []);

  if (!stats) return <div>Chargement...</div>;

  return (
    <div className="grid grid-cols-4 gap-4">
      <div className="bg-blue-100 p-4 rounded">
        <h3>Total Contacts</h3>
        <p className="text-2xl font-bold">{stats.total_contacts}</p>
      </div>
      <div className="bg-yellow-100 p-4 rounded">
        <h3>Nouveaux</h3>
        <p className="text-2xl font-bold">{stats.new_contacts}</p>
      </div>
      <div className="bg-green-100 p-4 rounded">
        <h3>Traités</h3>
        <p className="text-2xl font-bold">{stats.processed_contacts}</p>
      </div>
      <div className="bg-purple-100 p-4 rounded">
        <h3>Cette semaine</h3>
        <p className="text-2xl font-bold">{stats.contacts_this_week}</p>
      </div>
    </div>
  );
};
```

## ⚠️ Gestion des Erreurs

### Types d'Erreurs Communes

```javascript
// Validation des données
if (error?.message?.includes('requis')) {
  // Champ manquant
}

// Problème d'authentification
if (error?.message?.includes('non autorisé')) {
  // Rediriger vers login
}

// Format email invalide
if (error?.message?.includes('email invalide')) {
  // Afficher erreur de format
}
```

### Hook d'Erreur Personnalisé

```javascript
// src/hooks/useRPCError.js
export const useRPCError = () => {
  const handleError = (error) => {
    if (error?.message?.includes('non autorisé')) {
      return 'Vous devez être connecté pour cette action';
    }
    
    if (error?.message?.includes('requis')) {
      return 'Veuillez remplir tous les champs obligatoires';
    }
    
    return 'Une erreur est survenue. Veuillez réessayer.';
  };

  return { handleError };
};
```

## 📚 Migrations Créées

Les fichiers SQL suivants ont été créés et appliqués :

1. **`20250815185510_create_contacts_table.sql`**
   - Table `contacts` avec index et triggers
   - Politiques RLS de base

2. **`20250815185538_create_user_profiles_table.sql`**
   - Table `user_profiles` avec abonnements
   - Fonctions utilitaires (`is_trial_expired`, etc.)
   - Trigger pour création auto de profils

3. **`20250815185616_create_rpc_functions.sql`**
   - Fonctions RPC principales
   - Gestion des profils et préférences

4. **`20250815185728_fix_rls_policies.sql`**
   - Correction des politiques RLS

5. **`20250815185846_create_contact_rpc.sql`**
   - Fonction `submit_contact()` publique
   - Fonctions de gestion des contacts

## 🔧 Commandes CLI Utilisées

```bash
# Créer les migrations
supabase migration new create_contacts_table
supabase migration new create_user_profiles_table
supabase migration new create_rpc_functions
supabase migration new fix_rls_policies
supabase migration new create_contact_rpc

# Appliquer les migrations
supabase db push --linked
```

## 🚀 Prochaines Étapes

1. **Tester en Production**
   ```bash
   npm run dev
   # Test du formulaire sur http://localhost:5173
   ```

2. **Monitoring**
   - Surveiller les logs Supabase
   - Analyser les performances des RPC

3. **Sécurité**
   - Implémenter rate limiting
   - Ajouter validation côté serveur avancée

4. **Fonctionnalités Avancées**
   - Notifications email
   - Dashboard admin complet
   - Système de webhooks

---

🎉 **Votre système Supabase est maintenant opérationnel avec des fonctions RPC robustes !**
