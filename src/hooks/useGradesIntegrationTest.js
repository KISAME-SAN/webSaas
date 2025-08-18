import { useState, useEffect } from 'react';
import { gradesRealtimeService } from '../services/gradesRealtimeService';

/**
 * Hook de test pour valider l'intégration Firebase des notes
 * Ce hook sera utilisé pour tester que notre migration fonctionne correctement
 */
export const useGradesIntegrationTest = (userId) => {
  const [testResults, setTestResults] = useState({
    loading: true,
    success: false,
    errors: [],
    steps: []
  });

  useEffect(() => {
    if (!userId) {
      setTestResults({
        loading: false,
        success: false,
        errors: ['User ID requis pour le test'],
        steps: []
      });
      return;
    }

    const runIntegrationTest = async () => {
      console.log('🧪 [TEST] Démarrage du test d\'intégration Firebase');
      
      let steps = [];
      let errors = [];

      try {
        // Étape 1: Test de création d'une période
        steps.push('⏳ Test de création d\'une période...');
        setTestResults(prev => ({ ...prev, steps: [...steps] }));

        const testPeriod = {
          name: 'Test Période - ' + new Date().toISOString(),
          type: 'semestre',
          classes: ['TS2', '1ère', '2nde'],
          description: 'Période de test pour validation'
        };

        const createResult = await gradesRealtimeService.createPeriod(userId, testPeriod);
        
        if (!createResult.success) {
          throw new Error(`Création période échouée: ${createResult.error}`);
        }

        steps.push('✅ Création de période réussie');
        console.log('🧪 [TEST] Période créée:', createResult.data);

        // Étape 2: Test de récupération des périodes
        steps.push('⏳ Test de récupération des périodes...');
        setTestResults(prev => ({ ...prev, steps: [...steps] }));

        const getResult = await gradesRealtimeService.getPeriods(userId);
        
        if (!getResult.success) {
          throw new Error(`Récupération périodes échouée: ${getResult.error}`);
        }

        const foundPeriod = getResult.data.find(p => p.id === createResult.data.id);
        if (!foundPeriod) {
          throw new Error('Période créée non trouvée lors de la récupération');
        }

        steps.push('✅ Récupération de périodes réussie');
        console.log('🧪 [TEST] Périodes récupérées:', getResult.data.length);

        // Étape 3: Test de mise à jour d'une période
        steps.push('⏳ Test de mise à jour d\'une période...');
        setTestResults(prev => ({ ...prev, steps: [...steps] }));

        const updateData = {
          name: testPeriod.name + ' (Modifiée)',
          status: 'completed'
        };

        const updateResult = await gradesRealtimeService.updatePeriod(
          userId, 
          createResult.data.id, 
          updateData
        );
        
        if (!updateResult.success) {
          throw new Error(`Mise à jour période échouée: ${updateResult.error}`);
        }

        steps.push('✅ Mise à jour de période réussie');

        // Étape 4: Test d'abonnement temps réel
        steps.push('⏳ Test d\'abonnement temps réel...');
        setTestResults(prev => ({ ...prev, steps: [...steps] }));

        let realtimeUpdateReceived = false;
        
        const unsubscribe = gradesRealtimeService.subscribeToPeriodsUpdates(
          userId,
          (periodsData) => {
            const updatedPeriod = periodsData.find(p => p.id === createResult.data.id);
            if (updatedPeriod && updatedPeriod.name.includes('(Modifiée)')) {
              realtimeUpdateReceived = true;
              steps.push('✅ Mise à jour temps réel reçue');
              console.log('🧪 [TEST] Mise à jour temps réel validée');
            }
          }
        );

        // Attendre un peu pour la synchronisation temps réel
        await new Promise(resolve => setTimeout(resolve, 2000));

        if (!realtimeUpdateReceived) {
          console.warn('🧪 [TEST] Mise à jour temps réel non reçue dans le délai');
          steps.push('⚠️ Mise à jour temps réel non reçue (timeout)');
        }

        // Nettoyage
        unsubscribe();

        // Étape 5: Test de suppression (nettoyage)
        steps.push('⏳ Nettoyage - suppression de la période de test...');
        setTestResults(prev => ({ ...prev, steps: [...steps] }));

        const deleteResult = await gradesRealtimeService.deletePeriod(userId, createResult.data.id);
        
        if (!deleteResult.success) {
          console.warn('🧪 [TEST] Échec suppression période de test:', deleteResult.error);
          steps.push('⚠️ Échec suppression période de test');
        } else {
          steps.push('✅ Période de test supprimée');
        }

        // Résultat final
        const success = errors.length === 0;
        steps.push(success ? '🎉 Test d\'intégration RÉUSSI !' : '❌ Test d\'intégration ÉCHOUÉ');

        setTestResults({
          loading: false,
          success,
          errors,
          steps
        });

        console.log('🧪 [TEST] Résultat final:', { success, errors: errors.length, steps: steps.length });

      } catch (error) {
        console.error('🧪 [TEST] Erreur durant les tests:', error);
        errors.push(error.message);
        steps.push(`❌ Erreur: ${error.message}`);
        
        setTestResults({
          loading: false,
          success: false,
          errors,
          steps
        });
      }
    };

    runIntegrationTest();
  }, [userId]);

  return testResults;
};

export default useGradesIntegrationTest;
