import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AuthService, UserProfile } from '../services/AuthService';

interface AuthState {
  // State
  isAuthenticated: boolean;
  isLoading: boolean;
  user: any | null;
  userAddress: string | null;
  userProfile: UserProfile | null;
  error: string | null;

  // Actions
  initializeAuth: () => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (email: string, password: string) => Promise<void>;
  createProfile: (profileData: any) => Promise<void>;
  signOut: () => Promise<void>;
  clearError: () => void;
  updateProfile: (updates: Partial<UserProfile>) => Promise<void>;
  refreshUserProfile: () => Promise<void>;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      // Initial state
      isAuthenticated: false,
      isLoading: false,
      user: null,
      userAddress: null,
      userProfile: null,
      error: null,

      // Actions
      initializeAuth: async () => {
        set({ isLoading: true, error: null });
        
        try {
          const authService = AuthService.getInstance();
          const authStatus = await authService.checkAuthStatus();
          
          if (authStatus.isAuthenticated) {
            const userProfile = await authService.getUserProfile();
            
            set({
              isAuthenticated: true,
              userAddress: authStatus.userAddress,
              userProfile: userProfile,
              user: authService.getCurrentUser(),
            });
          } else {
            set({
              isAuthenticated: false,
              user: null,
              userAddress: null,
              userProfile: null,
            });
          }
        } catch (error) {
          console.error('Auth initialization error:', error);
          set({ 
            error: 'Failed to initialize authentication',
            isAuthenticated: false,
            user: null,
            userAddress: null,
            userProfile: null,
          });
        } finally {
          set({ isLoading: false });
        }
      },

      signInWithGoogle: async () => {
        set({ isLoading: true, error: null });
        
        try {
          const authService = AuthService.getInstance();
          const { address, user } = await authService.signInWithGoogle();
          
          set({
            isAuthenticated: true,
            user: user,
            userAddress: address,
            isLoading: false,
          });
        } catch (error: any) {
          console.error('Google sign in error:', error);
          set({ 
            error: error.message || 'Failed to sign in with Google',
            isLoading: false,
          });
        }
      },

      signInWithEmail: async (email: string, password: string) => {
        set({ isLoading: true, error: null });
        
        try {
          const authService = AuthService.getInstance();
          const { address, user } = await authService.signInWithEmail(email, password);
          
          set({
            isAuthenticated: true,
            user: user,
            userAddress: address,
            isLoading: false,
          });
        } catch (error: any) {
          console.error('Email sign in error:', error);
          set({ 
            error: error.message || 'Failed to sign in with email',
            isLoading: false,
          });
        }
      },

      signUpWithEmail: async (email: string, password: string) => {
        set({ isLoading: true, error: null });
        
        try {
          const authService = AuthService.getInstance();
          const { address, user } = await authService.signUpWithEmail(email, password);
          
          set({
            isAuthenticated: true,
            user: user,
            userAddress: address,
            isLoading: false,
          });
        } catch (error: any) {
          console.error('Email sign up error:', error);
          set({ 
            error: error.message || 'Failed to sign up with email',
            isLoading: false,
          });
        }
      },

      createProfile: async (profileData: any) => {
        set({ isLoading: true, error: null });
        
        try {
          const authService = AuthService.getInstance();
          const profileId = await authService.createProfile(profileData);
          
          // Get the created profile
          const userProfile = await authService.getUserProfile();
          
          set({
            userProfile: userProfile,
            isLoading: false,
          });
        } catch (error: any) {
          console.error('Profile creation error:', error);
          set({ 
            error: error.message || 'Failed to create profile',
            isLoading: false,
          });
        }
      },

      signOut: async () => {
        set({ isLoading: true, error: null });
        
        try {
          const authService = AuthService.getInstance();
          await authService.signOut();
          
          set({
            isAuthenticated: false,
            user: null,
            userAddress: null,
            userProfile: null,
            isLoading: false,
          });
        } catch (error: any) {
          console.error('Sign out error:', error);
          set({ 
            error: error.message || 'Failed to sign out',
            isLoading: false,
          });
        }
      },

      clearError: () => {
        set({ error: null });
      },

      updateProfile: async (updates: Partial<UserProfile>) => {
        set({ isLoading: true, error: null });
        
        try {
          // Update profile in the service
          const authService = AuthService.getInstance();
          const currentProfile = get().userProfile;
          
          if (!currentProfile) {
            throw new Error('No profile to update');
          }

          // Merge updates with current profile
          const updatedProfile = { ...currentProfile, ...updates };
          
          // Update the profile (this would typically involve a blockchain transaction)
          // For now, we'll just update the local state
          set({
            userProfile: updatedProfile,
            isLoading: false,
          });
        } catch (error: any) {
          console.error('Profile update error:', error);
          set({ 
            error: error.message || 'Failed to update profile',
            isLoading: false,
          });
        }
      },

      refreshUserProfile: async () => {
        try {
          const authService = AuthService.getInstance();
          const userProfile = await authService.getUserProfile();
          
          set({ userProfile });
        } catch (error) {
          console.error('Profile refresh error:', error);
        }
      },
    }),
    {
      name: 'auth-storage',
      storage: createJSONStorage(() => AsyncStorage),
      // Only persist certain fields
      partialize: (state) => ({
        isAuthenticated: state.isAuthenticated,
        userAddress: state.userAddress,
        user: state.user,
        userProfile: state.userProfile,
      }),
    }
  )
);

// Selectors for easier access to specific parts of the state
export const useAuth = () => useAuthStore((state) => ({
  isAuthenticated: state.isAuthenticated,
  isLoading: state.isLoading,
  user: state.user,
  userAddress: state.userAddress,
  userProfile: state.userProfile,
  error: state.error,
}));

export const useAuthActions = () => useAuthStore((state) => ({
  signInWithGoogle: state.signInWithGoogle,
  signInWithEmail: state.signInWithEmail,
  signUpWithEmail: state.signUpWithEmail,
  createProfile: state.createProfile,
  signOut: state.signOut,
  clearError: state.clearError,
  updateProfile: state.updateProfile,
  refreshUserProfile: state.refreshUserProfile,
}));
