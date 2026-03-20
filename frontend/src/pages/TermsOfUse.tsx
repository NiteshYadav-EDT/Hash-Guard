import { useState, useEffect } from 'react';
import { Shield, Database, AlertTriangle, Lock, Clock, Activity, ChevronRight, Home, ArrowLeft, Globe, Zap } from 'lucide-react';

const TermsOfUse = () => {
  const [activeSection, setActiveSection] = useState('acceptance-of-terms');
  const [isScrolled, setIsScrolled] = useState(false);

  const sections = [
    { id: 'acceptance-of-terms', title: 'Acceptance of Terms', icon: Shield },
    { id: 'description-of-service', title: 'Description of Service', icon: Database },
    { id: 'permitted-use', title: 'Permitted Use', icon: Activity },
    { id: 'prohibited-activities', title: 'Prohibited Activities', icon: AlertTriangle },
    { id: 'intellectual-property', title: 'Intellectual Property', icon: Lock },
    { id: 'api-usage-rules', title: 'API Usage Rules', icon: Zap },
    { id: 'accuracy-disclaimer', title: 'Accuracy Disclaimer', icon: AlertTriangle },
    { id: 'limitation-of-liability', title: 'Limitation of Liability', icon: Lock },
    { id: 'termination', title: 'Termination', icon: Clock },
    { id: 'governing-law', title: 'Governing Law', icon: Globe },
    { id: 'changes-to-terms', title: 'Changes to Terms', icon: AlertTriangle },
    { id: 'contact-information', title: 'Contact Information', icon: Database }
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

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-slate-900">
      <div className="flex">
        {/* Sidebar */}
        <aside className={`fixed left-0 top-0 h-full w-64 bg-white dark:bg-slate-800 border-r border-gray-200 dark:border-slate-700 transition-all z-40 ${isScrolled ? 'shadow-lg' : ''}`}>
          <div className="p-6">
            <div className="flex items-center gap-2 mb-8">
              <Shield className="w-6 h-6 text-gray-600 dark:text-gray-400" />
              <h1 className="text-xl font-bold text-gray-900 dark:text-slate-200">Terms of Use</h1>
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
                Terms of Use
              </h1>
              <p className="text-lg text-gray-600 dark:text-slate-400">
                Please read these terms carefully before using HashGuard Sentinel.
              </p>
              <p className="text-sm text-gray-500 dark:text-slate-500 mt-2">
                Last updated: March 13, 2026
              </p>
            </div>

            {/* Acceptance of Terms */}
            <section id="acceptance-of-terms" className="mb-16 scroll-mt-24">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-200 mb-6 flex items-center gap-2">
                <Shield className="w-6 h-6 text-gray-600 dark:text-gray-400" />
                Acceptance of Terms
              </h2>
              <p className="text-gray-700 dark:text-slate-300 mb-4">
                By accessing and using HashGuard Sentinel ("the Service"), operated by CyberEDT, you agree to be bound by these Terms of Use ("Terms"). If you do not agree to these Terms, you may not access or use our Service.
              </p>
              <p className="text-gray-700 dark:text-slate-300">
                These Terms constitute a legally binding agreement between you and CyberEDT regarding your use of HashGuard Sentinel.
              </p>
            </section>

            {/* Description of Service */}
            <section id="description-of-service" className="mb-16 scroll-mt-24">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-200 mb-6 flex items-center gap-2">
                <Database className="w-6 h-6 text-gray-600 dark:text-gray-400" />
                Description of Service
              </h2>
              <p className="text-gray-700 dark:text-slate-300 mb-4">
                HashGuard Sentinel is a cybersecurity tool that provides:
              </p>
              <ul className="list-disc list-inside space-y-2 text-gray-700 dark:text-slate-300">
                <li>Real-time malware hash intelligence analysis</li>
                <li>Threat detection and risk assessment</li>
                <li>Integration with external threat intelligence sources</li>
                <li>Security analytics and reporting</li>
              </ul>
              
              <div className="bg-gray-100 dark:bg-gray-900 p-6 rounded-lg border border-gray-300 dark:border-gray-700">
                <p className="text-gray-700 dark:text-gray-400 font-semibold">
                  <strong>Important:</strong> HashGuard Sentinel is designed for cybersecurity research, defensive security analysis, and threat intelligence purposes only.
                </p>
              </div>
            </section>

            {/* Permitted Use */}
            <section id="permitted-use" className="mb-16 scroll-mt-24">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-200 mb-6 flex items-center gap-2">
                <Activity className="w-6 h-6 text-gray-600 dark:text-gray-400" />
                Permitted Use
              </h2>
              <p className="text-gray-700 dark:text-slate-300 mb-4">
                You may use HashGuard Sentinel for:
              </p>
              <ul className="list-disc list-inside space-y-2 text-gray-700 dark:text-slate-300">
                <li><strong>Defensive Security:</strong> Analyzing suspicious files for malware detection</li>
                <li><strong>Threat Research:</strong> Cybersecurity research and intelligence gathering</li>
                <li><strong>Incident Response:</strong> Investigating potential security incidents</li>
                <li><strong>Educational Purposes:</strong> Learning about malware analysis and threat intelligence</li>
                <li><strong>Compliance:</strong> Meeting organizational security requirements</li>
              </ul>
            </section>

            {/* Prohibited Activities */}
            <section id="prohibited-activities" className="mb-16 scroll-mt-24">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-200 mb-6 flex items-center gap-2">
                <AlertTriangle className="w-6 h-6 text-gray-600 dark:text-gray-400" />
                Prohibited Activities
              </h2>
              
              <div className="bg-red-50 dark:bg-red-900/20 p-6 rounded-lg border border-red-200 dark:border-red-800 mb-6">
                <p className="text-red-800 dark:text-red-400 font-semibold">
                  <strong>Strictly Prohibited:</strong> You must not use HashGuard Sentinel for any malicious, illegal, or unauthorized activities.
                </p>
              </div>
              
              <p className="text-gray-700 dark:text-slate-300 mb-4">
                You are prohibited from:
              </p>
              <ul className="list-disc list-inside space-y-2 text-gray-700 dark:text-slate-300">
                <li>Using the Service for offensive cybersecurity activities</li>
                <li>Attempting to bypass or circumvent security measures</li>
                <li>Submitting hashes for malicious files you created or control</li>
                <li>Using the Service to violate applicable laws or regulations</li>
                <li>Reverse engineering, decompiling, or attempting to extract source code</li>
                <li>Automating access in excess of reasonable usage limits</li>
                <li>Interfering with or disrupting the Service or related systems</li>
                <li>Using the Service to harass, harm, or threaten others</li>
              </ul>
            </section>

            {/* Intellectual Property */}
            <section id="intellectual-property" className="mb-16 scroll-mt-24">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-200 mb-6 flex items-center gap-2">
                <Lock className="w-6 h-6 text-gray-600 dark:text-gray-400" />
                Intellectual Property
              </h2>
              
              <h3 className="text-xl font-semibold text-gray-900 dark:text-slate-200 mb-4">Our Rights</h3>
              <p className="text-gray-700 dark:text-slate-300 mb-4">
                HashGuard Sentinel and its content are owned by CyberEDT and are protected by intellectual property laws. This includes:
              </p>
              <ul className="list-disc list-inside space-y-2 text-gray-700 dark:text-slate-300 mb-6">
                <li>Software code and algorithms</li>
                <li>Database content and structure</li>
                <li>Documentation and user interfaces</li>
                <li>Trademarks and branding</li>
              </ul>

              <h3 className="text-xl font-semibold text-gray-900 dark:text-slate-200 mb-4">Your Rights</h3>
              <p className="text-gray-700 dark:text-slate-300 mb-4">
                You retain ownership of:
              </p>
              <ul className="list-disc list-inside space-y-2 text-gray-700 dark:text-slate-300">
                <li>Hash values you submit for analysis</li>
                <li>Your original files and data (never uploaded or stored by us)</li>
                <li>Analysis results for your internal use</li>
              </ul>
            </section>

            {/* API Usage Rules */}
            <section id="api-usage-rules" className="mb-16 scroll-mt-24">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-200 mb-6 flex items-center gap-2">
                <Zap className="w-6 h-6 text-gray-600 dark:text-gray-400" />
                API Usage Rules
              </h2>
              <p className="text-gray-700 dark:text-slate-300 mb-4">
                If you use our API, you must comply with:
              </p>
              <ul className="list-disc list-inside space-y-2 text-gray-700 dark:text-slate-300 mb-4">
                <li>Rate limiting and usage quotas</li>
                <li>Authentication and authorization requirements</li>
                <li>Data format and protocol specifications</li>
                <li>Security best practices for API integration</li>
              </ul>
              <p className="text-gray-700 dark:text-slate-300">
                We reserve the right to suspend or terminate API access for violations.
              </p>
            </section>

            {/* Accuracy Disclaimer */}
            <section id="accuracy-disclaimer" className="mb-16 scroll-mt-24">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-200 mb-6 flex items-center gap-2">
                <AlertTriangle className="w-6 h-6 text-gray-600 dark:text-gray-400" />
                Accuracy Disclaimer
              </h2>
              
              <div className="bg-red-50 dark:bg-red-900/20 p-6 rounded-lg border border-red-200 dark:border-red-800 mb-6">
                <p className="text-red-800 dark:text-red-400 font-semibold">
                  <strong>Critical Notice:</strong> HashGuard Sentinel results are informational only and should not be used as the sole basis for security decisions.
                </p>
              </div>
              
              <p className="text-gray-700 dark:text-slate-300 mb-4">
                You acknowledge and agree that:
              </p>
              <ul className="list-disc list-inside space-y-2 text-gray-700 dark:text-slate-300">
                <li>Analysis results may contain false positives or false negatives</li>
                <li>Threat intelligence data is provided "as is" without warranties</li>
                <li>Results should be corroborated with additional security tools</li>
                <li>CyberEDT is not responsible for decisions made based on our analysis</li>
              </ul>
            </section>

            {/* Limitation of Liability */}
            <section id="limitation-of-liability" className="mb-16 scroll-mt-24">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-200 mb-6 flex items-center gap-2">
                <Lock className="w-6 h-6 text-gray-600 dark:text-gray-400" />
                Limitation of Liability
              </h2>
              <p className="text-gray-700 dark:text-slate-300 mb-4">
                To the maximum extent permitted by law:
              </p>
              <ul className="list-disc list-inside space-y-2 text-gray-700 dark:text-slate-300">
                <li>CyberEDT shall not be liable for any indirect, incidental, or consequential damages</li>
                <li>Our total liability shall not exceed the amount paid for our services (if any)</li>
                <li>We are not liable for business interruption, data loss, or security breaches</li>
                <li>We disclaim all warranties except those explicitly stated in these Terms</li>
              </ul>
            </section>

            {/* Termination */}
            <section id="termination" className="mb-16 scroll-mt-24">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-200 mb-6 flex items-center gap-2">
                <Clock className="w-6 h-6 text-gray-600 dark:text-gray-400" />
                Termination
              </h2>
              
              <h3 className="text-xl font-semibold text-gray-900 dark:text-slate-200 mb-4">Termination by You</h3>
              <p className="text-gray-700 dark:text-slate-300 mb-6">
                You may stop using HashGuard Sentinel at any time.
              </p>

              <h3 className="text-xl font-semibold text-gray-900 dark:text-slate-200 mb-4">Termination by Us</h3>
              <p className="text-gray-700 dark:text-slate-300 mb-4">
                We may suspend or terminate your access if you:
              </p>
              <ul className="list-disc list-inside space-y-2 text-gray-700 dark:text-slate-300 mb-6">
                <li>Violate these Terms of Use</li>
                <li>Engage in prohibited activities</li>
                <li>Compromise security or integrity of our systems</li>
                <li>Fail to comply with applicable laws</li>
              </ul>

              <h3 className="text-xl font-semibold text-gray-900 dark:text-slate-200 mb-4">Effect of Termination</h3>
              <p className="text-gray-700 dark:text-slate-300">
                Upon termination, your right to use the Service ceases immediately. Sections that by their nature should survive termination will continue to apply.
              </p>
            </section>

            {/* Governing Law */}
            <section id="governing-law" className="mb-16 scroll-mt-24">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-200 mb-6 flex items-center gap-2">
                <Globe className="w-6 h-6 text-gray-600 dark:text-gray-400" />
                Governing Law
              </h2>
              <p className="text-gray-700 dark:text-slate-300">
                These Terms of Use are governed by and construed in accordance with the laws of India, without regard to conflict of law principles. Any disputes arising from these Terms shall be resolved in the courts of Vadodara, Gujarat, India.
              </p>
            </section>

            {/* Changes to Terms */}
            <section id="changes-to-terms" className="mb-16 scroll-mt-24">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-200 mb-6 flex items-center gap-2">
                <AlertTriangle className="w-6 h-6 text-gray-600 dark:text-gray-400" />
                Changes to Terms
              </h2>
              <p className="text-gray-700 dark:text-slate-300 mb-4">
                We may update these Terms from time to time. We will notify users of significant changes by:
              </p>
              <ul className="list-disc list-inside space-y-2 text-gray-700 dark:text-slate-300 mb-4">
                <li>Posting updated Terms on our website</li>
                <li>Sending email notifications to registered users</li>
                <li>Displaying prominent notices within the Service</li>
              </ul>
              <p className="text-gray-700 dark:text-slate-300">
                Continued use after changes constitutes acceptance of the updated Terms.
              </p>
            </section>

            {/* Contact Information */}
            <section id="contact-information" className="mb-16 scroll-mt-24">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-200 mb-6 flex items-center gap-2">
                <Database className="w-6 h-6 text-gray-600 dark:text-gray-400" />
                Contact Information
              </h2>
              
              <div className="bg-gray-50 dark:bg-slate-800 p-6 rounded-lg border border-gray-200 dark:border-slate-700">
                <p className="text-gray-700 dark:text-slate-300 mb-2"><strong>Company:</strong> CyberEDT</p>
                <p className="text-gray-700 dark:text-slate-300 mb-2"><strong>Platform:</strong> CyberEDT Cybersecurity Tools</p>
                <p className="text-gray-700 dark:text-slate-300 mb-2"><strong>Tool:</strong> HashGuard Sentinel</p>
                <p className="text-gray-700 dark:text-slate-300 mb-2"><strong>Email:</strong> help@cyberedt.com</p>
                <p className="text-gray-700 dark:text-slate-300 mb-2"><strong>Website:</strong> https://cyberedt.com</p>
                <p className="text-gray-700 dark:text-slate-300"><strong>Location:</strong> Vadodara, Gujarat, India</p>
              </div>
            </section>

            {/* Footer */}
            <div className="mt-16 pt-8 border-t border-gray-200 dark:border-slate-700">
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-600 dark:text-slate-400">
                  Last updated: March 13, 2026
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={() => window.history.back()}
                    className="flex items-center gap-2 px-4 py-2 bg-gray-600 dark:bg-slate-600 text-white rounded-lg hover:bg-gray-700 dark:hover:bg-slate-700 transition-colors"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    Back
                  </button>
                  <button
                    onClick={() => window.location.href = '/'}
                    className="flex items-center gap-2 px-4 py-2 bg-gray-600 dark:bg-slate-600 text-white rounded-lg hover:bg-gray-700 dark:hover:bg-slate-700 transition-colors"
                  >
                    <Home className="w-4 h-4" />
                    Dashboard
                  </button>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default TermsOfUse;
