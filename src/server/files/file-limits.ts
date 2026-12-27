const MB = 1024 * 1024;

export interface FileLimits {
  /** Of one file. */
  maxBytes: number;
  /** Of all files of an assistant together. */
  totalBytes: number;
}

/** With a bucket. */
export const STORAGE_LIMITS: FileLimits = {
  maxBytes: 50 * MB,
  totalBytes: 2 * 1024 * MB,
};

/** Without one the bytes are in the database, which is small. */
export const DATABASE_LIMITS: FileLimits = {
  maxBytes: 4 * MB,
  totalBytes: 50 * MB,
};

export const MAX_FILES_PER_MESSAGE = 10;
