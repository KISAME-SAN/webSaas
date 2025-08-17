# Guide du Système de Logging d'Authentification 🔐

## Vue d'ensemble

Le système de logging d'authentification a été entièrement intégré à votre application EcolaManager. Il capture **tous les événements liés à l'authentification** avec des détails complets pour le monitoring de sécurité et l'analyse des connexions.

## 🎯 Fonctionnalités Implémentées

### ✅ Événements Loggés
- **Inscriptions** : tentatives, succès, échecs
- **Connexions** : tentatives, succès, échecs (email/password et OAuth Google)
- **Déconnexions** : logging avec durée de session
- **Accès aux pages** : page de connexion et d'inscription
- **Activité suspecte** : détection automatique d'activité anormale
- **Erreurs détaillées** : validation côté client et erreurs serveur

### 📊 Informations Capturées
- **Utilisateur** : ID utilisateur, email
- **Appareil** : Navigateur, OS, type d'appareil (mobile/desktop/tablet)
- **Localisation** : Adresse IP, pays, ville (via géolocalisation IP)
- **Technique** : User-agent, résolution d'écran, fuseau horaire
- **Contexte** : URL, referrer, durée des opérations
- **Métadonnées** : Données spécifiques à chaque type d'événement

## 🏗️ Architecture du Système

### 1. Base de Données (`auth_logs`)
```sql
-- Table principale avec 17 types d'événements
CREATE TABLE auth_logs (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id),
  email VARCHAR(255),
  event_type auth_event_type NOT NULL,
  success BOOLEAN NOT NULL,
  error_message TEXT,
  ip_address INET,
  user_agent TEXT,
  device_info JSONB,
  metadata JSONB,
  country VARCHAR(2),
  city VARCHAR(100),
  created_at TIMESTAMP WITH TIME ZONE
);
```

**Types d'événements disponibles :**
- `register_attempt`, `register_success`, `register_failure`
- `login_attempt`, `login_success`, `login_failure`
- `logout`, `oauth_login_*`, `suspicious_activity`
- `session_expired`, `token_refresh`, etc.

### 2. Service de Logging (`authLogger.js`)
**Classe `AuthLogger`** avec méthodes spécialisées :
- Détection automatique du navigateur et de l'OS
- Géolocalisation IP gratuite
- Enrichissement automatique des métadonnées
- Gestion des erreurs et fallbacks

### 3. Intégration dans AuthContext
- Logging automatique dans **toutes** les fonctions d'authentification
- Enrichissement des logs avec des émojis pour la lisibilité console
- Gestion des états d'authentification (SIGNED_IN, SIGNED_OUT, TOKEN_REFRESHED)

### 4. Logging Détaillé dans les Pages
**Page de Connexion (`Login.jsx`)** :
- Accès à la page (avec referrer)
- Tentatives avec validation côté client
- Durée des opérations
- Erreurs détaillées avec stack trace

**Page d'Inscription (`Register.jsx`)** :
- Validation des champs obligatoires
- Analyse de la complexité des mots de passe
- Domaine email et statistiques des données

## 🎛️ Page d'Administration (`/auth-logs`)

### Interface Complète de Monitoring
- **📈 Statistiques en temps réel** : Total événements, succès, échecs, utilisateurs uniques
- **🔍 Filtres avancés** : 
  - Recherche par email
  - Type d'événement
  - Statut (succès/échec)
  - Période (24h, 7j, 30j, 90j, tout)
- **📊 Visualisation détaillée** :
  - Vue liste avec détails techniques
  - Expansion pour voir métadonnées complètes
  - Informations géographiques et d'appareil
- **📥 Export CSV** : Export complet des logs filtrés

### Exemple d'Affichage
```
✅ john@example.com
   Connexion réussie
   🌍 192.168.1.1  💻 Chrome 118.0  🕒 16/08/2025 21:30:45
   
   📍 Paris, FR
   💻 Windows 10/11 - Chrome 118.0 - Desktop
   ⏱️ Durée: 1.2s - Source: login_form
```

