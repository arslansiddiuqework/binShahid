import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

/**
 * AES-256-GCM for secrets stored in MongoDB (admin TOTP secrets). Key = TOTP_ENCRYPTION_KEY.
 * Output: base64(iv | authTag | ciphertext).
 * The key is normally 32 bytes base64 (`openssl rand -base64 32`). A host-generated random value
 * in another format (e.g. Render `generateValue`) is accepted when it is at least 32 characters: the
 * AES key is then its SHA-256. Short values are refused.
 */
function keyFrom(rawKey: string): Buffer {
  const decoded = Buffer.from(rawKey, "base64");
  if (decoded.length === 32 && /^[A-Za-z0-9+/]{43}=?$/.test(rawKey.trim())) return decoded;
  if (rawKey.trim().length >= 32) return createHash("sha256").update(rawKey.trim(), "utf8").digest();
  throw new Error("Encryption key must be 32 bytes (base64) or a random value of at least 32 characters");
}

export function encryptSecret(plain: string, base64Key: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", keyFrom(base64Key), iv);
  const enc = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), enc]).toString("base64");
}

export function decryptSecret(payload: string, base64Key: string): string {
  const buf = Buffer.from(payload, "base64");
  const decipher = createDecipheriv("aes-256-gcm", keyFrom(base64Key), buf.subarray(0, 12));
  decipher.setAuthTag(buf.subarray(12, 28));
  return Buffer.concat([decipher.update(buf.subarray(28)), decipher.final()]).toString("utf8");
}
