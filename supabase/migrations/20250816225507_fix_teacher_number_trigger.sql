-- =========================================
-- CORRECTION DU TRIGGER TEACHER_NUMBER
-- =========================================
-- Cette migration corrige le problème de la colonne teacher_number qui doit être générée automatiquement

-- 1. Créer un trigger pour générer automatiquement teacher_number
CREATE OR REPLACE FUNCTION generate_teacher_number()
RETURNS TRIGGER AS $$
DECLARE
  next_number INTEGER;
BEGIN
  -- Générer le prochain teacher_number pour cet utilisateur
  SELECT COALESCE(MAX(teacher_number), 0) + 1 
  INTO next_number
  FROM public.teachers 
  WHERE user_id = NEW.user_id;
  
  -- Assigner le numéro
  NEW.teacher_number := next_number;
  
  -- Générer teacher_sequence_id si pas fourni
  IF NEW.teacher_sequence_id IS NULL THEN
    SELECT COALESCE(MAX(teacher_sequence_id), -1) + 1 
    INTO NEW.teacher_sequence_id
    FROM public.teachers 
    WHERE user_id = NEW.user_id;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 2. Créer le trigger AVANT l'insertion
DROP TRIGGER IF EXISTS trigger_generate_teacher_number ON public.teachers;
CREATE TRIGGER trigger_generate_teacher_number
  BEFORE INSERT ON public.teachers
  FOR EACH ROW
  EXECUTE FUNCTION generate_teacher_number();

-- 3. Modifier temporairement teacher_number pour permettre NULL pendant la correction
ALTER TABLE public.teachers ALTER COLUMN teacher_number DROP NOT NULL;
ALTER TABLE public.teachers ALTER COLUMN teacher_sequence_id DROP NOT NULL;

-- 4. Corriger les enregistrements existants qui pourraient avoir teacher_number NULL
UPDATE public.teachers 
SET teacher_number = subquery.row_num
FROM (
  SELECT 
    id,
    ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY created_at) as row_num
  FROM public.teachers 
  WHERE teacher_number IS NULL
) subquery
WHERE public.teachers.id = subquery.id;

-- 5. Corriger teacher_sequence_id pour les enregistrements existants
UPDATE public.teachers 
SET teacher_sequence_id = subquery.seq_id
FROM (
  SELECT 
    id,
    ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY created_at) - 1 as seq_id
  FROM public.teachers 
  WHERE teacher_sequence_id IS NULL
) subquery
WHERE public.teachers.id = subquery.id;

-- 6. Remettre les contraintes NOT NULL après correction
ALTER TABLE public.teachers ALTER COLUMN teacher_number SET NOT NULL;
ALTER TABLE public.teachers ALTER COLUMN teacher_sequence_id SET NOT NULL;

-- 7. S'assurer que la contrainte unique existe
ALTER TABLE public.teachers DROP CONSTRAINT IF EXISTS unique_teacher_number_per_user;
ALTER TABLE public.teachers ADD CONSTRAINT unique_teacher_number_per_user UNIQUE (user_id, teacher_number);

ALTER TABLE public.teachers DROP CONSTRAINT IF EXISTS unique_teacher_sequence_per_user;
ALTER TABLE public.teachers ADD CONSTRAINT unique_teacher_sequence_per_user UNIQUE (user_id, teacher_sequence_id);

-- 8. Accorder les permissions sur la nouvelle fonction
GRANT EXECUTE ON FUNCTION generate_teacher_number() TO authenticated;

-- 9. Commentaire sur la fonction
COMMENT ON FUNCTION generate_teacher_number() IS 'Génère automatiquement teacher_number et teacher_sequence_id pour les nouveaux professeurs';

-- =========================================
-- VÉRIFICATIONS
-- =========================================

-- Vérifier que tous les teachers ont maintenant un teacher_number
DO $$
DECLARE
  null_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO null_count FROM public.teachers WHERE teacher_number IS NULL;
  
  IF null_count > 0 THEN
    RAISE WARNING 'Attention: % enregistrements avec teacher_number NULL trouvés', null_count;
  ELSE
    RAISE NOTICE 'Succès: Tous les enregistrements ont un teacher_number valide';
  END IF;
END $$;
