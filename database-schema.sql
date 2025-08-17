-- =========================================
-- SCHEMA BASE DE DONNÉES ECOLAMANAGER
-- =========================================

-- Table Classes
-- Chaque utilisateur a ses propres classes
CREATE TABLE public.classes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  level VARCHAR(50) NOT NULL, -- CP, CE1, CE2, CM1, CM2, 6e, 5e, etc.
  school_year VARCHAR(20) NOT NULL, -- 2024-2025
  max_students INTEGER DEFAULT 30,
  description TEXT,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  
  -- Contrainte unique pour éviter les doublons par utilisateur
  UNIQUE(user_id, name, school_year)
);

-- Table Élèves
-- Chaque utilisateur a ses propres élèves avec ID immuable
CREATE TABLE public.students (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY, -- ID unique immuable
  student_number VARCHAR(20) UNIQUE NOT NULL, -- Numéro étudiant unique (auto-généré)
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  date_of_birth DATE NOT NULL,
  gender VARCHAR(10) CHECK (gender IN ('M', 'F', 'Autre')),
  address TEXT,
  postal_code VARCHAR(10),
  city VARCHAR(100),
  phone VARCHAR(20),
  email VARCHAR(255),
  
  -- Parents/Tuteurs
  parent1_name VARCHAR(200),
  parent1_phone VARCHAR(20),
  parent1_email VARCHAR(255),
  parent2_name VARCHAR(200),
  parent2_phone VARCHAR(20),
  parent2_email VARCHAR(255),
  
  -- Informations médicales
  medical_notes TEXT,
  allergies TEXT,
  
  -- Classe et propriétaire
  class_id UUID REFERENCES public.classes(id) ON DELETE SET NULL,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- Dates
  enrollment_date DATE DEFAULT CURRENT_DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- =========================================
-- SÉCURITÉ RLS (ROW LEVEL SECURITY)
-- =========================================

-- Activer RLS sur les tables
ALTER TABLE public.classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;

-- Policies pour les classes - Chaque utilisateur ne voit que ses classes
CREATE POLICY "Users can view own classes" ON public.classes
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own classes" ON public.classes
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own classes" ON public.classes
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own classes" ON public.classes
  FOR DELETE USING (auth.uid() = user_id);

-- Policies pour les élèves - Chaque utilisateur ne voit que ses élèves
CREATE POLICY "Users can view own students" ON public.students
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own students" ON public.students
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own students" ON public.students
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own students" ON public.students
  FOR DELETE USING (auth.uid() = user_id);

-- =========================================
-- FONCTIONS ET TRIGGERS
-- =========================================

-- Fonction pour générer automatiquement le numéro étudiant
CREATE OR REPLACE FUNCTION generate_student_number()
RETURNS TRIGGER AS $$
BEGIN
  -- Génère un numéro étudiant unique au format: ST + année + 6 chiffres
  NEW.student_number := 'ST' || EXTRACT(YEAR FROM CURRENT_DATE)::text || 
                       LPAD((EXTRACT(EPOCH FROM NOW())::bigint % 1000000)::text, 6, '0');
  
  -- S'assurer de l'unicité
  WHILE EXISTS (SELECT 1 FROM public.students WHERE student_number = NEW.student_number) LOOP
    NEW.student_number := 'ST' || EXTRACT(YEAR FROM CURRENT_DATE)::text || 
                         LPAD((EXTRACT(EPOCH FROM NOW())::bigint % 1000000 + FLOOR(RANDOM() * 1000))::text, 6, '0');
  END LOOP;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger pour générer automatiquement le numéro étudiant
CREATE TRIGGER trigger_generate_student_number
  BEFORE INSERT ON public.students
  FOR EACH ROW
  EXECUTE FUNCTION generate_student_number();

-- Fonction pour mettre à jour updated_at automatiquement
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = TIMEZONE('utc'::text, NOW());
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers pour updated_at
CREATE TRIGGER update_classes_updated_at
  BEFORE UPDATE ON public.classes
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_students_updated_at
  BEFORE UPDATE ON public.students
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- =========================================
-- INDEX POUR PERFORMANCES
-- =========================================

-- Index pour les classes
CREATE INDEX idx_classes_user_id ON public.classes(user_id);
CREATE INDEX idx_classes_school_year ON public.classes(school_year);

-- Index pour les élèves
CREATE INDEX idx_students_user_id ON public.students(user_id);
CREATE INDEX idx_students_class_id ON public.students(class_id);
CREATE INDEX idx_students_student_number ON public.students(student_number);
CREATE INDEX idx_students_last_name ON public.students(last_name);

-- =========================================
-- VUES UTILES
-- =========================================

-- Vue pour les statistiques des classes
CREATE VIEW public.class_stats AS
SELECT 
  c.id as class_id,
  c.name as class_name,
  c.level,
  c.school_year,
  c.max_students,
  COUNT(s.id) as current_students,
  c.max_students - COUNT(s.id) as available_spots,
  c.user_id
FROM public.classes c
LEFT JOIN public.students s ON c.id = s.class_id
GROUP BY c.id, c.name, c.level, c.school_year, c.max_students, c.user_id;

-- Vue pour les élèves avec informations de classe
CREATE VIEW public.students_with_class AS
SELECT 
  s.*,
  c.name as class_name,
  c.level as class_level,
  c.school_year
FROM public.students s
LEFT JOIN public.classes c ON s.class_id = c.id;

-- =========================================
-- DONNÉES DE TEST (OPTIONNEL)
-- =========================================

-- Exemples de classes (remplacez USER_ID par un vrai UUID utilisateur)
-- INSERT INTO public.classes (name, level, school_year, user_id) VALUES
-- ('CP-A', 'CP', '2024-2025', 'YOUR_USER_ID'),
-- ('CE1-B', 'CE1', '2024-2025', 'YOUR_USER_ID'),
-- ('CM2-C', 'CM2', '2024-2025', 'YOUR_USER_ID');

-- =========================================
-- PERMISSIONS
-- =========================================

-- Autoriser l'accès aux utilisateurs authentifiés
GRANT ALL ON public.classes TO authenticated;
GRANT ALL ON public.students TO authenticated;
GRANT ALL ON public.class_stats TO authenticated;
GRANT ALL ON public.students_with_class TO authenticated;

-- Autoriser l'usage des séquences
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO authenticated;
