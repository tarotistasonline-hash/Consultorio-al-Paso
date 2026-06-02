import { useState } from 'react';
import { Volume2, Clipboard, Moon, Sun } from 'lucide-react';
import { motion } from "motion/react";

export default function App() {
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState<Array<{ role: 'user' | 'assistant', content: string }>>([]);
  const [loading, setLoading] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);

  const ask = async (q = question) => {
    if (!q.trim()) return;
    
    const newUserMessage = { role: 'user' as const, content: q };
    const newHistory = [...messages, newUserMessage];
    
    setMessages(newHistory);
    setQuestion('');
    setLoading(true);

    try {
      const response = await fetch('/api/ask-doctor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: q, history: newHistory }),
      });
      const data = await response.json();
      
      if (response.status === 429) {
        setMessages([...newHistory, { role: 'assistant', content: "Estamos experimentando una alta demanda... intentá de nuevo en unos segundos." }]);
      } else {
        setMessages([...newHistory, { role: 'assistant', content: data.answer || data.error || "Disculpáme, ¿me lo podés repetir?" }]);
      }
    } catch {
      setMessages([...newHistory, { role: 'assistant', content: 'Hubo un problema, ¿me lo repetís?' }]);
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setQuestion('');
    setMessages([]);
  };

  const speak = (text: string) => {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'es-AR';
    window.speechSynthesis.speak(utterance);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  const emergencyKeywords = ["pecho", "respirar", "ahogo", "desmayo", "sangrado", "inconsciente", "infarto"];
  const isEmergency = emergencyKeywords.some(keyword => question.toLowerCase().includes(keyword));

  return (
    <div className={`min-h-screen ${isDarkMode ? 'bg-gradient-to-br from-indigo-950 via-slate-900 to-purple-950' : 'bg-gradient-to-br from-indigo-200 via-blue-200 to-teal-200'} flex items-center justify-center p-4 transition-colors`}>
      <div className={`max-w-xl w-full ${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'} rounded-3xl shadow-xl p-8 space-y-6 border`}>
        <div className="flex justify-between items-center pb-2 border-b border-slate-100/10">
            <h1 className={`text-3xl font-bold ${isDarkMode ? 'text-slate-100' : 'text-slate-900'} tracking-tight`}>Consultas Médicas al Paso</h1>
            <button 
                onClick={() => setIsDarkMode(!isDarkMode)}
                className={`p-3 rounded-full ${isDarkMode ? 'text-slate-400 hover:bg-slate-800' : 'text-slate-500 hover:bg-slate-100'}`}
            >
                {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
            </button>
        </div>
        <p className={`text-base ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>Contame qué te sucede. Recordá que este asistente es informativo y no reemplaza la evaluación de un profesional.</p>
        
        <motion.div 
          className="flex flex-wrap gap-2"
          variants={{
            hidden: { opacity: 0 },
            show: { opacity: 1, transition: { staggerChildren: 0.1 } }
          }}
          initial="hidden"
          animate="show"
        >
          {["Tengo fiebre", "Me duele la garganta", "Tengo tos"].map((q) => (
            <motion.button
              key={q}
              variants={{ hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } }}
              onClick={() => ask(q)}
              className={`${isDarkMode ? 'bg-slate-800 text-slate-300 hover:bg-slate-700' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'} px-4 py-2 rounded-full text-sm font-medium transition-all duration-200`}
            >
              {q}
            </motion.button>
          ))}
        </motion.div>

        <textarea
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Escribí tu consulta aquí..."
          className={`w-full p-4 border ${isDarkMode ? 'border-slate-800 focus:ring-teal-500 bg-slate-800 text-white' : 'border-slate-200 focus:ring-teal-500 bg-slate-50 text-slate-900'} rounded-2xl focus:ring-2 resize-none transition-all duration-200`}
          rows={3}
        />
        
        <div className="flex gap-3">
          <motion.button 
            onClick={() => ask()}
            disabled={loading}
            animate={loading ? { opacity: [0.6, 1, 0.6] } : { opacity: 1 }}
            transition={loading ? { repeat: Infinity, duration: 1.5 } : {}}
            className={`flex-grow ${isDarkMode ? 'bg-teal-600 text-white hover:bg-teal-500' : 'bg-teal-600 text-white hover:bg-teal-700'} py-4 rounded-2xl font-semibold transition-all duration-200 shadow-md ${loading ? 'cursor-not-allowed' : ''}`}
          >
            {loading ? 'Analizando...' : 'Consultar'}
          </motion.button>
          <button
            onClick={reset}
            className={`${isDarkMode ? 'bg-slate-800 text-slate-400 hover:bg-slate-700' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'} py-4 px-6 rounded-2xl font-semibold transition-all duration-200`}
          >
            Nueva
          </button>
        </div>

        {isEmergency && (
          <div className={`${isDarkMode ? 'bg-red-900/30 border-red-800 text-red-100' : 'bg-red-50 border-red-100 text-red-900'} p-4 rounded-xl text-sm flex justify-between items-center border`}>
            <p className="font-medium">¿Es una urgencia?</p>
            <a href="tel:107" className="bg-red-600 text-white px-4 py-2 rounded-lg font-bold hover:bg-red-700 transition-colors">Llamar 107</a>
          </div>
        )}

        <div className="space-y-4">
          {messages.map((m, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className={`p-6 ${m.role === 'assistant' 
                ? (isDarkMode ? 'bg-slate-800 border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800')
                : (isDarkMode ? 'bg-indigo-950/30 border-indigo-900/30 text-indigo-100' : 'bg-indigo-50 border-indigo-100 text-indigo-900')
              } rounded-2xl text-base leading-relaxed shadow-sm border`}
            >
              {m.role === 'assistant' && (
                <div className="flex gap-2 mb-2 justify-end">
                    <button onClick={() => speak(m.content)} className={`${isDarkMode ? 'text-indigo-400' : 'text-indigo-500'} p-1`}><Volume2 size={16} /></button>
                    <button onClick={() => copyToClipboard(m.content)} className={`${isDarkMode ? 'text-indigo-400' : 'text-indigo-500'} p-1`}><Clipboard size={16} /></button>
                </div>
              )}
              {m.content}
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
