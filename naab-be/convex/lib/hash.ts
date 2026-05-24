import { sha256 as rawSha256 } from '@oslojs/crypto/sha2';
import { encodeHexLowerCase } from '@oslojs/encoding';

export function sha256Hex(input: string): string {
  return encodeHexLowerCase(rawSha256(new TextEncoder().encode(input)));
}
