import { useState, useMemo, useRef, useEffect } from "react";
import {
  BookMarked, BookOpen, Search, Plus, Eye, Pencil, Trash2,
  X, Check, MessageCircle, Send, RefreshCw, Calendar,
  ChevronUp, ChevronDown, EyeOff,
} from "lucide-react";
import { format } from "date-fns";

// ── Types ─────────────────────────────────────────────────────────────────────

interface Word {
  id: string;
  word: string;
  meaning: string;
  example: string;
  createdAt: number;
}

interface ChatMessage {
  id: string;
  role: "bot" | "user";
  text: string;
  timestamp: number;
}

// ── Sample data ───────────────────────────────────────────────────────────────

const SAMPLE_WORDS: Word[] = [
  {
    id: "1",
    word: "Eloquent",
    meaning: "Fluent or persuasive in speaking or writing.",
    example: "She gave an eloquent speech that moved the entire audience.",
    createdAt: Date.now() - 86400000 * 4,
  },
  {
    id: "2",
    word: "Resilient",
    meaning: "Able to recover quickly from difficulties; tough.",
    example: "He remained resilient despite facing many challenges throughout his career.",
    createdAt: Date.now() - 86400000 * 2,
  },
  {
    id: "3",
    word: "Ambiguous",
    meaning: "Open to more than one interpretation; not having one obvious meaning.",
    example: "The instructions were ambiguous, so nobody knew what to do.",
    createdAt: Date.now() - 86400000,
  },
];

// ── Bot logic ─────────────────────────────────────────────────────────────────

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function botGreet(words: Word[]): string {
  if (words.length === 0) {
    return "Hello! 👋 Add some words to your vocabulary list first, then come back here to practice using them in conversation!";
  }
  const w = pickRandom(words);
  return `Hello! 👋 I'm your practice partner. Let's use your vocabulary!\n\nToday's word: **${w.word}** — ${w.meaning}\n\nCan you write a sentence using "${w.word}"?`;
}

function botReply(
  userText: string,
  words: Word[],
  currentWord: string | null
): { text: string; nextWord: string | null } {
  const lower = userText.toLowerCase();

  if (lower.includes("hello") || lower.includes("hi") || lower.includes("hey")) {
    if (words.length === 0) {
      return { text: "Hi there! Add some words to your vocabulary list first so we can practice together. 📚", nextWord: null };
    }
    const w = pickRandom(words);
    return {
      text: `Hi! Great to see you! 😊 Let's practice.\n\n**${w.word}** — ${w.meaning}\n\nTry using "${w.word}" in a sentence!`,
      nextWord: w.word,
    };
  }

  if (lower.includes("new word") || lower.includes("next word") || lower.includes("another word")) {
    if (words.length === 0) {
      return { text: "You haven't added any words yet. Head to the Vocabulary tab and add some words first! 📖", nextWord: null };
    }
    const w = pickRandom(words);
    return {
      text: `Sure! Here's a new one.\n\n**${w.word}** — ${w.meaning}\n\nWrite a sentence using "${w.word}"!`,
      nextWord: w.word,
    };
  }

  if (lower.includes("help") || lower.includes("what can you do")) {
    return {
      text: "I can help you practice your vocabulary! Here's what you can do:\n\n• Write sentences using your saved words\n• Ask for a new word to practice\n• Quiz yourself on meanings\n\nType **quiz me** to test your knowledge, or just write a sentence with your current word!",
      nextWord: currentWord,
    };
  }

  if (lower.includes("quiz") || lower.includes("test me")) {
    if (words.length === 0) {
      return { text: "No words to quiz you on yet! Add words to your vocabulary list first. 📖", nextWord: null };
    }
    const w = pickRandom(words);
    return {
      text: `Quiz time! 🎯\n\nWhat does **"${w.word}"** mean?\n\nType your answer and I'll reveal the correct meaning!`,
      nextWord: w.word,
    };
  }

  if (currentWord && lower.includes(currentWord.toLowerCase())) {
    const praise = pickRandom([
      "Excellent sentence! You used the word perfectly. 🎉",
      "Well done! That's a great use of the word. ⭐",
      "Fantastic! Your sentence makes perfect sense. 👏",
      "Great job! You've got a strong grasp of this word. 🌟",
    ]);
    const others = words.filter((w) => w.word !== currentWord);
    const next = others.length > 0 ? pickRandom(others) : pickRandom(words);
    return {
      text: `${praise}\n\nReady for the next one?\n\n**${next.word}** — ${next.meaning}\n\nUse "${next.word}" in a sentence!`,
      nextWord: next.word,
    };
  }

  const matched = words.find((w) => lower.includes(w.word.toLowerCase()));
  if (matched) {
    return {
      text: `Nice! I see you used **"${matched.word}"** — ${matched.meaning}. Great sentence! 👍\n\nWant to try another word? Type "new word"!`,
      nextWord: matched.word,
    };
  }

  if (currentWord) {
    const hint = words.find((w) => w.word === currentWord);
    const hintText = hint ? `\n\n💡 Hint: ${hint.example}` : "";
    return {
      text: `Good effort! Try to include the word **"${currentWord}"** in your sentence.${hintText}`,
      nextWord: currentWord,
    };
  }

  return {
    text: `Interesting! Type **"new word"** to get a vocabulary word to practice, or **"quiz me"** to test yourself. 😊`,
    nextWord: null,
  };
}

