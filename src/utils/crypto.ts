/**
 * Local Cryptographic Utility using Browser Web Crypto API (SHA-256)
 * Secure client-side password & PIN hashing for Local-First Dexie.js architecture
 */

export async function hashSecret(secret: string): Promise<string> {
  if (!secret) return '';
  const encoder = new TextEncoder();
  const data = encoder.encode(`radiance_salt_${secret}`);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function verifySecret(inputSecret: string, storedHash?: string): Promise<boolean> {
  if (!storedHash) {
    // If no hash is stored, allow initial login or default password match
    return true;
  }
  const inputHash = await hashSecret(inputSecret);
  return inputHash === storedHash;
}
