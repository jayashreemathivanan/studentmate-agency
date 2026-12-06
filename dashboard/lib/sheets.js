import { google } from "googleapis";
import fs from "fs";
import path from "path";
import { getEmployee } from "./team";
import { fmtDateTime, fmtDate } from "./format";

const tab = () => process.env.SHEET_TAB || "Sheet1";

function credentials() {
  if (process.env.GOOGLE_SERVICE_ACCOUNT_JSON) {
    return JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_JSON);
  }
  // Local development: the key file sits in the project root, next to the dashboard folder.
  return JSON.parse(fs.readFileSync(path.join(process.cwd(), "..", "service-account.json"), "utf8"));
}

function client() {
  const auth = new google.auth.GoogleAuth({
    credentials: credentials(),
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  });
  return google.sheets({ version: "v4", auth });
}

function appUrl() {
  if (process.env.APP_URL) return process.env.APP_URL;
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return "https://" + process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return "http://localhost:3000";
}

function resultLink(task) {
  return task.status === "Completed" ? `${appUrl()}/board?task=${task.task_id}` : "";
}

function describe(task) {
  let text = task.title;
  if (task.description) text += " - " + task.description.slice(0, 300);
  if (task.deadline) text += ` (due ${fmtDate(task.deadline)})`;
  return text;
}

// Ledger columns: Task ID | Timestamp | Assigned By | Agent Name | Task Description | Priority | Status | Output / Result Link | Completion Time
export async function appendTaskRow(task) {
  const sheets = client();
  await sheets.spreadsheets.values.append({
    spreadsheetId: process.env.SHEET_ID,
    range: `${tab()}!A:I`,
    valueInputOption: "RAW",
    insertDataOption: "INSERT_ROWS",
    requestBody: {
      values: [[
        task.task_id,
        fmtDateTime(task.created_at),
        task.assigned_by,
        getEmployee(task.agent)?.label || task.agent,
        describe(task),
        task.priority,
        task.status,
        resultLink(task),
        fmtDateTime(task.completed_at),
      ]],
    },
  });
}

export async function updateTaskRow(task) {
  const sheets = client();
  const found = await sheets.spreadsheets.values.get({
    spreadsheetId: process.env.SHEET_ID,
    range: `${tab()}!A:A`,
  });
  const rows = found.data.values || [];
  const index = rows.findIndex((r) => r[0] === task.task_id);
  if (index === -1) return appendTaskRow(task);
  const n = index + 1;
  await sheets.spreadsheets.values.update({
    spreadsheetId: process.env.SHEET_ID,
    range: `${tab()}!G${n}:I${n}`,
    valueInputOption: "RAW",
    requestBody: { values: [[task.status, resultLink(task), fmtDateTime(task.completed_at)]] },
  });
}
