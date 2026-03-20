const fs = require('fs');
const path = require('path');

const dashboardPath = path.join(__dirname, 'src', 'pages', 'Dashboard.tsx');
let content = fs.readFileSync(dashboardPath, 'utf8');

// Title section
content = content.replace(
    /text-4xl md:text-6xl font-extrabold tracking-tight[\s\S]*?<\/h1>/,
    'text-4xl md:text-5xl font-extrabold tracking-tight text-[#2563EB]">\n                    Malware Hash Lookup\n                </h1>'
);
content = content.replace(
    /Cross-reference file hashes against global threat intelligence sources instantly\. Detect malicious indicators, classify risks, and protect your enterprise\./,
    'Instantly execute deep analysis on suspicious hashes. Scan for malware risks, domain reputation, and hidden threats with our advanced detection engine.'
);

// Search input wrapper classes
content = content.replace(
    /glass-card p-6 md:p-8 relative overflow-hidden group/,
    'bg-white border md:border-2 border-blue-100 shadow-sm p-4 md:p-8 rounded-2xl relative overflow-hidden group'
);

// Replace label
content = content.replace(
    /<label className="block text-sm font-semibold text-slate-300 mb-2">[\s\S]*?<\/label>/,
    '' // remove the label because the screenshot just relies on placeholder
);

// Replace input layout
content = content.replace(
    /<div className="relative flex items-center">[\s\S]*?<\/button>\s*<\/div>/,
    `<div className="relative flex flex-col md:flex-row gap-3 md:items-center">
        <div className="relative flex-1 flex items-center bg-gray-50 border border-gray-200 rounded-xl">
            <Search className="absolute left-4 text-gray-400 w-5 h-5" />
            <input
                type="text"
                value={hash}
                onChange={(e) => { setHash(e.target.value); setError(''); }}
                placeholder="Paste suspicious hash here (e.g. 44d88612fea...)"
                className="w-full bg-transparent border-0 text-gray-800 pl-12 pr-4 py-4 rounded-xl outline-none placeholder:text-gray-400 font-mono text-sm md:text-base input-glow"
            />
        </div>
        <button
            type="submit"
            disabled={loading}
            className="bg-black hover:bg-gray-800 text-white disabled:opacity-50 px-8 py-4 rounded-xl font-bold transition-all w-full md:w-auto flex items-center justify-center gap-2"
        >
            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Analyze Hash'}
        </button>
    </div>`
);

// Replace risk styles
content = content.replace(
    /case 'Malicious': return \{ text: 'text-red-500', bg: 'bg-red-500\/10', border: 'border-red-500\/50', bar: 'bg-red-500' \};/,
    "case 'Malicious': return { text: 'text-red-600', bg: 'bg-red-50', border: 'border-red-200', bar: 'bg-red-500' };"
);
content = content.replace(
    /case 'Clean': return \{ text: 'text-emerald-500', bg: 'bg-emerald-500\/10', border: 'border-emerald-500\/50', bar: 'bg-emerald-500' \};/,
    "case 'Clean': return { text: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-200', bar: 'bg-emerald-500' };"
);
content = content.replace(
    /case 'Suspicious': return \{ text: 'text-amber-500', bg: 'bg-amber-500\/10', border: 'border-amber-500\/50', bar: 'bg-amber-500' \};/,
    "case 'Suspicious': return { text: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-200', bar: 'bg-amber-500' };"
);
content = content.replace(
    /default: return \{ text: 'text-slate-400', bg: 'bg-slate-500\/10', border: 'border-slate-500\/50', bar: 'bg-slate-500' \};/,
    "default: return { text: 'text-gray-500', bg: 'bg-gray-100', border: 'border-gray-200', bar: 'bg-gray-400' };"
);

// Theme variable replaces over the whole file
content = content.replace(/border-slate-700\/50/g, 'border-gray-200');
content = content.replace(/border-slate-700\/30/g, 'border-gray-200');
content = content.replace(/border-slate-700/g, 'border-gray-200');
content = content.replace(/border-slate-600/g, 'border-gray-300');
content = content.replace(/border-slate-500\/50/g, 'border-gray-300');
content = content.replace(/text-slate-500/g, 'text-gray-500');
content = content.replace(/text-slate-400/g, 'text-gray-500');
content = content.replace(/text-slate-300/g, 'text-gray-700');
content = content.replace(/text-slate-200/g, 'text-gray-800');
content = content.replace(/bg-slate-900\/50/g, 'bg-gray-50');
content = content.replace(/bg-slate-900\/40/g, 'bg-white');
content = content.replace(/bg-slate-900/g, 'bg-white');
content = content.replace(/bg-slate-800\/80/g, 'bg-gray-50');
content = content.replace(/bg-slate-800\/50/g, 'bg-gray-100');
content = content.replace(/bg-slate-800\/40/g, 'bg-gray-50');
content = content.replace(/bg-slate-800/g, 'bg-gray-100');

// "Live Feed" dark overlay to light overlay
content = content.replace(
    /absolute inset-0 bg-slate-900\/50 backdrop-blur-sm z-10/g,
    'absolute inset-0 bg-white/50 backdrop-blur-sm z-10'
);

fs.writeFileSync(dashboardPath, content);
console.log('Theme updated successfully.');
