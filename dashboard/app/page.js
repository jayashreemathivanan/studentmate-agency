"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Shell from "@/components/Shell";

function Content() {
  const [emps, setEmps] = useState(null);
  const [error, setError] = useState("");

  async function load() {
    try {
      const r = await fetch("/api/employees");
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "Could not load employees");
      setEmps(j.employees);
      setError("");
    } catch (e) {
      setError(e.message);
    }
  }
  useEffect(() => {
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, []);

  return (
    <>
      <h1>Employees</h1>
      <div className="sub">The 8 AI employees of StudentMate. Updates every 5 seconds.</div>
      {error && <div className="msg-bad">{error}</div>}
      {!emps && !error && <div className="muted">Loading...</div>}
      <div className="grid">
        {(emps || []).map((e) => (
          <div className="card" key={e.slug}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
              <b>{e.name}</b>
              <span className={`badge b-${e.status}`}>{e.status === "active" ? "Active" : "Idle"}</span>
            </div>
            <div className="muted" style={{ margin: "2px 0 8px" }}>{e.title}</div>
            <div style={{ fontSize: 13, marginBottom: 10 }}>{e.summary}</div>
            <div className="muted" style={{ fontSize: 12 }}>Current task</div>
            <div style={{ marginBottom: 10 }}>{e.currentTask ? `${e.currentTask.task_id}: ${e.currentTask.title}` : "None"}</div>
            <div className="stats">
              <div className="stat"><b>{e.completedToday}</b><span>Output today</span></div>
              <div className="stat"><b>{e.pending}</b><span>Pending</span></div>
              <div className="stat"><b>{e.blocked}</b><span>Blocked</span></div>
            </div>
            <div style={{ marginTop: 12 }}>
              <Link className="btn light" href={`/chat?to=${e.slug}`}>Chat</Link>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

export default function Page() {
  return <Shell><Content /></Shell>;
}