// ── EmptyState ────────────────────────────────────────────────────────────────

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-14 gap-4">
      <div className="w-20 h-20 rounded-2xl bg-blue-50 flex items-center justify-center">
        <svg width="44" height="44" viewBox="0 0 48 48" fill="none">
          <rect x="8" y="4" width="28" height="36" rx="3" fill="#dbeafe" stroke="#2563eb" strokeWidth="1.5" />
          <rect x="12" y="4" width="28" height="36" rx="3" fill="#eff6ff" stroke="#2563eb" strokeWidth="1.5" />
          <line x1="18" y1="16" x2="34" y2="16" stroke="#93c5fd" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="18" y1="22" x2="34" y2="22" stroke="#93c5fd" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="18" y1="28" x2="28" y2="28" stroke="#93c5fd" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="18" cy="16" r="1.5" fill="#2563eb" />
          <circle cx="18" cy="22" r="1.5" fill="#2563eb" />
          <circle cx="18" cy="28" r="1.5" fill="#2563eb" />
        </svg>
      </div>
      <div className="text-center px-4">
        <p className="text-slate-600 text-base font-semibold">No vocabulary added yet.</p>
        <p className="text-slate-400 text-sm mt-1">Add your first word above to get started.</p>
      </div>
    </div>
  );
}

// ── WordCard ──────────────────────────────────────────────────────────────────

interface WordCardProps {
  entry: Word;
  expanded: boolean;
  editing: boolean;
  onView: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onSaveEdit: (updated: Omit<Word, "id" | "createdAt">) => void;
  onCancelEdit: () => void;
}

