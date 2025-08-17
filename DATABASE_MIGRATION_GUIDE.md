# Guide de Migration Base de Données - Formulaire d'Inscription Élèves

## Vue d'ensemble

Cette migration complète met à jour la table `students` pour supporter tous les champs du formulaire d'inscription élèves avec :

- ✅ **Informations personnelles complètes** (lieu de naissance, etc.)
- ✅ **Contacts détaillés des parents** (prénom, nom, relation séparés)
- ✅ **Système d'ID séquentiel** (0, 1, 2, ... par utilisateur)
- ✅ **Compatibilité backward** avec l'ancien système
- ✅ **Performances optimisées** avec index appropriés

## Étapes d'Application

### 1. Connexion à Supabase

```bash
# Si vous utilisez Supabase CLI
supabase db reset
# ou appliquez directement via l'interface web
```

### 2. Exécuter la Migration

Copiez et exécutez le contenu de `complete-student-migration.sql` dans :
- **Supabase Dashboard** > SQL Editor
- Ou via CLI : `supabase db push`

### 3. Vérification

La migration inclut une requête de vérification à la fin qui liste toutes les colonnes de la table `students`.

## Structure de la Table Après Migration

### Champs Obligatoires
- `first_name` - Prénom élève ✅
- `last_name` - Nom élève ✅
- `date_of_birth` - Date de naissance ✅
- `gender` - Sexe (M/F) ✅
- `address` - Adresse complète ✅
- `class_id` - Classe assignée ✅
- `parent1_first_name` - Prénom parent 1 ✅
- `parent1_last_name` - Nom parent 1 ✅
- `parent1_relationship` - Relation parent 1 ✅
- `parent1_phone` - Téléphone parent 1 ✅

### Champs Optionnels
- `place_of_birth` - Lieu de naissance
- `student_phone` - Téléphone élève
- `student_email` - Email élève
- `parent1_email` - Email parent 1
- `parent2_*` - Toutes les infos du parent 2
- `medical_notes` - Notes médicales
- `allergies` - Allergies

### Champs Système
- `student_sequence_id` - ID séquentiel (0, 1, 2...)
- `student_number` - Numéro unique généré
- `status` - Statut (active, inactive, etc.)

## Compatibilité avec l'Ancien Code

La migration maintient la compatibilité avec l'ancien code via :

### Mapping Automatique dans la Vue
```sql
-- La vue students_with_class fait le mapping automatique
COALESCE(s.student_phone, s.phone) as student_phone,
COALESCE(s.student_email, s.email) as student_email,
COALESCE(s.date_of_birth, s.birth_date) as date_of_birth
```

### Champs Compatibles
- `phone` ↔ `student_phone`
- `email` ↔ `student_email` 
- `birth_date` ↔ `date_of_birth`
- `parent1_name` (généré depuis `parent1_first_name + parent1_last_name`)

## Code d'Application Mis à Jour

Le formulaire `StudentRegistration.jsx` envoie maintenant :

```javascript
const studentData = {
  // Champs de base
  first_name: formData.first_name,
  last_name: formData.last_name,
  date_of_birth: formData.date_of_birth,
  place_of_birth: formData.place_of_birth || null,
  gender: formData.gender,
  address: formData.address,
  
  // Contact élève
  student_phone: formData.student_phone || null,
  student_email: formData.student_email || null,
  
  // Parents détaillés
  parent1_first_name: formData.parent1_first_name,
  parent1_last_name: formData.parent1_last_name,
  parent1_relationship: formData.parent1_relationship,
  parent1_phone: formData.parent1_phone,
  parent1_email: formData.parent1_email || null,
  
  parent2_first_name: formData.parent2_first_name || null,
  parent2_last_name: formData.parent2_last_name || null,
  parent2_relationship: formData.parent2_relationship || null,
  parent2_phone: formData.parent2_phone || null,
  parent2_email: formData.parent2_email || null,
  
  // Médical
  medical_notes: formData.medical_notes || null,
  allergies: formData.allergies || null,
  
  // Système
  class_id: formData.class_id,
  user_id: user.id,
  
  // Compatibilité (optionnel)
  phone: formData.student_phone || null,
  email: formData.student_email || null,
  parent1_name: `${formData.parent1_first_name} ${formData.parent1_last_name}`,
  parent2_name: formData.parent2_first_name ? 
    `${formData.parent2_first_name} ${formData.parent2_last_name}` : null
};
```

## Fonctionnalités Ajoutées

### 1. ID Séquentiel Automatique
- Chaque utilisateur a ses élèves numérotés 0, 1, 2...
- Génération automatique via trigger
- Fonction `get_next_student_number(user_id)` pour l'interface

### 2. Vue Enrichie
- `students_with_class` inclut tous les champs
- Mapping automatique ancien/nouveau format
- `formatted_sequence_id` pour l'affichage (001, 002...)

### 3. Performances Optimisées
- Index sur les champs de recherche fréquents
- Contraintes de validation
- Documentation complète

## Test de la Migration

### 1. Vérifier les Colonnes
```sql
-- Exécutée automatiquement à la fin de la migration
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'students' 
ORDER BY ordinal_position;
```

### 2. Tester l'Insertion
```javascript
// Depuis l'application, tester l'inscription d'un élève
// avec tous les champs remplis
```

### 3. Vérifier l'ID Séquentiel
```sql
SELECT 
  student_sequence_id, 
  first_name, 
  last_name, 
  user_id 
FROM students 
ORDER BY user_id, student_sequence_id;
```

## Rollback (si nécessaire)

Si la migration pose des problèmes :

1. **Supprimer les nouvelles colonnes** (attention aux données) :
```sql
ALTER TABLE students 
DROP COLUMN place_of_birth,
DROP COLUMN student_phone,
-- ... autres colonnes
```

2. **Restaurer depuis backup** Supabase

## Support

- Les logs d'erreur sont dans la console du navigateur
- Les erreurs SQL sont visibles dans Supabase Dashboard
- Tous les champs sont optionnels sauf les obligatoires marqués ✅

## Prochaines Étapes

1. ✅ Migration appliquée
2. ✅ Code application adapté  
3. 🔄 Tests fonctionnels
4. 📊 Optionnel : Mise en place de Supabase Realtime
5. 🎨 Optionnel : Améliorations UI/UX
