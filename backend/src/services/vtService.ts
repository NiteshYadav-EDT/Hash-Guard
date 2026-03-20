import axios from 'axios';

export const checkHashWithVT = async (hash: string) => {
    const apiKey = process.env.VIRUSTOTAL_API_KEY;
    if (!apiKey || apiKey === 'demo_vt_api_key') {
        console.warn('Using mock VT response because no valid API key is configured');
        // Return mock data for demonstration
        return getMockVtData(hash);
    }

    try {
        const response = await axios.get(`https://www.virustotal.com/api/v3/files/${hash}`, {
            headers: {
                'x-apikey': apiKey
            }
        });
        return response.data;
    } catch (error: any) {
        if (error.response?.status === 404) {
            return { data: { attributes: { last_analysis_stats: { malicious: 0, harmless: 0, undetected: 1 } }, notes: "Not found in VT" } };
        }
        throw error;
    }
};

function getMockVtData(hash: string) {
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
