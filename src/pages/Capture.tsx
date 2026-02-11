import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import ReceiptCapture from "@/components/ReceiptCapture";
import ExpenseForm, { type ExpenseFormData } from "@/components/ExpenseForm";
import { useExpenses } from "@/hooks/useExpenses";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

const Capture = () => {
  const navigate = useNavigate();
  const { addExpense, isSubmitting } = useExpenses();
  const { user } = useAuth();
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [receiptBase64, setReceiptBase64] = useState<string | null>(null);
  const [isProcessingOCR, setIsProcessingOCR] = useState(false);
  const [ocrData, setOcrData] = useState<Partial<ExpenseFormData>>({});
  const [showForm, setShowForm] = useState(false);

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
      // Convert file to base64
      const base64Data = await fileToBase64(file);
      setReceiptBase64(base64Data);

      // Call the OCR edge function
      const { data, error } = await supabase.functions.invoke("process-receipt", {
        body: {
          fileData: base64Data,
          mimeType: file.type,
        },
      });

      if (error) {
        console.error("OCR error:", error);
        throw new Error(error.message || "Failed to process receipt");
      }

      if (data?.error) {
        throw new Error(data.error);
      }

      // Set the extracted data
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
      
      // Show form with empty data so user can enter manually
      setOcrData({
        date: new Date().toISOString().split("T")[0],
      });
      setShowForm(true);
    } finally {
      setIsProcessingOCR(false);
    }
  };

  const handleSubmit = async (data: ExpenseFormData) => {
    if (!user?.contactId) {
      toast.error("Unable to submit: User contact ID not found. Please re-login.");
      return;
    }

    try {
      await addExpense({
        formData: data,
        contactId: user.contactId,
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
