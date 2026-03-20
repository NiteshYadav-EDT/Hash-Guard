"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.checkHashWithVT = void 0;
const axios_1 = __importDefault(require("axios"));
const checkHashWithVT = async (hash) => {
    const apiKey = process.env.VIRUSTOTAL_API_KEY;
    if (!apiKey || apiKey === 'demo_vt_api_key') {
        console.warn('Using mock VT response because no valid API key is configured');
        // Return mock data for demonstration
        return getMockVtData(hash);
    }
    try {
        const response = await axios_1.default.get(`https://www.virustotal.com/api/v3/files/${hash}`, {
            headers: {
                'x-apikey': apiKey
            }
        });
        return response.data;
    }
    catch (error) {
        if (error.response?.status === 404) {
            return { data: { attributes: { last_analysis_stats: { malicious: 0, harmless: 0, undetected: 1 } }, notes: "Not found in VT" } };
        }
        throw error;
    }
};
exports.checkHashWithVT = checkHashWithVT;
function getMockVtData(hash) {
    // Simple mock mechanism - if hash starts with 'e', malicious
    const isMalicious = hash.toLowerCase().startsWith('e') || hash.toLowerCase().startsWith('6');
    return {
        data: {
            attributes: {
                last_analysis_stats: {
                    malicious: isMalicious ? Math.floor(Math.random() * 40) + 5 : 0,
                    harmless: isMalicious ? 2 : 45,
                    undetected: 10,
                    suspicious: isMalicious ? 5 : 1
                },
                meaningful_name: isMalicious ? 'Trojan.Win32.Generic' : 'clean_file.exe'
            }
        }
    };
}
