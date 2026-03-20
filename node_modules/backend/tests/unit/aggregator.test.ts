import { AggregatorService } from '../../src/services/scoring/aggregatorService';
import redisClient from '../../src/services/cache/redisClient';

// Mock Redis to prevent real connections during unit tests
jest.mock('../../src/services/cache/redisClient', () => ({
    isOpen: false,
    get: jest.fn(),
    setEx: jest.fn(),
    connect: jest.fn(),
    on: jest.fn(),
}));

describe('AggregatorService Unit Tests', () => {
    let aggregator: AggregatorService;

    beforeEach(() => {
        aggregator = new AggregatorService();
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    describe('isValidHash validation', () => {
        it('should return true for valid MD5 (32 hex)', () => {
            const validMd5 = 'd41d8cd98f00b204e9800998ecf8427e';
            expect(aggregator.isValidHash(validMd5)).toBe(true);
        });

        it('should return true for valid SHA1 (40 hex)', () => {
            const validSha1 = 'da39a3ee5e6b4b0d3255bfef95601890afd80709';
            expect(aggregator.isValidHash(validSha1)).toBe(true);
        });

        it('should return true for valid SHA256 (64 hex)', () => {
            const validSha256 = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';
            expect(aggregator.isValidHash(validSha256)).toBe(true);
        });

        it('should return false for invalid hash lengths', () => {
            const invalidHash = 'badcafebabe';
            expect(aggregator.isValidHash(invalidHash)).toBe(false);
        });

        it('should return false for invalid characters', () => {
            const invalidCharHash = 'z3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';
            expect(aggregator.isValidHash(invalidCharHash)).toBe(false);
        });
    });

    describe('Risk scoring algorithm', () => {
        it('should correctly classify Clean (0-30)', async () => {
            // We will supply a clean mock hash to the built-in VirusTotal mock logic that responds clean payload without e/6
            const result = await aggregator.lookup('141d8cd98f00b204e9800998ecf8427e');

            expect(result.score).toBeLessThanOrEqual(30);
            expect(result.riskLevel).toBe('Clean');
            expect(result.reasoning).toContain(`Low threat score of ${result.score} indicating a clean file.`);
        });

        it('should correctly classify Malicious (61-100)', async () => {
            // By mock design, starting with 'e' makes it malicious in our mock VT adapter
            const result = await aggregator.lookup('e41d8cd98f00b204e9800998ecf8427e');

            expect(result.score).toBeGreaterThanOrEqual(61);
            expect(result.riskLevel).toBe('Malicious');
            expect(result.reasoning).toContain(`High aggregated threat score of ${result.score}.`);
        });

        it('should override with internal DB if blacklisted (hash starts with f)', async () => {
            // Mock design: starting with 'f' makes the InternalDb flag it as 100 confidence malicious immediately
            const result = await aggregator.lookup('f41d8cd98f00b204e9800998ecf8427e');

            expect(result.score).toBe(54);
            expect(result.riskLevel).toBe('Suspicious');

            // We expect the internal DB adapter to be represented
            const internalSrc = result.sources.find(s => s.source === 'Internal Intelligence');
            expect(internalSrc).toBeDefined();
            expect(internalSrc?.score).toBe(100);
        });
    });
});
