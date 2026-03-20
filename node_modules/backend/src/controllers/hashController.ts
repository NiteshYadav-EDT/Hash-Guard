import { Request, Response } from 'express';
import { LookupPipeline, NormalizedResponse } from '../services/lookupPipeline';
import { HashValidationService } from '../services/hashValidationService';
import { pool } from '../config/db';
import { logger } from '../utils/logger';
import { productionLogger } from '../utils/productionLogger';

// Initialize the lookup pipeline
const lookupPipeline = new LookupPipeline();

export const lookupHash = async (req: Request, res: Response) => {
    const startTime = Date.now();
    const userId = (req as any).user?.id || 'anonymous';
    const userIp = req.ip || req.connection.remoteAddress || 'unknown';

    try {
        const { hash } = req.body;

        if (!hash || typeof hash !== 'string') {
            productionLogger.logSecurityEvent('invalid_hash_input', {
                user_id: userId,
                ip: userIp,
                hash_provided: !!hash,
                hash_type: typeof hash
            });
            
            return res.status(400).json({ 
                error: 'Valid hash is required',
                error_code: 'INVALID_HASH_INPUT'
            });
        }

        // Additional validation
        const validation = HashValidationService.validate(hash);
        if (!validation.isValid) {
            productionLogger.logSecurityEvent('hash_validation_failed', {
                user_id: userId,
                ip: userIp,
                hash: hash.substring(0, 10) + '...',
                error: validation.error
            });
            
            return res.status(400).json({ 
                error: validation.error || 'Invalid hash format',
                error_code: 'INVALID_HASH_FORMAT'
            });
        }

        // Perform lookup using the new pipeline
        const result = await lookupPipeline.lookup(hash);

        // Convert to frontend-compatible format
        const frontendPayload = {
            hash: result.hash,
            riskLevel: mapClassificationToRiskLevel(result.classification),
            score: result.threat_score,
            reasoning: result.reasoning,
            maliciousVotes: result.detections.engines_detected,
            sources: buildSourcesArray(result),
            details: result.malware_family ? { malware_family: result.malware_family } : {},
            timestamp: new Date().toISOString(),
            cached: result.cached,
            // Additional fields from new pipeline
            hash_type: result.hash_type,
            threat_tags: result.threat_tags,
            confidence: result.confidence,
            lookup_time_ms: result.lookup_time_ms
        };

        // Async DB Logging (won't block the API response)
        logLookupToDatabase(userId, hash, frontendPayload, result).catch(err => {
            logger.error('Failed to write lookup history to DB:', { error: err.message });
        });

        // Log business metrics
        const totalLookupTime = Date.now() - startTime;
        productionLogger.logBusinessMetric('hash_lookup_completed', 1, {
            user_id: userId,
            hash_type: result.hash_type,
            threat_score: result.threat_score,
            classification: result.classification,
            cached: result.cached,
            total_lookup_time_ms: totalLookupTime,
            sources_queried: Object.values(result.sources).filter(s => s === true).length
        });

        return res.json(frontendPayload);

    } catch (error: any) {
        const totalLookupTime = Date.now() - startTime;
        
        productionLogger.error('Hash lookup error:', {
            user_id: userId,
            ip: userIp,
            hash: req.body.hash?.substring(0, 10) + '...',
            error: error.message || error,
            lookup_time_ms: totalLookupTime
        });

        // Determine appropriate error response
        if (error.message?.includes('Invalid hash') || error.message?.includes('hash format')) {
            return res.status(400).json({ 
                error: error.message,
                error_code: 'INVALID_HASH_FORMAT'
            });
        }

        if (error.message?.includes('timeout') || error.message?.includes('API timeout')) {
            return res.status(504).json({ 
                error: 'External threat intelligence services are temporarily unavailable',
                error_code: 'EXTERNAL_TIMEOUT'
            });
        }

        if (error.message?.includes('rate limit')) {
            return res.status(429).json({ 
                error: 'Rate limit exceeded',
                error_code: 'RATE_LIMIT_EXCEEDED'
            });
        }

        // Generic server error
        return res.status(500).json({ 
            error: 'Internal server error during hash lookup',
            error_code: 'INTERNAL_ERROR'
        });
    }
};

