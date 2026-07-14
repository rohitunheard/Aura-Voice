import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mic, ArrowRight, Sparkles, Volume2, Shield, Heart } from 'lucide-react';

const Landing: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="relative min-h-screen flex flex-col justify-between overflow-hidden bg-[#05070c] text-white">
      {/* Background Glows */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-purple-900/10 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-blue-900/10 blur-[120px] pointer-events-none" />

      {/* Navigation Header */}
      <header className="relative z-10 w-full max-w-7xl mx-auto px-6 py-6 flex items-center justify-between border-b border-white/5 backdrop-blur-md">
        <div className="flex items-center space-x-2">
          <div className="p-2 bg-purple-600/20 border border-purple-500/30 rounded-xl shadow-lg">
            <Mic className="h-6 w-6 text-purple-400" />
          </div>
          <span className="font-display font-bold text-xl tracking-tight bg-gradient-to-r from-white via-purple-300 to-purple-500 bg-clip-text text-transparent">
            Aura Voice
          </span>
        </div>
        <div className="flex items-center space-x-4">
          <button
            onClick={() => navigate('/login')}
            className="text-gray-400 hover:text-white transition font-medium text-sm px-4 py-2"
          >
            Sign In
          </button>
          <button
            onClick={() => navigate('/register')}
            className="relative group px-5 py-2.5 rounded-xl text-sm font-semibold overflow-hidden transition-all duration-300 bg-gradient-to-r from-purple-600 to-indigo-600 shadow-[0_0_20px_rgba(147,51,234,0.3)] hover:shadow-[0_0_30px_rgba(147,51,234,0.5)]"
          >
            <span className="relative z-10">Get Started</span>
            <div className="absolute inset-0 bg-gradient-to-r from-indigo-600 to-purple-600 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <main className="relative z-10 max-w-5xl mx-auto px-6 py-12 flex flex-col items-center text-center justify-center flex-1">
        {/* Pulsing Assistant Orb */}
        <div className="relative mb-12 flex items-center justify-center">
          <motion.div
            className="absolute w-48 h-48 rounded-full bg-purple-600/10 border border-purple-500/20 blur-md pointer-events-none"
            animate={{
              scale: [1, 1.2, 1],
              opacity: [0.3, 0.6, 0.3],
            }}
            transition={{
              duration: 4,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          />
          <motion.div
            className="absolute w-40 h-40 rounded-full bg-indigo-600/20 border border-indigo-500/30 pointer-events-none"
            animate={{
              scale: [1.1, 0.9, 1.1],
            }}
            transition={{
              duration: 3,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          />
          <motion.div
            className="relative w-28 h-28 rounded-full bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center shadow-[0_0_40px_rgba(147,51,234,0.4)] border border-purple-400/40 cursor-pointer"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <Mic className="h-10 w-10 text-white animate-pulse" />
          </motion.div>
        </div>

        {/* Headlines */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="space-y-4"
        >
          <div className="inline-flex items-center space-x-2 bg-white/5 border border-white/10 px-3 py-1 rounded-full text-xs font-semibold text-purple-300">
            <Sparkles className="h-3 w-3" />
            <span>Next Generation Voice Agent</span>
          </div>
          <h1 className="font-display font-extrabold text-5xl md:text-6xl tracking-tight text-white leading-tight">
            Conversations that feel{' '}
            <span className="bg-gradient-to-r from-purple-400 via-indigo-300 to-purple-500 bg-clip-text text-transparent">
              completely natural
            </span>
          </h1>
          <p className="max-w-2xl mx-auto text-gray-400 text-base md:text-lg leading-relaxed font-sans font-light">
            Meet Aura Voice, an advanced AI Voice Assistant. Speak directly with a custom cloned voice, enjoy ultra-low latency replies, and store your chat memory securely.
          </p>
        </motion.div>

        {/* CTA Buttons */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4"
        >
          <button
            onClick={() => navigate('/register')}
            className="w-full sm:w-auto flex items-center justify-center space-x-2 px-8 py-4 rounded-2xl bg-white text-gray-950 font-bold hover:bg-gray-100 transition shadow-lg shadow-white/5"
          >
            <span>Start Speaking</span>
            <ArrowRight className="h-5 w-5 text-gray-950" />
          </button>
          <button
            onClick={() => navigate('/login')}
            className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-white/5 border border-white/10 text-white hover:bg-white/10 transition font-semibold"
          >
            Sign In to Account
          </button>
        </motion.div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-20 w-full max-w-5xl">
          <div className="glassmorphism p-6 rounded-3xl text-left border border-white/5 hover:border-purple-500/20 transition-all duration-300">
            <div className="p-3 bg-purple-600/10 border border-purple-500/20 rounded-2xl inline-block mb-4">
              <Volume2 className="h-6 w-6 text-purple-400" />
            </div>
            <h3 className="font-display font-semibold text-lg text-white mb-2">Voice Cloning</h3>
            <p className="text-gray-400 text-sm leading-relaxed">
              Upload audio clips or record your voice directly to generate a personalized cloned voice assistant profile.
            </p>
          </div>

          <div className="glassmorphism p-6 rounded-3xl text-left border border-white/5 hover:border-purple-500/20 transition-all duration-300">
            <div className="p-3 bg-indigo-600/10 border border-indigo-500/20 rounded-2xl inline-block mb-4">
              <Sparkles className="h-6 w-6 text-indigo-400" />
            </div>
            <h3 className="font-display font-semibold text-lg text-white mb-2">Real-time Conversational Flow</h3>
            <p className="text-gray-400 text-sm leading-relaxed">
              Interact using push-to-talk or auto-listening. Instantly interrupt the assistant's speech while it responds.
            </p>
          </div>

          <div className="glassmorphism p-6 rounded-3xl text-left border border-white/5 hover:border-purple-500/20 transition-all duration-300">
            <div className="p-3 bg-blue-600/10 border border-blue-500/20 rounded-2xl inline-block mb-4">
              <Shield className="h-6 w-6 text-blue-400" />
            </div>
            <h3 className="font-display font-semibold text-lg text-white mb-2">Long-term Memory</h3>
            <p className="text-gray-400 text-sm leading-relaxed">
              Keep a complete log of past text and voice chats. Memory keeps all conversation history contextually aware.
            </p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 w-full max-w-7xl mx-auto px-6 py-6 flex flex-col sm:flex-row items-center justify-between border-t border-white/5 text-gray-500 text-xs">
        <div className="flex items-center space-x-2">
          <span>&copy; 2026 Aura Voice Inc.</span>
        </div>
        <div className="flex items-center space-x-1 mt-2 sm:mt-0">
          <span>Crafted with</span>
          <Heart className="h-3 w-3 text-purple-500 fill-purple-500" />
          <span>using Vite, React & Tailwind CSS</span>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
