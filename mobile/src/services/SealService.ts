import axios from 'axios';
import CryptoJS from 'crypto-js';

export interface SealSecret {
  id: string;
  policy: string;
  createdAt: number;
  isActive: boolean;
}

export interface EncryptedMessage {
  id: string;
  content: string;
  timestamp: number;
  sender: string;
  recipient: string;
}

export interface ChatKey {
  chatId: string;
  keyId: string;
  participants: string[];
  createdAt: number;
}

export class SealService {
  private static instance: SealService;
  private baseUrl: string;
  private apiKey: string | null = null;

  private constructor() {
    // Initialize with Seal testnet endpoint
    this.baseUrl = 'https://testnet.seal.xyz/api/v1';
  }

  public static getInstance(): SealService {
    if (!SealService.instance) {
      SealService.instance = new SealService();
    }
    return SealService.instance;
  }

  public static async initialize(): Promise<void> {
    const sealService = SealService.getInstance();
    await sealService.setupAuth();
    console.log('SealService initialized');
  }

  /**
   * Setup authentication with Seal
   */
  private async setupAuth(): Promise<void> {
    try {
      // In a real implementation, you would authenticate with Seal
      // For now, we'll use a mock API key
      this.apiKey = 'mock_seal_api_key';
    } catch (error) {
      console.error('Seal auth setup error:', error);
      throw error;
    }
  }

