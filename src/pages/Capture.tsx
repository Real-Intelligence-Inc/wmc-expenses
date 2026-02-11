import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import ReceiptCapture from "@/components/ReceiptCapture";
import ExpenseForm, { type ExpenseFormData } from "@/components/ExpenseForm";
import { useExpenses } from "@/hooks/useExpenses";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Loader2 } from "lucide-react";

const Capture = () => {
  const navigate = useNavigate();
  const { addLineItem, createReport, isSubmitting } = useExpenses();
  const { user } = useAuth();
  const [reportId, setReportId] = useState<string | null>(null);
  const [isCreatingReport, setIsCreatingReport] = useState(true);
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [receiptBase64, setReceiptBase64] = useState<string | null>(null);
  const [isProcessingOCR, setIsProcessingOCR] = useState(false);
  const [ocrData, setOcrData] = useState<Partial<ExpenseFormData>>({});
  const [showForm, setShowForm] = useState(false);

  // Step 1: Create parent expense report on mount
  useEffect(() => {
    if (!user?.contactId) return;

    const create = async () => {
      try {
        const id = await createReport(user.contactId);
        setReportId(id);
      } catch (err) {
        console.error("Failed to create expense report:", err);
        const msg = err instanceof Error ? err.message : "Failed to create expense report";
        toast.error(msg);
        navigate("/");
      } finally {
        setIsCreatingReport(false);
      }
    };

    create();
  }, [user?.contactId, createReport, navigate]);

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

  // Step 2: Add line item to the created report
  const handleSubmit = async (data: ExpenseFormData) => {
    if (!reportId) {
      toast.error("Expense report not ready. Please wait or try again.");
      return;
    }

    try {
      await addLineItem({
        formData: data,
        reportId,
        receiptFileData: receiptBase64 || undefined,
        receiptFileName: receiptFile?.name,
      });
      toast.success("Expense submitted for approval!");
      navigate("/");
    } catch (error) {
      console.error("Error submitting expense:", error);
      const message = error instanceof Error ? error.message : "Failed to submit expense";
      toast.error(message);
    }
  };

  if (isCreatingReport) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">Creating expense report…</p>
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
          />
        </div>
      )}
    </div>
  );
};

export default Capture;
