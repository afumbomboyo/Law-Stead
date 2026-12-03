import React, { useState } from 'react';
import { BookOpen, GraduationCap, Loader2, Send, Sparkles, Trash2 } from 'lucide-react';
import { LegalSection, VisitorTrack } from '../types';

interface LawsteadAISectionProps {
  currentTrack: VisitorTrack;
}

interface ChatTurn {
  id: string;
  role: 'user' | 'model';
  text: string;
}

const SUGGESTED_PROMPTS: Record<LegalSection, string[]> = {
  university: [
    'Explain the rule in Carlill v. Carbolic Smoke Ball Co. and its relevance to unilateral offers.',
    'Contrast Parliamentary Supremacy and Constitutional Supremacy with statutory examples.',
    'How do courts determine whether an exclusion clause was validly incorporated into a contract?',
  ],
  law_school: [
    'Outline the key procedural steps for drafting a Bail Application at the High Court.',
    'What are the mandatory statutory filings when incorporating a Private Company Limited by Shares under CAMA?',
    'Distinguish between a Statement of Claim and a Motion on Notice in Civil Litigation.',
  ],
};

export const LawsteadAISection: React.FC<LawsteadAISectionProps> = ({ currentTrack }) => {
  const [focusTrack, setFocusTrack] = useState<LegalSection>(
    currentTrack === 'law_school' ? 'law_school' : 'university'
  );
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState<ChatTurn[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const askQuestion = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (trimmed.length < 3 || loading) return;

    const userTurn: ChatTurn = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const nextHistory = [...messages, userTurn];
    setMessages(nextHistory);
    setQuestion('');
    setError(null);
    setLoading(true);

    try {
      const resp = await fetch('/api/ai/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: trimmed,
          track: focusTrack,
          history: messages.map((m) => ({ role: m.role, text: m.text })),
        }),
      });

      const contentType = resp.headers.get('content-type') || '';
      const payload = contentType.includes('application/json')
        ? ((await resp.json()) as { answer?: string; error?: string })
        : null;

      if (!resp.ok || !payload?.answer) {
        throw new Error(
          payload?.error ||
            'LAWSTEAD A.I backend is unavailable in static-only preview. Run on the full LAW STEAD server to query Gemini.'
        );
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `m_${Date.now()}`,
          role: 'model',
          text: payload.answer!,
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to get an answer right now.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void askQuestion(question);
  };

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      <div className="bg-gradient-to-br from-[#081426] to-[#13294B] text-white rounded-2xl p-6 sm:p-8 border border-[#1E3B68] flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#EBC05A]">
            <Sparkles className="w-4 h-4" />
            <span>LAWSTEAD A.I</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white">
            Legal Study &amp; Bar Prep Companion
          </h1>
          <p className="text-sm text-slate-300 max-w-2xl leading-relaxed">
            Ask doctrinal questions, structure IRAC problem-question outlines, or review Law School litigation checklists tailored to your track.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-white/10 rounded-xl border border-white/15 self-start md:self-auto shrink-0">
          <button
            type="button"
            onClick={() => setFocusTrack('university')}
            className={`min-h-[40px] sm:min-h-0 px-3.5 py-2 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              focusTrack === 'university'
                ? 'bg-[#EBC05A] text-[#081426]'
                : 'text-slate-200 hover:bg-white/10'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            University Law
          </button>
          <button
            type="button"
            onClick={() => setFocusTrack('law_school')}
            className={`min-h-[40px] sm:min-h-0 px-3.5 py-2 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              focusTrack === 'law_school'
                ? 'bg-[#EBC05A] text-[#081426]'
                : 'text-slate-200 hover:bg-white/10'
            }`}
          >
            <GraduationCap className="w-3.5 h-3.5" />
            Law School
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col">
        <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
          <p className="text-xs font-semibold text-[#081426]">
            Active Study Mode: {focusTrack === 'university' ? 'University Law (LL.B.)' : 'Law School (Bar Finals)'}
          </p>
          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setMessages([]);
                setError(null);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-red-700"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear Session
            </button>
          )}
        </div>

        <div className="p-5 sm:p-6 space-y-4 min-h-[280px] max-h-[480px] overflow-y-auto">
          {messages.length === 0 ? (
            <div className="space-y-4">
              <p className="text-sm text-slate-600">
                Select a sample prompt below or type any statute, principle, or practice procedure question to begin:
              </p>
              <div className="grid grid-cols-1 gap-2.5">
                {SUGGESTED_PROMPTS[focusTrack].map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => void askQuestion(sample)}
                    className="min-h-[44px] text-left px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-white hover:border-[#081426] text-xs sm:text-sm text-[#081426] font-medium transition-colors"
                  >
                    {sample}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((turn) => (
              <div
                key={turn.id}
                className={`flex ${turn.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[90%] sm:max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    turn.role === 'user'
                      ? 'bg-[#081426] text-white'
                      : 'bg-slate-100 text-[#081426] border border-slate-200'
                  }`}
                >
                  {turn.text}
                </div>
              </div>
            ))
          )}

          {loading && (
            <div className="flex justify-start">
              <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 border border-slate-200 text-xs font-medium text-slate-700">
                <Loader2 className="w-4 h-4 animate-spin text-[#081426]" />
                Reviewing legal authorities...
              </div>
            </div>
          )}
        </div>

        {error && (
          <div className="mx-5 mb-3 px-4 py-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="p-4 sm:p-5 border-t border-slate-200 bg-slate-50 flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask a legal question, case brief, or Bar Finals drafting step..."
            maxLength={2000}
            className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-[#081426] focus:outline-none focus:border-[#081426]"
          />
          <button
            type="submit"
            disabled={loading || question.trim().length < 3}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#EBC05A] text-[#081426] text-sm font-bold hover:bg-[#f2cc6f] disabled:opacity-50 inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors"
          >
            <Send className="w-4 h-4" />
            Ask LAWSTEAD A.I
          </button>
        </form>
      </div>
    </section>
  );
};
