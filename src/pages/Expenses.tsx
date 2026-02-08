import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import ExpenseCard from "@/components/ExpenseCard";
import { useExpenses } from "@/hooks/useExpenses";

const Expenses = () => {
  const { expenses } = useExpenses();

  const filterExpenses = (status?: string) =>
    status ? expenses.filter((e) => e.status === status) : expenses;

  return (
    <div className="px-4 pt-6 pb-4 max-w-lg mx-auto space-y-4">
      <h1 className="text-2xl font-display font-bold text-foreground">All Expenses</h1>

      <Tabs defaultValue="all">
        <TabsList className="w-full">
          <TabsTrigger value="all" className="flex-1">All</TabsTrigger>
          <TabsTrigger value="pending" className="flex-1">Pending</TabsTrigger>
          <TabsTrigger value="approved" className="flex-1">Approved</TabsTrigger>
          <TabsTrigger value="rejected" className="flex-1">Rejected</TabsTrigger>
        </TabsList>

        {["all", "pending", "approved", "rejected"].map((tab) => (
          <TabsContent key={tab} value={tab} className="space-y-2 mt-3">
            {filterExpenses(tab === "all" ? undefined : tab).length === 0 ? (
              <p className="text-center text-muted-foreground py-8 text-sm">
                No {tab === "all" ? "" : tab} expenses
              </p>
            ) : (
              filterExpenses(tab === "all" ? undefined : tab).map((expense) => (
                <ExpenseCard key={expense.id} expense={expense} />
              ))
            )}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
};

export default Expenses;
