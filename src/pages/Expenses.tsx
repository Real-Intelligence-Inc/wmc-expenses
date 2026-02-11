import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import ExpenseCard from "@/components/ExpenseCard";
import { useExpenses } from "@/hooks/useExpenses";
import { useAuth } from "@/contexts/AuthContext";

const Expenses = () => {
  const { user } = useAuth();
  const { expenses, isLoading, error, deleteLineItem, updateReportStatus } = useExpenses(user?.email);

  const filterExpenses = (status?: string) =>
    status ? expenses.filter((e) => e.status === status) : expenses;

  const tabs = ["all", "pending", "approved", "reimbursed", "rejected"] as const;

  return (
    <div className="px-4 pt-6 pb-4 max-w-lg mx-auto space-y-4">
      <h1 className="text-2xl font-display font-bold text-foreground">All Expense Reports</h1>

      <Tabs defaultValue="all">
        <TabsList className="w-full">
          {tabs.map((tab) => (
            <TabsTrigger key={tab} value={tab} className="flex-1 capitalize">
              {tab}
            </TabsTrigger>
          ))}
        </TabsList>

        {tabs.map((tab) => (
          <TabsContent key={tab} value={tab} className="space-y-2 mt-3">
            {isLoading ? (
              Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-20 w-full rounded-lg" />
              ))
            ) : error ? (
              <p className="text-center text-destructive py-4 text-sm">{error}</p>
            ) : filterExpenses(tab === "all" ? undefined : tab).length === 0 ? (
              <p className="text-center text-muted-foreground py-8 text-sm">
                No {tab === "all" ? "" : tab} expenses
              </p>
            ) : (
              filterExpenses(tab === "all" ? undefined : tab).map((expense) => (
                <ExpenseCard key={expense.id} expense={expense} onDeleteLineItem={deleteLineItem} onUpdateStatus={updateReportStatus} />
              ))
            )}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
};

export default Expenses;
