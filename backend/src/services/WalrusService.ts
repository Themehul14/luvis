import { createHash, randomBytes } from 'crypto';
import { promises as fs } from 'fs';
import path from 'path';
import axios from 'axios';
import { logger } from '../utils/logger';

export interface WalrusUploadResult {
  cid: string;
  bundleId?: string;
}

const STORAGE_DIR = path.join(process.cwd(), '.walrus-storage');

export class WalrusService {
  private endpoint = process.env.WALRUS_ENDPOINT;

  async upload(data: Buffer): Promise<WalrusUploadResult> {
    if (this.endpoint) {
      try {
        const response = await axios.post(
          this.endpoint,
          data,
          {
            headers: {
              'Content-Type': 'application/octet-stream',
            },
          }
        );
        if (response.data?.cid) {
          return { cid: response.data.cid, bundleId: response.data.bundleId };
        }
      } catch (error) {
        logger.warn('Walrus upload failed, falling back to local storage', error);
      }
    }

    await fs.mkdir(STORAGE_DIR, { recursive: true });
    const digest = createHash('sha256').update(data).digest('hex');
    const file = path.join(STORAGE_DIR, `${digest}.bin`);
    await fs.writeFile(file, data);
    return { cid: `walrus://${digest}`, bundleId: randomBytes(8).toString('hex') };
  }
}
