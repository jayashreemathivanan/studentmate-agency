"use client";
import { useState } from "react";
import Link from "next/link";
import Shell from "@/components/Shell";
import { EMPLOYEES } from "@/lib/team";

function Content() {
  const [form, setForm] = useState({ agent: "project-manager", title: "", description: "", priority: "Medium", deadline: "" });
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setResult(null);
    const res = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const j = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(j.error || "Could not create the task");
    setResult(j);
    setForm({ ...form, title: "", description: "", deadline: "" });
  }

  return (
    <>
      <h1>Assign a task</h1>
      <div className="sub">Give a task to the Project Manager or to any specialist. It is saved, logged in the Google Sheet ledger, and the employee starts working on it.</div>
      <div className="card" style={{ maxWidth: 640 }}>
        <form onSubmit={submit}>
          <label>Assign to</label>
          <select value={form.agent} onChange={set("agent")}>
            {EMPLOYEES.map((e) => <option key={e.slug} value={e.slug}>{e.label}</option>)}
          </select>
          <label>Title</label>
          <input value={form.title} onChange={set("title")} placeholder="Example: Shortlist 3 universities for a Computer Science master" required />
          <label>Description</label>
          <textarea value={form.description} onChange={set("description")} placeholder="Details the employee needs (budget, country, deadlines...)" />
          <div className="row">
            <div>
              <label>Priority</label>
              <select value={form.priority} onChange={set("priority")}>
                {["Low", "Medium", "High", "Urgent"].map((p) => <option key={p}>{p}</option>)}
              </select>
            </div>
            <div>
              <label>Deadline</label>
              <input type="date" value={form.deadline} onChange={set("deadline")} />
            </div>
          </div>
          <div style={{ marginTop: 16 }}>
            <button disabled={busy}>{busy ? "Saving..." : "Assign task"}</button>
          </div>
        </form>
        {error && <div className="msg-bad">{error}</div>}
        {result && (
          <div className={result.sheetOk ? "msg-ok" : "msg-warn"}>
            Task <b>{result.task.task_id}</b> saved in the database.{" "}
            {result.sheetOk ? "It is logged in the Google Sheet ledger." : `Google Sheet logging failed: ${result.sheetError}`}{" "}
            The employee is picking it up now. <Link href={`/board?task=${result.task.task_id}`}>Watch it on the task board</Link>.
          </div>
        )}
      </div>
    </>
  );
}

export default function Page() {
  return <Shell><Content /></Shell>;
}
