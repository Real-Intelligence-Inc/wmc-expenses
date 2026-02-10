import { useState, useCallback, useEffect } from "react";
import type { ExpenseReport } from "@/services/expenseService";
import { fetchAllExpenseData } from "@/services/expenseService";
import type { ExpenseFormData } from "@/components/ExpenseForm";
import { supabase } from "@/integrations/supabase/client";

interface AddExpenseParams {
  formData: ExpenseFormData;
  contactId: string;
  receiptFileData?: string;
  receiptFileName?: string;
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

  const addExpense = useCallback(async (params: AddExpenseParams) => {
    setIsSubmitting(true);
    try {
      const { data, error } = await supabase.functions.invoke("submit-expense", {
        body: {
          contactId: params.contactId,
          amount: params.formData.amount,
          vendor: params.formData.vendor,
          category: params.formData.category,
          description: params.formData.description,
          date: params.formData.date,
          receiptFileData: params.receiptFileData,
          receiptFileName: params.receiptFileName,
        },
      });

      if (error) throw new Error(error.message || "Failed to submit expense");
      if (data?.error) throw new Error(data.error);

      console.log("Expense submitted:", { reportId: data?.reportId, lineItemId: data?.lineItemId });

      const newReport: ExpenseReport = {
        id: data?.reportId || Date.now().toString(),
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
          reportId: data?.reportId || "",
        }],
      };

      setExpenses((prev) => [newReport, ...prev]);
      return newReport;
    } finally {
      setIsSubmitting(false);
    }
  }, []);

  const totalPending = expenses
    .filter((e) => e.status === "pending")
    .reduce((sum, e) => sum + parseFloat(e.amount), 0);

  const totalApproved = expenses
    .filter((e) => e.status === "approved")
    .reduce((sum, e) => sum + parseFloat(e.amount), 0);

  const totalReimbursed = expenses
    .filter((e) => e.status === "reimbursed")
    .reduce((sum, e) => sum + parseFloat(e.amount), 0);

  return { expenses, addExpense, isSubmitting, isLoading, error, totalPending, totalApproved, totalReimbursed };
}
