"use client";
import { useEffect, useState } from "react";
import Shell from "@/components/Shell";
import Bars from "@/components/Bars";
import { fmtDateTime } from "@/lib/format";

function Content() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [note, setNote] = useState(null);

  async function load() {
    try {
      const r = await fetch("/api/reports");
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "Could not load reports");
      setData(j);
      setError("");
    } catch (e) {
      setError(e.message);
    }
  }
  useEffect(() => {
    load();
    const t = setInterval(load, 8000);
    return () => clearInterval(t);
  }, []);

  async function sendNow() {
    setSending(true);
    setNote(null);
    const r = await fetch("/api/cron/daily-report", { method: "POST" });
    const j = await r.json().catch(() => ({}));
    setNote(r.ok ? { ok: true, text: `Report emailed to ${j.to}.` } : { ok: false, text: j.error || "Could not send" });
    setSending(false);
    load();
  }

  if (error) return <div className="msg-bad">{error}</div>;
  if (!data) return <div className="muted">Loading...</div>;
  const s = data.stats;

  return (
    <>
      <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
        <div><h1>Reports</h1><div className="sub">Live from the database that is mirrored in the Google Sheet ledger.</div></div>
        <div className="noprint" style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
          <a className="btn light" href="/api/reports/export">Download CSV</a>
          <button className="light" onClick={() => window.print()}>Download PDF</button>
          <button onClick={sendNow} disabled={sending}>{sending ? "Sending..." : "Send daily report now"}</button>
        </div>
      </div>
      {note && <div className={note.ok ? "msg-ok" : "msg-bad"}>{note.text}</div>}

      <h2>Agency summary</h2>
      <div className="stats">
        <div className="card stat"><b>{s.today.created}</b><span>Tasks created today ({s.today.date})</span></div>
        <div className="card stat"><b>{s.today.completed}</b><span>Completed today</span></div>
        <div className="card stat"><b>{s.week.created}</b><span>Created, last 7 days</span></div>
        <div className="card stat"><b>{s.week.completed}</b><span>Completed, last 7 days</span></div>
        <div className="card stat"><b>{s.totals.inProgress + s.totals.queued}</b><span>Running now (queued + in progress)</span></div>
        <div className="card stat"><b>{s.totals.blocked}</b><span>Blocked</span></div>
      </div>

      <div className="grid" style={{ marginTop: 14 }}>
        <div className="card"><b>Tasks by status</b>
          <Bars data={[
            { label: "Queued", value: s.totals.queued },
            { label: "In Progress", value: s.totals.inProgress },
            { label: "Blocked", value: s.totals.blocked },
            { label: "Completed", value: s.totals.completed },
          ]} />
        </div>
        <div className="card"><b>Completed per employee (7 days)</b>
          <Bars data={s.perEmployee.map((e) => ({ label: e.name, value: e.completedWeek }))} />
        </div>
        <div className="card"><b>Created per day (7 days)</b>
          <Bars data={s.daily.map((d) => ({ label: d.date, value: d.created }))} />
        </div>
        <div className="card"><b>Completed per day (7 days)</b>
          <Bars data={s.daily.map((d) => ({ label: d.date, value: d.completed }))} />
        </div>
      </div>

      <h2>Per-employee report</h2>
      <div style={{ overflowX: "auto" }}>
        <table>
          <thead><tr><th>Employee</th><th>Completed</th><th>Pending</th><th>Blocked</th><th>Avg completion (min)</th><th>Done today</th><th>Done 7 days</th></tr></thead>
          <tbody>
            {s.perEmployee.map((e) => (
              <tr key={e.slug}><td>{e.name}</td><td>{e.completed}</td><td>{e.pending}</td><td>{e.blocked}</td><td>{e.avgMinutes ?? "n/a"}</td><td>{e.completedToday}</td><td>{e.completedWeek}</td></tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2>Support KPIs (Triage Agent)</h2>
      <div className="stats">
        <div className="card stat"><b>{s.triage.received}</b><span>Tickets received</span></div>
        <div className="card stat"><b>{s.triage.resolved}</b><span>Resolved</span></div>
        <div className="card stat"><b>{s.triage.escalated}</b><span>Escalated (urgent)</span></div>
      </div>

      <h2>Daily email log</h2>
      <table>
        <thead><tr><th>Sent</th><th>To</th><th>Subject</th><th>Status</th></tr></thead>
        <tbody>
          {data.emails.map((m) => (<tr key={m.id}><td>{fmtDateTime(m.sent_at)}</td><td>{m.to_address}</td><td>{m.subject}</td><td>{m.status}{m.detail ? `: ${m.detail}` : ""}</td></tr>))}
          {!data.emails.length && <tr><td colSpan="4" className="muted">No report emails yet.</td></tr>}
        </tbody>
      </table>
    </>
  );
}

export default function Page() {
  return <Shell><Content /></Shell>;
}
