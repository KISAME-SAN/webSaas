import { motion } from 'framer-motion';
import { 
  Users, 
  Award, 
  Globe, 
  Heart,
  CheckCircle,
  TrendingUp
} from 'lucide-react';

const About = () => {
  const stats = [
    { value: "10,000+", label: "Écoles partenaires", icon: Users },
    { value: "500,000+", label: "Élèves gérés", icon: TrendingUp },
    { value: "15", label: "Pays en Afrique", icon: Globe },
    { value: "99.9%", label: "Disponibilité", icon: CheckCircle },
  ];

  const values = [
    {
      icon: Heart,
      title: "Passion pour l'éducation",
      description: "Nous croyons fermement que l'éducation est le fondement du développement de l'Afrique."
    },
    {
      icon: Award,
      title: "Excellence technique",
      description: "Des solutions robustes développées avec les dernières technologies pour garantir performance et sécurité."
    },
    {
      icon: Users,
      title: "Proximité client",
      description: "Un support local en français et dans les langues locales pour accompagner chaque école."
    }
  ];

  return (
    <section id="about" className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-16">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="inline-flex items-center px-4 py-2 rounded-full bg-gradient-to-r from-primary-100 to-secondary-100 text-primary-700 font-medium mb-4"
          >
            🏫 À Propos de Nous
          </motion.div>
          
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-4xl lg:text-5xl font-bold text-gray-800 mb-6"
          >
            Révolutionner l'éducation
            <br />
            <span className="gradient-text">en Afrique</span>
          </motion.h2>
          
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="text-xl text-gray-600 max-w-3xl mx-auto"
          >
            EcolaManager est née de la conviction que chaque école africaine mérite des outils 
            de gestion modernes et accessibles. Notre mission est de digitaliser l'éducation 
            pour libérer le potentiel de chaque apprenant.
          </motion.p>
        </div>

        {/* Story Section */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center mb-20"
        >
          <div>
            <h3 className="text-3xl font-bold text-gray-800 mb-6">
              Notre Histoire
            </h3>
            <div className="space-y-4 text-gray-600">
              <p>
                Fondée en 2023 par une équipe d'ingénieurs et d'éducateurs passionnés, 
                EcolaManager est née du constat que les écoles africaines manquaient 
                d'outils numériques adaptés à leurs réalités.
              </p>
              <p>
                Après avoir visité plus de 200 établissements dans 5 pays, nous avons 
                développé une solution qui comprend les défis spécifiques de l'éducation 
                en Afrique : connectivité variable, diversité des systèmes de paiement, 
                multilinguisme, et contraintes budgétaires.
              </p>
              <p>
                Aujourd'hui, nous sommes fiers d'accompagner plus de 10,000 écoles dans 
                leur transformation numérique, touchant la vie de plus d'un demi-million d'élèves.
              </p>
            </div>
          </div>
          
          <div className="relative">
            <motion.div
              animate={{ rotate: [0, 360] }}
              transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
              className="absolute inset-0 bg-gradient-to-r from-primary-100 to-secondary-100 rounded-3xl opacity-30"
            />
            <div className="relative bg-white rounded-3xl p-8 shadow-xl border border-gray-100">
              <div className="grid grid-cols-2 gap-4">
                {stats.map((stat, index) => (
                  <motion.div
                    key={stat.label}
                    whileHover={{ scale: 1.05 }}
                    className="text-center p-4 bg-gradient-to-br from-primary-50 to-secondary-50 rounded-2xl"
                  >
                    <div className="w-12 h-12 mx-auto mb-2 bg-gradient-to-br from-primary-500 to-secondary-500 rounded-xl flex items-center justify-center">
                      <stat.icon className="w-6 h-6 text-white" />
                    </div>
                    <div className="text-2xl font-bold text-gray-800">{stat.value}</div>
                    <div className="text-sm text-gray-600">{stat.label}</div>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </motion.div>

        {/* Values Section */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, delay: 0.2 }}
        >
          <h3 className="text-3xl font-bold text-gray-800 text-center mb-12">
            Nos Valeurs
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {values.map((value, index) => (
              <motion.div
                key={value.title}
                whileHover={{ scale: 1.05, rotateY: 5 }}
                className="text-center p-8 bg-gradient-to-br from-white to-gray-50 rounded-3xl shadow-lg border border-gray-100"
              >
                <div className="w-16 h-16 mx-auto mb-6 bg-gradient-to-br from-primary-500 to-secondary-500 rounded-2xl flex items-center justify-center">
                  <value.icon className="w-8 h-8 text-white" />
                </div>
                <h4 className="text-xl font-bold text-gray-800 mb-4">{value.title}</h4>
                <p className="text-gray-600 leading-relaxed">{value.description}</p>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* CTA Section */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, delay: 0.4 }}
          className="text-center mt-20"
        >
          <div className="bg-gradient-to-r from-primary-600 to-secondary-600 rounded-3xl p-12 text-white">
            <h3 className="text-3xl font-bold mb-4">
              Rejoignez la révolution éducative
            </h3>
            <p className="text-xl text-primary-100 mb-8 max-w-2xl mx-auto">
              Découvrez comment EcolaManager peut transformer la gestion de votre école 
              et améliorer l'expérience éducative de vos élèves.
            </p>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="bg-white text-primary-600 px-8 py-4 rounded-xl font-semibold text-lg shadow-lg hover:shadow-xl transition-all duration-300"
            >
              Demander une démo
            </motion.button>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default About;
