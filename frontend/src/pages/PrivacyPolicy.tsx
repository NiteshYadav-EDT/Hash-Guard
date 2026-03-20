import { useState, useEffect } from 'react';
import { Shield, Database, AlertTriangle, Lock, Clock, Activity, ChevronRight, Home, ArrowLeft, Globe } from 'lucide-react';

const PrivacyPolicy = () => {
  const [activeSection, setActiveSection] = useState('introduction');
  const [isScrolled, setIsScrolled] = useState(false);

  const sections = [
    { id: 'introduction', title: 'Introduction', icon: Shield },
    { id: 'information-we-collect', title: 'Information We Collect', icon: Database },
    { id: 'how-we-use-information', title: 'How We Use Information', icon: Activity },
    { id: 'hash-data-processing-policy', title: 'Hash Data Processing Policy', icon: Lock },
    { id: 'third-party-services', title: 'Third-Party Services', icon: Globe },
    { id: 'cookies-analytics', title: 'Cookies & Analytics', icon: Database },
    { id: 'data-security', title: 'Data Security', icon: Shield },
    { id: 'data-retention', title: 'Data Retention', icon: Clock },
    { id: 'user-rights', title: 'User Rights', icon: Lock },
    { id: 'childrens-privacy', title: 'Children\'s Privacy', icon: Shield },
    { id: 'policy-updates', title: 'Policy Updates', icon: AlertTriangle },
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
              <h1 className="text-xl font-bold text-gray-900 dark:text-slate-200">Privacy Policy</h1>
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
                Privacy Policy
              </h1>
              <p className="text-lg text-gray-600 dark:text-slate-400">
                Your privacy is important to us. This policy explains how we collect, use, and protect your information.
              </p>
              <p className="text-sm text-gray-500 dark:text-slate-500 mt-2">
                Last updated: March 13, 2026
              </p>
            </div>

            {/* Introduction Section */}
            <section id="introduction" className="mb-16 scroll-mt-24">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-200 mb-6 flex items-center gap-2">
                <Shield className="w-6 h-6 text-gray-600 dark:text-gray-400" />
                Introduction
              </h2>
              <p className="text-gray-700 dark:text-slate-300 mb-4">
                CyberEDT ("we," "our," or "us") operates HashGuard Sentinel, a cybersecurity tool designed for malware hash intelligence analysis. This Privacy Policy explains how we collect, use, and protect information when you use our HashGuard Sentinel service.
              </p>
              <p className="text-gray-700 dark:text-slate-300">
                By using HashGuard Sentinel, you agree to the collection and use of information in accordance with this policy.
              </p>
            </section>

            {/* Information We Collect */}
            <section id="information-we-collect" className="mb-16 scroll-mt-24">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-200 mb-6 flex items-center gap-2">
                <Database className="w-6 h-6 text-gray-600 dark:text-gray-400" />
                Information We Collect
              </h2>
              
              <h3 className="text-xl font-semibold text-gray-900 dark:text-slate-200 mb-4">Hash Data</h3>
              <p className="text-gray-700 dark:text-slate-300 mb-4">
                We collect hash values (MD5, SHA1, SHA256) that you voluntarily submit for analysis. This includes:
              </p>
              <ul className="list-disc list-inside space-y-2 text-gray-700 dark:text-slate-300 mb-6">
                <li>File hash values you enter into our system</li>
                <li>Timestamps of hash submissions</li>
                <li>Analysis results and threat intelligence data</li>
              </ul>

              <h3 className="text-xl font-semibold text-gray-900 dark:text-slate-200 mb-4">Technical Information</h3>
              <p className="text-gray-700 dark:text-slate-300 mb-4">
                We automatically collect certain technical information:
              </p>
              <ul className="list-disc list-inside space-y-2 text-gray-700 dark:text-slate-300 mb-6">
                <li>IP address and general geographic location</li>
                <li>Browser type and version</li>
                <li>Device information and operating system</li>
                <li>Pages visited and time spent on our service</li>
                <li>API request patterns and frequency</li>
              </ul>

              <h3 className="text-xl font-semibold text-gray-900 dark:text-slate-200 mb-4">Account Information</h3>
              <p className="text-gray-700 dark:text-slate-300 mb-4">
                If you create an account, we collect:
              </p>
              <ul className="list-disc list-inside space-y-2 text-gray-700 dark:text-slate-300">
                <li>Username and email address</li>
                <li>Authentication tokens</li>
                <li>Usage history and preferences</li>
              </ul>
            </section>

            {/* How We Use Information */}
            <section id="how-we-use-information" className="mb-16 scroll-mt-24">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-200 mb-6 flex items-center gap-2">
                <Activity className="w-6 h-6 text-gray-600 dark:text-gray-400" />
                How We Use Information
              </h2>
              <p className="text-gray-700 dark:text-slate-300 mb-4">
                We use collected information for the following purposes:
              </p>
              <ul className="list-disc list-inside space-y-2 text-gray-700 dark:text-slate-300">
                <li><strong>Service Provision:</strong> To provide hash analysis and threat intelligence services</li>
                <li><strong>Security:</strong> To monitor for abuse, attacks, and unauthorized access</li>
                <li><strong>Analytics:</strong> To understand usage patterns and improve our services</li>
                <li><strong>Support:</strong> To respond to technical issues and user inquiries</li>
                <li><strong>Compliance:</strong> To meet legal and regulatory requirements</li>
              </ul>
            </section>

            {/* Hash Data Processing Policy */}
            <section id="hash-data-processing-policy" className="mb-16 scroll-mt-24">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-200 mb-6 flex items-center gap-2">
                <Lock className="w-6 h-6 text-gray-600 dark:text-gray-400" />
                Hash Data Processing Policy
              </h2>
              
              <div className="bg-yellow-50 dark:bg-yellow-900/20 p-6 rounded-lg border border-yellow-200 dark:border-yellow-800 mb-6">
                <p className="text-yellow-800 dark:text-yellow-400 font-semibold">
                  <strong>Important:</strong> HashGuard Sentinel does NOT upload or store your personal files. We only process the hash values you submit.
                </p>
              </div>
              
              <h3 className="text-xl font-semibold text-gray-900 dark:text-slate-200 mb-4">Hash Analysis Process</h3>
              <ul className="list-disc list-inside space-y-2 text-gray-700 dark:text-slate-300 mb-6">
                <li>Hash values are temporarily processed for threat intelligence analysis</li>
                <li>We may query external threat intelligence APIs (such as VirusTotal) with submitted hashes</li>
                <li>Hash queries may be logged for security analytics and service improvement</li>
                <li>No file content or personal data is transmitted or stored</li>
              </ul>

              <h3 className="text-xl font-semibold text-gray-900 dark:text-slate-200 mb-4">Data Minimization</h3>
              <p className="text-gray-700 dark:text-slate-300 mb-4">
                We implement data minimization principles:
              </p>
              <ul className="list-disc list-inside space-y-2 text-gray-700 dark:text-slate-300">
                <li>Only hash values necessary for analysis are collected</li>
                <li>No personal files are automatically uploaded</li>
                <li>Hash data is retained only as necessary for service provision</li>
              </ul>
            </section>

            {/* Third-Party Services */}
            <section id="third-party-services" className="mb-16 scroll-mt-24">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-200 mb-6 flex items-center gap-2">
                <Globe className="w-6 h-6 text-gray-600 dark:text-gray-400" />
                Third-Party Services
              </h2>
              
              <h3 className="text-xl font-semibold text-gray-900 dark:text-slate-200 mb-4">Threat Intelligence APIs</h3>
              <p className="text-gray-700 dark:text-slate-300 mb-4">
                We may integrate with third-party threat intelligence services:
              </p>
              <ul className="list-disc list-inside space-y-2 text-gray-700 dark:text-slate-300 mb-6">
                <li>VirusTotal API for malware detection</li>
                <li>Other cybersecurity threat feeds</li>
                <li>Hash values may be shared with these services for analysis</li>
                <li>These services have their own privacy policies governing data use</li>
              </ul>

              <h3 className="text-xl font-semibold text-gray-900 dark:text-slate-200 mb-4">Service Providers</h3>
              <p className="text-gray-700 dark:text-slate-300 mb-4">
                We may use third-party service providers for:
              </p>
              <ul className="list-disc list-inside space-y-2 text-gray-700 dark:text-slate-300">
                <li>Cloud hosting and infrastructure</li>
                <li>Analytics and monitoring services</li>
                <li>Security and fraud prevention</li>
              </ul>
            </section>

            {/* Cookies & Analytics */}
            <section id="cookies-analytics" className="mb-16 scroll-mt-24">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-200 mb-6 flex items-center gap-2">
                <Database className="w-6 h-6 text-gray-600 dark:text-gray-400" />
                Cookies & Analytics
              </h2>
              <p className="text-gray-700 dark:text-slate-300 mb-4">
                We may use cookies and similar technologies:
              </p>
              <ul className="list-disc list-inside space-y-2 text-gray-700 dark:text-slate-300 mb-4">
                <li><strong>Essential Cookies:</strong> Required for basic site functionality</li>
                <li><strong>Analytics Cookies:</strong> To understand how our service is used</li>
                <li><strong>Security Cookies:</strong> To maintain security and prevent abuse</li>
              </ul>
              <p className="text-gray-700 dark:text-slate-300">
                You can control cookies through your browser settings.
              </p>
            </section>

            {/* Data Security */}
            <section id="data-security" className="mb-16 scroll-mt-24">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-200 mb-6 flex items-center gap-2">
                <Shield className="w-6 h-6 text-gray-600 dark:text-gray-400" />
                Data Security
              </h2>
              <p className="text-gray-700 dark:text-slate-300 mb-4">
                We implement appropriate security measures to protect your information:
              </p>
              <ul className="list-disc list-inside space-y-2 text-gray-700 dark:text-slate-300">
                <li>Encryption of data in transit and at rest</li>
                <li>Access controls and authentication mechanisms</li>
                <li>Regular security assessments and updates</li>
                <li>Employee training on data protection</li>
              </ul>
              <p className="text-gray-700 dark:text-slate-300">
                However, no method of transmission over the internet is 100% secure.
              </p>
            </section>

            {/* Data Retention */}
            <section id="data-retention" className="mb-16 scroll-mt-24">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-200 mb-6 flex items-center gap-2">
                <Clock className="w-6 h-6 text-gray-600 dark:text-gray-400" />
                Data Retention
              </h2>
              <p className="text-gray-700 dark:text-slate-300 mb-4">
                We retain information only as long as necessary:
              </p>
              <ul className="list-disc list-inside space-y-2 text-gray-700 dark:text-slate-300">
                <li><strong>Hash Queries:</strong> Typically retained for 30 days for security analytics</li>
                <li><strong>Account Data:</strong> Retained while your account remains active</li>
                <li><strong>Analytics Data:</strong> Retained in aggregated, anonymized form</li>
                <li><strong>Legal Requirements:</strong> Data may be retained longer if required by law</li>
              </ul>
            </section>

            {/* User Rights */}
            <section id="user-rights" className="mb-16 scroll-mt-24">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-200 mb-6 flex items-center gap-2">
                <Lock className="w-6 h-6 text-gray-600 dark:text-gray-400" />
                User Rights
              </h2>
              <p className="text-gray-700 dark:text-slate-300 mb-4">
                Depending on your location, you may have the following rights:
              </p>
              <ul className="list-disc list-inside space-y-2 text-gray-700 dark:text-slate-300 mb-6">
                <li><strong>Access:</strong> Request copies of your personal information</li>
                <li><strong>Correction:</strong> Request correction of inaccurate information</li>
                <li><strong>Deletion:</strong> Request deletion of your personal information</li>
                <li><strong>Portability:</strong> Request transfer of your data</li>
                <li><strong>Objection:</strong> Object to processing of your information</li>
              </ul>
              <p className="text-gray-700 dark:text-slate-300">
                To exercise these rights, contact us at help@cyberedt.com.
              </p>
            </section>

            {/* Children's Privacy */}
            <section id="childrens-privacy" className="mb-16 scroll-mt-24">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-200 mb-6 flex items-center gap-2">
                <Shield className="w-6 h-6 text-gray-600 dark:text-gray-400" />
                Children's Privacy
              </h2>
              <p className="text-gray-700 dark:text-slate-300">
                HashGuard Sentinel is not intended for children under 13. We do not knowingly collect personal information from children under 13. If we become aware of such collection, we will take steps to delete it immediately.
              </p>
            </section>

            {/* Policy Updates */}
            <section id="policy-updates" className="mb-16 scroll-mt-24">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-200 mb-6 flex items-center gap-2">
                <AlertTriangle className="w-6 h-6 text-gray-600 dark:text-gray-400" />
                Policy Updates
              </h2>
              <p className="text-gray-700 dark:text-slate-300 mb-4">
                We may update this Privacy Policy from time to time. We will notify users of significant changes by:
              </p>
              <ul className="list-disc list-inside space-y-2 text-gray-700 dark:text-slate-300 mb-4">
                <li>Posting the updated policy on our website</li>
                <li>Sending email notifications to registered users</li>
                <li>Displaying prominent notices on our service</li>
              </ul>
              <p className="text-gray-700 dark:text-slate-300">
                Continued use of our service after changes constitutes acceptance of the updated policy.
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

export default PrivacyPolicy;
