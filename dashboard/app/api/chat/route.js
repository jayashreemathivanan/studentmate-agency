import { after } from "next/server";
import { getBoss } from "@/lib/auth";
import { unauthorized } from "@/lib/http";
import { db } from "@/lib/supabase";
import { askGemini } from "@/lib/gemini";
import { allTasks, createTask, runTask } from "@/lib/tasks";
import { buildSnapshot } from "@/lib/snapshot";
import { EMPLOYEES, getEmployee } from "@/lib/team";
import { ROLES } from "@/lib/roles";
import { fmtDateTime, TZ } from "@/lib/format";

export const maxDuration = 60;

export async function GET(req) {
  if (!(await getBoss())) return unauthorized();
  const thread = new URL(req.url).searchParams.get("thread") || "project-manager";
  const { data, error } = await db().from("messages").select("*").eq("thread", thread).order("created_at", { ascending: true }).limit(200);
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ messages: data || [] });
}

function parseJson(text) {
  const t = text.trim().replace(/^```json\s*/i, "").replace(/^```\s*/, "").replace(/```$/, "").trim();
  try {
    return JSON.parse(t);
  } catch {
    return null;
  }
}

export async function POST(req) {
  if (!(await getBoss())) return unauthorized();
  const body = await req.json().catch(() => ({}));
  const thread = body.thread || "project-manager";
  const emp = getEmployee(thread);
  const message = String(body.message || "").trim().slice(0, 2000);
  if (!emp || !message) return Response.json({ error: "Missing message or unknown employee" }, { status: 400 });
  const isPM = thread === "project-manager";

  try {
    const { data: prev } = await db().from("messages").select("role,content").eq("thread", thread).order("created_at", { ascending: false }).limit(8);
    const history = (prev || []).reverse();
    while (history.length && history[0].role !== "user") history.shift();
    await db().from("messages").insert({ thread, role: "user", content: message });

    const tasks = await allTasks();
    const data = JSON.stringify(buildSnapshot(tasks, thread));
    const roster = EMPLOYEES.map((e) => `${e.slug} = ${e.label}`).join("; ");

    let system =
      `You are ${emp.name}, ${emp.title} at StudentMate, an AI agency that supports international students. You are chatting with the Boss.\n` +
      `Your role definition:\n${ROLES[thread] || ""}\n\n` +
      `Current local time: ${fmtDateTime(new Date())} (${TZ}).\n` +
      `STRICT RULES: Answer ONLY from the DATA block below. It is live from the agency database, which is mirrored in the Google Sheet ledger. ` +
      `Never invent numbers, names, tasks or dates. If the data cannot answer the question, say so and say what is not tracked. ` +
      `This agency tracks tasks, statuses, deliverables and KPIs, not social media posts or sales leads. ` +
      `Keep answers short and easy to scan. Quote task IDs.\n\nDATA:\n${data}\n`;

    let reply;
    let action = null;
    if (isPM) {
      system +=
        `\nEmployees (slug = name): ${roster}\n` +
        `You can create tasks. If, and only if, the Boss asks you to assign or create a task, set "action". Otherwise action is null.\n` +
        `Answer ONLY as JSON: {"reply": "text for the Boss", "action": null} or ` +
        `{"reply": "...", "action": {"type": "create_task", "agent": "<slug>", "title": "<short title>", "description": "<details>", "priority": "Low|Medium|High|Urgent", "deadline": "YYYY-MM-DD or null"}}`;
      const { text } = await askGemini({ system, prompt: message, history, json: true });
      const parsed = parseJson(text);
      reply = parsed?.reply ? String(parsed.reply) : text;
      action = parsed?.action || null;
    } else {
      system += `\nAnswer in plain text, as ${emp.name}, about your own work only.`;
      ({ text: reply } = await askGemini({ system, prompt: message, history }));
    }

    let createdId = null;
    if (isPM && action && action.type === "create_task") {
      try {
        const result = await createTask({
          title: action.title,
          description: action.description,
          agent: action.agent,
          priority: action.priority,
          deadline: action.deadline,
          assigned_by: "Boss (chat)",
        });
        createdId = result.task.task_id;
        after(async () => {
          try {
            await runTask(createdId);
          } catch (e) {
            console.error("Task run failed:", e.message);
          }
        });
        reply += `\n\nTask ${createdId} was created for ${getEmployee(result.task.agent).label} and logged in the ledger` +
          (result.sheetOk ? "." : ` (Google Sheet sync failed: ${result.sheetError}).`);
      } catch (e) {
        reply += `\n\nI could not create the task: ${e.message}`;
      }
    }

    await db().from("messages").insert({ thread, role: "assistant", content: reply });
    return Response.json({ reply, createdTask: createdId });
  } catch (e) {
    return Response.json({ error: e.message }, { status: 502 });
  }
}
