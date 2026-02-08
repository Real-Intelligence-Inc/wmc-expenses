import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import ReceiptCapture from "@/components/ReceiptCapture";
import ExpenseForm, { type ExpenseFormData } from "@/components/ExpenseForm";
import { useExpenses } from "@/hooks/useExpenses";

const Capture = () => {
  const navigate = useNavigate();
  const { addExpense, isSubmitting } = useExpenses();
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [isProcessingOCR, setIsProcessingOCR] = useState(false);
  const [ocrData, setOcrData] = useState<Partial<ExpenseFormData>>({});
  const [showForm, setShowForm] = useState(false);

  const handleImageCaptured = async (file: File) => {
    setReceiptFile(file);
    setIsProcessingOCR(true);

    // Simulate OCR processing (will be replaced with Google Cloud Vision)
    await new Promise((resolve) => setTimeout(resolve, 2000));

    // Mock OCR result
    const mockOcrResult: Partial<ExpenseFormData> = {
      vendor: "Sample Vendor",
      amount: "45.99",
      date: new Date().toISOString().split("T")[0],
    };

    setOcrData(mockOcrResult);
    setIsProcessingOCR(false);
    setShowForm(true);
    toast.success("Receipt scanned successfully!");
  };

  const handleSubmit = async (data: ExpenseFormData) => {
    await addExpense(data);
    toast.success("Expense submitted for approval!");
    navigate("/");
  };

  return (
    <div className="px-4 pt-6 pb-4 max-w-lg mx-auto space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-display font-bold text-foreground">Capture Receipt</h1>
        <p className="text-sm text-muted-foreground">
          Take a photo or upload a receipt image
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
