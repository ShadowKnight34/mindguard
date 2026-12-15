import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { MessageCircleHeart, Send, Trash2, Shield, AlertTriangle, Loader2 } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Switch } from './ui/switch';
import { Label } from './ui/label';
import { Badge } from './ui/badge';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../utils/supabase';
import { hasConcerningReflection } from '../services/stressDetection';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  escalate?: boolean;
  truncated?: boolean;
  source?: 'live-ai' | 'rule-based-fallback';
  provider?: string;
  modelUsed?: string;
}

export function sanitizeMarkdownUrl(url: string): string {
  const trimmed = url.trim();
  if (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('/')
  ) {
    return trimmed;
  }
  return '';
}

export function generateGuidedResponse(input: string, lang: 'en' | 'ms'): { text: string; escalate: boolean } {
  if (hasConcerningReflection(input)) {
    return {
      escalate: true,
      text:
        lang === 'ms'
          ? 'Saya dengar anda sedang melalui masa yang sangat sukar. Anda tidak bersendirian. Sila hubungi seseorang yang dipercayai atau talian bantuan seperti **Befrienders KL (03-7627 2929)** atau **Talian Kasih (15999)**.'
          : 'I hear that you are going through a very difficult moment. You do not have to face this alone. Please reach out to someone you trust or contact **Befrienders KL (03-7627 2929)** or **Talian Kasih (15999)**.',
    };
  }

  const lower = input.toLowerCase();
  if (lower.includes('stress') || lower.includes('stres') || lower.includes('overwhelmed') || lower.includes('penat')) {
    return {
      escalate: false,
      text:
        lang === 'ms'
          ? 'Rasa tertekan itu normal apabila banyak tugasan. Cuba pecahkan kerja kepada langkah kecil 20 minit, atau cuba latihan pernafasan 4-7-8 di Wellness Toolkit.'
          : 'Feeling stressed when juggling deadlines is understandable. Try breaking one task into a 20-minute step, or take 2 minutes for Box Breathing in the Wellness Toolkit.',
    };
  }

  if (lower.includes('sleep') || lower.includes('tidur') || lower.includes('tired')) {
    return {
      escalate: false,
      text:
        lang === 'ms'
          ? 'Kualiti tidur sangat mempengaruhi emosi. Cuba kurangkan skrin 30 minit sebelum tidur dan tulis apa yang bermain di fikiran dalam Smart Journal.'
          : 'Sleep quality strongly affects emotional resilience. Consider dimming screens 30 minutes before bed and writing down lingering thoughts in your Smart Journal.',
    };
  }

  return {
    escalate: false,
    text:
      lang === 'ms'
        ? 'Terima kasih kerana berkongsi. Apakah satu perkara kecil yang boleh membantu anda rasa lebih tenang hari ini?'
        : 'Thank you for sharing. What is one small, gentle thing that might help you feel a little more supported today?',
  };
}

