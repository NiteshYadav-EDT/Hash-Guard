export interface ValidationResult {
  isValid: boolean;
  hashType: 'MD5' | 'SHA1' | 'SHA256' | null;
  error?: string;
}

export interface HashInfo {
  type: 'MD5' | 'SHA1' | 'SHA256';
  length: number;
  pattern: RegExp;
}

export class HashValidationService {
  private static readonly HASH_TYPES: Record<string, HashInfo> = {
    MD5: { type: 'MD5', length: 32, pattern: /^[a-fA-F0-9]{32}$/ },
    SHA1: { type: 'SHA1', length: 40, pattern: /^[a-fA-F0-9]{40}$/ },
    SHA256: { type: 'SHA256', length: 64, pattern: /^[a-fA-F0-9]{64}$/ }
  };

  /**
   * Validates a hash string and determines its type
   */
  static validate(hash: string): ValidationResult {
    // Basic input sanitization
    if (!hash || typeof hash !== 'string') {
      return { isValid: false, hashType: null, error: 'Hash is required and must be a string' };
    }

    // Trim whitespace
    const trimmedHash = hash.trim();
    
    // Check for extremely long inputs
    if (trimmedHash.length > 128) {
      return { isValid: false, hashType: null, error: 'Hash input too long (max 128 characters)' };
    }

    // Check for invalid characters (only hex digits allowed)
    if (!/^[a-fA-F0-9]+$/.test(trimmedHash)) {
      return { isValid: false, hashType: null, error: 'Invalid hash format: only hex digits (a-f, 0-9) are allowed' };
    }

    // Check against known hash patterns
    for (const [key, hashInfo] of Object.entries(this.HASH_TYPES)) {
      if (hashInfo.pattern.test(trimmedHash)) {
        return { isValid: true, hashType: hashInfo.type };
      }
    }

    // If no pattern matched, it's a malformed hash
    return { isValid: false, hashType: null, error: 'Invalid hash format. Must be MD5 (32 chars), SHA1 (40 chars), or SHA256 (64 chars)' };
  }

  /**
   * Normalizes a hash string (trims, converts to lowercase)
   */
  static normalize(hash: string): string {
    return hash.trim().toLowerCase();
  }

  /**
   * Gets hash type from a valid hash string
   */
  static getHashType(hash: string): 'MD5' | 'SHA1' | 'SHA256' | null {
    const normalized = this.normalize(hash);
    
    if (this.HASH_TYPES.MD5.pattern.test(normalized)) return 'MD5';
    if (this.HASH_TYPES.SHA1.pattern.test(normalized)) return 'SHA1';
    if (this.HASH_TYPES.SHA256.pattern.test(normalized)) return 'SHA256';
    
    return null;
  }

  /**
   * Validates multiple hashes in batch
   */
  static validateBatch(hashes: string[]): ValidationResult[] {
    return hashes.map(hash => this.validate(hash));
  }

  /**
   * Checks if hash is of specific type
   */
  static isHashType(hash: string, type: 'MD5' | 'SHA1' | 'SHA256'): boolean {
    const normalized = this.normalize(hash);
    return this.HASH_TYPES[type].pattern.test(normalized);
  }
}
