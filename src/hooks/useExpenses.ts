import { useState, useCallback } from "react";
import type { Expense } from "@/components/ExpenseCard";
import type { ExpenseFormData } from "@/components/ExpenseForm";
import { supabase } from "@/integrations/supabase/client";

// Mock data for demo purposes
const mockExpenses: Expense[] = [
  {
    id: "1",
    vendor: "Delta Airlines",
    amount: "342.50",
    date: "2026-02-05",
    category: "Travel",
    status: "pending",
  },
  {
    id: "2",
    vendor: "Marriott Hotels",
    amount: "189.00",
    date: "2026-02-04",
    category: "Lodging",
    status: "approved",
  },
  {
    id: "3",
    vendor: "Uber",
    amount: "24.80",
    date: "2026-02-03",
    category: "Transportation",
    status: "approved",
  },
  {
    id: "4",
    vendor: "Client Dinner - Nobu",
    amount: "156.30",
    date: "2026-02-01",
    category: "Meals & Entertainment",
    status: "rejected",
  },
];

interface AddExpenseParams {
  formData: ExpenseFormData;
  contactId: string;
  receiptFileData?: string;
  receiptFileName?: string;
}

export function useExpenses() {
  const [expenses, setExpenses] = useState<Expense[]>(mockExpenses);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const addExpense = useCallback(async (params: AddExpenseParams) => {
    setIsSubmitting(true);
    
    try {
      // Call the submit-expense edge function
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

      if (error) {
        console.error("Edge function error:", error);
        throw new Error(error.message || "Failed to submit expense");
      }

      if (data?.error) {
        throw new Error(data.error);
      }

      console.log("Expense submitted:", { reportId: data?.reportId, lineItemId: data?.lineItemId });

      // Add to local state for UI update
      const newExpense: Expense = {
        id: data?.reportId || Date.now().toString(),
        vendor: params.formData.vendor,
        amount: parseFloat(params.formData.amount).toFixed(2),
        date: params.formData.date,
        category: params.formData.category,
        status: "pending",
        description: params.formData.description,
      };

      setExpenses((prev) => [newExpense, ...prev]);
      return newExpense;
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

  return { expenses, addExpense, isSubmitting, totalPending, totalApproved };
}
