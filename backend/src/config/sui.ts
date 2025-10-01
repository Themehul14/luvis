// Mock Sui SDK for now - replace with actual imports when available
interface SuiClient {
  getChainIdentifier(): Promise<string>;
  signAndExecuteTransactionBlock(options: any): Promise<any>;
  devInspectTransactionBlock(options: any): Promise<any>;
  getOwnedObjects(options: any): Promise<any>;
}

const getFullnodeUrl = (network: string) => `https://fullnode.${network}.sui.io:443`;

const SuiClient = class {
  constructor(options: { url: string }) {}
  async getChainIdentifier() {
    return 'mock-chain-id';
  }
  async signAndExecuteTransactionBlock(options: any) {
    return { digest: 'mock-digest', objectChanges: [] };
  }
  async devInspectTransactionBlock(options: any) {
    return { results: [] };
  }
  async getOwnedObjects(options: any) {
    return { data: [] };
  }
};
import { logger } from '../utils/logger';

let suiClient: SuiClient | null = null;

export const initializeSui = async (): Promise<boolean> => {
  try {
    const network = 'testnet';
    const rpcUrl = process.env.SUI_RPC || getFullnodeUrl(network);

    suiClient = new SuiClient({
      url: rpcUrl,
    });

    // Test the connection
    const chainId = await suiClient.getChainIdentifier();
    logger.info(`Connected to Sui ${network} network (Chain ID: ${chainId})`);
    return true;
  } catch (error) {
    logger.error('Sui client initialization error:', error);
    suiClient = null;
    return false;
  }
};

export const getSuiClient = (): SuiClient => {
  if (!suiClient) {
    const network = 'testnet';
    const rpcUrl = process.env.SUI_RPC || getFullnodeUrl(network);
    suiClient = new SuiClient({ url: rpcUrl });
  }
  return suiClient;
};

export const getPackageId = (): string => {
  return process.env.SUI_PROFILE_PACKAGE_ID || '0x0';
};

export const getProfileModule = (): string => {
  return process.env.SUI_PROFILE_MODULE || 'lovis_profile';
};
