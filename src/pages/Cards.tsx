import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Loader2, IdCard, Building2, UserPlus } from "lucide-react";
import ReceiptCapture from "@/components/ReceiptCapture";
import { useAuth } from "@/contexts/AuthContext";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  createSalesforceRecord,
  extractBusinessCard,
  emptyCard,
  loadScannedCards,
  saveScannedCards,
  uploadCardImage,
  type BusinessCardData,
  type RecordType,
  type ScannedCard,
} from "@/services/businessCardService";

const fileToBase64 = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
  });

const fields: { key: keyof BusinessCardData; label: string; type?: string }[] = [
  { key: "firstName", label: "First name" },
  { key: "lastName", label: "Last name" },
  { key: "title", label: "Title" },
  { key: "company", label: "Company" },
  { key: "email", label: "Email", type: "email" },
  { key: "phone", label: "Phone", type: "tel" },
  { key: "mobile", label: "Mobile", type: "tel" },
  { key: "website", label: "Website" },
  { key: "street", label: "Street" },
  { key: "city", label: "City" },
  { key: "state", label: "State" },
  { key: "postalCode", label: "Postal code" },
  { key: "country", label: "Country" },
];

const Cards = () => {
  const { user } = useAuth();
  const [card, setCard] = useState<BusinessCardData>(emptyCard);
  const [recordType, setRecordType] = useState<RecordType>("lead");
  const [showForm, setShowForm] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [fileBase64, setFileBase64] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [scanned, setScanned] = useState<ScannedCard[]>([]);

  useEffect(() => {
    setScanned(loadScannedCards());
  }, []);

  const setField = (key: keyof BusinessCardData, value: string) =>
    setCard((prev) => ({ ...prev, [key]: value }));

  const handleFileCaptured = async (captured: File) => {
    setFile(captured);
    setIsScanning(true);
    try {
      const base64 = await fileToBase64(captured);
      setFileBase64(base64);
      const extracted = await extractBusinessCard(base64, captured.type);
      setCard(extracted);
      setShowForm(true);
      toast.success("Business card scanned");
    } catch (err) {
      console.error("Card scan failed:", err);
      const message = err instanceof Error ? err.message : "Failed to scan card";
      if (message.includes("Rate limit")) toast.error("Please try again in a moment");
      else if (message.includes("credits")) toast.error("AI service unavailable. Please try again later.");
      else toast.error(message);
      setCard(emptyCard);
      setShowForm(true);
    } finally {
      setIsScanning(false);
    }
  };

  const duplicate = card.email
    ? scanned.find((s) => s.card.email.toLowerCase() === card.email.toLowerCase())
    : undefined;

  const handleSave = async () => {
    if (!card.lastName.trim() && !card.firstName.trim()) {
      toast.error("A name is required");
      return;
    }
    if (recordType === "contact" && !card.company.trim()) {
      toast.error("A company name is required to create a Contact");
      return;
    }

    setIsSaving(true);
    try {
      let cardImageUrl: string | undefined;
      if (fileBase64 && user?.name) {
        cardImageUrl = await uploadCardImage({
          userName: user.name,
          fileName: file?.name || `business-card-${Date.now()}.jpg`,
          mimeType: file?.type || "image/jpeg",
          fileData: fileBase64,
        });
      }

      const result = await createSalesforceRecord({ recordType, card, cardImageUrl });

      const entry: ScannedCard = {
        localId: `${Date.now()}`,
        card,
        recordType,
        recordId: result.recordId,
        accountName: result.accountName,
        accountCreated: result.accountCreated,
        cardImageUrl,
        createdAt: new Date().toISOString(),
      };
      const next = [entry, ...scanned];
      setScanned(next);
      saveScannedCards(next);

      toast.success(
        recordType === "lead"
          ? "Lead created in Salesforce"
          : `Contact created${result.accountName ? ` under ${result.accountName}` : ""}`
      );

      setCard(emptyCard);
      setShowForm(false);
      setFileBase64(null);
      setFile(null);
    } catch (err) {
      console.error("Failed to create record:", err);
      toast.error(err instanceof Error ? err.message : "Failed to create record");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="px-4 pt-6 pb-4 max-w-lg mx-auto space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-display font-bold text-foreground">Scan Business Card</h1>
        <p className="text-sm text-muted-foreground">
          Capture a card to create a lead or contact in Salesforce
        </p>
      </div>

      <ReceiptCapture onImageCaptured={handleFileCaptured} isProcessing={isScanning} />

      {showForm && (
        <div className="space-y-4 animate-fade-in">
          <div className="space-y-2">
            <Label>Create as</Label>
            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant={recordType === "lead" ? "default" : "outline"}
                onClick={() => setRecordType("lead")}
                className="justify-center"
              >
                <UserPlus className="h-4 w-4 mr-1" /> Lead
              </Button>
              <Button
                type="button"
                variant={recordType === "contact" ? "default" : "outline"}
                onClick={() => setRecordType("contact")}
                className="justify-center"
              >
                <Building2 className="h-4 w-4 mr-1" /> Contact
              </Button>
            </div>
            {recordType === "contact" && (
              <p className="text-xs text-muted-foreground">
                The contact is linked to an existing account with this company name when one is found,
                otherwise a new account is created.
              </p>
            )}
          </div>

          {duplicate && (
            <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-foreground">
              You already saved a card for {duplicate.card.email} as a {duplicate.recordType}. Saving again
              will create another record.
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            {fields.map(({ key, label, type }) => (
              <div key={key} className="space-y-1">
                <Label htmlFor={key} className="text-xs">{label}</Label>
                <Input
                  id={key}
                  type={type || "text"}
                  value={card[key]}
                  onChange={(e) => setField(key, e.target.value)}
                />
              </div>
            ))}
          </div>

          <div className="space-y-1">
            <Label htmlFor="notes" className="text-xs">Notes</Label>
            <Textarea
              id="notes"
              value={card.notes}
              onChange={(e) => setField("notes", e.target.value)}
              placeholder="Where you met, follow-up details…"
              className="min-h-[80px]"
            />
          </div>

          <div className="flex gap-2">
            <Button onClick={handleSave} disabled={isSaving} className="flex-1">
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-1" /> Saving…
                </>
              ) : (
                `Create ${recordType === "lead" ? "Lead" : "Contact"}`
              )}
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                setShowForm(false);
                setCard(emptyCard);
                setFileBase64(null);
                setFile(null);
              }}
              disabled={isSaving}
            >
              Cancel
            </Button>
          </div>
        </div>
      )}

      {scanned.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display font-semibold text-foreground">Recently scanned</h2>
          {scanned.map((s) => (
            <Card key={s.localId} className="p-3 flex items-start gap-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <IdCard className="h-5 w-5 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-foreground truncate">
                  {[s.card.firstName, s.card.lastName].filter(Boolean).join(" ") || "Unnamed"}
                </p>
                <p className="text-sm text-muted-foreground truncate">
                  {[s.card.title, s.card.company].filter(Boolean).join(" · ")}
                </p>
                {s.card.email && (
                  <p className="text-xs text-muted-foreground truncate">{s.card.email}</p>
                )}
              </div>
              <Badge variant={s.recordType === "lead" ? "secondary" : "default"}>
                {s.recordType === "lead" ? "Lead" : "Contact"}
              </Badge>
            </Card>
          ))}
        </section>
      )}
    </div>
  );
};

export default Cards;
