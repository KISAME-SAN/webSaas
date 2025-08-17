import { motion } from 'framer-motion';
import { Check, Star, Crown, Zap, ArrowRight } from 'lucide-react';

const Pricing = () => {
  const plans = [
    {
      name: "Essentiel",
      price: "10,000",
      currency: "FCFA",
      period: "par mois",
      description: "Parfait pour les petites écoles qui démarrent leur digitalisation",
      badge: null,
      color: "from-primary-500 to-primary-600",
      features: [
        "Compte Directeur illimité",
        "Compte Gestionnaire inclus",
        "Gestion des élèves de base",
        "Tableau de bord principal",
        "Rapports mensuels",
        "Support par email",
        "Sauvegarde automatique",
        "Interface web responsive"
      ],
      limitations: [
        "Pas de comptes professeurs",
        "Pas d'accès parents/élèves",
        "Fonctionnalités de base uniquement"
      ],
      cta: "Commencer",
      popular: false
    },
    {
      name: "Professionnel",
      price: "20,000",
      currency: "FCFA",
      period: "par mois",
      description: "Idéal pour les écoles qui veulent impliquer leurs enseignants",
      badge: "Plus Populaire",
      color: "from-secondary-500 to-secondary-600",
      features: [
        "Tout de l'offre Essentiel",
        "Comptes Professeurs illimités",
        "Gestion complète des notes",
        "Planification des cours",
        "Bulletins automatiques",
        "Communication interne",
        "Gestion des absences",
        "Emplois du temps avancés",
        "Rapports détaillés",
        "Support prioritaire"
      ],
      limitations: [
        "Pas d'accès parents/élèves",
        "Pas de paiements en ligne"
      ],
      cta: "Choisir ce plan",
      popular: true
    },
    {
      name: "Complet",
      price: "35,000",
      currency: "FCFA",
      period: "par mois",
      description: "La solution complète pour une école 100% digitalisée",
      badge: "Recommandé",
      color: "from-accent-500 to-accent-600",
      features: [
        "Tout de l'offre Professionnel",
        "Comptes Parents illimités",
        "Comptes Élèves illimités",
        "Paiements Wave & Orange Money",
        "Suivi parental temps réel",
        "Application mobile complète",
        "Notifications SMS/Email",
        "Espace parent personnalisé",
        "Consultation notes en ligne",
        "Paiement mensualités digitales",
        "Tableaux de bord avancés",
        "Support téléphonique 24/7"
      ],
      limitations: [],
      cta: "Essai gratuit",
      popular: false
    }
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
    hidden: { opacity: 0, y: 50 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.8,
        ease: "easeOut",
      },
    },
  };

  return (
    <section id="pricing" className="py-20 bg-white">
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
            💰 Tarifs Transparents
          </motion.div>
          
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-4xl lg:text-5xl font-bold text-gray-800 mb-4"
          >
            Des prix adaptés à
            <br />
            <span className="gradient-text">chaque type d'école</span>
          </motion.h2>
          
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="text-xl text-gray-600 max-w-3xl mx-auto"
          >
            Choisissez le plan qui correspond le mieux aux besoins de votre établissement. 
            Tous nos plans incluent 30 jours d'essai gratuit.
          </motion.p>
        </div>

        {/* Pricing Cards */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="grid grid-cols-1 md:grid-cols-3 gap-8"
        >
          {plans.map((plan, index) => (
            <motion.div
              key={plan.name}
              variants={itemVariants}
              whileHover={{ 
                scale: 1.05,
                rotateY: 5,
              }}
              className={`relative bg-white rounded-3xl border-2 shadow-xl p-8 ${
                plan.popular 
                  ? 'border-secondary-500 shadow-glow transform scale-105' 
                  : 'border-gray-200 hover:border-primary-300'
              }`}
            >
              {/* Badge */}
              {plan.badge && (
                <div className={`absolute -top-4 left-1/2 transform -translate-x-1/2 px-4 py-1 bg-gradient-to-r ${plan.color} text-white text-sm font-bold rounded-full`}>
                  {plan.badge}
                </div>
              )}

              {/* Plan Header */}
              <div className="text-center mb-6">
                <div className={`w-16 h-16 mx-auto mb-4 bg-gradient-to-br ${plan.color} rounded-2xl flex items-center justify-center`}>
                  {index === 0 && <Zap className="w-8 h-8 text-white" />}
                  {index === 1 && <Star className="w-8 h-8 text-white" />}
                  {index === 2 && <Crown className="w-8 h-8 text-white" />}
                </div>
                
                <h3 className="text-2xl font-bold text-gray-800 mb-2">{plan.name}</h3>
                <p className="text-gray-600 text-sm mb-4">{plan.description}</p>
                
                <div className="flex items-baseline justify-center">
                  <span className="text-4xl font-bold text-gray-800">{plan.price}</span>
                  <span className="text-lg text-gray-600 ml-1">{plan.currency}</span>
                </div>
                <span className="text-sm text-gray-500">{plan.period}</span>
              </div>

              {/* Features */}
              <div className="space-y-3 mb-8">
                {plan.features.map((feature, idx) => (
                  <div key={idx} className="flex items-center gap-3">
                    <div className={`w-5 h-5 rounded-full bg-gradient-to-br ${plan.color} flex items-center justify-center flex-shrink-0`}>
                      <Check className="w-3 h-3 text-white" />
                    </div>
                    <span className="text-gray-700 text-sm">{feature}</span>
                  </div>
                ))}
              </div>

              {/* CTA Button */}
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className={`w-full py-3 px-6 rounded-xl font-semibold text-white bg-gradient-to-r ${plan.color} flex items-center justify-center gap-2 shadow-lg hover:shadow-xl transition-all duration-300`}
              >
                {plan.cta}
                <ArrowRight className="w-4 h-4" />
              </motion.button>

              {plan.popular && (
                <div className="absolute inset-0 rounded-3xl bg-gradient-to-r from-secondary-500/10 to-primary-500/10 -z-10"></div>
              )}
            </motion.div>
          ))}
        </motion.div>

        {/* Additional Info */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, delay: 0.4 }}
          className="text-center mt-16"
        >
          <div className="bg-gradient-to-r from-primary-50 to-secondary-50 rounded-2xl p-8">
            <h3 className="text-2xl font-bold text-gray-800 mb-4">
              🎉 Offre Spéciale de Lancement
            </h3>
            <p className="text-gray-700 mb-4">
              <strong>3 premiers mois gratuits</strong> pour toute souscription annuelle !
            </p>
            <div className="flex flex-wrap justify-center gap-8 text-sm text-gray-600">
              <div className="flex items-center gap-2">
                <Check className="w-4 h-4 text-green-500" />
                Aucun frais de configuration
              </div>
              <div className="flex items-center gap-2">
                <Check className="w-4 h-4 text-green-500" />
                Formation incluse
              </div>
              <div className="flex items-center gap-2">
                <Check className="w-4 h-4 text-green-500" />
                Migration des données gratuite
              </div>
              <div className="flex items-center gap-2">
                <Check className="w-4 h-4 text-green-500" />
                Support prioritaire
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default Pricing;
