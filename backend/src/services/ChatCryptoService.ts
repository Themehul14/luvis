import { randomBytes, createCipheriv, createDecipheriv } from 'crypto';

export interface EncryptionResult {
  ciphertext: Buffer;
  nonce: Buffer;
  sealedKey: string;
}

const KEY_BYTES = 32;
const NONCE_BYTES = 12;

export class ChatCryptoService {
  generateKey(): Buffer {
    return randomBytes(KEY_BYTES);
  }

  encrypt(plaintext: string, key: Buffer): { ciphertext: Buffer; nonce: Buffer } {
    const nonce = randomBytes(NONCE_BYTES);
    const cipher = createCipheriv('aes-256-gcm', key, nonce);
    const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
    const authTag = cipher.getAuthTag();
    return { ciphertext: Buffer.concat([encrypted, authTag]), nonce };
  }

  decrypt(ciphertext: Buffer, nonce: Buffer, key: Buffer): string {
    const authTag = ciphertext.subarray(ciphertext.length - 16);
    const payload = ciphertext.subarray(0, ciphertext.length - 16);
    const decipher = createDecipheriv('aes-256-gcm', key, nonce);
    decipher.setAuthTag(authTag);
    const decrypted = Buffer.concat([decipher.update(payload), decipher.final()]);
    return decrypted.toString('utf8');
  }
}
