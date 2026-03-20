import { useState, useEffect } from 'react';
import { Code, Copy, Check, Shield, Database, Zap, AlertTriangle, Lock, Key, Clock, Activity, Send, Globe, Mail, MapPin, CheckCircle } from 'lucide-react';

const APIDocumentation = () => {
  const [copiedText, setCopiedText] = useState('');
  const [activeSection, setActiveSection] = useState('overview');
  const [isScrolled, setIsScrolled] = useState(false);

  const sections = [
    { id: 'overview', title: 'Overview', icon: Shield },
    { id: 'authentication', title: 'Authentication', icon: Key },
    { id: 'endpoints', title: 'Endpoints', icon: Send },
    { id: 'responses', title: 'Responses', icon: Database },
    { id: 'errors', title: 'Error Responses', icon: AlertTriangle },
    { id: 'rate-limits', title: 'Rate Limits', icon: Clock },
    { id: 'security', title: 'Security', icon: Lock },
    { id: 'versioning', title: 'Versioning', icon: Globe },
    { id: 'use-cases', title: 'Use Cases', icon: Activity },
    { id: 'contact', title: 'Contact', icon: Mail }
  ];

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
      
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

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(text);
    setTimeout(() => setCopiedText(''), 2000);
  };

  const CodeBlock = ({ code, title }: { code: string; title?: string }) => (
    <div className="bg-gray-900 dark:bg-slate-800 rounded-lg overflow-hidden">
      {title && (
        <div className="px-4 py-2 bg-gray-800 dark:bg-slate-700 border-b border-gray-700 dark:border-slate-600">
          <span className="text-sm text-gray-300 dark:text-slate-300">{title}</span>
        </div>
      )}
      <div className="relative">
        <pre className="p-4 text-sm text-gray-300 dark:text-slate-300 overflow-x-auto">
          <code>{code}</code>
        </pre>
        <button
          onClick={() => copyToClipboard(code)}
          className="absolute top-2 right-2 p-2 bg-gray-700 dark:bg-slate-600 rounded hover:bg-gray-600 dark:hover:bg-slate-500 transition-colors"
        >
          {copiedText === code ? (
            <Check className="w-4 h-4 text-green-400" />
          ) : (
            <Copy className="w-4 h-4 text-gray-400" />
          )}
        </button>
      </div>
    </div>
  );

  const ScoreCard = ({ score, label, color, bgColor }: { score: string; label: string; color: string; bgColor: string }) => (
    <div className={`p-3 rounded-lg border-2 ${bgColor} ${color} transition-all hover:scale-105`}>
      <div className="text-xl font-bold">{score}</div>
      <div className="text-sm font-medium">{label}</div>
    </div>
  );

  const EndpointCard = ({ method, path, description }: { method: string; path: string; description: string }) => (
    <div className="bg-white dark:bg-slate-800 p-6 rounded-lg border border-gray-200 dark:border-slate-700">
      <div className="flex items-center gap-3 mb-3">
        <span className={`px-3 py-1 rounded text-sm font-medium ${
          method === 'POST' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' :
          method === 'GET' ? 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400' :
          'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400'
        }`}>
          {method}
        </span>
        <code className="text-sm font-mono text-gray-900 dark:text-slate-200">{path}</code>
      </div>
      <p className="text-gray-600 dark:text-slate-400">{description}</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-slate-900">
      <div className="flex">
        {/* Sidebar */}
        <aside className={`fixed left-0 top-0 h-full w-64 bg-white dark:bg-slate-800 border-r border-gray-200 dark:border-slate-700 transition-all z-40 ${isScrolled ? 'shadow-lg' : ''}`}>
          <div className="p-6">
            <div className="flex items-center gap-2 mb-8">
              <Code className="w-6 h-6 text-gray-600 dark:text-gray-400" />
              <h1 className="text-xl font-bold text-gray-900 dark:text-slate-200">API Documentation</h1>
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
                HashGuard Sentinel API Documentation
              </h1>
              <p className="text-lg text-gray-600 dark:text-slate-400">
                Comprehensive API documentation for malware hash intelligence and threat analysis.
              </p>
            </div>

            {/* Overview Section */}
            <section id="overview" className="mb-16 scroll-mt-24">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-200 mb-6 flex items-center gap-2">
                <Shield className="w-6 h-6 text-gray-600 dark:text-gray-400" />
                Overview
              </h2>
              
              <p className="text-gray-700 dark:text-slate-300 mb-6">
                The HashGuard Sentinel API allows developers and security tools to query malware intelligence using file hashes.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                <div className="bg-white dark:bg-slate-800 p-6 rounded-lg border border-gray-200 dark:border-slate-700">
                  <h3 className="font-semibold text-gray-900 dark:text-slate-200 mb-3">Supported Hash Formats</h3>
                  <ul className="space-y-2 text-gray-700 dark:text-slate-300">
                    <li className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-green-500" />
                      MD5
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-green-500" />
                      SHA1
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-green-500" />
                      SHA256
                    </li>
                  </ul>
                </div>
                
                <div className="bg-white dark:bg-slate-800 p-6 rounded-lg border border-gray-200 dark:border-slate-700">
                  <h3 className="font-semibold text-gray-900 dark:text-slate-200 mb-3">API Returns</h3>
                  <ul className="space-y-2 text-gray-700 dark:text-slate-300">
                    <li className="flex items-center gap-2">
                      <Database className="w-4 h-4 text-gray-500" />
                      Threat score
                    </li>
                    <li className="flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-orange-500" />
                      Classification
                    </li>
                    <li className="flex items-center gap-2">
                      <Zap className="w-4 h-4 text-purple-500" />
                      Detection engines
                    </li>
                    <li className="flex items-center gap-2">
                      <Globe className="w-4 h-4 text-green-500" />
                      Threat intelligence sources
                    </li>
                  </ul>
                </div>
              </div>

              <div className="bg-gray-100 dark:bg-gray-900 p-6 rounded-lg border border-gray-300 dark:border-gray-700">
                <h3 className="font-semibold text-gray-800 dark:text-gray-400 mb-3">Designed For</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {['Security Researchers', 'SOC Analysts', 'Threat Intelligence Platforms', 'Security Automation Tools'].map((target) => (
                    <div key={target} className="flex items-center gap-2">
                      <Shield className="w-4 h-4 text-gray-600 dark:text-gray-400" />
                      <span className="text-sm text-gray-700 dark:text-gray-300">{target}</span>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* Base URL */}
            <section className="mb-16">
              <h3 className="text-xl font-bold text-gray-900 dark:text-slate-200 mb-4">Base URL</h3>
              <CodeBlock 
                code="https://api.cyberedt.com/v1" 
                title="API Base Endpoint"
              />
            </section>

            {/* Authentication */}
            <section id="authentication" className="mb-16 scroll-mt-24">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-200 mb-6 flex items-center gap-2">
                <Key className="w-6 h-6 text-gray-600 dark:text-gray-400" />
                Authentication
              </h2>
              
              <p className="text-gray-700 dark:text-slate-300 mb-6">
                API requests require an API Key for authentication.
              </p>

              <div className="space-y-6">
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-slate-200 mb-3">Example Header</h3>
                  <CodeBlock 
                    code="Authorization: Bearer YOUR_API_KEY"
                    title="HTTP Header"
                  />
                </div>

                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-slate-200 mb-3">Example</h3>
                  <CodeBlock 
                    code="Authorization: Bearer sk_123456789abcdef"
                    title="API Key Example"
                  />
                </div>
              </div>
            </section>

            {/* Endpoints */}
            <section id="endpoints" className="mb-16 scroll-mt-24">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-200 mb-6 flex items-center gap-2">
                <Send className="w-6 h-6 text-gray-600 dark:text-gray-400" />
                Endpoints
              </h2>

              <EndpointCard
                method="POST"
                path="/v1/hash/lookup"
                description="Searches for threat intelligence related to a file hash."
              />

              <div className="mt-6">
                <h3 className="font-semibold text-gray-900 dark:text-slate-200 mb-3">Request Body</h3>
                <CodeBlock 
                  code={`{
  "hash": "44d88612fea8a8f36de82e1278abb02f"
}`}
                  title="Example Request"
                />
              </div>

              <div className="mt-6">
                <h3 className="font-semibold text-gray-900 dark:text-slate-200 mb-3">Supported Hashes</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {['MD5', 'SHA1', 'SHA256'].map((hash) => (
                    <div key={hash} className="bg-gray-50 dark:bg-slate-800 p-4 rounded-lg border border-gray-200 dark:border-slate-700">
                      <code className="text-sm font-mono text-gray-900 dark:text-slate-200">{hash}</code>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-6">
                <h3 className="font-semibold text-gray-900 dark:text-slate-200 mb-3">Example cURL Request</h3>
                <CodeBlock 
                  code={`curl -X POST https://api.cyberedt.com/v1/hash/lookup \\
-H "Authorization: Bearer YOUR_API_KEY" \\
-H "Content-Type: application/json" \\
-d '{"hash":"44d88612fea8a8f36de82e1278abb02f"}'`}
                  title="cURL Example"
                />
              </div>
            </section>

            {/* Responses */}
            <section id="responses" className="mb-16 scroll-mt-24">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-200 mb-6 flex items-center gap-2">
                <Database className="w-6 h-6 text-gray-600 dark:text-gray-400" />
                Responses
              </h2>

              <div className="mb-6">
                <h3 className="font-semibold text-gray-900 dark:text-slate-200 mb-3">Example Response</h3>
                <CodeBlock 
                  code={`{
  "hash": "44d88612fea8a8f36de82e1278abb02f",
  "threat_score": 92,
  "classification": "Critical Malware",
  "detections": {
    "total_engines": 70,
    "detected": 48
  },
  "malware_family": "WannaCry",
  "sources": {
    "virustotal": true,
    "malwarebazaar": true,
    "internal_database": false
  },
  "first_seen": "2023-07-11",
  "last_seen": "2026-03-13"
}`}
                  title="Success Response"
                />
              </div>

              <div>
                <h3 className="font-semibold text-gray-900 dark:text-slate-200 mb-3">Threat Score Meaning</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <ScoreCard score="0-20" label="Clean" color="text-green-600 dark:text-green-400" bgColor="bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800" />
                  <ScoreCard score="21-40" label="Suspicious" color="text-yellow-600 dark:text-yellow-400" bgColor="bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800" />
                  <ScoreCard score="41-70" label="Malicious" color="text-orange-600 dark:text-orange-400" bgColor="bg-orange-50 dark:bg-orange-900/20 border-orange-200 dark:border-orange-800" />
                  <ScoreCard score="71-100" label="Critical Malware" color="text-red-600 dark:text-red-400" bgColor="bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800" />
                </div>
              </div>
            </section>

            {/* Error Responses */}
            <section id="errors" className="mb-16 scroll-mt-24">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-200 mb-6 flex items-center gap-2">
                <AlertTriangle className="w-6 h-6 text-gray-600 dark:text-gray-400" />
                Error Responses
              </h2>

              <div className="space-y-6">
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-slate-200 mb-3">Invalid Hash - 400 Bad Request</h3>
                  <CodeBlock 
                    code={`{
  "error": "Invalid hash format"
}`}
                    title="Error Response"
                  />
                </div>

                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-slate-200 mb-3">Unauthorized - 401 Unauthorized</h3>
                  <CodeBlock 
                    code={`{
  "error": "Invalid API key"
}`}
                    title="Error Response"
                  />
                </div>

                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-slate-200 mb-3">Rate Limit - 429 Too Many Requests</h3>
                  <CodeBlock 
                    code={`{
  "error": "Rate limit exceeded"
}`}
                    title="Error Response"
                  />
                </div>
              </div>
            </section>

            {/* Rate Limits */}
            <section id="rate-limits" className="mb-16 scroll-mt-24">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-200 mb-6 flex items-center gap-2">
                <Clock className="w-6 h-6 text-gray-600 dark:text-gray-400" />
                Rate Limits
              </h2>

              <p className="text-gray-700 dark:text-slate-300 mb-6">Example limits:</p>
              
              <div className="space-y-3">
                <div className="flex items-center justify-between p-4 bg-white dark:bg-slate-800 rounded-lg border border-gray-200 dark:border-slate-700">
                  <span className="font-medium text-gray-900 dark:text-slate-200">Free Tier</span>
                  <span className="text-gray-600 dark:text-gray-400 font-mono">60 requests/min</span>
                </div>
                <div className="flex items-center justify-between p-4 bg-white dark:bg-slate-800 rounded-lg border border-gray-200 dark:border-slate-700">
                  <span className="font-medium text-gray-900 dark:text-slate-200">Research Tier</span>
                  <span className="text-gray-600 dark:text-gray-400 font-mono">300 requests/min</span>
                </div>
                <div className="flex items-center justify-between p-4 bg-white dark:bg-slate-800 rounded-lg border border-gray-200 dark:border-slate-700">
                  <span className="font-medium text-gray-900 dark:text-slate-200">Enterprise</span>
                  <span className="text-gray-600 dark:text-gray-400 font-mono">Custom limits</span>
                </div>
              </div>
            </section>

            {/* Security */}
            <section id="security" className="mb-16 scroll-mt-24">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-200 mb-6 flex items-center gap-2">
                <Lock className="w-6 h-6 text-gray-600 dark:text-gray-400" />
                Security
              </h2>

              <p className="text-gray-700 dark:text-slate-300 mb-6">The API enforces:</p>
              
              <div className="space-y-3">
                <div className="flex items-center gap-3 p-4 bg-white dark:bg-slate-800 rounded-lg border border-gray-200 dark:border-slate-700">
                  <Key className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                  <span className="text-gray-700 dark:text-slate-300">API key authentication</span>
                </div>
                <div className="flex items-center gap-3 p-4 bg-white dark:bg-slate-800 rounded-lg border border-gray-200 dark:border-slate-700">
                  <Clock className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                  <span className="text-gray-700 dark:text-slate-300">Rate limiting</span>
                </div>
                <div className="flex items-center gap-3 p-4 bg-white dark:bg-slate-800 rounded-lg border border-gray-200 dark:border-slate-700">
                  <Shield className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                  <span className="text-gray-700 dark:text-slate-300">Secure HTTPS communication</span>
                </div>
                <div className="flex items-center gap-3 p-4 bg-white dark:bg-slate-800 rounded-lg border border-gray-200 dark:border-slate-700">
                  <Database className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                  <span className="text-gray-700 dark:text-slate-300">Backend validation</span>
                </div>
              </div>

              <div className="mt-6 p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
                <p className="text-sm text-green-800 dark:text-green-400">
                  <strong>Privacy:</strong> User files are never uploaded automatically. Only hash values are processed.
                </p>
              </div>
            </section>

            {/* Versioning */}
            <section id="versioning" className="mb-16 scroll-mt-24">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-200 mb-6 flex items-center gap-2">
                <Globe className="w-6 h-6 text-gray-600 dark:text-gray-400" />
                Versioning
              </h2>

              <div className="space-y-4">
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-slate-200 mb-3">Current API Version</h3>
                  <CodeBlock code="v1" title="API Version" />
                </div>
                
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-slate-200 mb-3">Example Versioned Endpoint</h3>
                  <CodeBlock 
                    code="https://api.cyberedt.com/v1/hash/lookup"
                    title="Versioned URL"
                  />
                </div>
              </div>
            </section>

            {/* Use Cases */}
            <section id="use-cases" className="mb-16 scroll-mt-24">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-200 mb-6 flex items-center gap-2">
                <Activity className="w-6 h-6 text-gray-600 dark:text-gray-400" />
                Example Use Cases
              </h2>

              <p className="text-gray-700 dark:text-slate-300 mb-6">
                Security tools can use the API to:
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-white dark:bg-slate-800 p-6 rounded-lg border border-gray-200 dark:border-slate-700">
                  <h3 className="font-semibold text-gray-900 dark:text-slate-200 mb-2">Automated Analysis</h3>
                  <p className="text-sm text-gray-600 dark:text-slate-400">Check malware hashes automatically in security pipelines</p>
                </div>
                <div className="bg-white dark:bg-slate-800 p-6 rounded-lg border border-gray-200 dark:border-slate-700">
                  <h3 className="font-semibold text-gray-900 dark:text-slate-200 mb-2">SOC Integration</h3>
                  <p className="text-sm text-gray-600 dark:text-slate-400">Integrate threat intelligence into SOC systems</p>
                </div>
                <div className="bg-white dark:bg-slate-800 p-6 rounded-lg border border-gray-200 dark:border-slate-700">
                  <h3 className="font-semibold text-gray-900 dark:text-slate-200 mb-2">Incident Response</h3>
                  <p className="text-sm text-gray-600 dark:text-slate-400">Automate incident response pipelines</p>
                </div>
                <div className="bg-white dark:bg-slate-800 p-6 rounded-lg border border-gray-200 dark:border-slate-700">
                  <h3 className="font-semibold text-gray-900 dark:text-slate-200 mb-2">Alert Enrichment</h3>
                  <p className="text-sm text-gray-600 dark:text-slate-400">Enrich security alerts with threat intelligence</p>
                </div>
              </div>
            </section>

            {/* Contact */}
            <section id="contact" className="mb-16 scroll-mt-24">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-200 mb-6 flex items-center gap-2">
                <Mail className="w-6 h-6 text-gray-600 dark:text-gray-400" />
                Contact
              </h2>

              <p className="text-gray-700 dark:text-slate-300 mb-6">
                For API access:
              </p>

              <div className="space-y-3">
                <div className="flex items-center gap-3 p-4 bg-white dark:bg-slate-800 rounded-lg border border-gray-200 dark:border-slate-700">
                  <Mail className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                  <span className="text-gray-700 dark:text-slate-300">help@cyberedt.com</span>
                </div>
                <div className="flex items-center gap-3 p-4 bg-white dark:bg-slate-800 rounded-lg border border-gray-200 dark:border-slate-700">
                  <Globe className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                  <span className="text-gray-700 dark:text-slate-300">CyberEDT Security Tools</span>
                </div>
                <div className="flex items-center gap-3 p-4 bg-white dark:bg-slate-800 rounded-lg border border-gray-200 dark:border-slate-700">
                  <MapPin className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                  <span className="text-gray-700 dark:text-slate-300">Vadodara, Gujarat, India</span>
                </div>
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
                  <Globe className="w-4 h-4 rotate-180" />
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

export default APIDocumentation;
