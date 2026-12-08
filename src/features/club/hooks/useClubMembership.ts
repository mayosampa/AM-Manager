import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../../services/supabase';
import {
  getCurrentClubMembership,
  subscribeClubMembershipChanges,
  type ClubMembershipSnapshot,
} from '../services/clubService';

const EMPTY_SNAPSHOT: ClubMembershipSnapshot = {
  userId: null,
  club: null,
  role: null,
  members: [],
};

export function useClubMembership() {
  const [membership, setMembership] = useState<ClubMembershipSnapshot>(EMPTY_SNAPSHOT);
  const [loading, setLoading] = useState<boolean>(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const snap = await getCurrentClubMembership();
      setMembership(snap);
    } catch {
      setMembership(EMPTY_SNAPSHOT);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
    const unsubStore = subscribeClubMembershipChanges(() => {
      void refresh();
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session?.user?.id) {
        setMembership(EMPTY_SNAPSHOT);
        setLoading(false);
      } else {
        void refresh();
      }
    });
    return () => {
      unsubStore();
      subscription.unsubscribe();
    };
  }, [refresh]);

  const isCoordinator = membership.role === 'owner' || membership.role === 'coordinator';

  return {
    membership,
    loading,
    isCoordinator,
    refresh,
  };
}
