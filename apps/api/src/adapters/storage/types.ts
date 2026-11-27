/** S3-compatible object storage: RustFS in dev, R2/S3 in production (ADR-010). */
export interface StoredObject {
  key: string;
  size: number;
  contentType: string;
}

export interface StorageProvider {
  id: string;
  put(key: string, body: Buffer, contentType: string): Promise<StoredObject>;
  /** Short-lived URL for downloads; buckets stay private. */
  getSignedUrl(key: string, expiresInSeconds?: number): Promise<string>;
  /** Reads an object through the API (used to serve published story screenshots); null if missing. */
  get(key: string): Promise<{ body: Buffer; contentType: string } | null>;
  delete(key: string): Promise<void>;
  /** Creates the bucket if it doesn't exist (local RustFS only; production buckets are provisioned). */
  ensureBucket?(): Promise<void>;
}
