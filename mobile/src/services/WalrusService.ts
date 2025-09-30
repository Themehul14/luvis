// Polyfill for Buffer in React Native
import { Buffer } from 'buffer';
global.Buffer = Buffer;

import axios from 'axios';
// Mock RNFS for now - replace with actual import when available
const RNFS = {
  readFile: async (path: string, encoding: string) => {
    return 'mock-file-data';
  },
  writeFile: async (path: string, data: string, encoding: string) => {
    return true;
  },
};

export interface WalrusUploadResult {
  contentId: string;
  url: string;
  size: number;
  timestamp: number;
}

export interface WalrusFileInfo {
  contentId: string;
  size: number;
  mimeType: string;
  createdAt: number;
  isAvailable: boolean;
}

export class WalrusService {
  private static instance: WalrusService;
  private baseUrl: string;
  private apiKey: string | null = null;

  private constructor() {
    // Initialize with Walrus testnet endpoint
    this.baseUrl = 'https://testnet.walrus.xyz/api/v1';
  }

  public static getInstance(): WalrusService {
    if (!WalrusService.instance) {
      WalrusService.instance = new WalrusService();
    }
    return WalrusService.instance;
  }

  public static async initialize(): Promise<void> {
    const walrusService = WalrusService.getInstance();
    await walrusService.setupAuth();
    console.log('WalrusService initialized');
  }

  /**
   * Setup authentication with Walrus
   */
  private async setupAuth(): Promise<void> {
    try {
      // In a real implementation, you would authenticate with Walrus
      // For now, we'll use a mock API key
      this.apiKey = 'mock_walrus_api_key';
    } catch (error) {
      console.error('Walrus auth setup error:', error);
      throw error;
    }
  }

  /**
   * Upload a file to Walrus storage
   */
  public async uploadFile(filePath: string): Promise<string> {
    try {
      // Read file data
      const fileData = await RNFS.readFile(filePath, 'base64');
      const fileBuffer = Buffer.from(fileData, 'base64');

      // Create form data
      const formData = new FormData();
      formData.append('file', {
        uri: filePath,
        type: this.getMimeType(filePath),
        name: this.getFileName(filePath),
      } as any);

      // Upload to Walrus
      const response = await axios.post(
        `${this.baseUrl}/upload`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
            'Authorization': `Bearer ${this.apiKey}`,
          },
          timeout: 30000, // 30 seconds timeout
        }
      );

