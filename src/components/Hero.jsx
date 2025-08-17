import { motion } from 'framer-motion';
import { ArrowRight, Play, Star, Users, TrendingUp } from 'lucide-react';

const Hero = () => {
  const stats = [
    { icon: Users, value: "10K+", label: "Écoles partenaires" },
    { icon: Star, value: "4.9", label: "Note moyenne" },
    { icon: TrendingUp, value: "98%", label: "Satisfaction client" },
  ];

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.2,
        delayChildren: 0.3,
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
    <section className="min-h-screen gradient-bg flex items-center pt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="text-center"
        >
          {/* Badge */}
          <motion.div
            variants={itemVariants}
            className="inline-flex items-center px-4 py-2 rounded-full bg-white/20 backdrop-blur-sm border border-white/30 text-primary-700 font-medium mb-8"
          >
            🎓 Nouvelle génération de gestion scolaire
          </motion.div>

          {/* Main Title */}
          <motion.h1
            variants={itemVariants}
            className="text-5xl lg:text-7xl font-bold mb-6 leading-tight"
          >
            <span className="gradient-text">Gérez votre école</span>
            <br />
            <span className="text-gray-800">avec simplicité</span>
          </motion.h1>

          {/* Subtitle */}
          <motion.p
            variants={itemVariants}
            className="text-xl lg:text-2xl text-gray-600 mb-12 max-w-3xl mx-auto leading-relaxed"
          >
            Fini les complications ! Notre plateforme moderne révolutionne la gestion 
            des écoles privées avec des outils intuitifs et puissants.
          </motion.p>

          {/* CTA Buttons */}
          <motion.div
            variants={itemVariants}
            className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-16"
          >
            <motion.button
              whileHover={{ scale: 1.05, boxShadow: "0 20px 40px rgba(14, 165, 233, 0.4)" }}
              whileTap={{ scale: 0.95 }}
              className="bg-gradient-to-r from-primary-500 to-secondary-500 text-white px-8 py-4 rounded-xl font-semibold text-lg flex items-center gap-2 shadow-lg"
            >
              Commencer gratuitement
              <ArrowRight className="w-5 h-5" />
            </motion.button>
            
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="flex items-center gap-2 px-8 py-4 rounded-xl font-semibold text-lg text-gray-700 hover:text-primary-600 transition-colors"
            >
              <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-md">
                <Play className="w-5 h-5 text-primary-500 ml-1" />
              </div>
              Voir la démo
            </motion.button>
          </motion.div>

          {/* Stats */}
          <motion.div
            variants={itemVariants}
            className="grid grid-cols-1 sm:grid-cols-3 gap-8 mb-16"
          >
            {stats.map((stat, index) => (
              <motion.div
                key={stat.label}
                whileHover={{ scale: 1.05 }}
                className="flex flex-col items-center p-6 bg-white/40 backdrop-blur-sm rounded-2xl border border-white/50"
              >
                <div className="w-12 h-12 bg-gradient-to-br from-primary-500 to-secondary-500 rounded-xl flex items-center justify-center mb-3">
                  <stat.icon className="w-6 h-6 text-white" />
                </div>
                <div className="text-3xl font-bold text-gray-800 mb-1">{stat.value}</div>
                <div className="text-gray-600 font-medium">{stat.label}</div>
              </motion.div>
            ))}
          </motion.div>

          {/* Hero Image/Animation */}
          <motion.div
            variants={itemVariants}
            className="relative"
          >
            <motion.div
              animate={{ 
                y: [0, -20, 0],
              }}
              transition={{
                duration: 4,
                repeat: Infinity,
                repeatType: "reverse",
              }}
              className="relative max-w-4xl mx-auto"
            >
              <div className="bg-white rounded-3xl shadow-2xl p-8 mx-4">
                <div className="grid grid-cols-3 gap-4 mb-6">
                  <div className="h-4 bg-gradient-to-r from-primary-200 to-primary-300 rounded-full"></div>
                  <div className="h-4 bg-gradient-to-r from-secondary-200 to-secondary-300 rounded-full"></div>
                  <div className="h-4 bg-gradient-to-r from-accent-200 to-accent-300 rounded-full"></div>
                </div>
                
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="h-20 bg-gradient-to-br from-primary-100 to-primary-200 rounded-xl flex items-center justify-center">
                    <Users className="w-8 h-8 text-primary-600" />
                  </div>
                  <div className="h-20 bg-gradient-to-br from-secondary-100 to-secondary-200 rounded-xl flex items-center justify-center">
                    <TrendingUp className="w-8 h-8 text-secondary-600" />
                  </div>
                  <div className="h-20 bg-gradient-to-br from-accent-100 to-accent-200 rounded-xl flex items-center justify-center">
                    <Star className="w-8 h-8 text-accent-600" />
                  </div>
                  <div className="h-20 bg-gradient-to-br from-primary-100 to-secondary-200 rounded-xl flex items-center justify-center">
                    <Play className="w-8 h-8 text-primary-600" />
                  </div>
                </div>
              </div>

              {/* Floating Elements */}
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
                className="absolute -top-4 -right-4 w-16 h-16 bg-gradient-to-br from-secondary-400 to-accent-400 rounded-2xl opacity-80"
              />
              <motion.div
                animate={{ rotate: -360 }}
                transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
                className="absolute -bottom-4 -left-4 w-12 h-12 bg-gradient-to-br from-primary-400 to-secondary-400 rounded-full opacity-80"
              />
            </motion.div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
};

export default Hero;