function WordCard({ entry, expanded, editing, onView, onEdit, onDelete, onSaveEdit, onCancelEdit }: WordCardProps) {
  const [editWord, setEditWord] = useState(entry.word);
  const [editMeaning, setEditMeaning] = useState(entry.meaning);
  const [editExample, setEditExample] = useState(entry.example);

  const handleSave = () => {
    if (!editWord.trim() || !editMeaning.trim()) return;
    onSaveEdit({ word: editWord.trim(), meaning: editMeaning.trim(), example: editExample.trim() });
  };

  const startEdit = () => {
    setEditWord(entry.word);
    setEditMeaning(entry.meaning);
    setEditExample(entry.example);
    onEdit();
  };

  if (editing) {
    return (
      <div className="bg-white rounded-2xl border-2 border-blue-200 shadow-sm p-4">
        <div className="flex flex-col gap-3">
          <input
            value={editWord}
            onChange={(e) => setEditWord(e.target.value)}
            placeholder="Word"
            style={{ fontSize: "16px" }}
            className="w-full px-4 py-3 rounded-xl bg-blue-50 border border-blue-100 text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-300 focus:border-transparent transition-all"
          />
          <input
            value={editMeaning}
            onChange={(e) => setEditMeaning(e.target.value)}
            placeholder="Meaning"
            style={{ fontSize: "16px" }}
            className="w-full px-4 py-3 rounded-xl bg-blue-50 border border-blue-100 text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-300 focus:border-transparent transition-all"
          />
          <input
            value={editExample}
            onChange={(e) => setEditExample(e.target.value)}
            placeholder="Example sentence"
            style={{ fontSize: "16px" }}
            className="w-full px-4 py-3 rounded-xl bg-blue-50 border border-blue-100 text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-300 focus:border-transparent transition-all"
          />
          <div className="flex gap-2 pt-1">
            <button
              onClick={handleSave}
              className="flex-1 flex items-center justify-center gap-2 py-3 bg-blue-600 text-white rounded-xl text-sm font-semibold hover:bg-blue-700 active:scale-95 transition-all"
            >
              <Check size={15} /> Save
            </button>
            <button
              onClick={onCancelEdit}
              className="flex-1 flex items-center justify-center gap-2 py-3 bg-slate-100 text-slate-600 rounded-xl text-sm font-semibold hover:bg-slate-200 active:scale-95 transition-all"
            >
              <X size={15} /> Cancel
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm active:shadow-none transition-all duration-200">
      <div className="p-4">
        {/* Word + date */}
        <div className="flex items-start justify-between gap-2 mb-1.5">
          <h3 className="text-base font-bold text-slate-800 leading-snug">{entry.word}</h3>
          <span className="flex items-center gap-1 text-[11px] text-slate-400 bg-slate-50 border border-slate-100 px-2 py-0.5 rounded-full shrink-0 mt-0.5">
            <Calendar size={9} />
            {format(new Date(entry.createdAt), "MMM d, yyyy")}
          </span>
        </div>

        {/* Meaning */}
        <p className="text-slate-500 text-sm leading-relaxed">{entry.meaning}</p>

        {/* Expanded example */}
        {expanded && entry.example && (
          <div className="mt-3 pl-3 border-l-2 border-blue-200">
            <p className="text-slate-400 text-[11px] font-semibold uppercase tracking-wider mb-1">Example</p>
            <p className="text-slate-600 text-sm italic leading-relaxed">{entry.example}</p>
          </div>
        )}

        {/* Action buttons — full width row on mobile */}
        <div className="flex gap-2 mt-3 pt-3 border-t border-slate-50">
          <button
            onClick={onView}
            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-semibold text-blue-600 bg-blue-50 hover:bg-blue-100 active:bg-blue-200 transition-all"
          >
            {expanded ? <EyeOff size={13} /> : <Eye size={13} />}
            {expanded ? "Hide" : "View"}
          </button>
          <button
            onClick={startEdit}
            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-semibold text-slate-600 bg-slate-50 hover:bg-slate-100 active:bg-slate-200 transition-all"
          >
            <Pencil size={13} /> Edit
          </button>
          <button
            onClick={onDelete}
            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-semibold text-red-500 bg-red-50 hover:bg-red-100 active:bg-red-200 transition-all"
          >
            <Trash2 size={13} /> Delete
          </button>
        </div>
      </div>
    </div>
  );
}

// ── BotText (renders **bold** markdown) ───────────────────────────────────────

function BotText({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <span>
      {parts.map((part, i) =>
        part.startsWith("**") && part.endsWith("**") ? (
          <strong key={i}>{part.slice(2, -2)}</strong>
        ) : (
          part.split("\n").map((line, j, arr) => (
            <span key={`${i}-${j}`}>
              {line}
              {j < arr.length - 1 ? <br /> : null}
            </span>
          ))
        )
      )}
    </span>
  );
}

// ── ConversationTab ───────────────────────────────────────────────────────────

function ConversationTab({ words }: { words: Word[] }) {
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    { id: "0", role: "bot", text: botGreet(words), timestamp: Date.now() },
  ]);
  const [input, setInput] = useState("");
  const [currentWord, setCurrentWord] = useState<string | null>(() =>
    words.length > 0 ? pickRandom(words).word : null
  );
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const send = () => {
    const text = input.trim();
    if (!text) return;
    const userMsg: ChatMessage = { id: Date.now().toString(), role: "user", text, timestamp: Date.now() };
    const { text: botText, nextWord } = botReply(text, words, currentWord);
    const botMsg: ChatMessage = { id: (Date.now() + 1).toString(), role: "bot", text: botText, timestamp: Date.now() + 1 };
    setMessages((prev) => [...prev, userMsg, botMsg]);
    setCurrentWord(nextWord);
    setInput("");
    inputRef.current?.focus();
  };

  const reset = () => {
    setMessages([{ id: Date.now().toString(), role: "bot", text: botGreet(words), timestamp: Date.now() }]);
    setCurrentWord(words.length > 0 ? pickRandom(words).word : null);
    setInput("");
  };

  const quickSend = (label: string) => {
    const text = label;
    const userMsg: ChatMessage = { id: Date.now().toString(), role: "user", text, timestamp: Date.now() };
    const { text: botText, nextWord } = botReply(text, words, currentWord);
    const botMsg: ChatMessage = { id: (Date.now() + 1).toString(), role: "bot", text: botText, timestamp: Date.now() + 1 };
    setMessages((prev) => [...prev, userMsg, botMsg]);
    setCurrentWord(nextWord);
  };

  return (
    <div className="flex flex-col h-full">
      {/* Chat container — fills remaining height */}
      <div className="flex flex-col flex-1 bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        {/* Chat header */}
        <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-blue-600 to-blue-500 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center shrink-0">
              <MessageCircle size={15} className="text-white" />
            </div>
            <div>
              <p className="text-white text-sm font-bold leading-tight">Vocabulary Practice</p>
              <p className="text-blue-100 text-xs">Practice words in conversation</p>
            </div>
          </div>
          <button
            onClick={reset}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-semibold transition-all active:scale-95"
          >
            <RefreshCw size={12} /> Restart
          </button>
        </div>

        {/* Quick chips */}
        <div className="flex gap-2 px-3 py-2.5 bg-blue-50/60 border-b border-slate-100 overflow-x-auto shrink-0 scrollbar-hide">
          {["New word", "Quiz me", "Help"].map((label) => (
            <button
              key={label}
              onClick={() => quickSend(label)}
              className="shrink-0 px-3 py-1.5 rounded-full bg-white border border-blue-100 text-blue-600 text-xs font-semibold hover:bg-blue-50 active:bg-blue-100 transition-all"
            >
              {label}
            </button>
          ))}
          {currentWord && (
            <span className="shrink-0 px-3 py-1.5 rounded-full bg-blue-600 text-white text-xs font-semibold border border-blue-700">
              📌 {currentWord}
            </span>
          )}
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-3 py-4 flex flex-col gap-3">
          {messages.map((msg) => (
            <div key={msg.id} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"} items-end gap-2`}>
              {msg.role === "bot" && (
                <div className="w-7 h-7 rounded-full bg-blue-100 flex items-center justify-center shrink-0 mb-0.5">
                  <BookOpen size={12} className="text-blue-600" />
                </div>
              )}
              <div
                className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                  msg.role === "user"
                    ? "bg-blue-600 text-white rounded-br-sm"
                    : "bg-slate-50 text-slate-700 border border-slate-100 rounded-bl-sm"
                }`}
              >
                {msg.role === "bot" ? <BotText text={msg.text} /> : msg.text}
                <p className={`text-[10px] mt-1 ${msg.role === "user" ? "text-blue-200" : "text-slate-300"}`}>
                  {format(new Date(msg.timestamp), "h:mm a")}
                </p>
              </div>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>

        {/* Input bar */}
        <div className="border-t border-slate-100 px-3 py-3 flex gap-2 bg-white shrink-0">
          <input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && send()}
            placeholder="Type a sentence or ask for a new word..."
            style={{ fontSize: "16px" }}
            className="flex-1 px-4 py-3 rounded-xl bg-slate-50 border border-slate-100 text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-300 focus:border-transparent transition-all"
          />
          <button
            onClick={send}
            disabled={!input.trim()}
            className="w-12 h-12 rounded-xl bg-blue-600 text-white flex items-center justify-center hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed active:scale-95 transition-all shrink-0"
          >
            <Send size={16} />
          </button>
        </div>
      </div>

      {/* Tips — hidden on very small screens to save space */}
      <div className="mt-3 bg-blue-50 rounded-xl border border-blue-100 p-3.5 hidden sm:block">
        <p className="text-xs font-semibold text-blue-700 mb-1.5">💡 Practice Tips</p>
        <ul className="text-xs text-blue-600 space-y-1">
          <li>• Write a sentence using the pinned word above</li>
          <li>• Tap <strong>New word</strong> to switch to a different vocabulary word</li>
          <li>• Tap <strong>Quiz me</strong> to test yourself on meanings</li>
        </ul>
      </div>
    </div>
  );
}

// ── App ───────────────────────────────────────────────────────────────────────

type Tab = "vocabulary" | "conversation";
type SortOrder = "az" | "za" | "newest" | "oldest";

export default function App() {
  const [words, setWords] = useState<Word[]>(SAMPLE_WORDS);
  const [tab, setTab] = useState<Tab>("vocabulary");
  const [search, setSearch] = useState("");
  const [sortOrder, setSortOrder] = useState<SortOrder>("az");
  const [newWord, setNewWord] = useState("");
  const [newMeaning, setNewMeaning] = useState("");
  const [newExample, setNewExample] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [addOpen, setAddOpen] = useState(false);

  const sortedFiltered = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = q
      ? words.filter((w) => w.word.toLowerCase().includes(q) || w.meaning.toLowerCase().includes(q))
      : [...words];
    list.sort((a, b) => {
      if (sortOrder === "az") return a.word.localeCompare(b.word);
      if (sortOrder === "za") return b.word.localeCompare(a.word);
      if (sortOrder === "newest") return b.createdAt - a.createdAt;
      return a.createdAt - b.createdAt;
    });
    return list;
  }, [words, search, sortOrder]);

  const handleAdd = () => {
    if (!newWord.trim()) { setError("Please enter a word."); return; }
    if (!newMeaning.trim()) { setError("Please enter the meaning."); return; }
    setError("");
    setWords((prev) => [
      {
        id: Date.now().toString(),
        word: newWord.trim(),
        meaning: newMeaning.trim(),
        example: newExample.trim(),
        createdAt: Date.now(),
      },
      ...prev,
    ]);
    setNewWord("");
    setNewMeaning("");
    setNewExample("");
    setAddOpen(false);
  };

  const handleDelete = (id: string) => {
    setWords((prev) => prev.filter((w) => w.id !== id));
    if (expandedId === id) setExpandedId(null);
    if (editingId === id) setEditingId(null);
  };

  const handleSaveEdit = (id: string, updated: Omit<Word, "id" | "createdAt">) => {
    setWords((prev) => prev.map((w) => (w.id === id ? { ...w, ...updated } : w)));
    setEditingId(null);
  };

  const TABS = [
    { key: "vocabulary" as Tab, label: "Vocabulary", icon: BookOpen },
    { key: "conversation" as Tab, label: "Practice Chat", icon: MessageCircle },
  ];

  return (
    <div
      className="flex flex-col bg-[#f4f7ff]"
      style={{
        fontFamily: "'Plus Jakarta Sans', sans-serif",
        minHeight: "100dvh",
      }}
    >
      {/* ── Sticky Header ── */}
      <header className="bg-white border-b border-slate-100 sticky top-0 z-20 shadow-sm shrink-0">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center shrink-0 shadow-sm shadow-blue-200">
            <BookMarked size={17} className="text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="text-sm font-bold text-slate-800 leading-tight truncate">
              My English Vocabulary Tracker
            </h1>
            <p className="text-[11px] text-slate-400 font-medium">Learn one new word every day</p>
          </div>
          <span className="bg-blue-50 text-blue-600 text-xs font-bold px-2.5 py-1 rounded-full border border-blue-100 shrink-0">
            {words.length} {words.length === 1 ? "word" : "words"}
          </span>
        </div>

        {/* Top tab bar — visible on sm+ */}
        <div className="max-w-2xl mx-auto px-4 hidden sm:flex gap-1">
          {TABS.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`flex items-center gap-1.5 px-5 py-2.5 text-sm font-semibold border-b-2 transition-all ${
                tab === key
                  ? "border-blue-600 text-blue-600"
                  : "border-transparent text-slate-400 hover:text-slate-600"
              }`}
            >
              <Icon size={14} />
              {label}
            </button>
          ))}
        </div>
      </header>

      {/* ── Scrollable content ── */}
      <main
        className="flex-1 max-w-2xl w-full mx-auto px-3 py-4 flex flex-col gap-4 overflow-y-auto"
        style={{ paddingBottom: "calc(72px + env(safe-area-inset-bottom))" }}
      >
        {/* sm+: padding bottom is smaller */}
        {tab === "vocabulary" && (
          <>
            {/* Add word — collapsible on mobile */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
              <button
                onClick={() => setAddOpen((v) => !v)}
                className="w-full flex items-center justify-between px-4 py-3.5 text-left"
              >
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-lg bg-blue-600 flex items-center justify-center">
                    <Plus size={13} className="text-white" />
                  </div>
                  <span className="text-sm font-bold text-slate-700">Add New Word</span>
                </div>
                <div className={`text-slate-400 transition-transform duration-200 ${addOpen ? "rotate-180" : ""}`}>
                  <ChevronDown size={16} />
                </div>
              </button>

              {addOpen && (
                <div className="px-4 pb-4 flex flex-col gap-2.5 border-t border-slate-50">
                  <div className="pt-3 flex flex-col gap-2.5">
                    <input
                      type="text"
                      value={newWord}
                      onChange={(e) => { setNewWord(e.target.value); setError(""); }}
                      placeholder="Enter a new English word"
                      onKeyDown={(e) => e.key === "Enter" && handleAdd()}
                      style={{ fontSize: "16px" }}
                      className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-100 text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-300 focus:border-transparent transition-all"
                    />
                    <input
                      type="text"
                      value={newMeaning}
                      onChange={(e) => { setNewMeaning(e.target.value); setError(""); }}
                      placeholder="Enter the meaning"
                      onKeyDown={(e) => e.key === "Enter" && handleAdd()}
                      style={{ fontSize: "16px" }}
                      className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-100 text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-300 focus:border-transparent transition-all"
                    />
                    <input
                      type="text"
                      value={newExample}
                      onChange={(e) => setNewExample(e.target.value)}
                      placeholder="Write a sentence using this word"
                      onKeyDown={(e) => e.key === "Enter" && handleAdd()}
                      style={{ fontSize: "16px" }}
                      className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-100 text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-300 focus:border-transparent transition-all"
                    />
                    {error && <p className="text-red-500 text-xs font-medium px-1">{error}</p>}
                    <button
                      onClick={handleAdd}
                      className="w-full py-3.5 bg-blue-600 text-white rounded-xl font-bold text-sm hover:bg-blue-700 active:scale-[0.98] transition-all shadow-sm shadow-blue-200 flex items-center justify-center gap-2"
                    >
                      <Plus size={15} /> Add Word
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Search + Sort */}
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search a word..."
                  style={{ fontSize: "16px" }}
                  className="w-full pl-9 pr-8 py-3 rounded-xl bg-white border border-slate-100 shadow-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-300 focus:border-transparent transition-all"
                />
                {search && (
                  <button
                    onClick={() => setSearch("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
              <select
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value as SortOrder)}
                style={{ fontSize: "14px" }}
                className="px-3 py-3 rounded-xl bg-white border border-slate-100 shadow-sm text-slate-600 font-semibold focus:outline-none focus:ring-2 focus:ring-blue-300 transition-all cursor-pointer shrink-0"
              >
                <option value="az">A → Z</option>
                <option value="za">Z → A</option>
                <option value="newest">Newest</option>
                <option value="oldest">Oldest</option>
              </select>
            </div>

            {/* List label */}
            {words.length > 0 && (
              <div className="flex items-center justify-between px-1">
                <div className="flex items-center gap-1.5">
                  <BookOpen size={13} className="text-slate-400" />
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                    {search
                      ? `${sortedFiltered.length} result${sortedFiltered.length !== 1 ? "s" : ""} for "${search}"`
                      : "Your Vocabulary"}
                  </span>
                </div>
                {!search && (
                  <span className="text-[11px] text-slate-400 font-medium flex items-center gap-0.5">
                    <ChevronUp size={11} /><ChevronDown size={11} />
                    {sortOrder === "az" ? "A–Z" : sortOrder === "za" ? "Z–A" : sortOrder === "newest" ? "Newest" : "Oldest"}
                  </span>
                )}
              </div>
            )}

            {/* Cards / Empty */}
            {sortedFiltered.length === 0 ? (
              words.length === 0 ? (
                <EmptyState />
              ) : (
                <div className="flex flex-col items-center py-12 gap-3">
                  <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center">
                    <Search size={22} className="text-slate-300" />
                  </div>
                  <p className="text-slate-400 text-sm">No words match your search.</p>
                </div>
              )
            ) : (
              <div className="flex flex-col gap-2.5">
                {sortedFiltered.map((entry) => (
                  <WordCard
                    key={entry.id}
                    entry={entry}
                    expanded={expandedId === entry.id}
                    editing={editingId === entry.id}
                    onView={() => setExpandedId((prev) => (prev === entry.id ? null : entry.id))}
                    onEdit={() => { setEditingId(entry.id); setExpandedId(null); }}
                    onDelete={() => handleDelete(entry.id)}
                    onSaveEdit={(updated) => handleSaveEdit(entry.id, updated)}
                    onCancelEdit={() => setEditingId(null)}
                  />
                ))}
              </div>
            )}
          </>
        )}

        {tab === "conversation" && (
          <div className="flex flex-col" style={{ minHeight: "calc(100dvh - 140px)" }}>
            <ConversationTab words={words} />
          </div>
        )}
      </main>

      {/* ── Bottom tab bar — mobile only ── */}
      <nav
        className="sm:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-slate-100 z-30 flex"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        {TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`flex-1 flex flex-col items-center justify-center gap-0.5 py-3 transition-all ${
              tab === key ? "text-blue-600" : "text-slate-400"
            }`}
          >
            <div className={`p-1.5 rounded-xl transition-all ${tab === key ? "bg-blue-50" : ""}`}>
              <Icon size={20} />
            </div>
            <span className="text-[10px] font-semibold">{label}</span>
          </button>
        ))}

        {/* FAB-style add button — only on vocabulary tab */}
        {tab === "vocabulary" && (
          <button
            onClick={() => { setAddOpen(true); window.scrollTo({ top: 0, behavior: "smooth" }); }}
            className="absolute -top-6 left-1/2 -translate-x-1/2 w-12 h-12 rounded-full bg-blue-600 text-white shadow-lg shadow-blue-300 flex items-center justify-center active:scale-95 transition-all border-4 border-white"
          >
            <Plus size={20} />
          </button>
        )}
      </nav>
    </div>
  );
}
