import AsyncStorage from '@react-native-async-storage/async-storage';
import { SupabaseService } from './SupabaseService';
import { SuiService } from './SuiService';
import { WalrusService } from './WalrusService';
import { SealService } from './SealService';

// Mock Google Signin for now - replace with actual import when available
const GoogleSignin = {
  configure: (config: any) => {},
  hasPlayServices: (options: any) => Promise.resolve(true),
  signIn: () => Promise.resolve({
    idToken: 'mock-jwt-token',
    user: { email: 'test@example.com', id: 'mock-user-id' }
  }),
  signOut: () => Promise.resolve(),
  isSignedIn: () => Promise.resolve(true),
};

export interface AuthStatus {
  isAuthenticated: boolean;
  hasProfile: boolean;
  userAddress?: string;
  userProfile?: any;
}

export interface UserProfile {
  id: string;
  username: string;
  displayName: string;
  age: number;
  gender: string;
  bio: string;
  profilePictureUrl: string;
  interests: string[];
  location: string;
  isVerified: boolean;
  isActive: boolean;
  walrusContentId: string;
}

export class AuthService {
  private static instance: AuthService;
  private currentUser: any = null;
  private currentAddress: string | null = null;

  // Google OAuth Configuration
  private readonly GOOGLE_WEB_CLIENT_ID = 'YOUR_GOOGLE_WEB_CLIENT_ID';
  private readonly GOOGLE_IOS_CLIENT_ID = 'YOUR_GOOGLE_IOS_CLIENT_ID';

  private constructor() {}

  public static getInstance(): AuthService {
    if (!AuthService.instance) {
      AuthService.instance = new AuthService();
    }
    return AuthService.instance;
  }

  public static async initialize(): Promise<void> {
    const authService = AuthService.getInstance();
    await authService.setupGoogleSignin();
  }

  public async checkAuthStatus(): Promise<AuthStatus> {
    try {
      const authData = await this.getStoredAuthData();
      
      if (!authData) {
        return { isAuthenticated: false, hasProfile: false };
      }

      // Verify the stored authentication is still valid
      const isValid = await this.verifyAuthData(authData);
      
      if (!isValid) {
        await this.clearAuthData();
        return { isAuthenticated: false, hasProfile: false };
      }

      this.currentUser = authData.user;
      this.currentAddress = authData.address;

      // Check if user has a profile
      const hasProfile = await this.checkUserProfile(authData.address);
      
      return {
        isAuthenticated: true,
        hasProfile: hasProfile,
        userAddress: authData.address,
      };
    } catch (error) {
      console.error('Auth status check error:', error);
      return { isAuthenticated: false, hasProfile: false };
    }
  }

  private async setupGoogleSignin(): Promise<void> {
    try {
      GoogleSignin.configure({
        webClientId: this.GOOGLE_WEB_CLIENT_ID,
        iosClientId: this.GOOGLE_IOS_CLIENT_ID,
        offlineAccess: true,
        hostedDomain: '',
        forceCodeForRefreshToken: true,
      });
    } catch (error) {
      console.error('Google Signin setup error:', error);
      throw error;
    }
  }

  /**
   * Sign in with Google using Sui zkLogin
   */
  public async signInWithGoogle(): Promise<{ address: string; user: any }> {
    try {
      // Check if Google Play Services are available
      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });

      // Sign in with Google
      const userInfo = await GoogleSignin.signIn();
      
      if (!userInfo.idToken) {
        throw new Error('No ID token received from Google');
      }

      // Get the JWT token
      const jwt = userInfo.idToken;
      
      // Use Sui zkLogin to derive address from Google OAuth
      const address = await SuiService.deriveAddressFromZkLogin(jwt, 'google');
      
      // Store authentication data
      await this.storeAuthData({
        user: userInfo.user,
        address: address,
        jwt: jwt,
        provider: 'google'
      });

      this.currentUser = userInfo.user;
      this.currentAddress = address;