      if (response.data && response.data.contentId) {
        return response.data.contentId;
      } else {
        throw new Error('Invalid response from Walrus');
      }
    } catch (error) {
      console.error('File upload error:', error);
      // Fallback to mock implementation for development
      return this.mockUploadFile(filePath);
    }
  }

  /**
   * Upload JSON data to Walrus
   */
  public async uploadJson(data: any): Promise<string> {
    try {
      const jsonString = JSON.stringify(data);
      const jsonBuffer = Buffer.from(jsonString, 'utf-8');

      const response = await axios.post(
        `${this.baseUrl}/upload/json`,
        jsonBuffer,
        {
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${this.apiKey}`,
          },
          timeout: 10000,
        }
      );

      if (response.data && response.data.contentId) {
        return response.data.contentId;
      } else {
        throw new Error('Invalid response from Walrus');
      }
    } catch (error) {
      console.error('JSON upload error:', error);
      // Fallback to mock implementation
      return this.mockUploadJson(data);
    }
  }

  /**
   * Download a file from Walrus
   */
  public async downloadFile(contentId: string, outputPath: string): Promise<string> {
    try {
      const response = await axios.get(
        `${this.baseUrl}/content/${contentId}`,
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
          },
          responseType: 'arraybuffer',
          timeout: 30000,
        }
      );

      // Save file to local path
      const fileData = Buffer.from(response.data).toString('base64');
      await RNFS.writeFile(outputPath, fileData, 'base64');

      return outputPath;
    } catch (error) {
      console.error('File download error:', error);
      throw error;
    }
  }

  /**
   * Get file information from Walrus
   */
  public async getFileInfo(contentId: string): Promise<WalrusFileInfo | null> {
    try {
      const response = await axios.get(
        `${this.baseUrl}/content/${contentId}/info`,
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
          },
          timeout: 10000,
        }
      );

      return {
        contentId: response.data.contentId,
        size: response.data.size,
        mimeType: response.data.mimeType,
        createdAt: response.data.createdAt,
        isAvailable: response.data.isAvailable,
      };
    } catch (error) {
      console.error('Get file info error:', error);
      return null;
    }
  }

  /**
   * Delete a file from Walrus
   */
  public async deleteFile(contentId: string): Promise<boolean> {
    try {
      await axios.delete(
        `${this.baseUrl}/content/${contentId}`,
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
          },
          timeout: 10000,
        }
      );

      return true;
    } catch (error) {
      console.error('File deletion error:', error);
      return false;
    }
  }

  /**
   * Get file URL for direct access
   */
  public getFileUrl(contentId: string): string {
    return `${this.baseUrl}/content/${contentId}`;
  }

  /**
   * Check if content is available
   */
  public async isContentAvailable(contentId: string): Promise<boolean> {
    try {
      const fileInfo = await this.getFileInfo(contentId);
      return fileInfo?.isAvailable ?? false;
    } catch (error) {
      return false;
    }
  }

  /**
   * Batch upload multiple files
   */
  public async uploadMultipleFiles(filePaths: string[]): Promise<string[]> {
    const uploadPromises = filePaths.map(filePath => this.uploadFile(filePath));
    return Promise.all(uploadPromises);
  }

  /**
   * Get storage statistics
   */
  public async getStorageStats(): Promise<{
    totalFiles: number;
    totalSize: number;
    availableSpace: number;
  }> {
    try {
      const response = await axios.get(
        `${this.baseUrl}/stats`,
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
          },
        }
      );

      return {
        totalFiles: response.data.totalFiles,
        totalSize: response.data.totalSize,
        availableSpace: response.data.availableSpace,
      };
    } catch (error) {
      console.error('Get storage stats error:', error);
      return {
        totalFiles: 0,
        totalSize: 0,
        availableSpace: 0,
      };
    }
  }

  // Private helper methods

  private getMimeType(filePath: string): string {
    const extension = filePath.split('.').pop()?.toLowerCase();
    
    switch (extension) {
      case 'jpg':
      case 'jpeg':
        return 'image/jpeg';
      case 'png':
        return 'image/png';
      case 'gif':
        return 'image/gif';
      case 'mp4':
        return 'video/mp4';
      case 'mov':
        return 'video/quicktime';
      case 'pdf':
        return 'application/pdf';
      case 'txt':
        return 'text/plain';
      default:
        return 'application/octet-stream';
    }
  }

  private getFileName(filePath: string): string {
    return filePath.split('/').pop() || 'file';
  }

  // Mock implementations for development/testing

  private async mockUploadFile(filePath: string): Promise<string> {
    // Simulate upload delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Generate mock content ID
    const timestamp = Date.now();
    const randomId = Math.random().toString(36).substring(2, 15);
    return `walrus_mock_${timestamp}_${randomId}`;
  }

  private async mockUploadJson(data: any): Promise<string> {
    // Simulate upload delay
    await new Promise(resolve => setTimeout(resolve, 500));
    
    // Generate mock content ID for JSON
    const timestamp = Date.now();
    const randomId = Math.random().toString(36).substring(2, 15);
    return `walrus_json_${timestamp}_${randomId}`;
  }

  // Getters
  public getBaseUrl(): string {
    return this.baseUrl;
  }

  public setBaseUrl(baseUrl: string): void {
    this.baseUrl = baseUrl;
  }
}

export default WalrusService;
