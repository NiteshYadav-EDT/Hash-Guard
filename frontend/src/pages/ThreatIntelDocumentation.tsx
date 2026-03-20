import React, { useState, useEffect } from 'react';
import { ChevronRight, Shield, Database, Zap, AlertTriangle, Lock, Clock, Activity, CheckCircle, XCircle, AlertCircle } from 'lucide-react';

const ThreatIntelDocumentation = () => {
  const [activeSection, setActiveSection] = useState('overview');
  const [isScrolled, setIsScrolled] = useState(false);

  const sections = [
    { id: 'overview', title: 'Overview', icon: Shield },
    { id: 'supported-hashes', title: 'Supported Hash Types', icon: Database },
    { id: 'threat-sources', title: 'Threat Intelligence Sources', icon: Activity },
    { id: 'scoring-system', title: 'Threat Scoring System', icon: AlertTriangle },
    { id: 'detection-engines', title: 'Detection Engines', icon: Zap },
    { id: 'malware-classification', title: 'Malware Classification', icon: AlertCircle },
    { id: 'caching-performance', title: 'Caching & Performance', icon: Clock },
    { id: 'limitations', title: 'Limitations', icon: XCircle },
    { id: 'security-model', title: 'Security Model', icon: Lock }
  ];

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
      
      // Update active section based on scroll position
      const sectionElements = sections.map(section => ({
        id: section.id,
        element: document.getElementById(section.id)
      }));
      
      const currentSection = sectionElements.find(section => {
        if (section.element) {
          const rect = section.element.getBoundingClientRect();
          return rect.top <= 100 && rect.bottom >= 100;
        }
        return false;
      });
      
      if (currentSection) {
        setActiveSection(currentSection.id);
      }
    };

    window.addEventListener('scroll', handleScroll);
    handleScroll();
    
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToSection = (sectionId: string) => {
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const ScoreCard = ({ score, label, color, bgColor }: { score: string; label: string; color: string; bgColor: string }) => (
    <div className={`p-4 rounded-lg border-2 ${bgColor} ${color} transition-all hover:scale-105`}>
      <div className="text-2xl font-bold">{score}</div>
      <div className="text-sm font-medium">{label}</div>
    </div>
  );

  const FeatureCard = ({ icon: Icon, title, description }: { icon: React.ElementType; title: string; description: string }) => (
    <div className="flex gap-3 p-4 bg-gray-50 dark:bg-slate-800 rounded-lg">
      <Icon className="w-5 h-5 text-gray-600 dark:text-gray-400 mt-1 flex-shrink-0" />
      <div>
        <h4 className="font-semibold text-gray-900 dark:text-slate-200">{title}</h4>
        <p className="text-sm text-gray-600 dark:text-slate-400 mt-1">{description}</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-slate-900">
      <div className="flex">
        {/* Sidebar */}
        <aside className={`fixed left-0 top-0 h-full w-64 bg-white dark:bg-slate-800 border-r border-gray-200 dark:border-slate-700 transition-all z-40 ${isScrolled ? 'shadow-lg' : ''}`}>
          <div className="p-6">
            <div className="flex items-center gap-2 mb-8">
              <Shield className="w-6 h-6 text-gray-600 dark:text-gray-400" />
              <h1 className="text-xl font-bold text-gray-900 dark:text-slate-200">Threat Intelligence</h1>
            </div>
            
            <nav className="space-y-1">
              {sections.map((section) => {
                const Icon = section.icon;
                return (
                  <button
                    key={section.id}
                    onClick={() => scrollToSection(section.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-left transition-all ${
                      activeSection === section.id
                        ? 'bg-gray-100 dark:bg-gray-900 text-gray-600 dark:text-gray-400 border-l-2 border-gray-600 dark:border-gray-400'
                        : 'text-gray-600 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-700 hover:text-gray-900 dark:hover:text-slate-200'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span className="text-sm font-medium">{section.title}</span>
                    {activeSection === section.id && <ChevronRight className="w-4 h-4 ml-auto" />}
                  </button>
                );
              })}
            </nav>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 ml-64">
          <div className="max-w-4xl mx-auto p-8">
            {/* Header */}
            <div className="mb-12">
              <h1 className="text-4xl font-bold text-gray-900 dark:text-slate-200 mb-4">
                Threat Intelligence Documentation
              </h1>
              <p className="text-lg text-gray-600 dark:text-slate-400">
                Comprehensive guide to HashGuard Sentinel's threat intelligence capabilities and detection systems.
              </p>
            </div>

            {/* Overview Section */}
            <section id="overview" className="mb-16 scroll-mt-24">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-200 mb-6 flex items-center gap-2">
                <Shield className="w-6 h-6 text-gray-600 dark:text-gray-400" />
                Overview
              </h2>
              <div className="prose prose-lg dark:prose-invert max-w-none">
                <p className="text-gray-700 dark:text-slate-300 leading-relaxed">
                  HashGuard Sentinel performs <strong>real-time malware intelligence lookups</strong> for file hashes, 
                  providing immediate threat assessments to help security professionals make informed decisions about 
                  potentially malicious files.
                </p>
                <p className="text-gray-700 dark:text-slate-300 leading-relaxed mt-4">
                  The system aggregates threat intelligence from multiple sources and presents unified results, 
                  enabling rapid analysis of suspicious files without requiring manual investigation across various platforms.
                </p>
              </div>
            </section>

            {/* Supported Hash Types */}
            <section id="supported-hashes" className="mb-16 scroll-mt-24">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-200 mb-6 flex items-center gap-2">
                <Database className="w-6 h-6 text-gray-600 dark:text-gray-400" />
                Supported Hash Types
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white dark:bg-slate-800 p-6 rounded-lg border border-gray-200 dark:border-slate-700">
                  <h3 className="font-mono text-lg font-bold text-gray-900 dark:text-slate-200 mb-2">MD5</h3>
                  <p className="text-sm text-gray-600 dark:text-slate-400">128-bit hash value, widely used for file integrity verification</p>
                </div>
                <div className="bg-white dark:bg-slate-800 p-6 rounded-lg border border-gray-200 dark:border-slate-700">
                  <h3 className="font-mono text-lg font-bold text-gray-900 dark:text-slate-200 mb-2">SHA1</h3>
                  <p className="text-sm text-gray-600 dark:text-slate-400">160-bit hash value, commonly used in digital signatures</p>
                </div>
                <div className="bg-white dark:bg-slate-800 p-6 rounded-lg border border-gray-200 dark:border-slate-700">
                  <h3 className="font-mono text-lg font-bold text-gray-900 dark:text-slate-200 mb-2">SHA256</h3>
                  <p className="text-sm text-gray-600 dark:text-slate-400">256-bit hash value, provides enhanced security and collision resistance</p>
                </div>
              </div>
              <div className="mt-6 p-4 bg-gray-100 dark:bg-gray-900 rounded-lg border border-gray-300 dark:border-gray-700">
                <p className="text-sm text-gray-700 dark:text-gray-400">
                  <strong>Note:</strong> Users can analyze any of these hash types to determine whether a file is malicious or safe.
                </p>
              </div>
            </section>

            {/* Threat Intelligence Sources */}
            <section id="threat-sources" className="mb-16 scroll-mt-24">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-200 mb-6 flex items-center gap-2">
                <Activity className="w-6 h-6 text-gray-600 dark:text-gray-400" />
                Threat Intelligence Sources
              </h2>
              <p className="text-gray-700 dark:text-slate-300 mb-6">
                The platform aggregates intelligence from multiple sources to provide comprehensive threat assessments:
              </p>
              <div className="space-y-4">
                <FeatureCard
                  icon={Database}
                  title="VirusTotal"
                  description="Multi-engine antivirus scanner with over 70 detection engines and global threat intelligence sharing"
                />
                <FeatureCard
                  icon={AlertTriangle}
                  title="MalwareBazaar"
                  description="Malware distribution and analysis platform providing real-time threat samples and family classifications"
                />
                <FeatureCard
                  icon={Shield}
                  title="Internal Threat Intelligence Database"
                  description="Proprietary database containing known malicious indicators, custom signatures, and historical analysis data"
                />
              </div>
              <div className="mt-6 p-4 bg-gray-100 dark:bg-gray-900 rounded-lg border border-gray-300 dark:border-gray-700">
                <p className="text-sm text-gray-700 dark:text-gray-400">
                  <strong>Unified Assessment:</strong> The system merges results from all sources to provide a single, comprehensive threat assessment.
                </p>
              </div>
            </section>

            {/* Threat Scoring System */}
            <section id="scoring-system" className="mb-16 scroll-mt-24">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-200 mb-6 flex items-center gap-2">
                <AlertTriangle className="w-6 h-6 text-gray-600 dark:text-gray-400" />
                Threat Scoring System
              </h2>
              <p className="text-gray-700 dark:text-slate-300 mb-6">
                Threat scores are calculated using a comprehensive algorithm that considers multiple factors:
              </p>
              
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                <ScoreCard score="0-20" label="Clean" color="text-green-600 dark:text-green-400" bgColor="bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800" />
                <ScoreCard score="21-40" label="Suspicious" color="text-yellow-600 dark:text-yellow-400" bgColor="bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800" />
                <ScoreCard score="41-70" label="Malicious" color="text-orange-600 dark:text-orange-400" bgColor="bg-orange-50 dark:bg-orange-900/20 border-orange-200 dark:border-orange-800" />
                <ScoreCard score="71-100" label="Critical Malware" color="text-red-600 dark:text-red-400" bgColor="bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800" />
              </div>

              <div className="bg-white dark:bg-slate-800 p-6 rounded-lg border border-gray-200 dark:border-slate-700">
                <h3 className="font-semibold text-gray-900 dark:text-slate-200 mb-4">Scoring Factors:</h3>
                <ul className="space-y-3">
                  <li className="flex items-start gap-2">
                    <CheckCircle className="w-5 h-5 text-green-500 mt-0.5 flex-shrink-0" />
                    <span className="text-gray-700 dark:text-slate-300">Detection engine results and consensus</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle className="w-5 h-5 text-green-500 mt-0.5 flex-shrink-0" />
                    <span className="text-gray-700 dark:text-slate-300">Threat database matches and known indicators</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle className="w-5 h-5 text-green-500 mt-0.5 flex-shrink-0" />
                    <span className="text-gray-700 dark:text-slate-300">Malware family indicators and behavioral patterns</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle className="w-5 h-5 text-green-500 mt-0.5 flex-shrink-0" />
                    <span className="text-gray-700 dark:text-slate-300">Temporal factors and recent threat activity</span>
                  </li>
                </ul>
              </div>
            </section>

            {/* Detection Engines */}
            <section id="detection-engines" className="mb-16 scroll-mt-24">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-200 mb-6 flex items-center gap-2">
                <Zap className="w-6 h-6 text-gray-600 dark:text-gray-400" />
                Detection Engines
              </h2>
              <p className="text-gray-700 dark:text-slate-300 mb-6">
                Detection results include comprehensive analysis from multiple security engines:
              </p>
              
              <div className="bg-white dark:bg-slate-800 p-6 rounded-lg border border-gray-200 dark:border-slate-700">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="font-semibold text-gray-900 dark:text-slate-200 mb-3">Analysis Components:</h3>
                    <ul className="space-y-2 text-gray-700 dark:text-slate-300">
                      <li>• Antivirus engine detections</li>
                      <li>• Malware family classification</li>
                      <li>• Threat tags and indicators</li>
                      <li>• Behavioral analysis results</li>
                    </ul>
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900 dark:text-slate-200 mb-3">Example Output:</h3>
                    <div className="p-4 bg-gray-50 dark:bg-slate-700 rounded-lg font-mono text-sm">
                      <div className="text-red-600 dark:text-red-400">23/70 engines detected this hash as malicious</div>
                      <div className="text-gray-600 dark:text-gray-400 mt-2">First seen: 2024-01-15</div>
                      <div className="text-gray-600 dark:text-gray-400">Last seen: 2024-03-10</div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Malware Classification */}
            <section id="malware-classification" className="mb-16 scroll-mt-24">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-200 mb-6 flex items-center gap-2">
                <AlertCircle className="w-6 h-6 text-gray-600 dark:text-gray-400" />
                Malware Classification
              </h2>
              <p className="text-gray-700 dark:text-slate-300 mb-6">
                Results may contain detailed malware family classifications:
              </p>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-lg border border-red-200 dark:border-red-800">
                  <h3 className="font-semibold text-red-800 dark:text-red-400 mb-2">Trojan</h3>
                  <p className="text-sm text-red-700 dark:text-red-300">Disguised malware that appears legitimate</p>
                </div>
                <div className="bg-orange-50 dark:bg-orange-900/20 p-4 rounded-lg border border-orange-200 dark:border-orange-800">
                  <h3 className="font-semibold text-orange-800 dark:text-orange-400 mb-2">Ransomware</h3>
                  <p className="text-sm text-orange-700 dark:text-orange-300">Encrypts files and demands payment</p>
                </div>
                <div className="bg-yellow-50 dark:bg-yellow-900/20 p-4 rounded-lg border border-yellow-200 dark:border-yellow-800">
                  <h3 className="font-semibold text-yellow-800 dark:text-yellow-400 mb-2">Spyware</h3>
                  <p className="text-sm text-yellow-700 dark:text-yellow-300">Monitors user activity and data</p>
                </div>
                <div className="bg-purple-50 dark:bg-purple-900/20 p-4 rounded-lg border border-purple-200 dark:border-purple-800">
                  <h3 className="font-semibold text-purple-800 dark:text-purple-400 mb-2">Infostealer</h3>
                  <p className="text-sm text-purple-700 dark:text-purple-300">Steals sensitive information</p>
                </div>
              </div>

              <div className="mt-6 bg-white dark:bg-slate-800 p-6 rounded-lg border border-gray-200 dark:border-slate-700">
                <h3 className="font-semibold text-gray-900 dark:text-slate-200 mb-3">Common Malware Families:</h3>
                <div className="flex flex-wrap gap-2">
                  {['RedLine Stealer', 'AgentTesla', 'Emotet', 'TrickBot', 'Qakbot', 'Conti', 'LockBit', 'REvil'].map((family) => (
                    <span key={family} className="px-3 py-1 bg-gray-100 dark:bg-slate-700 text-gray-700 dark:text-slate-300 rounded-full text-sm">
                      {family}
                    </span>
                  ))}
                </div>
              </div>
            </section>

            {/* Caching & Performance */}
            <section id="caching-performance" className="mb-16 scroll-mt-24">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-200 mb-6 flex items-center gap-2">
                <Clock className="w-6 h-6 text-gray-600 dark:text-gray-400" />
                Caching & Performance
              </h2>
              <p className="text-gray-700 dark:text-slate-300 mb-6">
                The platform employs multiple caching strategies to ensure optimal performance:
              </p>
              
              <div className="space-y-4">
                <FeatureCard
                  icon={Database}
                  title="Redis Caching"
                  description="Distributed in-memory caching for frequently accessed hash results and threat intelligence data"
                />
                <FeatureCard
                  icon={Zap}
                  title="Memory Caching"
                  description="Application-level caching for ultra-fast access to recent queries and popular threat indicators"
                />
                <FeatureCard
                  icon={Activity}
                  title="Parallel API Queries"
                  description="Concurrent requests to multiple threat intelligence sources to minimize response times"
                />
              </div>
              
              <div className="mt-6 p-4 bg-gray-100 dark:bg-gray-900 rounded-lg border border-gray-300 dark:border-gray-700">
                <p className="text-sm text-gray-700 dark:text-gray-400">
                  <strong>Performance Goal:</strong> Lookup times remain under 5 seconds for 99% of queries, even during peak usage.
                </p>
              </div>
            </section>

            {/* Limitations */}
            <section id="limitations" className="mb-16 scroll-mt-24">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-200 mb-6 flex items-center gap-2">
                <XCircle className="w-6 h-6 text-gray-600 dark:text-gray-400" />
                Limitations
              </h2>
              <div className="space-y-4">
                <div className="bg-yellow-50 dark:bg-yellow-900/20 p-4 rounded-lg border border-yellow-200 dark:border-yellow-800">
                  <h3 className="font-semibold text-yellow-800 dark:text-yellow-400 mb-2">Dynamic Threat Landscape</h3>
                  <p className="text-sm text-yellow-700 dark:text-yellow-300">
                    Threat intelligence results may change over time as new malware variants emerge and detection patterns evolve.
                  </p>
                </div>
                <div className="bg-yellow-50 dark:bg-yellow-900/20 p-4 rounded-lg border border-yellow-200 dark:border-yellow-800">
                  <h3 className="font-semibold text-yellow-800 dark:text-yellow-400 mb-2">Engine Disagreement</h3>
                  <p className="text-sm text-yellow-700 dark:text-yellow-300">
                    Different detection engines may produce conflicting results, requiring careful analysis of consensus and confidence levels.
                  </p>
                </div>
                <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-lg border border-red-200 dark:border-red-800">
                  <h3 className="font-semibold text-red-800 dark:text-red-400 mb-2">No Absolute Safety Guarantee</h3>
                  <p className="text-sm text-red-700 dark:text-red-300">
                    A clean result does not guarantee file safety, as novel malware may not yet be detected by any engine.
                  </p>
                </div>
              </div>
            </section>

            {/* Security Model */}
            <section id="security-model" className="mb-16 scroll-mt-24">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-200 mb-6 flex items-center gap-2">
                <Lock className="w-6 h-6 text-gray-600 dark:text-gray-400" />
                Security Model
              </h2>
              <p className="text-gray-700 dark:text-slate-300 mb-6">
                HashGuard Sentinel implements multiple security measures to protect user data and ensure privacy:
              </p>
              
              <div className="space-y-4">
                <FeatureCard
                  icon={Shield}
                  title="Hash-Only Processing"
                  description="Only hash values are processed and transmitted - user files are never uploaded automatically"
                />
                <FeatureCard
                  icon={Lock}
                  title="Secure API Key Management"
                  description="All API keys and credentials are securely stored on the backend with encrypted access"
                />
                <FeatureCard
                  icon={AlertTriangle}
                  title="Rate Limiting"
                  description="Strict rate limiting is enforced to prevent abuse and ensure fair resource allocation"
                />
                <FeatureCard
                  icon={Database}
                  title="Data Minimization"
                  description="Only necessary data is collected and retained according to the principle of data minimization"
                />
              </div>
            </section>

            {/* Footer */}
            <div className="mt-16 pt-8 border-t border-gray-200 dark:border-slate-700">
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-600 dark:text-slate-400">
                  Last updated: March 13, 2026
                </p>
                <button
                  onClick={() => window.history.back()}
                  className="flex items-center gap-2 px-4 py-2 bg-gray-600 dark:bg-slate-600 text-white rounded-lg hover:bg-gray-700 dark:hover:bg-slate-700 transition-colors"
                >
                  <ChevronRight className="w-4 h-4 rotate-180" />
                  Back to Dashboard
                </button>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default ThreatIntelDocumentation;