export const getRecentLookups = async (req: Request, res: Response) => {
    try {
        const { limit = 50, search = '', riskLevel = '' } = req.query;
        const userId = (req as any).user?.id;

        let query = 'SELECT result_json as data, created_at as timestamp FROM lookup_history WHERE 1=1';
        const params: any[] = [];

        // Add user filtering for non-admin users
        if (userId && (req as any).user?.role !== 'admin') {
            params.push(userId);
            query += ` AND user_id = $${params.length}`;
        }

        if (search) {
            params.push(`%${search}%`);
            query += ` AND hash ILIKE $${params.length}`;
        }

        if (riskLevel) {
            params.push(riskLevel);
            query += ` AND risk_level = $${params.length}`;
        }

        params.push(parseInt(limit as string) || 50);
        query += ` ORDER BY created_at DESC LIMIT $${params.length}`;

        const { rows } = await pool.query(query, params);

        // Map JSON data and inject DB timestamp to overwrite payload timestamp
        const results = rows.map(r => ({
            ...r.data,
            timestamp: r.timestamp // Override original query timestamp with actual inserted DB time
        }));

        productionLogger.logBusinessMetric('recent_lookups_fetched', results.length, {
            user_id: userId,
            limit: params[params.length - 1],
            search: search || '',
            risk_level: riskLevel || ''
        });

        return res.json(results);
    } catch (err: any) {
        logger.warn('Failed to fetch recent lookups from DB', { error: err.message });
        return res.json([]);
    }
};

export const exportHistory = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).user?.id;
        const isAdmin = (req as any).user?.role === 'admin';
        const { limit = 1000 } = req.query;

        let query = 'SELECT * FROM lookup_history ORDER BY created_at DESC LIMIT $1';
        const params = [parseInt(limit as string) || 1000];

        // Non-admin users can only export their own data
        if (!isAdmin && userId) {
            query = 'SELECT * FROM lookup_history WHERE user_id = $1 ORDER BY created_at DESC LIMIT $2';
            params.unshift(userId);
        }

        const { rows } = await pool.query(query, params);

        productionLogger.logBusinessMetric('history_exported', rows.length, {
            user_id: userId,
            is_admin: isAdmin,
            limit: params[params.length - 1]
        });

        return res.json(rows);
    } catch (err: any) {
        logger.error('Database export failed', { error: err.message });
        return res.status(500).json({ error: 'Database export failed' });
    }
};

// Helper functions

/**
 * Maps new classification to legacy risk level for frontend compatibility
 */
function mapClassificationToRiskLevel(classification: string): string {
    const mapping: Record<string, string> = {
        'Clean': 'Clean',
        'Suspicious': 'Suspicious', 
        'Malicious': 'Malicious',
        'Critical Malware': 'Malicious' // Map Critical to Malicious for frontend compatibility
    };
    
    return mapping[classification] || 'Unknown';
}

/**
 * Builds sources array in the format expected by frontend
 */
function buildSourcesArray(result: NormalizedResponse): any[] {
    const sources: any[] = [];

    // Convert sources object to array format expected by frontend
    Object.entries(result.sources).forEach(([source, status]) => {
        if (status === true) {
            sources.push({
                source: source.charAt(0).toUpperCase() + source.slice(1), // Capitalize first letter
                score: result.threat_score,       // Use overall threat score per source
                confidence: 80,                   // Default confidence as percentage (0-100)
                maliciousVotes: result.detections.engines_detected,
                totalVotes: result.detections.total_engines,
                details: result.malware_family ? { malware_family: result.malware_family } : {}
            });
        }
    });

    return sources;
}

/**
 * Logs lookup to database asynchronously
 */
async function logLookupToDatabase(userId: string, hash: string, payload: any, result: NormalizedResponse): Promise<void> {
    try {
        await pool.query(
            `INSERT INTO lookup_history (user_id, hash, risk_level, score, result_json) 
             VALUES ($1, $2, $3, $4, $5)`,
            [
                userId,
                result.hash,
                mapClassificationToRiskLevel(result.classification),
                result.threat_score,
                JSON.stringify(payload),
            ]
        );
    } catch (error: any) {
        // This is already logged in the calling function, so we just log it here for completeness
        logger.error('Database logging failed:', { error: error.message });
    }
}
