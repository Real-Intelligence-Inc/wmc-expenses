import { useState } from "react";
import { Receipt, Clock, CheckCircle2, XCircle, Banknote, ExternalLink, Trash2, Loader2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import type { ExpenseReport } from "@/services/expenseService";

const statusConfig = {
  pending: { icon: Clock, label: "Not Submitted", className: "bg-warning/10 text-warning border-warning/20" },
  submitted: { icon: Clock, label: "Submitted", className: "bg-warning/10 text-warning border-warning/20" },
  approved: { icon: CheckCircle2, label: "Approved", className: "bg-success/10 text-success border-success/20" },
  rejected: { icon: XCircle, label: "Rejected", className: "bg-destructive/10 text-destructive border-destructive/20" },
  reimbursed: { icon: Banknote, label: "Reimbursed", className: "bg-success/10 text-success border-success/20" },
};

// Only "Not Submitted" and "Submitted" are user-selectable; others are read-only
const editableStatuses = [
  { value: "Not Submitted", label: "Not Submitted" },
  { value: "Submitted", label: "Submitted" },
];

const readOnlyStatusLabels: Record<string, string> = {
  "Approved": "Approved",
  "Reimbersed": "Reimbursed",
  "Not Approved": "Not Approved",
};

// Map internal status back to SFDC picklist value for default
function internalToSfdc(status: ExpenseReport["status"]): string {
  switch (status) {
    case "approved": return "Approved";
    case "reimbursed": return "Reimbersed";
    case "rejected": return "Not Approved";
    case "submitted": return "Submitted";
    case "pending": return "Not Submitted";
    default: return "Not Submitted";
  }
}

interface ExpenseCardProps {
  expense: ExpenseReport;
  onDeleteLineItem?: (lineItemId: string, reportId: string) => Promise<void>;
  onUpdateStatus?: (reportId: string, status: string) => Promise<void>;
}

const ExpenseCard = ({ expense, onDeleteLineItem, onUpdateStatus }: ExpenseCardProps) => {
  const status = statusConfig[expense.status];
  const StatusIcon = status.icon;
  const hasLineItems = expense.lineItems.length > 0;
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const handleDelete = async (e: React.MouseEvent, lineItemId: string) => {
    e.stopPropagation();
    if (!onDeleteLineItem) return;
    setDeletingId(lineItemId);
    try {
      await onDeleteLineItem(lineItemId, expense.id);
      toast.success("Line item deleted");
    } catch (err: any) {
      toast.error(err.message || "Failed to delete");
    } finally {
      setDeletingId(null);
    }
  };

  const handleStatusChange = async (newStatus: string) => {
    if (!onUpdateStatus) return;
    setUpdatingStatus(true);
    try {
      await onUpdateStatus(expense.id, newStatus);
      toast.success("Status updated");
    } catch (err: any) {
      toast.error(err.message || "Failed to update status");
    } finally {
      setUpdatingStatus(false);
    }
  };

  return (
    <Card className="animate-fade-in hover:shadow-md transition-shadow">
      <CardContent className="p-0">
        <Accordion type="single" collapsible>
          <AccordionItem value="items" className="border-b-0">
            <AccordionTrigger className="px-4 py-3 hover:no-underline">
              <div className="flex items-start justify-between gap-3 w-full mr-2">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="p-2 rounded-lg bg-primary/10 shrink-0">
                    <Receipt className="h-4 w-4 text-primary" />
                  </div>
                  <div className="min-w-0 text-left">
                    <p className="font-semibold text-foreground truncate">{expense.name}</p>
                    {expense.description && (
                      <p className="text-xs text-muted-foreground truncate">{expense.description}</p>
                    )}
                    <p className="text-xs text-muted-foreground">{expense.date}</p>
                  </div>
                </div>
                <div className="text-right shrink-0" onClick={(e) => e.stopPropagation()}>
                  <p className="font-display font-bold text-foreground">${expense.amount}</p>
                  {onUpdateStatus ? (() => {
                    const currentSfdc = internalToSfdc(expense.status);
                    const isReadOnly = currentSfdc in readOnlyStatusLabels;
                    if (isReadOnly) {
                      return (
                        <Badge variant="outline" className={cn("text-[10px] mt-1", status.className)}>
                          <StatusIcon className="h-3 w-3 mr-1" />
                          {readOnlyStatusLabels[currentSfdc] || currentSfdc}
                        </Badge>
                      );
                    }
                    return (
                      <div className="flex items-center gap-1 mt-1">
                        <Select
                          value={currentSfdc}
                          onValueChange={handleStatusChange}
                          disabled={updatingStatus}
                        >
                          <SelectTrigger className="h-6 text-[10px] w-32 border-warning/20">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {editableStatuses.map((s) => (
                              <SelectItem key={s.value} value={s.value} className="text-xs">
                                {s.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        {updatingStatus && <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" />}
                      </div>
                    );
                  })() : (
                    <Badge variant="outline" className={cn("text-[10px] mt-1", status.className)}>
                      <StatusIcon className="h-3 w-3 mr-1" />
                      {status.label}
                    </Badge>
                  )}
                </div>
              </div>
            </AccordionTrigger>

            <AccordionContent className="px-4 pb-3">
              <div className="border-t pt-2 space-y-2">
                {hasLineItems ? (
                  expense.lineItems.map((item) => (
                    <div key={item.id} className="flex items-center justify-between text-sm py-1.5 px-2 rounded-md bg-muted/50">
                      <div className="min-w-0 flex-1">
                        <p className="text-foreground truncate">{item.description}</p>
                        <p className="text-xs text-muted-foreground">{item.date}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 ml-3">
                        <span className="font-medium text-foreground">${item.amount}</span>
                        {item.receiptUrl && (
                          <a
                            href={item.receiptUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-primary hover:text-primary/80"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                        {onDeleteLineItem && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6 text-destructive hover:text-destructive hover:bg-destructive/10"
                            onClick={(e) => handleDelete(e, item.id)}
                            disabled={deletingId === item.id}
                          >
                            {deletingId === item.id ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <Trash2 className="h-3 w-3" />
                            )}
                          </Button>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-sm text-muted-foreground py-2 px-2">
                    <p><span className="font-medium text-foreground">Report:</span> {expense.name}</p>
                    <p><span className="font-medium text-foreground">Total:</span> ${expense.amount}</p>
                    {expense.reimbursementMethod && (
                      <p><span className="font-medium text-foreground">Reimbursement:</span> {expense.reimbursementMethod}</p>
                    )}
                    <p className="text-xs mt-1 italic">Individual line items not available from source</p>
                  </div>
                )}
              </div>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </CardContent>
    </Card>
  );
};

export default ExpenseCard;