      return { address, user: userInfo.user };
    } catch (error) {
      console.error('Google sign in error:', error);
      throw error;
    }
  }

  /**
   * Sign in with email and password (fallback method)
   */
  public async signInWithEmail(email: string, password: string): Promise<{ address: string; user: any }> {
    try {
      // For email login, we generate a new Sui keypair
      const keypair = await SuiService.generateKeypair();
      const address = keypair.getPublicKey().toSuiAddress();

      // Store the keypair securely (encrypted with user's password)
      const encryptedKeypair = await this.encryptKeypair(keypair, password);
      
      // Store authentication data
      await this.storeAuthData({
        user: { email, id: address },
        address: address,
        encryptedKeypair: encryptedKeypair,
        provider: 'email'
      });

      this.currentUser = { email, id: address };
      this.currentAddress = address;

      return { address, user: { email, id: address } };
    } catch (error) {
      console.error('Email sign in error:', error);
      throw error;
    }
  }

  /**
   * Sign up with email and password
   */
  public async signUpWithEmail(email: string, password: string): Promise<{ address: string; user: any }> {
    try {
      // Generate new keypair for new user
      const keypair = await SuiService.generateKeypair();
      const address = keypair.getPublicKey().toSuiAddress();

      // Encrypt and store the keypair
      const encryptedKeypair = await this.encryptKeypair(keypair, password);
      
      // Store user data
      await this.storeAuthData({
        user: { email, id: address },
        address: address,
        encryptedKeypair: encryptedKeypair,
        provider: 'email'
      });

      this.currentUser = { email, id: address };
      this.currentAddress = address;

      return { address, user: { email, id: address } };
    } catch (error) {
      console.error('Email sign up error:', error);
      throw error;
    }
  }


  /**
   * Create user profile NFT
   */
  public async createProfile(profileData: {
    username: string;
    displayName: string;
    age: number;
    gender: string;
    bio: string;
    profilePicture: string;
    interests: string[];
    location: string;
  }): Promise<string> {
    try {
      if (!this.currentAddress) {
        throw new Error('User not authenticated');
      }

      // Upload profile picture to Walrus
      const walrusContentId = await WalrusService.uploadFile(profileData.profilePicture);
      
      // Create profile metadata JSON and upload to Walrus
      const profileMetadata = {
        bio: profileData.bio,
        interests: profileData.interests,
        location: profileData.location,
        createdAt: Date.now(),
      };
      
      const metadataContentId = await WalrusService.uploadJson(profileMetadata);

      // Create profile NFT on Sui
      const profileId = await SuiService.createProfileNFT({
        username: profileData.username,
        displayName: profileData.displayName,
        age: profileData.age,
        gender: profileData.gender,
        bio: profileData.bio,
        profilePictureUrl: profileData.profilePicture,
        interests: profileData.interests,
        location: profileData.location,
        walrusContentId: walrusContentId,
      });

      // Store profile reference
      await this.storeUserProfile(profileId, profileData);

      return profileId;
    } catch (error) {
      console.error('Profile creation error:', error);
      throw error;
    }
  }

  /**
   * Get user profile
   */
  public async getUserProfile(): Promise<UserProfile | null> {
    try {
      if (!this.currentAddress) {
        return null;
      }

      const profileData = await AsyncStorage.getItem(`profile_${this.currentAddress}`);
      return profileData ? JSON.parse(profileData) : null;
    } catch (error) {
      console.error('Get user profile error:', error);
      return null;
    }
  }

  /**
   * Sign out
   */
  public async signOut(): Promise<void> {
    try {
      // Sign out from Google if applicable
      const authData = await this.getStoredAuthData();
      if (authData?.provider === 'google') {
        await GoogleSignin.signOut();
      }

      // Clear stored data
      await this.clearAuthData();
      
      // Reset current state
      this.currentUser = null;
      this.currentAddress = null;
    } catch (error) {
      console.error('Sign out error:', error);
      throw error;
    }
  }

  // Private helper methods

  private async storeAuthData(authData: any): Promise<void> {
    await AsyncStorage.setItem('auth_data', JSON.stringify(authData));
  }

  private async getStoredAuthData(): Promise<any> {
    const data = await AsyncStorage.getItem('auth_data');
    return data ? JSON.parse(data) : null;
  }

  private async clearAuthData(): Promise<void> {
    await AsyncStorage.removeItem('auth_data');
    await AsyncStorage.removeItem('user_profile');
  }

  private async verifyAuthData(authData: any): Promise<boolean> {
    try {
      if (authData.provider === 'google') {
        // Verify Google token is still valid
        const isSignedIn = await GoogleSignin.isSignedIn();
        return isSignedIn;
      } else if (authData.provider === 'email') {
        // For email auth, we assume it's valid if stored
        return true;
      }
      return false;
    } catch (error) {
      return false;
    }
  }

  private async checkUserProfile(address: string): Promise<boolean> {
    try {
      const profileExists = await SuiService.checkProfileExists(address);
      return profileExists;
    } catch (error) {
      console.error('Profile check error:', error);
      return false;
    }
  }

  private async storeUserProfile(profileId: string, profileData: any): Promise<void> {
    await AsyncStorage.setItem(`profile_${this.currentAddress}`, JSON.stringify({
      id: profileId,
      ...profileData,
      isVerified: false,
      isActive: true,
    }));
  }

  private async encryptKeypair(keypair: any, password: string): Promise<string> {
    // In a real implementation, use proper encryption
    // For now, we'll use a simple base64 encoding (NOT SECURE)
    return Buffer.from(JSON.stringify(keypair)).toString('base64');
  }

  private async decryptKeypair(encryptedKeypair: string, password: string): Promise<any> {
    // In a real implementation, use proper decryption
    // For now, we'll use simple base64 decoding (NOT SECURE)
    return JSON.parse(Buffer.from(encryptedKeypair, 'base64').toString());
  }

  // Getters
  public getCurrentUser(): any {
    return this.currentUser;
  }

  public getCurrentAddress(): string | null {
    return this.currentAddress;
  }

  public isAuthenticated(): boolean {
    return this.currentUser !== null && this.currentAddress !== null;
  }
}

export default AuthService;
