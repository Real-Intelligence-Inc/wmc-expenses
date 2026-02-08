import { Receipt, Clock, CheckCircle2, XCircle } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export interface Expense {
  id: string;
  vendor: string;
  amount: string;
  date: string;
  category: string;
  status: "pending" | "approved" | "rejected";
  description?: string;
}

const statusConfig = {
  pending: { icon: Clock, label: "Pending", className: "bg-warning/10 text-warning border-warning/20" },
  approved: { icon: CheckCircle2, label: "Approved", className: "bg-success/10 text-success border-success/20" },
  rejected: { icon: XCircle, label: "Rejected", className: "bg-destructive/10 text-destructive border-destructive/20" },
};

interface ExpenseCardProps {
  expense: Expense;
}

const ExpenseCard = ({ expense }: ExpenseCardProps) => {
  const status = statusConfig[expense.status];
  const StatusIcon = status.icon;

  return (
    <Card className="animate-fade-in hover:shadow-md transition-shadow">
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="p-2 rounded-lg bg-primary/10 shrink-0">
              <Receipt className="h-4 w-4 text-primary" />
            </div>
            <div className="min-w-0">
              <p className="font-semibold text-foreground truncate">{expense.vendor}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{expense.category}</p>
              <p className="text-xs text-muted-foreground">{expense.date}</p>
            </div>
          </div>
          <div className="text-right shrink-0">
            <p className="font-display font-bold text-foreground">${expense.amount}</p>
            <Badge variant="outline" className={cn("text-[10px] mt-1", status.className)}>
              <StatusIcon className="h-3 w-3 mr-1" />
              {status.label}
            </Badge>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default ExpenseCard;
