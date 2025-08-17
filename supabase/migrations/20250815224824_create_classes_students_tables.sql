-- Création des tables pour la gestion des classes et des élèves

-- Table des classes
CREATE TABLE IF NOT EXISTS public.classes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    name VARCHAR(100) NOT NULL,
    level VARCHAR(20) NOT NULL,
    school_year VARCHAR(20) NOT NULL DEFAULT '2024-2025',
    max_students INTEGER NOT NULL DEFAULT 30,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Contrainte d'unicité : une classe avec le même nom et année scolaire par utilisateur
    CONSTRAINT unique_class_per_user_year UNIQUE (user_id, name, school_year)
);

-- Table des élèves
CREATE TABLE IF NOT EXISTS public.students (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    class_id UUID REFERENCES public.classes(id) ON DELETE SET NULL,
    student_number INTEGER NOT NULL, -- Numéro d'élève incrémental par utilisateur
    first_name VARCHAR(50) NOT NULL,
    last_name VARCHAR(50) NOT NULL,
    birth_date DATE,
    gender VARCHAR(10) CHECK (gender IN ('Masculin', 'Féminin', 'Autre')),
    address TEXT,
    phone VARCHAR(20),
    email VARCHAR(255),
    emergency_contact_name VARCHAR(100),
    emergency_contact_phone VARCHAR(20),
    medical_notes TEXT,
    enrollment_date DATE NOT NULL DEFAULT CURRENT_DATE,
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'graduated', 'transferred')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Contrainte d'unicité : un numéro d'élève unique par utilisateur
    CONSTRAINT unique_student_number_per_user UNIQUE (user_id, student_number)
);

-- Index pour améliorer les performances
CREATE INDEX IF NOT EXISTS idx_classes_user_id ON public.classes(user_id);
CREATE INDEX IF NOT EXISTS idx_classes_level ON public.classes(level);
CREATE INDEX IF NOT EXISTS idx_classes_school_year ON public.classes(school_year);
CREATE INDEX IF NOT EXISTS idx_students_user_id ON public.students(user_id);
CREATE INDEX IF NOT EXISTS idx_students_class_id ON public.students(class_id);
CREATE INDEX IF NOT EXISTS idx_students_status ON public.students(status);
CREATE INDEX IF NOT EXISTS idx_students_last_name ON public.students(last_name);

-- Fonction pour mettre à jour la colonne updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers pour mettre à jour automatiquement updated_at
DROP TRIGGER IF EXISTS update_classes_updated_at ON public.classes;
CREATE TRIGGER update_classes_updated_at
    BEFORE UPDATE ON public.classes
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_students_updated_at ON public.students;
CREATE TRIGGER update_students_updated_at
    BEFORE UPDATE ON public.students
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Fonction pour générer le prochain numéro d'élève
CREATE OR REPLACE FUNCTION get_next_student_number(user_uuid UUID)
RETURNS INTEGER AS $$
DECLARE
    next_number INTEGER;
BEGIN
    SELECT COALESCE(MAX(student_number), 0) + 1
    INTO next_number
    FROM public.students
    WHERE user_id = user_uuid;
    
    RETURN next_number;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Politiques RLS (Row Level Security)

-- Activer RLS sur les tables
ALTER TABLE public.classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;

-- Politiques pour la table classes
DROP POLICY IF EXISTS "Users can view their own classes" ON public.classes;
CREATE POLICY "Users can view their own classes"
    ON public.classes FOR SELECT
    USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own classes" ON public.classes;
CREATE POLICY "Users can insert their own classes"
    ON public.classes FOR INSERT
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own classes" ON public.classes;
CREATE POLICY "Users can update their own classes"
    ON public.classes FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own classes" ON public.classes;
CREATE POLICY "Users can delete their own classes"
    ON public.classes FOR DELETE
    USING (auth.uid() = user_id);

-- Politiques pour la table students
DROP POLICY IF EXISTS "Users can view their own students" ON public.students;
CREATE POLICY "Users can view their own students"
    ON public.students FOR SELECT
    USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own students" ON public.students;
CREATE POLICY "Users can insert their own students"
    ON public.students FOR INSERT
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own students" ON public.students;
CREATE POLICY "Users can update their own students"
    ON public.students FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own students" ON public.students;
CREATE POLICY "Users can delete their own students"
    ON public.students FOR DELETE
    USING (auth.uid() = user_id);

-- Vue pour obtenir les statistiques des classes avec le nombre d'élèves
CREATE OR REPLACE VIEW public.class_stats AS
SELECT 
    c.*,
    COUNT(s.id) as student_count,
    COUNT(CASE WHEN s.status = 'active' THEN 1 END) as active_student_count
FROM public.classes c
LEFT JOIN public.students s ON c.id = s.class_id
GROUP BY c.id, c.user_id, c.name, c.level, c.school_year, c.max_students, c.description, c.created_at, c.updated_at;

-- Accorder les permissions nécessaires
GRANT SELECT ON public.class_stats TO authenticated;
GRANT EXECUTE ON FUNCTION get_next_student_number(UUID) TO authenticated;

-- Commentaires pour la documentation
COMMENT ON TABLE public.classes IS 'Table des classes scolaires';
COMMENT ON TABLE public.students IS 'Table des élèves';
COMMENT ON FUNCTION get_next_student_number(UUID) IS 'Génère le prochain numéro d''élève pour un utilisateur';
COMMENT ON VIEW public.class_stats IS 'Vue avec statistiques des classes incluant le nombre d''élèves';
