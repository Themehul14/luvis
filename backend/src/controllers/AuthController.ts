import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger';
import { createError } from '../middleware/errorHandler';
import { SuiService } from '../services/SuiService';
import { SupabaseService } from '../services/SupabaseService';
import type { Database } from '../config/supabase';

type SupabaseUser = Database['public']['Tables']['users']['Row'];

export class AuthController {
  private suiService: SuiService;
  private supabaseService: SupabaseService;

  constructor() {
    this.suiService = new SuiService();
    this.supabaseService = new SupabaseService();
  }

  public verifyGoogleToken = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { idToken, provider } = req.body;

      // For now, we'll simulate Google token verification
      // In production, you would verify the JWT token with Google's public keys
      const mockPayload = {
        sub: 'mock-google-user-id',
        email: 'user@example.com',
        name: 'Test User',
      };

      // Derive Sui address from Google OAuth
      const suiAddress = await this.suiService.deriveAddressFromZkLogin(idToken, provider);

      // Check if user exists in Supabase
      let user: SupabaseUser | null = await this.supabaseService.getUserByAddress(suiAddress);

      if (!user) {
        // Create new user
        user = await this.supabaseService.createUser({
          address: suiAddress,
          email: mockPayload.email,
          provider: 'google',
          is_active: true,
          last_login: new Date().toISOString(),
        });
      } else {
        // Update last login
        await this.supabaseService.updateUser(user.id, {
          last_login: new Date().toISOString(),
        });
      }

      if (!user) {
        throw createError('Unable to resolve user information', 500);
      }

      // Create Supabase session (in a real implementation, you'd handle this properly)
      const sessionData = {
        user: {
          id: user.id,
          address: user.address,
          email: user.email,
          provider: user.provider,
        },
        access_token: 'mock-access-token',
        refresh_token: 'mock-refresh-token',
      };

      res.json({
        success: true,
        data: sessionData,
      });
    } catch (error) {
      next(error);
    }
  };

  public registerWithEmail = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { email, password } = req.body;

      // Check if user already exists
      try {
        const existingUser = await this.supabaseService.getUserByAddress(email);
        if (existingUser) {
          throw createError('User with this email already exists', 409);
        }
      } catch (error: any) {
        if (error.message.includes('PGRST116')) {
          // User doesn't exist, continue
        } else {
          throw error;
        }
      }

      // Sign up with Supabase Auth
      const authData = await this.supabaseService.signUpWithEmail(email, password);
      const authUser = authData.user;

      if (!authUser) {
        throw createError('Unable to create authentication user', 400);
      }

      // Generate Sui keypair for new user
      const keypair = await this.suiService.generateKeypair();
      const address = keypair.getPublicKey().toSuiAddress();

      // Create user record in our users table
      const user = await this.supabaseService.createUser({
        address,
        email,
        provider: 'email',
        is_active: true,
        last_login: new Date().toISOString(),
      });

      res.status(201).json({
        success: true,
        data: {
          user: {
            id: user.id,
            address: user.address,
            email: user.email,
            provider: user.provider,
            hasProfile: !!user.profile_id,
          },
          authUser,
        },
      });
    } catch (error) {
      next(error);
    }
  };

  public loginWithEmail = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { email, password } = req.body;

      // Sign in with Supabase Auth
      const authData = await this.supabaseService.signInWithEmail(email, password);

      // Get user from our users table
      const user = await this.supabaseService.getUserByAddress(email);
      if (!user) {
        throw createError('User not found', 404);
      }

      // Update last login
      await this.supabaseService.updateUser(user.id, {
        last_login: new Date().toISOString(),
      });

      res.json({
        success: true,
        data: {
          user: {
            id: user.id,
            address: user.address,
            email: user.email,
            provider: user.provider,
            hasProfile: !!user.profile_id,
          },
          session: authData.session,
        },
      });
    } catch (error) {
      next(error);
    }
  };

  public createProfile = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { username, displayName, age, gender, bio, location, interests } = req.body;
      const userId = (req as any).user.id;

      // Check if user exists
      const user = await this.supabaseService.getUserById(userId);
      if (!user) {
        throw createError('User not found', 404);
      }

      if (user.profile_id) {
        throw createError('Profile already exists', 409);
      }

      // Create profile NFT on Sui
      const profileId = await this.suiService.createProfileNFT({
        username,
        displayName,
        age,
        gender,
        bio,
        profilePictureUrl: '', // Will be set after image upload
        interests: interests || [],
        location: location || '',
        walrusContentId: '', // Will be set after content upload
      });

      // Create profile in Supabase
      const profile = await this.supabaseService.createProfile({
        id: profileId,
        user_id: userId,
        username,
        display_name: displayName,
        age,
        gender,
        bio,
        profile_picture_url: '',
        interests: interests || [],
        location: location || '',
        walrus_content_id: '',
        is_verified: false,
        is_active: true,
      });

      // Update user with profile ID
      await this.supabaseService.updateUser(userId, {
        profile_id: profileId,
      });

      res.status(201).json({
        success: true,
        data: {
          profile,
          message: 'Profile created successfully',
        },
      });
    } catch (error) {
      next(error);
    }
  };

  public refreshToken = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { refreshToken } = req.body;

      if (!refreshToken) {
        throw createError('Refresh token is required', 400);
      }

      // In a real implementation, you would refresh the Supabase session
      // For now, we'll return a mock response
      res.json({
        success: true,
        data: {
          access_token: 'new-mock-access-token',
          refresh_token: 'new-mock-refresh-token',
        },
      });
    } catch (error) {
      next(error);
    }
  };

  public logout = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      await this.supabaseService.signOut();

      res.json({
        success: true,
        message: 'Logged out successfully',
      });
    } catch (error) {
      next(error);
    }
  };
}