import { useState, useCallback, useEffect } from "react";
import type { ExpenseReport } from "@/services/expenseService";
import { fetchAllExpenseData } from "@/services/expenseService";
import type { ExpenseFormData } from "@/components/ExpenseForm";
import { supabase } from "@/integrations/supabase/client";

interface AddLineItemParams {
  formData: ExpenseFormData;
  reportId: string;
  receiptFileData?: string;
  receiptFileName?: string;
  receiptMimeType?: string;
  userName?: string;
}

export function useExpenses(email?: string) {
  const [expenses, setExpenses] = useState<ExpenseReport[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!email) return;
    setIsLoading(true);
    setError(null);
    fetchAllExpenseData(email)
      .then(setExpenses)
      .catch((err) => {
        console.error("Failed to fetch expenses:", err);
        setError(err.message || "Failed to load expenses");
      })
      .finally(() => setIsLoading(false));
  }, [email]);

  const createReport = useCallback(async (contactId: string, description: string): Promise<string | null> => {
    const { data, error } = await supabase.functions.invoke("create-expense-report", {
      body: { contactId, description },
    });

    if (error) throw new Error(error.message || "Failed to create expense report");
    if (data?.error) throw new Error(data.error);

    console.log("Expense report created:", data.reportId || "(ID pending)");
    return data.reportId || null;
  }, []);

  const addLineItem = useCallback(async (params: AddLineItemParams) => {
    setIsSubmitting(true);
    try {
      // Upload receipt to Google Drive if we have file data
      let receiptUrl: string | undefined;
      if (params.receiptFileData && params.userName) {
        try {
          const uploadRes = await supabase.functions.invoke("upload-receipt", {
            body: {
              userName: params.userName,
              fileName: params.receiptFileName || `receipt-${Date.now()}.jpg`,
              mimeType: params.receiptMimeType || "image/jpeg",
              fileData: params.receiptFileData,
            },
          });
          if (uploadRes.error) {
            console.warn("Drive upload failed (continuing):", uploadRes.error.message);
          } else if (uploadRes.data?.error) {
            console.warn("Drive upload failed (continuing):", uploadRes.data.error);
          } else {
            console.log("Receipt uploaded to Drive:", uploadRes.data?.fileId);
            receiptUrl = uploadRes.data?.webViewLink;
          }
        } catch (uploadErr) {
          console.warn("Drive upload error (continuing):", uploadErr);
        }
      }

      const { data, error } = await supabase.functions.invoke("add-line-item", {
        body: {
          reportId: params.reportId,
          amount: params.formData.amount,
          vendor: params.formData.vendor,
          category: params.formData.category,
          description: params.formData.description,
          date: params.formData.date,
          taskId: params.formData.taskId,
          receiptUrl,
        },
      });

      if (error) throw new Error(error.message || "Failed to add line item");
      if (data?.error) throw new Error(data.error);

      console.log("Line item added:", data?.lineItemId);

      const newReport: ExpenseReport = {
        id: params.reportId,
        name: "New Report",
        status: "pending",
        amount: parseFloat(params.formData.amount).toFixed(2),
        description: params.formData.description || params.formData.vendor,
        date: params.formData.date,
        lineItems: [{
          id: data?.lineItemId || Date.now().toString(),
          amount: parseFloat(params.formData.amount).toFixed(2),
          date: params.formData.date,
          description: params.formData.vendor,
          reportId: params.reportId,
        }],
      };

      setExpenses((prev) => [newReport, ...prev]);
      return newReport;
    } finally {
      setIsSubmitting(false);
    }
  }, []);

  const totalPending = expenses
    .filter((e) => e.status === "pending" || e.status === "submitted")
    .reduce((sum, e) => sum + parseFloat(e.amount), 0);

  const totalApproved = expenses
    .filter((e) => e.status === "approved")
    .reduce((sum, e) => sum + parseFloat(e.amount), 0);

  const totalReimbursed = expenses
    .filter((e) => e.status === "reimbursed")
    .reduce((sum, e) => sum + parseFloat(e.amount), 0);

  const deleteLineItem = useCallback(async (lineItemId: string, reportId: string) => {
    const { data, error } = await supabase.functions.invoke("delete-line-item", {
      body: { lineItemId },
    });
    if (error) throw new Error(error.message || "Failed to delete line item");
    if (data?.error) throw new Error(data.error);

    // Remove from local state
    setExpenses((prev) =>
      prev.map((r) => {
        if (r.id.substring(0, 15) !== reportId.substring(0, 15)) return r;
        const updated = r.lineItems.filter((li) => li.id !== lineItemId);
        const newTotal = updated.reduce((s, li) => s + parseFloat(li.amount), 0);
        return { ...r, lineItems: updated, amount: newTotal.toFixed(2) };
      }).filter((r) => r.lineItems.length > 0 || r.id.substring(0, 15) !== reportId.substring(0, 15))
    );
  }, []);

  const updateReportStatus = useCallback(async (reportId: string, status: string) => {
    const { data, error } = await supabase.functions.invoke("update-report-status", {
      body: { reportId, status },
    });
    if (error) throw new Error(error.message || "Failed to update status");
    if (data?.error) throw new Error(data.error);

    // Map SFDC picklist to internal status
    const statusMap: Record<string, ExpenseReport["status"]> = {
      "Not Submitted": "pending",
      "Submitted": "submitted",
      "Approved": "approved",
      "Reimbersed": "reimbursed",
      "Not Approved": "rejected",
    };

    setExpenses((prev) =>
      prev.map((r) =>
        r.id.substring(0, 15) === reportId.substring(0, 15)
          ? { ...r, status: statusMap[status] || "pending" }
          : r
      )
    );
  }, []);

  return { expenses, createReport, addLineItem, deleteLineItem, updateReportStatus, isSubmitting, isLoading, error, totalPending, totalApproved, totalReimbursed };
}
