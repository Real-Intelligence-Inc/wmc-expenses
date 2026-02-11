const ORG_ID = "00D5e000000HEcP";
const REPORTS_URL = "https://api.realintelligence.com/api/specific-wmc-expense-reports-email.py";
const LINE_ITEMS_URL = "https://api.realintelligence.com/api/specific-wmc-expenses-email.py";

export interface ExpenseLineItem {
  id: string;
  amount: string;
  date: string;
  description: string;
  receiptUrl?: string;
  reportId: string;
}

export interface ExpenseReport {
  id: string;
  name: string;
  status: "pending" | "submitted" | "approved" | "rejected" | "reimbursed";
  amount: string;
  description: string;
  date: string;
  reimbursementMethod?: string;
  lineItems: ExpenseLineItem[];
}

function mapStatus(raw: string): ExpenseReport["status"] {
  const s = raw.toLowerCase().trim();
  if (s === "approved") return "approved";
  if (s === "reimbersed" || s === "reimbursed") return "reimbursed";
  if (s === "rejected" || s === "denied") return "rejected";
  if (s === "submitted") return "submitted";
  return "pending";
}

function getText(parent: Element, tag: string): string {
  return parent.querySelector(tag)?.textContent?.trim() || "";
}

function parseReports(xml: string): Omit<ExpenseReport, "lineItems">[] {
  const doc = new DOMParser().parseFromString(xml, "text/xml");
  const elements = doc.querySelectorAll("expensereport");
  const reports: Omit<ExpenseReport, "lineItems">[] = [];

  elements.forEach((el) => {
    const id = getText(el, "id");
    if (!id) return;

    const createdDate = getText(el, "created_date");
    const date = createdDate ? createdDate.split("T")[0] : "";

    reports.push({
      id,
      name: getText(el, "name"),
      status: mapStatus(getText(el, "approval_status")),
      amount: parseFloat(getText(el, "total_expense") || "0").toFixed(2),
      description: getText(el, "description"),
      date,
      reimbursementMethod: getText(el, "reimbursement_method") || undefined,
    });
  });

  return reports;
}

function parseLineItems(xml: string): ExpenseLineItem[] {
  const doc = new DOMParser().parseFromString(xml, "text/xml");
  const elements = doc.querySelectorAll("expense");
  const items: ExpenseLineItem[] = [];

  elements.forEach((el) => {
    const id = getText(el, "id");
    if (!id) return;

    const reportId = getText(el, "expense_report_id");
    if (!reportId) return; // skip entries without a parent report link

    items.push({
      id,
      amount: parseFloat(getText(el, "amount") || "0").toFixed(2),
      date: getText(el, "date_incurred"),
      description: getText(el, "description"),
      receiptUrl: getText(el, "url_to_receipt") || undefined,
      reportId,
    });
  });

  return items;
}

function buildParams(email: string) {
  return new URLSearchParams({ orgId: ORG_ID, email: email.trim().toLowerCase(), sandbox: "False" });
}

export async function fetchAllExpenseData(email: string): Promise<ExpenseReport[]> {
  const params = buildParams(email);

  const [reportsRes, itemsRes] = await Promise.all([
    fetch(`${REPORTS_URL}?${params}`),
    fetch(`${LINE_ITEMS_URL}?${params}`),
  ]);

  if (!reportsRes.ok) throw new Error(`Reports API error: ${reportsRes.status}`);
  if (!itemsRes.ok) throw new Error(`Line items API error: ${itemsRes.status}`);

  const [reportsXml, itemsXml] = await Promise.all([reportsRes.text(), itemsRes.text()]);

  const reports = parseReports(reportsXml);
  const lineItems = parseLineItems(itemsXml);

  // Group line items by report ID (normalize to 15-char Salesforce IDs for matching)
  const normalize = (id: string) => id.substring(0, 15);
  const itemsByReport = new Map<string, ExpenseLineItem[]>();
  for (const item of lineItems) {
    const key = normalize(item.reportId);
    const list = itemsByReport.get(key) || [];
    list.push(item);
    itemsByReport.set(key, list);
  }

  // Merge and sort by date descending
  return reports
    .map((r) => ({ ...r, lineItems: itemsByReport.get(normalize(r.id)) || [] }))
    .sort((a, b) => b.name.localeCompare(a.name, undefined, { numeric: true }));
}
