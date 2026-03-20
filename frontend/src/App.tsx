import { useState, useEffect } from 'react';
import { Sun, Moon } from 'lucide-react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import ThreatIntelDocumentation from './pages/ThreatIntelDocumentation';
import APIDocumentation from './pages/APIDocumentation';
import PrivacyPolicy from './pages/PrivacyPolicy';
import TermsOfUse from './pages/TermsOfUse';
import edtLogo from './assets/EDTlogo.jpg';

function App() {
  const [logoError, setLogoError] = useState(false);
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDark]);

  return (
    <BrowserRouter>
      <div className="min-h-screen flex flex-col">
        <nav className="bg-white dark:bg-slate-800/40 border-b border-gray-200 dark:border-slate-700/50 px-6 py-4 flex justify-between items-center sticky top-0 z-50">
          <div className="flex items-center gap-3">
            {!logoError ? (
              <img
                src={edtLogo}
                alt="CyberEDT Logo"
                className="h-12 md:h-14 w-auto object-contain drop-shadow-sm"
                onError={() => setLogoError(true)}
              />
            ) : (
              <div
                className="px-3 py-1.5 bg-black dark:bg-gradient-to-r dark:from-gray-600 dark:to-gray-700 dark:border-0 text-white text-sm font-bold rounded"
                title="Refresh to retry loading logo"
              >
                CyberEDT
              </div>
            )}
            <h1 className="text-lg font-bold text-gray-600 dark:text-gray-400 ml-2 hidden sm:block">
              HashGuard Sentinel
            </h1>
          </div>
          <div className="hidden md:flex gap-6 text-sm font-medium text-gray-500 dark:text-slate-400 items-center">
            <a href="/" className="hover:text-gray-600 dark:hover:text-gray-400 transition-colors">Dashboard</a>
            <a href="/threat-intel" className="hover:text-gray-600 dark:hover:text-gray-400 transition-colors">Threat Intel</a>
            <a href="/api-docs" className="hover:text-gray-600 dark:hover:text-gray-400 transition-colors">API Docs</a>
            <a href="/privacy" className="hover:text-gray-600 dark:hover:text-gray-400 transition-colors">Privacy</a>
            <a href="/terms" className="hover:text-gray-600 dark:hover:text-gray-400 transition-colors">Terms</a>
            <button
              onClick={() => setIsDark(!isDark)}
              className="p-2 aspect-square rounded-md border border-gray-200 dark:border-slate-700/50 hover:bg-gray-100 dark:hover:bg-slate-800 transition text-gray-700 dark:text-slate-200"
              title="Toggle Theme"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </nav>

        {/* Main Content */}
        <main className="flex-grow flex flex-col p-4 pt-8">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/threat-intel" element={<ThreatIntelDocumentation />} />
            <Route path="/api-docs" element={<APIDocumentation />} />
            <Route path="/privacy" element={<PrivacyPolicy />} />
            <Route path="/terms" element={<TermsOfUse />} />
          </Routes>
        </main>

        <footer className="py-8 text-center text-sm border-t border-gray-200 dark:border-slate-700/50 mt-12 bg-white dark:bg-slate-800/40 text-gray-500 dark:text-slate-400 w-full mt-auto">
          <div className="max-w-7xl mx-auto px-4">
            <p>© {new Date().getFullYear()} CyberEDT. All rights reserved.</p>
            <div className="mt-3 text-xs flex justify-center gap-4">
              <a href="/privacy" className="hover:text-gray-600 dark:hover:text-gray-400 transition-colors">Privacy Policy</a>
              <span className="text-gray-300">|</span>
              <a href="/terms" className="hover:text-gray-600 dark:hover:text-gray-400 transition-colors">Terms of Use</a>
            </div>
            <p className="mt-6 text-xs text-gray-400 dark:text-slate-500">Disclaimer: This tool provides heuristic analysis for educational purposes. Always verify manually.</p>
            <p className="mt-2 text-xs">These tools come under CyberEDT ecosystem.</p>
          </div>
        </footer>
      </div>
    </BrowserRouter>
  );
}

export default App;
