const { HashValidationService } = require('./dist/services/hashValidationService');
const { ThreatIntelligenceService } = require('./dist/services/threatIntelService');
const { ThreatCorrelationService } = require('./dist/services/threatCorrelationService');
const { ScoringEngine } = require('./dist/services/scoringEngine');
const { CacheService } = require('./dist/services/cacheService');

async function testServices() {
    console.log('Testing HashGuard Sentinel Production Services...\n');

    // Test Hash Validation Service
    console.log('1. Testing Hash Validation Service:');
    const validHash = '5d41402abc4b2a76b9719d911017c592'; // MD5 hash of "hello"
    const validation = HashValidationService.validate(validHash);
    console.log(`   Valid hash test: ${validation.isValid ? 'PASS' : 'FAIL'}`);
    console.log(`   Hash type: ${validation.hashType}`);

    const invalidHash = 'invalid-hash';
    const invalidValidation = HashValidationService.validate(invalidHash);
    console.log(`   Invalid hash test: ${!invalidValidation.isValid ? 'PASS' : 'FAIL'}`);

    // Test Cache Service
    console.log('\n2. Testing Cache Service:');
    const cacheService = new CacheService();
    const cacheHealth = await cacheService.healthCheck();
    console.log(`   Cache health: ${cacheHealth.status}`);

    // Test Threat Intelligence Service
    console.log('\n3. Testing Threat Intelligence Service:');
    const threatIntel = new ThreatIntelligenceService();
    const intelHealth = await threatIntel.healthCheck();
    console.log(`   Threat Intel health: ${intelHealth.status}`);

    // Test Threat Correlation Service
    console.log('\n4. Testing Threat Correlation Service:');
    const correlation = new ThreatCorrelationService();
    const correlationHealth = await correlation.healthCheck();
    console.log(`   Correlation health: ${correlationHealth.status}`);

    // Test Scoring Engine
    console.log('\n5. Testing Scoring Engine:');
    const scoring = new ScoringEngine();
    const scoringHealth = await scoring.healthCheck();
    console.log(`   Scoring health: ${scoringHealth.status}`);

    console.log('\n✅ All service tests completed!');
}

testServices().catch(console.error);
