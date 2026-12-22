"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { decideTasks, type Roadmap, type Turn, loadChat, saveTurn, sendChat } from "@/lib/api";
import { useEffect, useRef, useState } from "react";
import { AssistantReply } from "./AssistantReply";
import { motion, AnimatePresence } from "framer-motion";
import { Send, Bot, User, Sparkles } from "lucide-react";

interface Message extends Pick<Turn, "action" | "status"> {
  id: string;
  type: 'user' | 'agent';
  content: string;
  turnId?: string;
}

export function ChatInterface({ saved, onUpdate }: { saved: string[]; onUpdate: (plan: Roadmap) => void }) {
  const router = useRouter();
  const [saving, setSaving] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  async function decide(id: string, decision: "confirm" | "cancel") {
    setSaving(id);
    setError("");
    try {
      const { plan, status } = await decideTasks(id, decision);
      if (plan) onUpdate(plan);
      setMessages(prev => prev.map(m => m.turnId === id ? { ...m, status } : m));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update tasks.");
    } finally {
      setSaving("");
    }
  }
  async function createGoal(id: string) {
    setSaving(id);
    setError("");
    try {
      const plan = await saveTurn(id);
      router.push("/roadmaps/" + plan._id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save.");
      setSaving("");
    }
  }
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      type: "agent",
      content: "Ask me to add, edit, reschedule or delete tasks. You can review changes before I save them.",
    }
  ]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const stream = useRef<AbortController | null>(null);
  useEffect(() => () => stream.current?.abort(), []);
  const thread = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const panel = thread.current;
    const latest = panel?.lastElementChild;
    if (panel && latest instanceof HTMLElement) panel.scrollTop = latest.offsetTop - 16;
  }, [messages.length, isTyping]);

  const [history, setHistory] = useState<Parameters<typeof sendChat>[0]>([]);
  useEffect(() => {
    let active = true;
    loadChat().then(turns => {
      if (!active || !turns.length) return;
      setMessages(turns.flatMap<Message>(turn => [
        { id: turn._id + "-q", type: "user", content: turn.question },
        { id: turn._id, type: "agent", content: turn.reply, turnId: turn._id, action: turn.action, status: turn.status },
      ]));
      setHistory(turns.slice(-5).flatMap<Parameters<typeof sendChat>[0][number]>(turn => [
        { role: "user", text: turn.question },
        { role: "model", text: turn.reply.slice(0, 4000) },
      ]));
    }).catch(() => { if (active) setError("Could not load chat history."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const handleSend = async () => {
    if (loading || isTyping || !input.trim()) return;
    
    const newMsg: Message = { id: Date.now().toString(), type: 'user', content: input };
    setMessages(prev => [...prev, newMsg]);
    setInput("");
    setIsTyping(true);

    const conversation = [...history, { role: 'user' as const, text: input.trim() }];
    const responseId = newMsg.id + '-reply';
    const controller = new AbortController();
    stream.current = controller;
    const display = (content: string, turnId?: string, proposal?: Pick<Turn, "action" | "status">) => {
      setMessages(prev => {
        const response: Message = { id: responseId, type: 'agent', content, turnId, ...proposal };
        return prev.at(-1)?.id === responseId ? [...prev.slice(0, -1), response] : [...prev, response];
      });
    };

    try {
      const { reply, _id, action, status, additional } = await sendChat(conversation, display, controller.signal);
      display(reply, _id, { action, status });
      if (additional?.length) {
        setMessages(prev => [...prev, ...additional.map<Message>(turn => ({
          id: turn._id, type: "agent", content: turn.reply, turnId: turn._id, action: turn.action, status: turn.status,
        }))]);
      }
      setHistory([...conversation, { role: 'model' as const, text: reply.slice(0, 4000) }].slice(-10));
    } catch (err) {
      if (!controller.signal.aborted) display(err instanceof Error ? err.message : 'Chat unavailable.');
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="flex flex-col h-[500px] bg-white rounded-2xl shadow-xl shadow-teal-500/10 border border-slate-100 overflow-hidden relative z-10">
      <div className="bg-gradient-to-r from-primary to-secondary p-4 flex items-center justify-between">
        <div className="flex items-center gap-2 text-white">
          <Bot size={24} />
          <h3 className="font-semibold">AI Assistant</h3>
        </div>
        <div className="flex items-center gap-2">
          <span className="flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-2 w-2 rounded-full bg-white opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-white"></span>
          </span>
          <span className="text-white text-xs font-medium">Gemini</span>
        </div>
      </div>

      <div ref={thread} role="log" aria-label="Conversation" className="relative flex-1 p-4 overflow-y-auto space-y-4 bg-slate-50/50">
        <AnimatePresence>
          {messages.map(msg => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex ${msg.type === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div className={`flex gap-3 min-w-0 ${msg.type === 'user' ? 'max-w-[85%] flex-row-reverse' : 'max-w-full'}`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${msg.type === 'user' ? 'bg-slate-200' : 'bg-primary text-white'}`}>
                  {msg.type === 'user' ? <User size={16} /> : <Bot size={16} />}
                </div>
                <div className={`min-w-0 p-3 rounded-2xl ${msg.type === 'user' ? 'bg-white text-slate-800 border border-slate-100' : 'bg-white border border-teal-100 text-slate-700'}`}>
                  {msg.type === "agent" ? (
                    <>
                      <AssistantReply content={msg.content} />
                      {msg.action && msg.turnId && (
                        <div className="text-sm mt-3 space-y-3 [overflow-wrap:anywhere]">
                          <p className="font-semibold">{msg.action.heading}</p>
                          <ul className="max-h-44 overflow-auto list-disc pl-5 space-y-1">
                            {msg.action.lines.map((line, index) => <li key={index}>{line}</li>)}
                          </ul>
                          {msg.status === "pending" ? (
                            <div className="flex flex-wrap gap-2">
                              <button disabled={!!saving} onClick={() => decide(msg.turnId!, "confirm")}
                                className={"px-3 py-2 text-white rounded-lg disabled:opacity-50 " +
                                  (msg.action.label === "Delete" ? "bg-red-700" : "bg-teal-800")}>
                                Confirm {msg.action.label.toLowerCase()}
                              </button>
                              <button disabled={!!saving} className="px-3 py-2 rounded-lg bg-slate-100"
                                onClick={() => decide(msg.turnId!, "cancel")}>Cancel</button>
                            </div>
                          ) : <p role="status" className="font-medium capitalize">{msg.status === "applied" ? (msg.action.label === "Delete" ? "Tasks deleted" : "Changes saved") : msg.status}</p>}
                        </div>
                      )}
                      {!msg.action && !msg.content.startsWith("No tasks found in matching") && msg.turnId && (saved.includes(msg.turnId) ?
                        <Link className="inline-block mt-3 text-teal-700 underline" href={"/roadmaps/" + msg.turnId}>View saved goal</Link> :
                        <button disabled={!!saving} onClick={() => createGoal(msg.turnId!)}
                          className="mt-4 rounded-lg bg-teal-800 py-2 px-3 text-white text-sm disabled:opacity-60">
                          {saving === msg.turnId ? "Scheduling tasks..." : "Save as goal & schedule tasks"}
                        </button>)}
                    </>
                  ) : (
                    <p className="whitespace-pre-wrap text-sm leading-relaxed [overflow-wrap:anywhere]">{msg.content}</p>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
          {isTyping && messages.at(-1)?.type === "user" && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex justify-start">
              <div className="bg-white border border-teal-100 p-3 rounded-2xl flex items-center gap-2 ml-11">
                <Sparkles size={14} className="text-secondary animate-pulse" />
                <div className="flex gap-1">
                  <div className="w-1.5 h-1.5 bg-teal-300 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                  <div className="w-1.5 h-1.5 bg-teal-300 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                  <div className="w-1.5 h-1.5 bg-teal-300 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="p-4 bg-white border-t border-slate-100">
        {error && <p role="alert" className="text-red-700 text-sm">{error}</p>}
        <div className="relative flex items-center">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            maxLength={4000}
            placeholder="Ask about a goal or manage tasks..."
            className="w-full pl-4 pr-12 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-sm"
          />
          <button
            onClick={handleSend}
            disabled={loading || !input.trim() || isTyping}
            className="absolute right-2 p-2 bg-primary text-white rounded-lg hover:bg-secondary disabled:opacity-50 disabled:hover:bg-primary transition-colors"
          >
            <Send size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
