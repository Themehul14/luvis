import { describe, expect, it } from 'vitest';
import { ChatCryptoService } from '../src/services/ChatCryptoService';

const cryptoService = new ChatCryptoService();

describe('ChatCryptoService', () => {
  it('encrypts and decrypts messages symmetrically', () => {
    const key = cryptoService.generateKey();
    const { ciphertext, nonce } = cryptoService.encrypt('hello world', key);
    const plaintext = cryptoService.decrypt(ciphertext, nonce, key);
    expect(plaintext).toBe('hello world');
  });
});
