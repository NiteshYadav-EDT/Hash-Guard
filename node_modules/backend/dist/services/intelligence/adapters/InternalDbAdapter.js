"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.InternalDbAdapter = void 0;
class InternalDbAdapter {
    name = 'Internal Intelligence';
    async lookupHash(hash) {
        // In a real application, this would query a PostgreSQL database
        // consisting of internally verified Hashes, custom blacklists, etc.
        // Simulating < 1s query time
        return new Promise((resolve) => {
            setTimeout(() => {
                // Mock DB behavior: If hash starts with 'f', it's internally blacklisted
                const isBlacklisted = hash.toLowerCase().startsWith('f');
                if (isBlacklisted) {
                    resolve({
                        source: this.name,
                        score: 100, // Absolute score for internal blocklist
                        maliciousVotes: 1,
                        totalVotes: 1,
                        confidence: 100, // Highest weight for internal DB
                        details: { category: 'Internal Blacklist', addedBy: 'SOC Team' }
                    });
                }
                else {
                    // If not in DB, we return null to signify no internal record
                    resolve(null);
                }
            }, 50);
        });
    }
}
exports.InternalDbAdapter = InternalDbAdapter;
