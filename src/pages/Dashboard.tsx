import { DollarSign, Clock, CheckCircle2, Banknote, Plus } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import ExpenseCard from "@/components/ExpenseCard";
import { useExpenses } from "@/hooks/useExpenses";
import { useAuth } from "@/contexts/AuthContext";

const Dashboard = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { expenses, totalPending, totalApproved, totalReimbursed, isLoading, error, deleteLineItem, updateReportStatus } = useExpenses(user?.email);
  const recentExpenses = expenses.slice(0, 5);

  return (
    <div className="px-4 pt-6 pb-4 max-w-lg mx-auto space-y-6">
      {/* Header */}
      <div className="space-y-1">
        {user?.firstName && <p className="text-sm text-muted-foreground">Welcome, {user.firstName}</p>}
        <h1 className="text-2xl font-display font-bold text-foreground">Expense Report</h1>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-3 gap-3">
        <Card className="bg-primary/5 border-primary/10">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <Clock className="h-4 w-4 text-warning" />
              <span className="text-xs font-medium text-muted-foreground">Pending</span>
            </div>
            {isLoading ? (
              <Skeleton className="h-7 w-20" />
            ) : (
              <p className="text-lg font-display font-bold text-foreground">${totalPending.toFixed(2)}</p>
            )}
          </CardContent>
        </Card>
        <Card className="bg-success/5 border-success/10">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <CheckCircle2 className="h-4 w-4 text-success" />
              <span className="text-xs font-medium text-muted-foreground">Approved</span>
            </div>
            {isLoading ? (
              <Skeleton className="h-7 w-20" />
            ) : (
              <p className="text-lg font-display font-bold text-foreground">${totalApproved.toFixed(2)}</p>
            )}
          </CardContent>
        </Card>
        <Card className="bg-success/5 border-success/10">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <Banknote className="h-4 w-4 text-success" />
              <span className="text-xs font-medium text-muted-foreground">Reimbursed</span>
            </div>
            {isLoading ? (
              <Skeleton className="h-7 w-20" />
            ) : (
              <p className="text-lg font-display font-bold text-foreground">${totalReimbursed.toFixed(2)}</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick action */}
      <Button
        onClick={() => navigate("/capture")}
        className="w-full h-14 text-base font-semibold rounded-xl shadow-lg shadow-primary/20"
        size="lg"
      >
        <Plus className="h-5 w-5 mr-2" />
        New Expense
      </Button>

      {/* Recent expenses */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display font-semibold text-foreground">Recent Expense Reports</h2>
          <button
            onClick={() => navigate("/expenses")}
            className="text-sm text-primary font-medium hover:underline"
          >
            View all
          </button>
        </div>
        <div className="space-y-2">
          {isLoading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-20 w-full rounded-lg" />
            ))
          ) : error ? (
            <p className="text-center text-destructive py-4 text-sm">{error}</p>
          ) : recentExpenses.length === 0 ? (
            <p className="text-center text-muted-foreground py-8 text-sm">No expenses yet</p>
          ) : (
            recentExpenses.map((expense) => (
              <ExpenseCard key={expense.id} expense={expense} onDeleteLineItem={deleteLineItem} onUpdateStatus={updateReportStatus} />
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
