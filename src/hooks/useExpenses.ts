import { useState, useCallback } from "react";
import type { Expense } from "@/components/ExpenseCard";
import type { ExpenseFormData } from "@/components/ExpenseForm";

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

export function useExpenses() {
  const [expenses, setExpenses] = useState<Expense[]>(mockExpenses);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const addExpense = useCallback(async (data: ExpenseFormData) => {
    setIsSubmitting(true);
    // Simulate API call to Salesforce
    await new Promise((resolve) => setTimeout(resolve, 1500));

    const newExpense: Expense = {
      id: Date.now().toString(),
      vendor: data.vendor,
      amount: parseFloat(data.amount).toFixed(2),
      date: data.date,
      category: data.category,
      status: "pending",
      description: data.description,
    };

    setExpenses((prev) => [newExpense, ...prev]);
    setIsSubmitting(false);
    return newExpense;
  }, []);

  const totalPending = expenses
    .filter((e) => e.status === "pending")
    .reduce((sum, e) => sum + parseFloat(e.amount), 0);

  const totalApproved = expenses
    .filter((e) => e.status === "approved")
    .reduce((sum, e) => sum + parseFloat(e.amount), 0);

  return { expenses, addExpense, isSubmitting, totalPending, totalApproved };
}
