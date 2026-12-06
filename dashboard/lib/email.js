import nodemailer from "nodemailer";
import { db } from "./supabase";
import { allTasks } from "./tasks";
import { computeStats } from "./stats";
import { getEmployee } from "./team";
import { dayKey, fmtDateTime } from "./format";

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function list(title, items, color) {
  const rows = items.length
    ? items.map((t) => `<li><b>${esc(t.task_id)}</b> ${esc(getEmployee(t.agent)?.label)}: ${esc(t.title)}${t.blocked_reason ? ` <i>(blocked: ${esc(t.blocked_reason)})</i>` : ""}</li>`).join("")
    : "<li><i>None</i></li>";
  return `<h3 style="color:${color};margin:18px 0 6px">${title} (${items.length})</h3><ul style="margin:0;padding-left:18px">${rows}</ul>`;
}

export function buildReportHtml(tasks, stats) {
  const today = stats.today.date;
  const doneToday = tasks.filter((t) => t.completed_at && dayKey(t.completed_at) === today);
  const cell = "padding:4px 8px;border:1px solid #ddd";
  const kpis = stats.perEmployee
    .map(
      (e) =>
        `<tr><td style="${cell}">${esc(e.name)}</td>` +
        `<td style="${cell};text-align:center">${e.completedToday}</td>` +
        `<td style="${cell};text-align:center">${e.completed}</td>` +
        `<td style="${cell};text-align:center">${e.pending}</td>` +
        `<td style="${cell};text-align:center">${e.blocked}</td>` +
        `<td style="${cell};text-align:center">${e.avgMinutes ?? "n/a"}</td></tr>`
    )
    .join("");
  return `<div style="font-family:Arial,sans-serif;max-width:680px;margin:auto;color:#222">
  <h2 style="margin-bottom:2px">StudentMate daily status report</h2>
  <div style="color:#666">${esc(today)} | generated ${esc(fmtDateTime(new Date()))}</div>
  <p><b>${stats.totals.completed}</b> completed in total | <b>${stats.totals.inProgress}</b> in progress | <b>${stats.totals.queued}</b> queued | <b>${stats.totals.blocked}</b> blocked</p>
  ${list("Completed today", doneToday, "#157347")}
  ${list("In progress", tasks.filter((t) => t.status === "In Progress"), "#0b5ed7")}
  ${list("Blocked", tasks.filter((t) => t.status === "Blocked"), "#b02a37")}
  ${list("Queued", tasks.filter((t) => t.status === "Queued"), "#6c757d")}
  <h3 style="margin:18px 0 6px">Key KPIs per employee</h3>
  <table style="border-collapse:collapse;font-size:13px"><tr style="background:#f1f3f5">
  <th style="${cell}">Employee</th><th style="${cell}">Done today</th><th style="${cell}">Done total</th>
  <th style="${cell}">Pending</th><th style="${cell}">Blocked</th><th style="${cell}">Avg minutes</th></tr>${kpis}</table>
  <p style="color:#666;font-size:12px;margin-top:18px">Triage tickets: ${stats.triage.received} received, ${stats.triage.resolved} resolved, ${stats.triage.escalated} escalated (urgent). Sent automatically by Max, Project Manager.</p></div>`;
}

export async function sendDailyReport() {
  const tasks = await allTasks();
  const stats = computeStats(tasks);
  const to = process.env.REPORT_TO || process.env.GMAIL_USER;
  const subject = `StudentMate daily status report ${stats.today.date}`;
  try {
    if (!process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD) throw new Error("GMAIL_USER or GMAIL_APP_PASSWORD is missing");
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD },
    });
    await transporter.sendMail({
      from: `StudentMate Agency <${process.env.GMAIL_USER}>`,
      to,
      subject,
      html: buildReportHtml(tasks, stats),
    });
    await db().from("email_log").insert({ to_address: to, subject, status: "sent" });
    return { ok: true, to, subject };
  } catch (e) {
    await db().from("email_log").insert({ to_address: to, subject, status: "failed", detail: String(e.message).slice(0, 300) });
    throw e;
  }
}
