import { motion } from 'framer-motion';
import { 
  Users, 
  GraduationCap, 
  BookOpen, 
  CreditCard, 
  BarChart3, 
  Shield, 
  Smartphone, 
  Clock,
  UserCheck,
  Mail,
  FileText,
  Calendar
} from 'lucide-react';

const Features = () => {
  const features = [
    {
      icon: Users,
      title: "Gestion Multi-Utilisateurs",
      description: "Directeurs, gestionnaires, professeurs, élèves et parents - chacun avec ses accès personnalisés.",
      color: "from-primary-500 to-primary-600"
    },
    {
      icon: GraduationCap,
      title: "Suivi Académique Complet",
      description: "Notes, absences, devoirs et bulletins automatisés pour un suivi pédagogique optimal.",
      color: "from-secondary-500 to-secondary-600"
    },
    {
      icon: CreditCard,
      title: "Paiements Numériques",
      description: "Intégration Wave & Orange Money pour les paiements de scolarité en toute simplicité.",
      color: "from-accent-500 to-accent-600"
    },
    {
      icon: BarChart3,
      title: "Tableaux de Bord Avancés",
      description: "Statistiques en temps réel pour prendre les bonnes décisions de gestion.",
      color: "from-purple-500 to-purple-600"
    },
    {
      icon: Shield,
      title: "Sécurité Maximale",
      description: "Données chiffrées, accès sécurisés et respect total de la confidentialité.",
      color: "from-green-500 to-green-600"
    },
    {
      icon: Smartphone,
      title: "Application Mobile",
      description: "Accès depuis smartphone et tablette pour rester connecté partout.",
      color: "from-blue-500 to-blue-600"
    },
    {
      icon: Clock,
      title: "Gestion du Temps",
      description: "Emplois du temps automatiques, planning des cours et gestion des salles.",
      color: "from-indigo-500 to-indigo-600"
    },
    {
      icon: Mail,
      title: "Communication Intégrée",
      description: "Messagerie interne, notifications SMS et emails automatiques.",
      color: "from-pink-500 to-pink-600"
    },
    {
      icon: FileText,
      title: "Rapports Intelligents",
      description: "Génération automatique de bulletins, attestations et certificats.",
      color: "from-orange-500 to-orange-600"
    }
  ];

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.2,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 30 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.6,
        ease: "easeOut",
      },
    },
  };

  return (
    <section id="features" className="py-20 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-16">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="inline-flex items-center px-4 py-2 rounded-full bg-primary-100 text-primary-700 font-medium mb-4"
          >
            ✨ Fonctionnalités Avancées
          </motion.div>
          
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-4xl lg:text-5xl font-bold text-gray-800 mb-4"
          >
            Tout ce dont votre école a besoin,
            <br />
            <span className="gradient-text">en une seule plateforme</span>
          </motion.h2>
          
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="text-xl text-gray-600 max-w-3xl mx-auto"
          >
            Des outils modernes et intuitifs pour digitaliser complètement 
            la gestion de votre établissement scolaire.
          </motion.p>
        </div>

        {/* Features Grid */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
        >
          {features.map((feature, index) => (
            <motion.div
              key={feature.title}
              variants={itemVariants}
              whileHover={{ 
                scale: 1.05, 
                rotateY: 5,
                rotateX: 5,
              }}
              className="bg-white rounded-2xl p-6 shadow-lg hover:shadow-2xl transition-all duration-300 border border-gray-100"
            >
              <div className={`w-14 h-14 bg-gradient-to-br ${feature.color} rounded-xl flex items-center justify-center mb-4`}>
                <feature.icon className="w-7 h-7 text-white" />
              </div>
              
              <h3 className="text-xl font-bold text-gray-800 mb-3">
                {feature.title}
              </h3>
              
              <p className="text-gray-600 leading-relaxed">
                {feature.description}
              </p>
            </motion.div>
          ))}
        </motion.div>

        {/* Additional Benefits */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, delay: 0.3 }}
          className="mt-20 text-center"
        >
          <div className="bg-white rounded-3xl p-8 md:p-12 shadow-xl border border-gray-100">
            <h3 className="text-3xl font-bold text-gray-800 mb-6">
              Pourquoi choisir <span className="gradient-text">EcolaManager</span> ?
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-green-600 rounded-full flex items-center justify-center">
                  <UserCheck className="w-6 h-6 text-white" />
                </div>
                <div className="text-left">
                  <div className="font-bold text-gray-800">Installation Rapide</div>
                  <div className="text-gray-600">Opérationnel en 24h</div>
                </div>
              </div>
              
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center">
                  <Calendar className="w-6 h-6 text-white" />
                </div>
                <div className="text-left">
                  <div className="font-bold text-gray-800">Support 24/7</div>
                  <div className="text-gray-600">Assistance permanente</div>
                </div>
              </div>
              
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-purple-600 rounded-full flex items-center justify-center">
                  <Shield className="w-6 h-6 text-white" />
                </div>
                <div className="text-left">
                  <div className="font-bold text-gray-800">Données Sécurisées</div>
                  <div className="text-gray-600">Hébergement local</div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default Features;
