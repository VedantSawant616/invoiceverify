import Link from 'next/link';

export default function Home() {
  return (
    <div className="min-h-screen bg-white">
      {/* Navbar */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="h-16 flex items-center justify-between">
            <div className="flex items-center gap-8">
              <span className="text-xl font-bold text-gray-900 tracking-tight">
                InvoiceVerify
              </span>
              <div className="hidden md:flex items-center gap-6">
                <a href="#features" className="text-sm text-gray-600 hover:text-gray-900 transition-colors">Features</a>
                <a href="#how-it-works" className="text-sm text-gray-600 hover:text-gray-900 transition-colors">How it Works</a>
              </div>
            </div>
            <Link href="/reconcile">
              <button className="bg-indigo-600 text-white text-sm font-medium px-5 py-2.5 rounded-lg hover:bg-indigo-700 transition-colors shadow-sm">
                Launch App
              </button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-16 overflow-hidden">
        <div className="bg-gradient-to-br from-indigo-600 via-indigo-700 to-purple-700 relative">
          {/* Subtle pattern overlay */}
          <div className="absolute inset-0 opacity-10" style={{
            backgroundImage: `radial-gradient(circle at 25% 25%, white 1px, transparent 1px), radial-gradient(circle at 75% 75%, white 1px, transparent 1px)`,
            backgroundSize: '50px 50px'
          }}></div>

          <div className="relative max-w-7xl mx-auto px-6 lg:px-8 py-24 lg:py-32">
            <div className="grid lg:grid-cols-2 gap-12 items-center">
              {/* Left - Text */}
              <div className="animate-fade-in-up">
                <div className="inline-flex items-center gap-2 bg-white/15 backdrop-blur-sm text-white/90 text-xs font-medium px-3 py-1.5 rounded-full mb-6 border border-white/20">
                  <span className="w-1.5 h-1.5 bg-green-400 rounded-full"></span>
                  AI-Powered Reconciliation
                </div>
                <h1 className="text-4xl lg:text-5xl font-bold text-white mb-6 leading-tight tracking-tight">
                  Invoice verification,{' '}
                  <span className="text-indigo-200">simplified.</span>
                </h1>
                <p className="text-lg text-indigo-100 mb-8 max-w-lg leading-relaxed">
                  Upload invoice photos and Excel data. Our AI extracts, compares, and highlights
                  discrepancies in seconds — not hours.
                </p>
                <div className="flex flex-wrap gap-4">
                  <Link href="/reconcile">
                    <button className="bg-white text-indigo-700 font-semibold px-6 py-3 rounded-lg hover:bg-indigo-50 transition-colors shadow-lg shadow-indigo-900/20">
                      Get Started Free →
                    </button>
                  </Link>
                  <a href="#how-it-works">
                    <button className="border border-white/30 text-white font-medium px-6 py-3 rounded-lg hover:bg-white/10 transition-colors">
                      See How It Works
                    </button>
                  </a>
                </div>
              </div>

              {/* Right - Visual */}
              <div className="hidden lg:block animate-fade-in-up-delay">
                <div className="animate-float">
                  <div className="bg-white/10 backdrop-blur-sm rounded-2xl border border-white/20 p-6 shadow-2xl">
                    {/* Mock dashboard */}
                    <div className="flex items-center gap-2 mb-4">
                      <div className="w-3 h-3 rounded-full bg-red-400"></div>
                      <div className="w-3 h-3 rounded-full bg-yellow-400"></div>
                      <div className="w-3 h-3 rounded-full bg-green-400"></div>
                    </div>
                    <div className="space-y-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded bg-white/20 flex items-center justify-center">
                          <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                        </div>
                        <div className="flex-1 h-3 bg-white/20 rounded-full"><div className="h-3 bg-green-400/60 rounded-full w-[85%]"></div></div>
                        <span className="text-white/70 text-xs font-medium">Match</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded bg-white/20 flex items-center justify-center">
                          <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z" /></svg>
                        </div>
                        <div className="flex-1 h-3 bg-white/20 rounded-full"><div className="h-3 bg-yellow-400/60 rounded-full w-[12%]"></div></div>
                        <span className="text-white/70 text-xs font-medium">Mismatch</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded bg-white/20 flex items-center justify-center">
                          <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>
                        </div>
                        <div className="flex-1 h-3 bg-white/20 rounded-full"><div className="h-3 bg-indigo-300/60 rounded-full w-[95%]"></div></div>
                        <span className="text-white/70 text-xs font-medium">Accuracy</span>
                      </div>
                    </div>
                    <div className="mt-4 pt-4 border-t border-white/10 flex items-center justify-between">
                      <span className="text-white/60 text-xs">3 invoices processed</span>
                      <span className="text-green-400 text-xs font-medium">98.5% accuracy</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 lg:py-28 bg-gray-50">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="text-center mb-16">
            <span className="text-indigo-600 font-semibold text-sm uppercase tracking-wider">Features</span>
            <h2 className="text-3xl lg:text-4xl font-bold text-gray-900 mt-3 mb-4">
              Everything you need to verify invoices
            </h2>
            <p className="text-gray-500 max-w-2xl mx-auto text-lg">
              Streamline your accounts payable workflow with AI-powered automation
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <div className="bg-white rounded-xl p-8 shadow-sm border border-gray-100 hover:shadow-md hover:border-indigo-100 transition-all group">
              <div className="w-12 h-12 rounded-xl bg-indigo-50 flex items-center justify-center mb-5 group-hover:bg-indigo-100 transition-colors">
                <svg className="w-6 h-6 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">AI-Powered OCR</h3>
              <p className="text-gray-500 text-sm leading-relaxed">
                Gemini Vision AI extracts invoice data from photos and PDFs with high accuracy. Supports multiple formats and languages.
              </p>
            </div>

            <div className="bg-white rounded-xl p-8 shadow-sm border border-gray-100 hover:shadow-md hover:border-indigo-100 transition-all group">
              <div className="w-12 h-12 rounded-xl bg-indigo-50 flex items-center justify-center mb-5 group-hover:bg-indigo-100 transition-colors">
                <svg className="w-6 h-6 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Smart Reconciliation</h3>
              <p className="text-gray-500 text-sm leading-relaxed">
                Line-by-line comparison with fuzzy matching. Detects amount, quantity, and description mismatches automatically.
              </p>
            </div>

            <div className="bg-white rounded-xl p-8 shadow-sm border border-gray-100 hover:shadow-md hover:border-indigo-100 transition-all group">
              <div className="w-12 h-12 rounded-xl bg-indigo-50 flex items-center justify-center mb-5 group-hover:bg-indigo-100 transition-colors">
                <svg className="w-6 h-6 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Inline Editing & Export</h3>
              <p className="text-gray-500 text-sm leading-relaxed">
                Fix errors directly in the browser. Export corrected, verified Excel files with one click.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-20 lg:py-28">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="text-center mb-16">
            <span className="text-indigo-600 font-semibold text-sm uppercase tracking-wider">How It Works</span>
            <h2 className="text-3xl lg:text-4xl font-bold text-gray-900 mt-3 mb-4">
              Three steps to verified invoices
            </h2>
            <p className="text-gray-500 max-w-2xl mx-auto text-lg">
              Get started in minutes, no setup required
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 relative">
            {/* Connecting line (desktop only) */}
            <div className="hidden md:block absolute top-12 left-[20%] right-[20%] h-0.5 bg-indigo-100"></div>

            <div className="text-center relative">
              <div className="w-12 h-12 rounded-full bg-indigo-600 text-white flex items-center justify-center text-lg font-bold mx-auto mb-5 relative z-10 shadow-lg shadow-indigo-200">
                1
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Upload Invoice</h3>
              <p className="text-gray-500 text-sm">
                Drop your invoice photo or PDF. AI extracts all line items, amounts, and vendor details.
              </p>
            </div>

            <div className="text-center relative">
              <div className="w-12 h-12 rounded-full bg-indigo-600 text-white flex items-center justify-center text-lg font-bold mx-auto mb-5 relative z-10 shadow-lg shadow-indigo-200">
                2
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Upload Excel</h3>
              <p className="text-gray-500 text-sm">
                Add your manually entered spreadsheet. Smart column detection maps your data automatically.
              </p>
            </div>

            <div className="text-center relative">
              <div className="w-12 h-12 rounded-full bg-indigo-600 text-white flex items-center justify-center text-lg font-bold mx-auto mb-5 relative z-10 shadow-lg shadow-indigo-200">
                3
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Review & Fix</h3>
              <p className="text-gray-500 text-sm">
                See flagged discrepancies, fix errors inline, and export your verified file.
              </p>
            </div>
          </div>

          <div className="text-center mt-14">
            <Link href="/reconcile">
              <button className="bg-indigo-600 text-white font-semibold px-8 py-3.5 rounded-lg hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-200">
                Start Verifying →
              </button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 py-12 text-center">
        <p className="text-gray-400 text-sm">
          © 2026 InvoiceVerify. Built with AI.
        </p>
      </footer>
    </div>
  );
}
