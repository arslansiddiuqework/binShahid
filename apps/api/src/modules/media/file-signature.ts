import type { MediaType } from "@binshahid/shared/schemas";

/**
 * Detects the real file type from its first bytes, so a renamed file can't pretend to be an image.
 * XLSX is a ZIP container; we accept a ZIP signature only when the declared type is XLSX.
 */
export function detectMediaType(buf: Buffer): MediaType | "zip" | null {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (buf.length >= 12 && buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP") return "image/webp";
  if (buf.length >= 5 && buf.subarray(0, 5).toString("ascii") === "%PDF-") return "application/pdf";
  if (buf.length >= 4 && buf[0] === 0x50 && buf[1] === 0x4b && buf[2] === 0x03 && buf[3] === 0x04) return "zip";
  return null;
}

export function matchesDeclaredType(buf: Buffer, declared: string): declared is MediaType {
  const detected = detectMediaType(buf);
  if (detected === "zip") return declared === "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
  return detected !== null && detected === declared;
}
