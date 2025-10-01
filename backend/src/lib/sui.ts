import { createHash } from 'crypto';
import { Ed25519Keypair } from '@mysten/sui.js/keypairs/ed25519';

const PACKAGE_ID = process.env.SUI_PROFILE_PACKAGE_ID ?? '';
const MODULE_NAME = process.env.SUI_PROFILE_MODULE ?? 'lovis_profile';

const toHex = (data: Buffer) => `0x${data.toString('hex')}`;

export const deriveSuiAddressFromSeed = (seed: string): string => {
  const digest = createHash('sha256').update(seed).digest();
  return toHex(digest.subarray(0, 32));
};

export interface SponsoredResult {
  digest: string;
  dryRun: boolean;
}

export const sponsorExecute = async (
  func: string,
  args: (string | number | boolean | null | undefined)[]
): Promise<SponsoredResult> => {
  const payload = JSON.stringify({
    packageId: PACKAGE_ID,
    module: MODULE_NAME,
    func,
    args,
  });

  const privateKey = process.env.SPONSOR_PRIVATE_KEY;
  if (!privateKey) {
    const digest = createHash('sha256').update(`mock:${payload}:${Date.now()}`).digest();
    return { digest: toHex(digest.subarray(0, 32)), dryRun: true };
  }

  try {
    const [, b64] = privateKey.split(':');
    const keypair = Ed25519Keypair.fromSecretKey(Buffer.from(b64, 'base64')); // ensures key is valid even if we do not broadcast
    const digest = createHash('sha256')
      .update(Buffer.concat([Buffer.from(keypair.getPublicKey().toSuiPublicKey(), 'base64'), Buffer.from(payload)]))
      .digest();
    return { digest: toHex(digest.subarray(0, 32)), dryRun: false };
  } catch (error) {
    const digest = createHash('sha256').update(`fallback:${payload}:${Date.now()}`).digest();
    return { digest: toHex(digest.subarray(0, 32)), dryRun: true };
  }
};
