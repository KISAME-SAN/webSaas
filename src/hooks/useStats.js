import { useEffect, useState } from 'react';
import { statsService } from '../lib/firestore';

export const useStats = (userId) => {
  const [stats, setStats] = useState({
    totalClasses: 0,
    totalStudents: 0,
    activeStudents: 0,
    loading: true,
    error: null
  });

  const fetchStats = async () => {
    if (!userId) {
      setStats(prev => ({ ...prev, loading: false }));
      return;
    }

    try {
      setStats(prev => ({ ...prev, loading: true, error: null }));

      console.log('📊 [DEBUG] Récupération des statistiques pour:', userId);
      
      // Utiliser le service Firebase Firestore
      const { data, error } = await statsService.getByUserId(userId);
      
      if (error) {
        console.error('Error fetching stats:', error);
        throw new Error(error);
      }

      console.log('📊 [DEBUG] Statistiques récupérées:', data);
      
      setStats({
        totalClasses: data.totalClasses,
        totalStudents: data.totalStudents,
        activeStudents: data.activeStudents,
        loading: false,
        error: null
      });

    } catch (error) {
      console.error('Error fetching stats:', error);
      setStats(prev => ({
        ...prev,
        loading: false,
        error: error.message || 'Erreur lors du chargement des statistiques'
      }));
    }
  };

  useEffect(() => {
    fetchStats();
  }, [userId]);

  return {
    ...stats,
    refresh: fetchStats
  };
};

// Hook pour les statistiques avec rafraîchissement automatique
export const useStatsWithInterval = (userId, intervalMs = 30000) => {
  const stats = useStats(userId);

  useEffect(() => {
    if (!userId || intervalMs <= 0) return;

    const interval = setInterval(() => {
      stats.refresh();
    }, intervalMs);

    return () => clearInterval(interval);
  }, [userId, intervalMs, stats.refresh]);

  return stats;
};

