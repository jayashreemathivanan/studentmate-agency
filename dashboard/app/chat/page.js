"use client";
import { useEffect, useRef, useState } from "react";
import Shell from "@/components/Shell";
import { EMPLOYEES, getEmployee } from "@/lib/team";

const QUESTIONS = [
  "How many tasks are currently running?",
  "Which tasks are blocked, and why?",
  "Which employee completed the most tasks this week?",
  "What is the status of the Career Coach? How many tasks did it complete today? Give me the details.",
  "How many tasks were completed today, and by which employees?",
  "Assign a new task to the Career Coach: improve my CV for a marketing internship, due tomorrow.",
];

function Content() {
  const [thread, setThread] = useState("project-manager");
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const end = useRef(null);

  useEffect(() => {
    const to = new URLSearchParams(window.location.search).get("to");
    if (to && getEmployee(to)) setThread(to);
  }, []);

  useEffect(() => {
    setMessages([]);
    setError("");
    fetch(`/api/chat?thread=${thread}`)
      .then((r) => r.json())
      .then((j) => setMessages(j.messages || []))
      .catch(() => {});
  }, [thread]);

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, busy]);

  async function send(msg) {
    const m = (msg ?? text).trim();
    if (!m || busy) return;
    setText("");
    setError("");
    setBusy(true);
    setMessages((cur) => [...cur, { id: "tmp" + Date.now(), role: "user", content: m }]);
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ thread, message: m }),
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(j.error || "The chat failed");
    } else {
      setMessages((cur) => [...cur, { id: "a" + Date.now(), role: "assistant", content: j.reply }]);
    }
    setBusy(false);
  }

  const emp = getEmployee(thread);
  return (
    <>
      <h1>Chat</h1>
      <div className="sub">Talk to the Project Manager or open a chat with any employee. Answers come from the live task data. History is saved.</div>
      <div className="chat">
        <div className="threads">
          {EMPLOYEES.map((e) => (
            <button key={e.slug} className={thread === e.slug ? "on" : ""} onClick={() => setThread(e.slug)}>{e.label}</button>
          ))}
        </div>
        <div className="card chatbox" style={{ padding: 0 }}>
          <div className="msgs">
            {!messages.length && <div className="muted">Start the conversation with {emp?.label}.</div>}
            {messages.map((m) => <div key={m.id} className={`bubble ${m.role}`}>{m.content}</div>)}
            {busy && <div className="bubble assistant muted">Checking the data...</div>}
            <div ref={end} />
          </div>
          {error && <div className="msg-bad" style={{ margin: 12 }}>{error}</div>}
          {thread === "project-manager" && (
            <div className="chips">
              {QUESTIONS.map((q) => <button key={q} onClick={() => send(q)} disabled={busy}>{q}</button>)}
            </div>
          )}
          <div className="sendrow">
            <input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()} placeholder={`Message ${emp?.label}...`} />
            <button onClick={() => send()} disabled={busy}>Send</button>
          </div>
        </div>
      </div>
    </>
  );
}

export default function Page() {
  return <Shell><Content /></Shell>;
}