  /**
   * Create a new secret with access policy
   */
  public async createSecret(
    policy: string,
    participants: string[]
  ): Promise<SealSecret> {
    try {
      const response = await axios.post(
        `${this.baseUrl}/secrets`,
        {
          policy,
          participants,
          threshold: Math.ceil(participants.length / 2), // Simple threshold
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${this.apiKey}`,
          },
          timeout: 10000,
        }
      );

      return {
        id: response.data.id,
        policy: response.data.policy,
        createdAt: response.data.createdAt,
        isActive: response.data.isActive,
      };
    } catch (error) {
      console.error('Create secret error:', error);
      // Fallback to mock implementation
      return this.mockCreateSecret(policy, participants);
    }
  }

  /**
   * Generate a shared encryption key for a chat
   */
  public async generateChatKey(
    chatId: string,
    participants: string[]
  ): Promise<ChatKey> {
    try {
      // Create a policy that allows only the chat participants to access the key
      const policy = `chat:${chatId}:participants:${participants.join(',')}`;
      
      const secret = await this.createSecret(policy, participants);
      
      return {
        chatId,
        keyId: secret.id,
        participants,
        createdAt: secret.createdAt,
      };
    } catch (error) {
      console.error('Generate chat key error:', error);
      throw error;
    }
  }

  /**
   * Encrypt data using a Seal secret
   */
  public async encryptData(
    data: string,
    secretId: string,
    sender: string
  ): Promise<string> {
    try {
      // First, get the encryption key from Seal
      const encryptionKey = await this.getEncryptionKey(secretId, sender);
      
      // Encrypt the data using AES
      const encrypted = CryptoJS.AES.encrypt(data, encryptionKey).toString();
      
      return encrypted;
    } catch (error) {
      console.error('Encrypt data error:', error);
      // Fallback to mock encryption
      return this.mockEncryptData(data, secretId);
    }
  }

  /**
   * Decrypt data using a Seal secret
   */
  public async decryptData(
    encryptedData: string,
    secretId: string,
    recipient: string
  ): Promise<string> {
    try {
      // Get the decryption key from Seal
      const decryptionKey = await this.getDecryptionKey(secretId, recipient);
      
      // Decrypt the data
      const decrypted = CryptoJS.AES.decrypt(encryptedData, decryptionKey);
      const plaintext = decrypted.toString(CryptoJS.enc.Utf8);
      
      if (!plaintext) {
        throw new Error('Failed to decrypt data');
      }
      
      return plaintext;
    } catch (error) {
      console.error('Decrypt data error:', error);
      throw error;
    }
  }

  /**
   * Encrypt a chat message
   */
  public async encryptChatMessage(
    message: string,
    chatKey: ChatKey,
    sender: string
  ): Promise<EncryptedMessage> {
    try {
      const encryptedContent = await this.encryptData(message, chatKey.keyId, sender);
      
      return {
        id: this.generateMessageId(),
        content: encryptedContent,
        timestamp: Date.now(),
        sender,
        recipient: chatKey.participants.find(p => p !== sender) || '',
      };
    } catch (error) {
      console.error('Encrypt chat message error:', error);
      throw error;
    }
  }

  /**
   * Decrypt a chat message
   */
  public async decryptChatMessage(
    encryptedMessage: EncryptedMessage,
    chatKey: ChatKey,
    recipient: string
  ): Promise<string> {
    try {
      const decryptedContent = await this.decryptData(
        encryptedMessage.content,
        chatKey.keyId,
        recipient
      );
      
      return decryptedContent;
    } catch (error) {
      console.error('Decrypt chat message error:', error);
      throw error;
    }
  }

  /**
   * Store encrypted profile data
   */
  public async storeEncryptedProfileData(
    profileId: string,
    data: any,
    owner: string
  ): Promise<string> {
    try {
      const policy = `profile:${profileId}:owner:${owner}`;
      const secret = await this.createSecret(policy, [owner]);
      
      const encryptedData = await this.encryptData(JSON.stringify(data), secret.id, owner);
      
      // Store the encrypted data reference
      return secret.id;
    } catch (error) {
      console.error('Store encrypted profile data error:', error);
      throw error;
    }
  }

  /**
   * Retrieve encrypted profile data
   */
  public async retrieveEncryptedProfileData(
    secretId: string,
    owner: string
  ): Promise<any> {
    try {
      // In a real implementation, you would retrieve the encrypted data
      // and then decrypt it using the secret
      const encryptedData = await this.getStoredEncryptedData(secretId);
      const decryptedData = await this.decryptData(encryptedData, secretId, owner);
      
      return JSON.parse(decryptedData);
    } catch (error) {
      console.error('Retrieve encrypted profile data error:', error);
      throw error;
    }
  }

  /**
   * Revoke access to a secret
   */
  public async revokeSecretAccess(
    secretId: string,
    revokedUser: string
  ): Promise<boolean> {
    try {
      await axios.post(
        `${this.baseUrl}/secrets/${secretId}/revoke`,
        {
          revokedUser,
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${this.apiKey}`,
          },
        }
      );

      return true;
    } catch (error) {
      console.error('Revoke secret access error:', error);
      return false;
    }
  }

  /**
   * Get secret information
   */
  public async getSecretInfo(secretId: string): Promise<SealSecret | null> {
    try {
      const response = await axios.get(
        `${this.baseUrl}/secrets/${secretId}`,
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
          },
        }
      );

      return {
        id: response.data.id,
        policy: response.data.policy,
        createdAt: response.data.createdAt,
        isActive: response.data.isActive,
      };
    } catch (error) {
      console.error('Get secret info error:', error);
      return null;
    }
  }

  // Private helper methods

  private async getEncryptionKey(secretId: string, user: string): Promise<string> {
    try {
      const response = await axios.post(
        `${this.baseUrl}/secrets/${secretId}/encrypt`,
        {
          user,
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${this.apiKey}`,
          },
        }
      );

      return response.data.key;
    } catch (error) {
      console.error('Get encryption key error:', error);
      // Fallback to mock key
      return this.mockGetEncryptionKey(secretId, user);
    }
  }

  private async getDecryptionKey(secretId: string, user: string): Promise<string> {
    try {
      const response = await axios.post(
        `${this.baseUrl}/secrets/${secretId}/decrypt`,
        {
          user,
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${this.apiKey}`,
          },
        }
      );

      return response.data.key;
    } catch (error) {
      console.error('Get decryption key error:', error);
      // Fallback to mock key
      return this.mockGetDecryptionKey(secretId, user);
    }
  }

  private async getStoredEncryptedData(secretId: string): Promise<string> {
    // In a real implementation, this would retrieve data from storage
    // For now, return mock data
    return 'mock_encrypted_data';
  }

  private generateMessageId(): string {
    return `msg_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
  }

  // Mock implementations for development/testing

  private async mockCreateSecret(policy: string, participants: string[]): Promise<SealSecret> {
    await new Promise(resolve => setTimeout(resolve, 500));
    
    return {
      id: `secret_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`,
      policy,
      createdAt: Date.now(),
      isActive: true,
    };
  }

  private mockEncryptData(data: string, secretId: string): string {
    // Simple mock encryption using a fixed key
    const key = `mock_key_${secretId}`;
    return CryptoJS.AES.encrypt(data, key).toString();
  }

  private async mockGetEncryptionKey(secretId: string, user: string): Promise<string> {
    // Return a deterministic mock key
    return `mock_enc_key_${secretId}_${user}`;
  }

  private async mockGetDecryptionKey(secretId: string, user: string): Promise<string> {
    // Return the same key as encryption for mock
    return `mock_enc_key_${secretId}_${user}`;
  }

  // Getters
  public getBaseUrl(): string {
    return this.baseUrl;
  }

  public setBaseUrl(baseUrl: string): void {
    this.baseUrl = baseUrl;
  }
}

export default SealService;
