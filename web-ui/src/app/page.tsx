import Link from 'next/link';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-study-900 text-foreground overflow-y-auto">
      {/* Navbar */}
      <nav className="w-full px-8 py-6 flex justify-between items-center bg-study-900/80 backdrop-blur-md sticky top-0 z-50 border-b border-amber-glow/10">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center font-bold text-white shadow-lg shadow-orange-500/20">
            C
          </div>
          <span className="font-serif font-bold text-xl tracking-tight text-amber-50">CereBRO</span>
        </div>
        <div className="flex gap-4">
          <Link href="/app?demo=true" className="px-5 py-2 text-sm font-medium rounded-full bg-study-800 text-study-300 hover:text-amber-100 hover:bg-study-700 transition-all border border-study-700">
            Try Demo
          </Link>
          <Link href="/login" className="px-5 py-2 text-sm font-medium rounded-full bg-gradient-to-r from-amber-500 to-orange-600 text-white hover:from-amber-400 hover:to-orange-500 transition-all shadow-md shadow-orange-500/20">
            Log In
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative px-8 pt-32 pb-24 max-w-6xl mx-auto flex flex-col items-center text-center">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[80vw] h-[50vh] bg-amber-glow/10 blur-[120px] rounded-full pointer-events-none mix-blend-screen" />
        
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-sm font-medium mb-8">
          ✨ The intelligent study companion
        </div>
        
        <h1 className="text-5xl md:text-7xl font-serif font-bold tracking-tight mb-8 text-transparent bg-clip-text bg-gradient-to-br from-white via-amber-50 to-amber-200/50 leading-tight">
          Master any subject with <br/> personalized learning.
        </h1>
        
        <p className="text-xl text-study-300 max-w-2xl mb-12 leading-relaxed">
          Upload your documents, textbooks, or notes. CereBRO instantly creates adaptive learning paths, flashcards, diagnostic quizzes, and an interactive study environment tailored precisely to you.
        </p>
        
        <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
          <Link href="/login" className="px-8 py-4 text-lg font-medium rounded-full bg-gradient-to-r from-amber-500 to-orange-600 text-white hover:from-amber-400 hover:to-orange-500 transition-all shadow-xl shadow-orange-500/20">
            Get Started
          </Link>
          <Link href="/app?demo=true" className="px-8 py-4 text-lg font-medium rounded-full bg-study-800 text-white hover:bg-study-700 transition-all border border-study-700">
            Try the Demo
          </Link>
        </div>
      </section>

      {/* Features Grid */}
      <section className="px-8 py-24 max-w-6xl mx-auto border-t border-amber-glow/10">
        <div className="text-center mb-16">
          <h2 className="text-3xl font-serif font-bold text-amber-50 mb-4">Everything you need to succeed</h2>
          <p className="text-study-300">A complete ecosystem for deep understanding.</p>
        </div>
        
        <div className="grid md:grid-cols-3 gap-8">
          {[
            { title: "Adaptive Learning Paths", desc: "Dynamic syllabi that adjust to your mastery level in real-time.", icon: "🗺️" },
            { title: "Diagnostic Quizzes", desc: "Identify your weak points instantly with AI-generated assessments.", icon: "🎯" },
            { title: "Interactive Study Groups", desc: "Discuss concepts with specialized 'Peer' and 'Professor' AI agents.", icon: "👥" }
          ].map((feat, i) => (
            <div key={i} className="p-8 rounded-2xl bg-study-800/50 border border-study-700/50 hover:border-amber-500/30 transition-colors">
              <div className="text-4xl mb-6">{feat.icon}</div>
              <h3 className="text-xl font-bold text-amber-50 mb-3">{feat.title}</h3>
              <p className="text-study-300 leading-relaxed">{feat.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it Works / RAG Section */}
      <section className="px-8 py-24 max-w-6xl mx-auto border-t border-amber-glow/10">
        <div className="flex flex-col md:flex-row gap-16 items-center">
          <div className="flex-1">
            <h2 className="text-3xl font-serif font-bold text-amber-50 mb-6">Powered by Advanced RAG</h2>
            <p className="text-lg text-study-300 mb-6 leading-relaxed">
              CereBRO isn't just a generic chatbot. It uses a sophisticated <strong>Retrieval-Augmented Generation (RAG)</strong> architecture to anchor every response, quiz, and flashcard directly to your source material.
            </p>
            <ul className="space-y-4 text-study-300">
              <li className="flex items-start gap-3">
                <span className="text-amber-500">✓</span>
                <span><strong>Semantic Chunking:</strong> We intelligently parse your PDFs into meaningful conceptual blocks.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="text-amber-500">✓</span>
                <span><strong>Vector Retrieval:</strong> ChromaDB instantly finds the exact paragraphs relevant to your questions.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="text-amber-500">✓</span>
                <span><strong>Hallucination Free:</strong> Because it cites your documents directly, you can trust the answers.</span>
              </li>
            </ul>
          </div>
          <div className="flex-1 w-full bg-study-800 rounded-2xl border border-study-700 p-8 shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/10 blur-[50px]" />
            <div className="space-y-4">
              <div className="h-4 w-1/3 bg-study-700 rounded animate-pulse" />
              <div className="h-4 w-3/4 bg-study-700 rounded animate-pulse delay-75" />
              <div className="h-4 w-2/3 bg-study-700 rounded animate-pulse delay-150" />
              <div className="my-6 border-t border-study-700" />
              <div className="flex gap-4">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-xs font-bold text-white">RAG</div>
                <div className="flex-1 bg-study-900 rounded-lg p-4 border border-study-700 text-sm text-study-300">
                  <span className="text-amber-400 font-mono text-xs mb-2 block">Source: Lecture_Notes.pdf (Page 4)</span>
                  "According to your document, the mitochondria is the powerhouse of the cell because..."
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="px-8 py-12 border-t border-study-800 text-center text-study-400 text-sm">
        <p>CereBRO is an AI study companion. Like all AI, it can make mistakes. Always verify critical information.</p>
      </footer>
    </div>
  );
}
