# Guide de mise en place du système de gestion des professeurs

## 📋 Étapes à suivre pour activer la gestion des professeurs

### 1. 🗄️ Mise à jour de la base de données

Exécutez le script SQL suivant dans votre base de données Supabase :

```sql
-- Exécutez le contenu du fichier teachers-schema.sql dans l'éditeur SQL de Supabase
```

Ou copiez-collez le contenu du fichier `teachers-schema.sql` dans l'interface SQL de Supabase.

### 2. ✅ Vérifications après installation

1. **Tables créées** :
   - ✓ `public.teachers` - Table principale des professeurs
   - ✓ `public.teacher_classes` - Table de liaison professeurs-classes

2. **Fonctions RPC créées** :
   - ✓ `get_next_teacher_number(user_uuid)` - Génération automatique des numéros de professeur

3. **Vues créées** :
   - ✓ `teachers_with_class_count` - Professeurs avec nombre de classes assignées
   - ✓ `teacher_stats` - Statistiques globales des professeurs

4. **Politiques de sécurité RLS** :
   - ✓ Chaque utilisateur ne peut voir que ses propres professeurs
   - ✓ Contrôle d'accès complet (SELECT, INSERT, UPDATE, DELETE)

### 3. 🎯 Fonctionnalités disponibles

Le système de gestion des professeurs offre :

#### **📊 Vue d'ensemble**
- Statistiques en temps réel (total, actifs, avec classes)
- Filtres par statut et type de contrat
- Recherche avancée (nom, prénom, matières, numéro)
- Basculement entre vue cartes et tableau

#### **👤 Gestion des professeurs**
- **Création** : Formulaire complet avec toutes les informations
- **Modification** : Édition de tous les champs
- **Suppression** : Suppression sécurisée avec confirmation
- **Profil détaillé** : Modal avec toutes les informations du professeur

#### **📋 Informations gérées**
- **Personnelles** : Nom, prénom, date/lieu de naissance, sexe
- **Contact** : Téléphone, email, adresse
- **Professionnelles** : Matières, diplôme, expérience, établissements précédents
- **Administratives** : Numéro employé, date d'embauche, salaire, contrat, statut
- **Classes** : Assignment multiple de classes

#### **🎨 Interface utilisateur**
- Design moderne et responsive
- Animations fluides (Framer Motion)
- Mode sombre/clair
- Interface intuitive similaire à la gestion des élèves

### 4. 🔗 Navigation

Après installation, les professeurs seront accessibles via :
- **Menu sidebar** : "Inscription Profs" → `/teachers/add`
- **Menu sidebar** : "Gestion Profs" → `/teachers`

### 5. 🔄 Intégration avec le système existant

Le système de gestion des professeurs s'intègre parfaitement avec :
- **Classes existantes** : Assignment automatique aux classes créées
- **Système d'authentification** : Chaque utilisateur gère ses propres professeurs
- **Design system** : Cohérent avec la gestion des élèves
- **Contextes** : Utilise les mêmes contextes (Auth, Sidebar, Theme)

### 6. 💾 Structure des données

```sql
-- Exemple de données d'un professeur
{
  "id": "uuid",
  "first_name": "Marie",
  "last_name": "DUPONT",
  "teacher_number": 1,
  "employee_id": "PROF20240001",
  "subject_specialties": "Mathématiques, Physique",
  "diploma": "Master en Mathématiques",
  "experience_years": 5,
  "contract_type": "cdi",
  "status": "active",
  "hire_date": "2024-01-15",
  "salary": 350000,
  "salary_type": "monthly",
  "phone": "+226 70 12 34 56",
  "email": "marie.dupont@ecole.bf",
  "assigned_classes": ["class-uuid-1", "class-uuid-2"],
  "user_id": "user-uuid"
}
```

### 7. 🚀 Prêt à utiliser !

Une fois la base de données mise à jour, le système est entièrement opérationnel. Vous pouvez :

1. **Naviguer** vers `/teachers/add` pour inscrire votre premier professeur
2. **Accéder** à `/teachers` pour gérer vos professeurs existants
3. **Explorer** toutes les fonctionnalités via l'interface intuitive

## 📞 Support

Si vous rencontrez des problèmes lors de l'installation :
1. Vérifiez que toutes les tables ont été créées correctement
2. Assurez-vous que les politiques RLS sont actives
3. Confirmez que les fonctions RPC sont disponibles

Le système de gestion des professeurs utilise exactement la même architecture que la gestion des élèves, garantissant une expérience cohérente et fiable.
