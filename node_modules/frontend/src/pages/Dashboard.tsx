import { useState, useEffect } from 'react';
import { Search, ShieldAlert, ShieldCheck, ShieldQuestion, Loader2, AlertTriangle, FileSearch, Database, Download, Activity, ListChecks } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import axiosClient from '../services/axiosClient';

interface IntelligenceSource {
    source: string;
    score?: number;
    confidence?: number;
    maliciousVotes?: number;
    totalVotes?: number;
}

interface LookupResponse {
    hash: string;
    riskLevel: 'Malicious' | 'Clean' | 'Unknown' | 'Suspicious';
    score: number;
    reasoning: string[];
    maliciousVotes: number;
    sources: IntelligenceSource[];
    details: any;
    timestamp: string;
    cached: boolean;
}

export default function Dashboard() {
    const [hash, setHash] = useState('');
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState<LookupResponse | null>(null);
    const [recentLookups, setRecentLookups] = useState<LookupResponse[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [filterRisk, setFilterRisk] = useState('');
    const [error, setError] = useState('');

    const fetchRecent = async (search = '', riskLevel = '') => {
        try {
            const res = await axiosClient.get('/hashes/recent', {
                params: { search, riskLevel }
            });
            setRecentLookups(res.data);
        } catch (err) {
            console.error('Failed to fetch recent', err);
        }
    };

    useEffect(() => {
        fetchRecent(searchQuery, filterRisk);
        const interval = setInterval(() => fetchRecent(searchQuery, filterRisk), 10000);
        return () => clearInterval(interval);
    }, [searchQuery, filterRisk]);

    const handleSearch = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!hash.trim() || hash.length < 32 || hash.length > 64) {
            setError('Please enter a valid MD5, SHA1, or SHA256 hash.');
            return;
        }

        setLoading(true);
        setError('');
        setResult(null);

        try {
            const res = await axiosClient.post('/hashes/lookup', { hash });
            setResult(res.data);
            fetchRecent();
        } catch (err: any) {
            if (err.response?.status === 429) {
                setError('API rate limit exceeded. Please try again later.');
            } else if (err.response?.status === 401 || err.response?.status === 403) {
                setError('Unauthorized access. Please check your API keys or login status.');
            } else {
                setError(err.response?.data?.error || 'An error occurred during hash lookup');
            }
        } finally {
            setLoading(false);
        }
    };

    const handleExport = (format: 'json' | 'csv') => {
        if (!result) return;

        let content = '';
        let type = '';
        let extension = format;

        if (format === 'json') {
            content = JSON.stringify(result, null, 2);
            type = 'application/json';
        } else {
            // Basic CSV Export
            const headers = ['Hash', 'Risk Level', 'Score', 'Timestamp', 'Cached'];
            const row = [result.hash, result.riskLevel, result.score, result.timestamp ?? '', result.cached?.toString() ?? 'false'];
            content = [headers.join(','), row.join(',')].join('\n');
            type = 'text/csv';
        }

        const blob = new Blob([content], { type });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `hashguard_report_${result.hash.substring(0, 8)}.${extension}`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const getRiskStyles = (level: string) => {
        switch (level) {
            case 'Malicious': return { text: 'text-red-600', bg: 'bg-red-50', border: 'border-red-200', bar: 'bg-red-500' };
            case 'Clean': return { text: 'text-gray-600', bg: 'bg-gray-50', border: 'border-gray-200', bar: 'bg-gray-500' };
            case 'Suspicious': return { text: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-200', bar: 'bg-amber-500' };
            default: return { text: 'text-gray-500 dark:text-slate-400', bg: 'bg-gray-100 dark:bg-slate-800', border: 'border-gray-200 dark:border-slate-700/50', bar: 'bg-gray-400' };
        }
    };

    const getRiskIcon = (level: string, className = '') => {
        switch (level) {
            case 'Malicious': return <ShieldAlert className={`text-red-500 ${className}`} />;
            case 'Clean': return <ShieldCheck className={`text-gray-500 ${className}`} />;
            case 'Suspicious': return <AlertTriangle className={`text-amber-500 ${className}`} />;
            default: return <ShieldQuestion className={`text-gray-500 dark:text-slate-400 ${className}`} />;
        }
    };

    const handleAdminExport = async () => {
        try {
            const res = await axiosClient.get('/hashes/export', { responseType: 'blob' });
            const url = window.URL.createObjectURL(new Blob([res.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', 'admin_audit_history.json');
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        } catch (err) {
            console.error('Export failed');
            alert('Admin History Export Failed.');
        }
    };

    return (
        <div className="w-full max-w-7xl mx-auto space-y-8 animate-slide-up">
            {/* Search Header */}
            <div className="text-center space-y-4 pt-10 pb-8">
                <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-gray-600 dark:text-gray-400">
                    Malware Hash Lookup
                </h1>
                <p className="text-gray-500 dark:text-slate-400 max-w-2xl mx-auto text-lg">
                    Instantly execute deep analysis on suspicious hashes. Scan for malware risks, domain reputation, and hidden threats with our advanced detection engine.
                </p>
            </div>

            <div className="flex flex-col lg:flex-row gap-8">
                {/* Main Panel */}
                <div className="flex-1 space-y-6">
                    {/* Search Box */}
                    <div className="bg-white dark:bg-slate-800/40 border md:border-2 border-gray-200 dark:border-gray-700/50 shadow-sm p-4 md:p-8 rounded-2xl relative overflow-hidden group">
                        <div className="absolute inset-0 bg-gradient-to-r from-gray-500/5 dark:from-gray-600/10 to-gray-600/5 dark:to-gray-700/10 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                        <form onSubmit={handleSearch} className="relative z-10">
                            
                            <div className="relative flex flex-col md:flex-row gap-3 md:items-center">
        <div className="relative flex-1 flex items-center bg-gray-50 dark:bg-slate-900/50 border border-gray-200 dark:border-slate-700/50 rounded-xl">
            <Search className="absolute left-4 text-gray-400 dark:text-slate-500 w-5 h-5" />
            <input
                type="text"
                value={hash}
                onChange={(e) => { setHash(e.target.value); setError(''); }}
                placeholder="Paste suspicious hash here (e.g. 44d88612fea...)"
                className="w-full bg-transparent border-0 text-gray-800 dark:text-slate-200 pl-12 pr-4 py-4 rounded-xl outline-none placeholder:text-gray-400 dark:text-slate-500 font-mono text-sm md:text-base input-glow"
            />
        </div>
        <button
            type="submit"
            disabled={loading}
            className="bg-black dark:bg-gradient-to-r dark:from-gray-600 dark:to-gray-700 dark:border-0 hover:bg-gray-800 text-white disabled:opacity-50 px-8 py-4 rounded-xl font-bold transition-all w-full md:w-auto flex items-center justify-center gap-2"
        >
            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Analyze Hash'}
        </button>
    </div>
                            {error && (
                                <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="text-red-400 mt-3 text-sm flex items-center gap-2 font-medium">
                                    <AlertTriangle className="w-4 h-4" /> {error}
                                </motion.div>
                            )}
                        </form>
                    </div>

                    {/* Results Area */}
                    <AnimatePresence mode="wait">
                        {result && (
                            <motion.div
                                key={result.hash}
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.95 }}
                                transition={{ duration: 0.3 }}
                                className={`glass-card p-6 md:p-8 border-2 ${getRiskStyles(result.riskLevel).border} shadow-2xl relative overflow-hidden`}
                            >
                                {/* Background glow */}
                                <div className={`absolute -top-32 -right-32 w-64 h-64 rounded-full blur-3xl opacity-20 pointer-events-none ${getRiskStyles(result.riskLevel).bg}`} />

                                <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 pb-6 border-b border-gray-200 dark:border-slate-700/50 gap-4">
                                    <div className="flex items-center gap-4">
                                        <div className="p-3 rounded-full bg-gray-100 dark:bg-slate-800 shadow-inner z-10">
                                            {getRiskIcon(result.riskLevel, 'w-10 h-10')}
                                        </div>
                                        <div className="z-10">
                                            <h2 className="text-3xl font-bold font-mono tracking-tight">{result.riskLevel.toUpperCase()}</h2>
                                            <p className="text-gray-500 dark:text-slate-400 text-sm break-all font-mono mt-1">{result.hash}</p>
                                        </div>
                                    </div>

                                    <div className="flex gap-2">
                                        <button onClick={() => handleExport('json')} className="px-3 py-1.5 rounded-lg border border-gray-300 dark:border-slate-600 hover:border-slate-400 hover:bg-slate-700 transition flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-slate-300">
                                            <Download className="w-4 h-4" /> JSON
                                        </button>
                                        <button onClick={() => handleExport('csv')} className="px-3 py-1.5 rounded-lg border border-gray-300 dark:border-slate-600 hover:border-slate-400 hover:bg-slate-700 transition flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-slate-300">
                                            <Download className="w-4 h-4" /> CSV
                                        </button>
                                    </div>
                                </div>

                                {/* Threat Score Bar */}
                                <div className="mb-8">
                                    <div className="flex justify-between items-end mb-2">
                                        <h3 className="text-sm font-semibold text-gray-700 dark:text-slate-300 flex items-center gap-2"><Activity className="w-4 h-4" /> Aggregated Threat Score</h3>
                                        <span className={`text-2xl font-bold ${getRiskStyles(result.riskLevel).text}`}>{result.score}/100</span>
                                    </div>
                                    <div className="w-full h-3 bg-gray-100 dark:bg-slate-800 rounded-full overflow-hidden">
                                        <motion.div
                                            initial={{ width: 0 }}
                                            animate={{ width: `${result.score}%` }}
                                            transition={{ duration: 1, ease: 'easeOut' }}
                                            className={`h-full ${getRiskStyles(result.riskLevel).bar} box-shadow-glow`}
                                        />
                                    </div>
                                    <div className="mt-3 flex flex-wrap gap-2 gap-y-1 text-xs text-gray-500 dark:text-slate-400">
                                        <strong className="text-gray-700 dark:text-slate-300">Reasoning:</strong>
                                        {result.reasoning?.map((msg, i) => (
                                            <span key={i} className="bg-gray-100 dark:bg-slate-800 px-2 py-0.5 rounded-sm">{msg}</span>
                                        ))}
                                    </div>
                                </div>

                                <h3 className="text-lg font-semibold text-gray-800 dark:text-slate-200 mb-4 border-l-4 border-gray-500 pl-3">Intelligence Sources</h3>
                                <div className="grid grid-cols-1 gap-4 mb-6">
                                    {result.sources?.map((source, i) => (
                                        <motion.div
                                            initial={{ opacity: 0, y: 10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{ delay: i * 0.1 }}
                                            key={source.source}
                                            className="bg-gray-50 dark:bg-slate-900/50 p-4 rounded-xl border border-gray-200 dark:border-slate-700/50 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:border-gray-300 dark:border-slate-600 transition-colors"
                                        >
                                            <div className="flex items-center gap-3">
                                                <div className="bg-gray-100 dark:bg-slate-800 p-2 rounded-lg">
                                                    <ListChecks className="w-5 h-5 text-gray-400" />
                                                </div>
                                                <div>
                                                    <h4 className="font-semibold text-gray-800 dark:text-slate-200">{source.source}</h4>
                                                    <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">Confidence Weighting: {source.confidence != null ? (source.confidence > 1 ? source.confidence.toFixed(0) : (source.confidence * 100).toFixed(0)) : 'N/A'}%</p>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-6">
                                                <div className="text-center">
                                                    <p className="text-[10px] text-gray-500 dark:text-slate-400 uppercase tracking-widest font-bold mb-1">Detections</p>
                                                    <p className="font-mono text-sm text-red-400">{source.maliciousVotes ?? 0} / {source.totalVotes ?? 0}</p>
                                                </div>
                                                <div className="text-center">
                                                    <p className="text-[10px] text-gray-500 dark:text-slate-400 uppercase tracking-widest font-bold mb-1">Score</p>
                                                    <p className="font-mono text-sm text-gray-700 dark:text-slate-300">{source.score != null ? source.score.toFixed(0) : 'N/A'}</p>
                                                </div>
                                            </div>
                                        </motion.div>
                                    ))}
                                </div>

                                {/* Original Context box */}
                                {result.details?.data?.attributes?.meaningful_name && (
                                    <div className="bg-gray-50 dark:bg-slate-900/50 p-4 rounded-xl border border-gray-200 dark:border-slate-700/50">
                                        <h3 className="text-gray-500 dark:text-slate-400 text-xs uppercase tracking-wider font-bold mb-2 flex items-center gap-2"><FileSearch className="w-4 h-4" /> Associated Filename</h3>
                                        <p className="font-medium text-gray-800 dark:text-slate-200 font-mono text-sm">{result.details.data.attributes.meaningful_name}</p>
                                    </div>
                                )}
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {!result && !loading && (
                        <div className="glass-card p-12 flex flex-col items-center justify-center text-gray-500 dark:text-slate-400 border-dashed border-gray-200 dark:border-slate-700/50">
                            <Database className="w-16 h-16 mb-4 opacity-30" />
                            <p className="text-lg">Waiting for input...</p>
                            <p className="text-sm">Submit a hash to view detailed threat intelligence</p>
                        </div>
                    )}
                </div>

                {/* Recent Lookups Sidebar */}
                <div className="w-full lg:w-96 glass-card p-6 h-[700px] flex flex-col">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="font-bold flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin-slow text-gray-400" /> Live Feed</h3>
                        <div className="flex gap-2">
                            <button title="Export raw DB logs" onClick={handleAdminExport} className="text-xs bg-gray-100 dark:bg-slate-800 hover:bg-slate-700 px-2 py-1 rounded text-gray-700 dark:text-slate-300 flex items-center gap-1 transition">
                                <Download className="w-3 h-3" /> Admin Dump
                            </button>
                            <span className="text-xs font-mono bg-gray-500/10 px-2 py-1 rounded text-gray-400 border border-gray-500/20">Active</span>
                        </div>
                    </div>

                    {/* Filters */}
                    <div className="mb-4 flex gap-2">
                        <div className="relative flex-1">
                            <Search className="w-3 h-3 absolute left-2 top-2.5 text-gray-500 dark:text-slate-400" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search hash..."
                                className="w-full bg-white dark:bg-slate-800/40 border border-gray-200 dark:border-slate-700/50 rounded-md py-1.5 pl-7 pr-2 text-xs text-gray-800 dark:text-slate-200 placeholder:text-gray-500 dark:text-slate-400 focus:outline-none focus:border-gray-500"
                            />
                        </div>
                        <select
                            value={filterRisk}
                            onChange={e => setFilterRisk(e.target.value)}
                            className="bg-white dark:bg-slate-800/40 border border-gray-200 dark:border-slate-700/50 rounded-md py-1 px-2 text-xs text-gray-700 dark:text-slate-300 focus:outline-none focus:border-gray-500"
                        >
                            <option value="">All</option>
                            <option value="Malicious">Malicious</option>
                            <option value="Suspicious">Suspicious</option>
                            <option value="Clean">Clean</option>
                        </select>
                    </div>

                    <div className="flex-1 overflow-y-auto pr-2 space-y-3 relative">
                        {loading && !result && (
                            <div className="absolute inset-0 bg-gray-50 dark:bg-slate-900/50 backdrop-blur-sm z-10 flex items-center justify-center rounded-lg">
                                <Loader2 className="w-8 h-8 text-gray-500 animate-spin" />
                            </div>
                        )}
                        <AnimatePresence>
                            {recentLookups.length === 0 ? (
                                <p className="text-gray-500 dark:text-slate-400 text-center mt-10">No recent lookups</p>
                            ) : (
                                recentLookups.map((lookup, i) => (
                                    <motion.div
                                        initial={{ opacity: 0, x: -20 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{ delay: i * 0.05 }}
                                        key={lookup.timestamp + i + lookup.hash}
                                        className="bg-white dark:bg-slate-800/40 p-3 rounded-lg border border-gray-200 dark:border-slate-700/50 flex items-start gap-3 hover:bg-gray-50 dark:bg-slate-900/50 hover:border-gray-300 dark:border-slate-600 transition-all cursor-pointer"
                                        onClick={() => {
                                            setHash(lookup.hash);
                                        }}
                                        title="Click to search again"
                                    >
                                        <div className="mt-1">{getRiskIcon(lookup.riskLevel, 'w-5 h-5')}</div>
                                        <div className="flex-1 overflow-hidden">
                                            <p className="text-xs font-mono text-gray-700 dark:text-slate-300 truncate">{lookup.hash}</p>
                                            <div className="flex justify-between items-center mt-1">
                                                <span className={`text-[10px] font-bold uppercase tracking-wider ${getRiskStyles(lookup.riskLevel).text}`}>{lookup.riskLevel}</span>
                                                <div className="flex gap-2 items-center">
                                                    {lookup.cached && <span className="text-[9px] bg-gray-500/20 text-gray-400 px-1 rounded">CACHE</span>}
                                                    <span className="text-[10px] text-gray-500 dark:text-slate-400">{lookup.timestamp ? new Date(lookup.timestamp).toLocaleTimeString() : ''}</span>
                                                </div>
                                            </div>
                                        </div>
                                    </motion.div>
                                ))
                            )}
                        </AnimatePresence>
                    </div>
                </div>
            </div>
        </div>
    );
}
