# 🗄️ Configuration Supabase pour EcolaManager

Guide pas à pas pour configurer Supabase avec votre projet EcolaManager.

## 📋 Prérequis

- Compte Supabase (gratuit sur [supabase.com](https://supabase.com))
- Projet React EcolaManager installé localement

## 🚀 Étapes d'Installation

### 1. Créer un projet Supabase

1. Rendez-vous sur [supabase.com](https://supabase.com)
2. Cliquez sur "Start your project" 
3. Connectez-vous avec votre compte GitHub/Google
4. Cliquez sur "New Project"
5. Choisissez votre organisation
6. Donnez un nom à votre projet : `ecolamanager-prod`
7. Créez un mot de passe fort pour la base de données
8. Choisissez la région la plus proche (par exemple : Frankfurt pour l'Europe)
9. Cliquez sur "Create new project"

### 2. Récupérer les clés de configuration

Une fois votre projet créé :

1. Allez dans **Settings** > **API**
2. Copiez les informations suivantes :
   - **Project URL** : `https://xxxxxxxxxxxxx.supabase.co`
   - **anon public key** : `eyJ0eXAiOiJKV1Q...` (très longue clé)

### 3. Configurer le projet local

1. Dans votre projet, copiez le fichier d'environnement :
```bash
cp .env.example .env
```

2. Modifiez le fichier `.env` avec vos vraies clés :
```bash
VITE_SUPABASE_URL=https://votre-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=votre_anon_key_ici
```

### 4. Créer la table des contacts

1. Dans votre dashboard Supabase, allez dans **SQL Editor**
2. Cliquez sur "New query"
3. Copiez-collez le contenu du fichier `supabase/create_contacts_table.sql`
4. Cliquez sur "Run" pour exécuter le script

Le script va créer :
- ✅ Table `contacts` avec tous les champs nécessaires
- ✅ Index pour les performances 
- ✅ Trigger pour mettre à jour `updated_at`
- ✅ Politiques de sécurité (RLS)

### 5. Vérifier la configuration

1. Dans **Table Editor**, vous devriez voir la table `contacts`
2. Testez le formulaire de contact sur votre site
3. Vérifiez que les données apparaissent dans Supabase

## 🔒 Sécurité & Politiques RLS

Le script configure automatiquement les politiques suivantes :

| Action | Qui peut ? | Condition |
|--------|-----------|-----------|
| **INSERT** | Tout le monde | Formulaire public |
| **SELECT** | Administrateurs | Auth requis |
| **UPDATE** | Administrateurs | Auth requis |

## 📊 Structure de la table `contacts`

```sql
contacts (
  id              UUID PRIMARY KEY        -- ID unique
  name            VARCHAR(255) NOT NULL   -- Nom complet
  email           VARCHAR(255) NOT NULL   -- Email
  school          VARCHAR(255)            -- École (optionnel)
  phone           VARCHAR(50)             -- Téléphone (optionnel)
  message         TEXT NOT NULL           -- Message
  status          VARCHAR(20)             -- new|en_cours|traite
  created_at      TIMESTAMPTZ             -- Date création
  updated_at      TIMESTAMPTZ             -- Date modification
)
```

## 🎯 Utilisation dans l'application

Le service `contactService.js` utilise automatiquement la configuration Supabase :

```javascript
// Envoyer un contact
const result = await submitContact({
  name: "Jean Dupont",
  email: "jean@exemple.com", 
  school: "École Saint-Joseph",
  phone: "+221 77 123 45 67",
  message: "Bonjour, je souhaite une démo..."
});

// Récupérer les contacts (admin)
const contacts = await getContacts();

// Changer le statut
await updateContactStatus(contactId, 'en_cours');
```

## 🔧 Scripts SQL utiles

### Voir tous les contacts
```sql
SELECT * FROM contacts ORDER BY created_at DESC;
```

### Contacts par statut
```sql
SELECT status, COUNT(*) as total 
FROM contacts 
GROUP BY status;
```

### Contacts récents (7 jours)
```sql
SELECT * FROM contacts 
WHERE created_at >= NOW() - INTERVAL '7 days'
ORDER BY created_at DESC;
```

## 🚨 Dépannage

### Problème : "Invalid API key"
- Vérifiez que votre clé `VITE_SUPABASE_ANON_KEY` est correcte
- Redémarrez votre serveur de développement (`npm run dev`)

### Problème : "Table doesn't exist"
- Assurez-vous d'avoir exécuté le script SQL dans l'éditeur SQL
- Vérifiez dans **Table Editor** que la table `contacts` existe

### Problème : "RLS policy violation"
- Les politiques RLS sont activées par défaut
- L'insertion publique est autorisée pour le formulaire
- La lecture nécessite une authentification admin

### Problème : Variables d'environnement non chargées
- Les variables doivent commencer par `VITE_` pour Vite
- Redémarrez le serveur après modification du `.env`
- Vérifiez que le fichier `.env` est dans la racine du projet

## 📈 Prochaines étapes

1. **Authentification** : Ajouter un système de login admin
2. **Dashboard** : Interface pour gérer les contacts reçus
3. **Emails** : Notifications automatiques par email
4. **Webhooks** : Intégrations avec d'autres services

---

🎉 **Félicitations !** Votre formulaire de contact est maintenant connecté à Supabase et opérationnel !