export function AICompanion() {
  const { session, isDemoMode } = useAuth();
  const [consent, setConsent] = useState(false);
  const [lang, setLang] = useState<'en' | 'ms'>('en');
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [modeLabel, setModeLabel] = useState<'Guided Self-Help Fallback' | 'Live AI Companion'>('Guided Self-Help Fallback');
  const [fallbackNotice, setFallbackNotice] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Hello! I am the MindGuard Wellness Companion. I can share general wellbeing tips and reflective questions, but I am not a therapist or medical professional.',
      source: 'rule-based-fallback',
    },
  ]);

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !consent || sending) return;

    const text = input.trim();
    const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: 'user', text };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);
    setFallbackNotice(null);

    const escalate = hasConcerningReflection(text);

    // Always prioritize immediate safe human-support escalation on concerning phrases
    if (escalate) {
      const safe = generateGuidedResponse(text, lang);
      setModeLabel('Guided Self-Help Fallback');
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now() + 1}`,
          role: 'assistant',
          text: safe.text,
          escalate: true,
          source: 'rule-based-fallback',
        },
      ]);
      setSending(false);
      return;
    }

    // Attempt server-side AI Companion when authenticated & Supabase is configured
    if (!isDemoMode && supabase && session?.access_token) {
      try {
        const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 16000);
        const res = await fetch(`${supabaseUrl}/functions/v1/make-server-ce76f329/wellness-companion`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({ message: text, language: lang, consent: true }),
          signal: controller.signal,
        });
        clearTimeout(timeoutId);

        if (res.ok) {
          const data = await res.json();
          if (typeof data?.reply === 'string' && data.reply.trim() && data?.is_fallback === false) {
            setModeLabel('Live AI Companion');
            setMessages((prev) => [
              ...prev,
              {
                id: `a-${Date.now() + 1}`,
                role: 'assistant',
                text: data.reply.trim(),
                escalate: false,
                truncated: Boolean(data?.truncated),
                source: 'live-ai',
                provider: typeof data.provider === 'string' ? data.provider : 'groq',
                modelUsed: typeof data.model_used === 'string' ? data.model_used : undefined,
              },
            ]);
            setSending(false);
            return;
          }
        } else {
          setFallbackNotice(`Live AI unavailable (HTTP ${res.status}); using Guided Self-Help Fallback.`);
        }
      } catch (err) {
        const reason = err instanceof Error && err.name === 'AbortError' ? 'Request timed out' : 'Network unavailable';
        setFallbackNotice(`${reason}; using Guided Self-Help Fallback.`);
      }
    } else if (isDemoMode) {
      setFallbackNotice('Demo Mode uses the local Guided Self-Help Fallback (no external AI calls).');
    }

    setModeLabel('Guided Self-Help Fallback');
    const fallback = generateGuidedResponse(text, lang);
    setMessages((prev) => [
      ...prev,
      {
        id: `a-${Date.now() + 1}`,
        role: 'assistant',
        text: fallback.text,
        escalate: fallback.escalate,
        source: 'rule-based-fallback',
      },
    ]);
    setSending(false);
  };

  const clearHistory = () => {
    setFallbackNotice(null);
    setMessages([
      {
        id: 'welcome-reset',
        role: 'assistant',
        text: 'Conversation cleared. How can I support your wellbeing reflection today?',
        source: 'rule-based-fallback',
      },
    ]);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
            <MessageCircleHeart className="w-7 h-7 text-purple-600" />
            Wellness Companion
          </h1>
          <p className="text-slate-600 dark:text-slate-400">
            Supportive wellbeing companion (not a clinical therapist or emergency service).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" variant={lang === 'en' ? 'default' : 'outline'} onClick={() => setLang('en')}>
            English
          </Button>
          <Button size="sm" variant={lang === 'ms' ? 'default' : 'outline'} onClick={() => setLang('ms')}>
            Bahasa Melayu
          </Button>
          <Button size="sm" variant="ghost" onClick={clearHistory} aria-label="Clear conversation">
            <Trash2 className="w-4 h-4 text-rose-500" />
          </Button>
        </div>
      </div>

      <Card className="border-purple-100 dark:border-slate-800">
        <CardHeader className="pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center justify-between gap-4">
            <div>
              <CardTitle className="text-sm flex items-center gap-2 flex-wrap">
                <Shield className="w-4 h-4 text-teal-600" />
                Consent &amp; Transparency
                <Badge variant={modeLabel === 'Live AI Companion' ? 'default' : 'outline'}>
                  {modeLabel}
                </Badge>
              </CardTitle>
              <CardDescription className="text-xs mt-1">
                No diagnosis, no continuous monitoring. When enabled, messages are sent to Groq for non-clinical
                wellbeing support.
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Label htmlFor="companion-consent" className="text-xs">Consent</Label>
              <Switch id="companion-consent" checked={consent} onCheckedChange={setConsent} />
            </div>
          </div>
          {fallbackNotice && (
            <p className="text-xs text-amber-700 dark:text-amber-300 mt-2">{fallbackNotice}</p>
          )}
        </CardHeader>

        <CardContent className="p-4 space-y-4">
          <div className="h-96 overflow-y-auto space-y-3 pr-1">
            {messages.map((m) => (
              <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[90%] sm:max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed space-y-2 break-words ${
                    m.role === 'user'
                      ? 'bg-purple-600 text-white whitespace-pre-wrap'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100'
                  }`}
                >
                  {m.role === 'assistant' ? (
                    <div className="space-y-2">
                      <ReactMarkdown
                        remarkPlugins={[remarkGfm]}
                        urlTransform={sanitizeMarkdownUrl}
                        components={{
                          p: ({ children }) => <p className="leading-relaxed">{children}</p>,
                          strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
                          h1: ({ children }) => <h3 className="font-bold text-base mt-1">{children}</h3>,
                          h2: ({ children }) => <h4 className="font-bold text-sm mt-1">{children}</h4>,
                          h3: ({ children }) => <h5 className="font-semibold text-sm mt-1">{children}</h5>,
                          ul: ({ children }) => <ul className="list-disc pl-5 space-y-1">{children}</ul>,
                          ol: ({ children }) => <ol className="list-decimal pl-5 space-y-1">{children}</ol>,
                          li: ({ children }) => <li className="leading-relaxed">{children}</li>,
                          a: ({ href, children }) =>
                            href ? (
                              <a
                                href={href}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="underline text-purple-700 dark:text-purple-300"
                              >
                                {children}
                              </a>
                            ) : (
                              <span>{children}</span>
                            ),
                        }}
                      >
                        {m.text}
                      </ReactMarkdown>
                    </div>
                  ) : (
                    <p>{m.text}</p>
                  )}

                  {m.truncated && (
                    <p className="text-xs text-amber-700 dark:text-amber-300 italic">
                      Response reached the length limit — feel free to ask a follow-up to continue.
                    </p>
                  )}

                  {m.role === 'assistant' && m.source && (
                    <p className="text-[10px] opacity-70 pt-0.5">
                      {m.source === 'live-ai'
                        ? `Live AI • ${m.provider ?? 'groq'}${m.modelUsed ? ` / ${m.modelUsed}` : ''}`
                        : 'Guided Self-Help Fallback (Rule-Based)'}
                    </p>
                  )}
                  {m.escalate && (
                    <div className="pt-1">
                      <Button asChild size="sm" variant="destructive">
                        <Link to="/resources">
                          <AlertTriangle className="w-3.5 h-3.5 mr-1.5" />
                          Open Support Resources
                        </Link>
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={handleSend} className="flex gap-2">
            <Input
              placeholder={consent ? 'Type a message...' : 'Enable consent above to chat...'}
              disabled={!consent || sending}
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <Button type="submit" disabled={!consent || sending || !input.trim()} className="bg-purple-600 text-white">
              {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