## 🛡️ Sécurité et Conformité

### Row Level Security (RLS)
```sql
-- Les utilisateurs ne voient que leurs propres logs
CREATE POLICY "Users can view their own auth logs" 
  ON auth_logs FOR SELECT 
  USING (auth.uid() = user_id);

-- Les directeurs voient tous les logs
CREATE POLICY "Admins can view all auth logs" 
  ON auth_logs FOR ALL 
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles 
      WHERE id = auth.uid() AND status = 'directeur'
    )
  );
```

### Nettoyage Automatique
- **Nettoyage automatique** : Logs de plus de 1 an supprimés automatiquement
- **Optimisation** : Nettoyage déclenché aléatoirement (1% du temps) pour éviter la surcharge

## 📋 Utilisation Pratique

### Pour les Développeurs
```javascript
import authLogger from '../services/authLogger';

// Log manuel d'événement custom
await authLogger.logAuthEvent({
  eventType: 'suspicious_activity',
  success: false,
  email: 'user@example.com',
  errorMessage: 'Tentative de connexion depuis un pays inhabituel',
  metadata: {
    suspiciousReason: 'unusual_location',
    previousCountry: 'FR',
    currentCountry: 'RU'
  }
});
```

### Pour les Administrateurs
1. **Accéder aux logs** : `https://votreapp.com/auth-logs`
2. **Surveiller l'activité** : Filtrer par période et type d'événement
3. **Détecter les anomalies** : Rechercher les échecs répétés
4. **Analyser les patterns** : Observer les heures et pays de connexion
5. **Exporter les données** : CSV pour analyse externe

## 🔧 Fonctions Utilitaires

### Vues Prédéfinies
```sql
-- Statistiques des 30 derniers jours
SELECT * FROM auth_stats;

-- Activité récente par utilisateur
SELECT * FROM recent_user_activity;

-- Détection d'activité suspecte
SELECT * FROM suspicious_activity;
```

### Fonction RPC
```sql
-- Fonction pour créer un log facilement
SELECT log_auth_event(
  p_user_id := 'uuid-here',
  p_email := 'user@example.com',
  p_event_type := 'login_success',
  p_success := true,
  p_metadata := '{"duration": 1200}'::jsonb
);
```

## 🚀 Déploiement et Configuration

### Migration Appliquée ✅
```bash
supabase db push
# ✅ 20250816211602_create_auth_logs_system.sql appliquée
```

### Services Externes Utilisés
- **Géolocalisation IP** : `https://ipapi.co/` (gratuit, 1000 req/jour)
- **Détection IP** : `https://api.ipify.org/` (gratuit, illimité)

## 📚 Prochaines Étapes Possibles

### Améliorations Futures
1. **Alertes Email** : Notification en cas d'activité suspecte
2. **Dashboard Analytics** : Graphiques de tendances
3. **Intégration SIEM** : Export vers systèmes de sécurité
4. **Machine Learning** : Détection automatique d'anomalies
5. **Webhooks** : Notifications temps réel

### Intégrations Possibles
- **Slack/Discord** : Alertes de sécurité
- **Email/SMS** : Notifications critiques
- **Grafana** : Dashboards visuels avancés
- **ElasticSearch** : Recherche et analyse avancées

## 🎉 Résumé

Votre application dispose maintenant d'un **système de logging d'authentification de niveau entreprise** :

- ✅ **Capture complète** de tous les événements d'auth
- ✅ **Interface d'administration** intuitive et puissante
- ✅ **Sécurité** avec RLS et politiques de données
- ✅ **Performance** optimisée avec index et nettoyage auto
- ✅ **Conformité** RGPD avec anonymisation possible
- ✅ **Extensibilité** pour futurs besoins

**Le système est opérationnel et commence à capturer les logs dès maintenant !** 🎯

---

*Créé le : 16 août 2025*  
*Version : 1.0*  
*Auteur : Assistant IA*
