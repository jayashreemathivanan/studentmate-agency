import { db } from "./supabase";
import { appendTaskRow, updateTaskRow } from "./sheets";
import { getEmployee } from "./team";
import { ROLES } from "./roles";
import { askGemini } from "./gemini";

export const STATUSES = ["Queued", "In Progress", "Blocked", "Completed"];
export const PRIORITIES = ["Low", "Medium", "High", "Urgent"];

export async function allTasks() {
  const { data, error } = await db().from("tasks").select("*").order("created_at", { ascending: false }).limit(2000);
  if (error) throw new Error("Database: " + error.message);
  return data || [];
}

function normalizeDeadline(value) {
  if (!value) return null;
  const s = String(value).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return `${s}T12:00:00Z`;
  const d = new Date(s);
  return isNaN(d) ? null : d.toISOString();
}

async function syncSheet(task) {
  try {
    await updateTaskRow(task);
  } catch (e) {
    console.error("Sheet sync failed:", e.message);
  }
}

export async function createTask({ title, description, agent, priority, deadline, assigned_by = "Boss" }) {
  if (!title || !String(title).trim()) throw new Error("Title is required");
  if (!getEmployee(agent)) throw new Error("Unknown employee: " + agent);
  const { data, error } = await db()
    .from("tasks")
    .insert({
      title: String(title).trim().slice(0, 200),
      description: String(description || "").trim().slice(0, 2000),
      agent,
      priority: PRIORITIES.includes(priority) ? priority : "Medium",
      deadline: normalizeDeadline(deadline),
      assigned_by,
    })
    .select()
    .single();
  if (error) throw new Error("Database: " + error.message);

  let sheetOk = true;
  let sheetError = null;
  try {
    await appendTaskRow(data);
  } catch (e) {
    sheetOk = false;
    sheetError = e.message;
    console.error("Sheet append failed:", e.message);
  }
  return { task: data, sheetOk, sheetError };
}

// The employee picks up the task, works on it with Gemini, and updates the status by itself.
export async function runTask(taskId, { retry = false } = {}) {
  const allowed = retry ? ["Queued", "Blocked"] : ["Queued"];
  const { data: claimed } = await db()
    .from("tasks")
    .update({ status: "In Progress", started_at: new Date().toISOString(), blocked_reason: null })
    .eq("task_id", taskId)
    .in("status", allowed)
    .select()
    .single();
  if (!claimed) return { skipped: true };
  await syncSheet(claimed);

  try {
    const emp = getEmployee(claimed.agent);
    const system =
      `You are ${emp.name}, ${emp.title} at StudentMate, an AI agency that supports international students.\n` +
      `Follow your role definition:\n\n${ROLES[claimed.agent] || ""}\n\n` +
      `Write the finished deliverable for the task below. Be practical and concise (under 350 words). ` +
      `Use plain text with short headings and bullet points. Name the official source for every rule, date or fee. ` +
      `You cannot browse the internet in this run, so never invent facts: if something is time-sensitive or unknown, ` +
      `say so and tell the Boss which official page to check.`;
    const prompt =
      `Task: ${claimed.title}\nDetails: ${claimed.description || "(none)"}\n` +
      `Priority: ${claimed.priority}\nDeadline: ${claimed.deadline || "none"}\nAssigned by: ${claimed.assigned_by}`;
    const { text } = await askGemini({ system, prompt });

    const { data: done } = await db()
      .from("tasks")
      .update({ status: "Completed", output: text, completed_at: new Date().toISOString(), blocked_reason: null })
      .eq("task_id", taskId)
      .select()
      .single();
    await syncSheet(done);
    return { task: done };
  } catch (e) {
    const { data: failed } = await db()
      .from("tasks")
      .update({ status: "Blocked", blocked_reason: String(e.message).slice(0, 500) })
      .eq("task_id", taskId)
      .select()
      .single();
    await syncSheet(failed);
    return { task: failed, error: e.message };
  }
}
