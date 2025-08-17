-- Aligner la table public.students avec les champs du formulaire d'inscription élèves
-- Date: 2025-08-16 00:25:00

-- 1) Renommer birth_date -> date_of_birth si nécessaire, ou créer la colonne si elle n'existe pas
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema='public' AND table_name='students' AND column_name='birth_date'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema='public' AND table_name='students' AND column_name='date_of_birth'
  ) THEN
    EXECUTE 'ALTER TABLE public.students RENAME COLUMN birth_date TO date_of_birth';
  END IF;
END$$;

ALTER TABLE public.students 
  ADD COLUMN IF NOT EXISTS date_of_birth DATE;

-- 2) Colonnes manquantes utilisées par le formulaire
ALTER TABLE public.students 
  ADD COLUMN IF NOT EXISTS allergies TEXT,
  ADD COLUMN IF NOT EXISTS parent1_phone VARCHAR(20),
  ADD COLUMN IF NOT EXISTS parent1_email VARCHAR(255),
  ADD COLUMN IF NOT EXISTS parent2_phone VARCHAR(20),
  ADD COLUMN IF NOT EXISTS parent2_email VARCHAR(255),
  ADD COLUMN IF NOT EXISTS parent1_name VARCHAR(200),
  ADD COLUMN IF NOT EXISTS parent2_name VARCHAR(200);

-- 3) Harmoniser la contrainte de gender avec les valeurs 'M' / 'F' (et 'Autre')
DO $$
BEGIN
  -- Supprimer la contrainte de CHECK existante si elle existe
  IF EXISTS (
    SELECT 1 FROM pg_constraint c
    JOIN pg_class t ON c.conrelid = t.oid
    JOIN pg_namespace n ON n.oid = t.relnamespace
    WHERE n.nspname = 'public' AND t.relname = 'students' AND c.conname = 'students_gender_check'
  ) THEN
    EXECUTE 'ALTER TABLE public.students DROP CONSTRAINT students_gender_check';
  END IF;
END$$;

ALTER TABLE public.students 
  ADD CONSTRAINT students_gender_check CHECK (gender IN ('M', 'F', 'Autre') OR gender IS NULL);

-- 4) Assurer la présence de student_sequence_id (déjà ajouté dans migration précédente) et des index
ALTER TABLE public.students 
  ADD COLUMN IF NOT EXISTS student_sequence_id INTEGER;

CREATE INDEX IF NOT EXISTS idx_students_sequence_id ON public.students(student_sequence_id);

-- 5) Définir un trigger pour alimenter automatiquement student_number si non fourni
--    (séquence simple: max(student_number) par user + 1)
CREATE OR REPLACE FUNCTION public.set_student_number()
RETURNS TRIGGER AS $$
DECLARE
  next_num INTEGER;
BEGIN
  IF NEW.student_number IS NULL THEN
    SELECT COALESCE(MAX(student_number), 0) + 1 INTO next_num
    FROM public.students WHERE user_id = NEW.user_id;
    NEW.student_number := next_num;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_set_student_number ON public.students;
CREATE TRIGGER trg_set_student_number
  BEFORE INSERT ON public.students
  FOR EACH ROW
  EXECUTE FUNCTION public.set_student_number();

-- 6) Commentaires
COMMENT ON CONSTRAINT students_gender_check ON public.students IS 'Contraintes de valeurs pour gender adaptées au formulaire (M, F, Autre)';
COMMENT ON FUNCTION public.set_student_number() IS 'Renseigne automatiquement student_number si absent (max + 1 par user)';
