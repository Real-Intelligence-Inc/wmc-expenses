import { ArrowLeft, Camera, FileText, Plus, Trash2, Send, Receipt, HelpCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

const steps = [
  {
    icon: Plus,
    title: "1. Create a New Expense",
    description:
      'Tap the "New Expense" button on the Home screen. This creates a new Expense Report in the system and takes you to the Capture screen.',
  },
  {
    icon: Camera,
    title: "2. Capture Your Receipt",
    description:
      "Take a photo of your receipt or upload an image/PDF. Our AI will automatically scan the receipt and extract the vendor, amount, date, and description for you.",
  },
  {
    icon: FileText,
    title: "3. Review & Submit Line Item",
    description:
      'Review the extracted details, select a Project Task from the dropdown, and make any corrections. Then tap "Submit Expense" to add the line item to your report.',
  },
  {
    icon: Receipt,
    title: "4. Add More Line Items",
    description:
      'Need to add more expenses to the same report? Go to Capture again — it will automatically attach new line items to your open (Not Submitted) report.',
  },
  {
    icon: Send,
    title: "5. Submit for Approval",
    description:
      'When you\'re done adding expenses, go to Home or Expenses, find your report, and change the status from "Not Submitted" to "Submitted" using the dropdown.',
  },
  {
    icon: Trash2,
    title: "6. Delete a Line Item",
    description:
      "Made a mistake? Expand any report card and tap the trash icon next to a line item to remove it.",
  },
];

const faqs = [
  {
    q: "What is an Expense Report vs. a Line Item?",
    a: "An Expense Report is a container that groups related expenses together. Each individual expense (e.g., a receipt) is a Line Item within that report.",
  },
  {
    q: 'Why does it say "No open expense reports found"?',
    a: 'This means all your existing reports have already been submitted or processed. Tap "Create New Report" to start a fresh one.',
  },
  {
    q: "Can I edit a submitted report?",
    a: 'Once a report is marked as "Submitted", you cannot add or remove line items. You can change it back to "Not Submitted" to make edits.',
  },
  {
    q: "Where are my receipts stored?",
    a: "Receipt images are uploaded to a shared Google Drive folder organized by your name. A link to the receipt is attached to each line item.",
  },
  {
    q: "What statuses can a report have?",
    a: '"Not Submitted" — still editable. "Submitted" — sent for review. "Approved", "Reimbursed", and "Not Approved" are set by your administrator.',
  },
];

const UserGuide = () => {
  const navigate = useNavigate();

  return (
    <div className="px-4 pt-6 pb-4 max-w-lg mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h1 className="text-2xl font-display font-bold text-foreground">User Guide</h1>
          <p className="text-sm text-muted-foreground">How to use the WMC Expense App</p>
        </div>
      </div>

      {/* Steps */}
      <div className="space-y-3">
        <h2 className="font-display font-semibold text-foreground text-lg">Getting Started</h2>
        {steps.map((step) => {
          const Icon = step.icon;
          return (
            <Card key={step.title}>
              <CardContent className="p-4 flex gap-3">
                <div className="p-2 rounded-lg bg-primary/10 shrink-0 h-fit">
                  <Icon className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <p className="font-semibold text-foreground text-sm">{step.title}</p>
                  <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{step.description}</p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* FAQs */}
      <div className="space-y-3">
        <h2 className="font-display font-semibold text-foreground text-lg flex items-center gap-2">
          <HelpCircle className="h-5 w-5 text-primary" />
          FAQs
        </h2>
        <Accordion type="single" collapsible className="space-y-2">
          {faqs.map((faq, i) => (
            <Card key={i}>
              <AccordionItem value={`faq-${i}`} className="border-b-0">
                <AccordionTrigger className="px-4 py-3 text-sm font-medium text-left hover:no-underline">
                  {faq.q}
                </AccordionTrigger>
                <AccordionContent className="px-4 pb-3 text-xs text-muted-foreground leading-relaxed">
                  {faq.a}
                </AccordionContent>
              </AccordionItem>
            </Card>
          ))}
        </Accordion>
      </div>
    </div>
  );
};

export default UserGuide;
