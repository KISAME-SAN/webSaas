import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

export const useRealtimeData = (table, filter, deps = []) => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let subscription;

    const fetchInitialData = async () => {
      try {
        setLoading(true);
        setError(null);

        let query = supabase.from(table).select('*');
        
        // Appliquer les filtres
        if (filter) {
          Object.entries(filter).forEach(([key, value]) => {
            query = query.eq(key, value);
          });
        }

        const { data: initialData, error: fetchError } = await query;
        
        if (fetchError) throw fetchError;
        
        setData(initialData || []);
      } catch (err) {
        console.error(`Error fetching ${table}:`, err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    const setupRealtimeSubscription = () => {
      let channel = supabase
        .channel(`realtime-${table}`)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: table,
            filter: filter ? Object.entries(filter).map(([key, value]) => `${key}=eq.${value}`).join(',') : undefined
          },
          (payload) => {
            console.log(`${table} INSERT:`, payload.new);
            setData(current => [payload.new, ...current]);
          }
        )
        .on(
          'postgres_changes',
          {
            event: 'UPDATE',
            schema: 'public',
            table: table,
            filter: filter ? Object.entries(filter).map(([key, value]) => `${key}=eq.${value}`).join(',') : undefined
          },
          (payload) => {
            console.log(`${table} UPDATE:`, payload.new);
            setData(current => 
              current.map(item => 
                item.id === payload.new.id ? payload.new : item
              )
            );
          }
        )
        .on(
          'postgres_changes',
          {
            event: 'DELETE',
            schema: 'public',
            table: table,
            filter: filter ? Object.entries(filter).map(([key, value]) => `${key}=eq.${value}`).join(',') : undefined
          },
          (payload) => {
            console.log(`${table} DELETE:`, payload.old);
            setData(current => 
              current.filter(item => item.id !== payload.old.id)
            );
          }
        )
        .subscribe((status) => {
          console.log(`Realtime subscription status for ${table}:`, status);
        });

      return channel;
    };

    // Charger les données initiales
    fetchInitialData();

    // Configurer la souscription en temps réel
    subscription = setupRealtimeSubscription();

    // Nettoyage
    return () => {
      if (subscription) {
        supabase.removeChannel(subscription);
      }
    };
  }, [table, JSON.stringify(filter), ...deps]);

  // Fonction pour mettre à jour les données manuellement
  const refresh = async () => {
    setLoading(true);
    try {
      let query = supabase.from(table).select('*');
      
      if (filter) {
        Object.entries(filter).forEach(([key, value]) => {
          query = query.eq(key, value);
        });
      }

      const { data: refreshedData, error: fetchError } = await query;
      
      if (fetchError) throw fetchError;
      
      setData(refreshedData || []);
    } catch (err) {
      console.error(`Error refreshing ${table}:`, err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return {
    data,
    loading,
    error,
    refresh,
    setData // Pour permettre des mises à jour manuelles
  };
};

// Hook spécialisé pour les classes
export const useRealtimeClasses = (userId) => {
  return useRealtimeData('classes', userId ? { user_id: userId } : null, [userId]);
};

// Hook spécialisé pour les élèves
export const useRealtimeStudents = (userId) => {
  return useRealtimeData('students', userId ? { user_id: userId } : null, [userId]);
};

// Hook pour les statistiques en temps réel avec fallback
export const useRealtimeStats = (userId) => {
  const [stats, setStats] = useState({
    totalClasses: 0,
    totalStudents: 0,
    activeStudents: 0,
    loading: true
  });
  const [isRealtimeActive, setIsRealtimeActive] = useState(false);

  useEffect(() => {
    if (!userId) return;

    let classesChannel;
    let studentsChannel;

    const updateStats = async () => {
      try {
        // Récupérer les classes
        const { data: classes, error: classesError } = await supabase
          .from('classes')
          .select('id')
          .eq('user_id', userId);

        if (classesError) throw classesError;

        // Récupérer les élèves
        const { data: students, error: studentsError } = await supabase
          .from('students')
          .select('id, status')
          .eq('user_id', userId);

        if (studentsError) throw studentsError;

        const totalClasses = classes?.length || 0;
        const totalStudents = students?.length || 0;
        const activeStudents = students?.filter(s => s.status === 'active').length || 0;

        setStats({
          totalClasses,
          totalStudents,
          activeStudents,
          loading: false
        });
      } catch (error) {
        console.error('Error updating stats:', error);
        setStats(prev => ({ ...prev, loading: false }));
      }
    };

    // Écouter les changements sur les classes
    classesChannel = supabase
      .channel('realtime-classes-stats')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'classes',
          filter: `user_id=eq.${userId}`
        },
        () => {
          console.log('Classes changed, updating stats');
          updateStats();
        }
      )
      .subscribe();

    // Écouter les changements sur les élèves
    studentsChannel = supabase
      .channel('realtime-students-stats')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'students',
          filter: `user_id=eq.${userId}`
        },
        () => {
          console.log('Students changed, updating stats');
          updateStats();
        }
      )
      .subscribe();

    // Charger les stats initiales
    updateStats();

    return () => {
      if (classesChannel) supabase.removeChannel(classesChannel);
      if (studentsChannel) supabase.removeChannel(studentsChannel);
    };
  }, [userId]);

  return stats;
};
