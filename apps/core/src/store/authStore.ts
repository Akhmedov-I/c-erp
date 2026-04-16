import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { User } from 'firebase/auth';
import { UserProfile } from '@/types';

interface AuthState {
  user:        User | null;
  profile:     UserProfile | null;
  loading:     boolean;
  setUser:     (user: User | null) => void;
  setProfile:  (profile: UserProfile | null) => void;
  setLoading:  (loading: boolean) => void;
  logout:      () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      profile: null,
      loading: true,
      setUser:    (user)    => set({ user }),
      setProfile: (profile) => set({ profile }),
      setLoading: (loading) => set({ loading }),
      logout: () => set({ user: null, profile: null }),
    }),
    {
      name: 'pbg-erp-auth',
      partialize: (state) => ({ profile: state.profile }),
    }
  )
);
