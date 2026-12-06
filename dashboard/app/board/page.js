"use client";
import { useEffect, useState } from "react";
import Shell from "@/components/Shell";
import { EMPLOYEES, getEmployee } from "@/lib/team";
import { dayKey, fmtDateTime, fmtDate } from "@/lib/format";

function Content() {
  const [tasks, setTasks] = useState([]);
  const [error, setError] = useState("");
  const [f, setF] = useState({ agent: "", status: "", priority: "", date: "" });
  const [openId, setOpenId] = useState("");
  const [retrying, setRetrying] = useState(false);

  async function load() {
    try {
      const r = await fetch("/api/tasks");
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "Could not load tasks");
      setTasks(j.tasks);
      setError("");
    } catch (e) {
      setError(e.message);
    }
  }
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("task");
    if (id) setOpenId(id);
    load();
    const t = setInterval(load, 4000);
    return () => clearInterval(t);
  }, []);

  const rows = tasks.filter(
    (t) =>
      (!f.agent || t.agent === f.agent) &&
      (!f.status || t.status === f.status) &&
      (!f.priority || t.priority === f.priority) &&
      (!f.date || dayKey(t.created_at) === f.date)
  );
  const open = tasks.find((t) => t.task_id === openId);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function retry() {
    setRetrying(true);
    await fetch("/api/tasks/run", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ task_id: open.task_id }) });
    setRetrying(false);
    load();
  }

  return (
    <>
      <h1>Task board</h1>
      <div className="sub">Every task of every employee, live. Click a task to see its output and timestamps.</div>
      <div className="filters">
        <div><label>Employee</label><select value={f.agent} onChange={set("agent")}><option value="">All</option>{EMPLOYEES.map((e) => <option key={e.slug} value={e.slug}>{e.label}</option>)}</select></div>
        <div><label>Status</label><select value={f.status} onChange={set("status")}><option value="">All</option>{["Queued", "In Progress", "Blocked", "Completed"].map((s) => <option key={s}>{s}</option>)}</select></div>
        <div><label>Priority</label><select value={f.priority} onChange={set("priority")}><option value="">All</option>{["Low", "Medium", "High", "Urgent"].map((s) => <option key={s}>{s}</option>)}</select></div>
        <div><label>Created on</label><input type="date" value={f.date} onChange={set("date")} /></div>
      </div>
      {error && <div className="msg-bad">{error}</div>}
      <div style={{ overflowX: "auto" }}>
        <table>
          <thead><tr><th>ID</th><th>Title</th><th>Employee</th><th>Priority</th><th>Status</th><th>Created</th><th>Deadline</th></tr></thead>
          <tbody>
            {rows.map((t) => (
              <tr className="click" key={t.task_id} onClick={() => setOpenId(t.task_id)}>
                <td>{t.task_id}</td>
                <td>{t.title}</td>
                <td>{getEmployee(t.agent)?.label || t.agent}</td>
                <td className={`p-${t.priority}`}>{t.priority}</td>
                <td><span className={`badge b-${t.status.replace(" ", "-")}`}>{t.status}</span></td>
                <td>{fmtDateTime(t.created_at)}</td>
                <td>{fmtDate(t.deadline)}</td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan="7" className="muted">No tasks match.</td></tr>}
          </tbody>
        </table>
      </div>

      {open && (
        <div className="modal-bg" onClick={() => setOpenId("")}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <h1>{open.task_id}: {open.title}</h1>
              <button className="light" onClick={() => setOpenId("")}>Close</button>
            </div>
            <span className={`badge b-${open.status.replace(" ", "-")}`}>{open.status}</span>
            <div className="kv">
              <div>Employee</div><div>{getEmployee(open.agent)?.label}</div>
              <div>Assigned by</div><div>{open.assigned_by}</div>
              <div>Priority</div><div>{open.priority}</div>
              <div>Deadline</div><div>{fmtDate(open.deadline) || "None"}</div>
              <div>Created</div><div>{fmtDateTime(open.created_at)}</div>
              <div>Started</div><div>{fmtDateTime(open.started_at) || "Not started"}</div>
              <div>Completed</div><div>{fmtDateTime(open.completed_at) || "Not completed"}</div>
              <div>Description</div><div>{open.description || "None"}</div>
            </div>
            {open.blocked_reason && <div className="msg-bad"><b>Blocked:</b> {open.blocked_reason}</div>}
            {open.status === "Blocked" && <div style={{ marginTop: 10 }}><button onClick={retry} disabled={retrying}>{retrying ? "Retrying..." : "Retry task"}</button></div>}
            {open.output && (<><h2>Output</h2><div className="output">{open.output}</div></>)}
          </div>
        </div>
      )}
    </>
  );
}

export default function Page() {
  return <Shell><Content /></Shell>;
}
