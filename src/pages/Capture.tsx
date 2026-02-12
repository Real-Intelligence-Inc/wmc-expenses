import { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import ReceiptCapture from "@/components/ReceiptCapture";
import ExpenseForm, { type ExpenseFormData } from "@/components/ExpenseForm";
import { useExpenses } from "@/hooks/useExpenses";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { fetchAllExpenseData } from "@/services/expenseService";
import { Loader2 } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { fetchTasks, type ProjectTask } from "@/services/taskService";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";

const Capture = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { expenses, isLoading, createReport, addLineItem, isSubmitting } = useExpenses(user?.email ?? undefined);

  const [reportId, setReportId] = useState<string | null>(null);
  const [isCreatingReport, setIsCreatingReport] = useState(false);
  const [showNewReportForm, setShowNewReportForm] = useState(false);
  const [reportDescription, setReportDescription] = useState("");
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [receiptBase64, setReceiptBase64] = useState<string | null>(null);
  const [isProcessingOCR, setIsProcessingOCR] = useState(false);
  const [ocrData, setOcrData] = useState<Partial<ExpenseFormData>>({});
  const [showForm, setShowForm] = useState(false);
  const [tasks, setTasks] = useState<ProjectTask[]>([]);
  const [isLoadingTasks, setIsLoadingTasks] = useState(false);

  // Fetch tasks on mount
  useEffect(() => {
    if (!user?.email) return;
    setIsLoadingTasks(true);
    fetchTasks(user.email)
      .then(setTasks)
      .catch((err) => console.error("Failed to fetch tasks:", err))
      .finally(() => setIsLoadingTasks(false));
  }, [user?.email]);

  const pendingReports = useMemo(
    () => expenses.filter((e) => e.status === "pending"),
    [expenses]
  );

  // Auto-select if exactly one pending report
  useEffect(() => {
    if (isLoading || reportId) return;
    if (pendingReports.length === 1) {
      setReportId(pendingReports[0].id);
    }
  }, [isLoading, pendingReports, reportId]);

  const handleCreateNew = async () => {
    if (!user?.contactId || !user?.email) return;
    if (!reportDescription.trim()) return;
    setIsCreatingReport(true);
    try {
      const id = await createReport(user.contactId, reportDescription.trim());
      if (id) {
        setReportId(id);
        toast.success("New expense report created");
      } else {
        // ID not returned by w2x — re-fetch to find the new report
        toast.info("Report created! Finding it…");
        const refreshed = await fetchAllExpenseData(user.email);
        const newest = refreshed
          .filter((e) => e.status === "pending" || e.status === "submitted")
          .sort((a, b) => b.date.localeCompare(a.date))[0];
        if (newest) {
          setReportId(newest.id);
          toast.success("Expense report ready");
        } else {
          toast.warning("Report created but could not be found. Please refresh.");
        }
      }
    } catch (err) {
      console.error("Failed to create expense report:", err);
      const msg = err instanceof Error ? err.message : "Failed to create expense report";
      toast.error(msg);
    } finally {
      setIsCreatingReport(false);
      setShowNewReportForm(false);
      setReportDescription("");
    }
  };

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
    });
  };

  const handleImageCaptured = async (file: File) => {
    setReceiptFile(file);
    setIsProcessingOCR(true);

    try {
      const base64Data = await fileToBase64(file);
      setReceiptBase64(base64Data);

      const { data, error } = await supabase.functions.invoke("process-receipt", {
        body: {
          fileData: base64Data,
          mimeType: file.type,
        },
      });

      if (error) throw new Error(error.message || "Failed to process receipt");
      if (data?.error) throw new Error(data.error);

      const ocrResult: Partial<ExpenseFormData> = {
        vendor: data.vendor || "",
        amount: data.amount || "",
        date: data.date || new Date().toISOString().split("T")[0],
        category: data.category || "",
        description: data.description || "",
      };

      setOcrData(ocrResult);
      setShowForm(true);
      toast.success("Receipt scanned successfully!");
    } catch (error) {
      console.error("Error processing receipt:", error);
      const message = error instanceof Error ? error.message : "Failed to scan receipt";

      if (message.includes("Rate limit")) {
        toast.error("Please try again in a moment");
      } else if (message.includes("credits")) {
        toast.error("AI service unavailable. Please try again later.");
      } else {
        toast.error(message);
      }

      setOcrData({ date: new Date().toISOString().split("T")[0] });
      setShowForm(true);
    } finally {
      setIsProcessingOCR(false);
    }
  };

  const handleSubmit = async (data: ExpenseFormData) => {
    if (!reportId) {
      toast.error("Please select an expense report first.");
      return;
    }

    try {
      await addLineItem({
        formData: data,
        reportId,
        receiptFileData: receiptBase64 || undefined,
        receiptFileName: receiptFile?.name,
        receiptMimeType: receiptFile?.type,
        userName: user?.name,
      });
      toast.success("Expense submitted for approval!");
      navigate("/");
    } catch (error) {
      console.error("Error submitting expense:", error);
      const message = error instanceof Error ? error.message : "Failed to submit expense";
      toast.error(message);
    }
  };

  // Loading state while fetching existing reports
  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">Loading expense reports…</p>
      </div>
    );
  }

  return (
    <div className="px-4 pt-6 pb-4 max-w-lg mx-auto space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-display font-bold text-foreground">Capture Receipt</h1>
        <p className="text-sm text-muted-foreground">
          Take a photo or upload an image/PDF
        </p>
      </div>

      {/* Report selector */}
      <div className="space-y-2">
        <label className="text-sm font-medium text-foreground">Expense Report</label>
        {pendingReports.length === 0 && !reportId ? (
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">No open expense reports found.</p>
            {showNewReportForm ? (
              <div className="space-y-2">
                <Textarea
                  placeholder="Report description (required)"
                  maxLength={255}
                  value={reportDescription}
                  onChange={(e) => setReportDescription(e.target.value)}
                  className="min-h-[60px]"
                />
                <p className="text-xs text-muted-foreground text-right">{reportDescription.length}/255</p>
                <div className="flex gap-2">
                  <Button
                    onClick={handleCreateNew}
                    disabled={isCreatingReport || !reportDescription.trim()}
                    size="sm"
                  >
                    {isCreatingReport ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin mr-1" />
                        Creating…
                      </>
                    ) : (
                      "Create"
                    )}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => { setShowNewReportForm(false); setReportDescription(""); }}
                    disabled={isCreatingReport}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <Button onClick={() => setShowNewReportForm(true)} size="sm">
                Create New Report
              </Button>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            {pendingReports.length === 0 && reportId ? (
              <p className="text-sm text-muted-foreground">
                New report selected — ready to add expenses.
              </p>
            ) : pendingReports.length === 1 ? (
              <p className="text-sm text-muted-foreground">
                Using: <span className="font-medium text-foreground">{pendingReports[0].name}</span>
              </p>
            ) : (
              <Select value={reportId ?? undefined} onValueChange={setReportId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select an expense report" />
                </SelectTrigger>
                <SelectContent>
                  {pendingReports.map((r) => (
                    <SelectItem key={r.id} value={r.id}>
                      {r.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            {showNewReportForm ? (
              <div className="space-y-2">
                <Textarea
                  placeholder="Report description (required)"
                  maxLength={255}
                  value={reportDescription}
                  onChange={(e) => setReportDescription(e.target.value)}
                  className="min-h-[60px]"
                />
                <p className="text-xs text-muted-foreground text-right">{reportDescription.length}/255</p>
                <div className="flex gap-2">
                  <Button
                    onClick={handleCreateNew}
                    disabled={isCreatingReport || !reportDescription.trim()}
                    size="sm"
                  >
                    {isCreatingReport ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin mr-1" />
                        Creating…
                      </>
                    ) : (
                      "Create"
                    )}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => { setShowNewReportForm(false); setReportDescription(""); }}
                    disabled={isCreatingReport}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <Button variant="outline" size="sm" onClick={() => setShowNewReportForm(true)}>
                Create New Report
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Receipt capture – only enabled when a report is selected */}
      {reportId && (
        <>
          <ReceiptCapture
            onImageCaptured={handleImageCaptured}
            isProcessing={isProcessingOCR}
          />

          {showForm && (
            <div className="animate-fade-in">
              <h2 className="font-display font-semibold text-foreground mb-3">Expense Details</h2>
              <ExpenseForm
                defaultValues={ocrData}
                onSubmit={handleSubmit}
                isSubmitting={isSubmitting}
                tasks={tasks}
                isLoadingTasks={isLoadingTasks}
              />
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default Capture;
