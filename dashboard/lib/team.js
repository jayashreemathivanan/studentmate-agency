// The 8 StudentMate employees. Safe to import in the browser (no secrets, no role text).
export const EMPLOYEES = [
  { slug: "project-manager", name: "Max", title: "Project Manager (Chief of Staff)", label: "Max (Project Manager)", summary: "Routes tasks, keeps the ledger, reports to the Boss." },
  { slug: "admissions-advisor", name: "Admissions Advisor", title: "Admissions Advisor", label: "Admissions Advisor", summary: "Program matching, requirement checklists, application deadlines." },
  { slug: "housing-scout", name: "Housing Scout", title: "Housing Scout", label: "Housing Scout", summary: "Housing comparison, lease explanations, scam warnings." },
  { slug: "visa-guide", name: "Visa Guide", title: "Visa Guide", label: "Visa Guide", summary: "Visa and residence permit steps, checklists, deadline alerts." },
  { slug: "academic-coach", name: "Academic Coach", title: "Academic Coach", label: "Academic Coach", summary: "Study plans, course deadlines, study resources." },
  { slug: "career-coach", name: "Career Coach", title: "Career Coach", label: "Career Coach", summary: "CV review, job and internship leads, interview prep." },
  { slug: "triage-agent", name: "Triage Agent", title: "Triage Agent", label: "Triage Agent", summary: "First response, categorizes requests, escalates urgent issues." },
  { slug: "analytics-analyst", name: "Analytics Analyst", title: "Analytics Analyst", label: "Analytics Analyst", summary: "KPIs, bottleneck flags, quality checks." },
];

export function getEmployee(slug) {
  return EMPLOYEES.find((e) => e.slug === slug) || null;
}
