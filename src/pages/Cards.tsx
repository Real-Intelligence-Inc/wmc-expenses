import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Loader2, IdCard, ChevronDown, ChevronRight, CheckCircle2 } from "lucide-react";
import ReceiptCapture from "@/components/ReceiptCapture";
import CardDraftForm, { type CardDraft } from "@/components/CardDraftForm";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  createSalesforceRecord,
  extractBusinessCards,
  findSalesforceMatches,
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

const cardName = (card: BusinessCardData) =>
  [card.firstName, card.lastName].filter(Boolean).join(" ") || card.company || "Unnamed card";

const Cards = () => {
  const { user } = useAuth();
  const [drafts, setDrafts] = useState<CardDraft[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [isSavingAll, setIsSavingAll] = useState(false);
  const [fileBase64, setFileBase64] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string | undefined>();
  const [scanned, setScanned] = useState<ScannedCard[]>([]);

  useEffect(() => {
    setScanned(loadScannedCards());
  }, []);

  const patchDraft = (id: string, patch: Partial<CardDraft>) =>
    setDrafts((prev) => prev.map((d) => (d.id === id ? { ...d, ...patch } : d)));

  const lookupMatches = async (id: string, target: BusinessCardData) => {
    if (!target.email && !target.phone && !target.mobile) {
      patchDraft(id, { matches: [], selectedMatchId: null });
      return;
    }
    patchDraft(id, { isMatching: true });
    try {
      const found = await findSalesforceMatches(target);
      patchDraft(id, {
        matches: found,
        selectedMatchId: found.length > 0 ? found[0].recordId : null,
        ...(found.length > 0 ? { recordType: found[0].recordType } : {}),
      });
    } finally {
      patchDraft(id, { isMatching: false });
    }
  };

  const handleFileCaptured = async (captured: File) => {
    setFile(captured);
    setUploadedImageUrl(undefined);
    setIsScanning(true);
    try {
      const base64 = await fileToBase64(captured);
      setFileBase64(base64);
      const extracted = await extractBusinessCards(base64, captured.type);
      const newDrafts: CardDraft[] = extracted.map((card, i) => ({
        id: `${Date.now()}-${i}`,
        card,
        recordType: "lead",
        matches: [],
        selectedMatchId: null,
        isMatching: false,
        isSaving: false,
        saved: false,
      }));
      setDrafts(newDrafts);
      setExpandedId(newDrafts.length === 1 ? newDrafts[0].id : null);
      toast.success(
        newDrafts.length === 1 ? "Business card scanned" : `${newDrafts.length} business cards found`
      );
      await Promise.all(newDrafts.map((d) => lookupMatches(d.id, d.card)));
    } catch (err) {
      console.error("Card scan failed:", err);
      const message = err instanceof Error ? err.message : "Failed to scan card";
      if (message.includes("Rate limit")) toast.error("Please try again in a moment");
      else if (message.includes("credits")) toast.error("AI service unavailable. Please try again later.");
      else toast.error(message);
      const fallback: CardDraft = {
        id: `${Date.now()}`,
        card: emptyCard,
        recordType: "lead",
        matches: [],
        selectedMatchId: null,
        isMatching: false,
        isSaving: false,
        saved: false,
      };
      setDrafts([fallback]);
      setExpandedId(fallback.id);
    } finally {
      setIsScanning(false);
    }
  };

  const ensureImageUrl = async (): Promise<string | undefined> => {
    if (uploadedImageUrl) return uploadedImageUrl;
    if (!fileBase64 || !user?.name) return undefined;
    const url = await uploadCardImage({
      userName: user.name,
      fileName: file?.name || `business-card-${Date.now()}.jpg`,
      mimeType: file?.type || "image/jpeg",
      fileData: fileBase64,
    });
    setUploadedImageUrl(url);
    return url;
  };

  const saveDraft = async (draft: CardDraft, imageUrl?: string): Promise<boolean> => {
    const { card, recordType } = draft;
    const selectedMatch = draft.matches.find((m) => m.recordId === draft.selectedMatchId) ?? null;

    if (!card.lastName.trim() && !card.firstName.trim()) {
      toast.error(`A name is required for ${cardName(card)}`);
      return false;
    }
    if (!selectedMatch && recordType === "contact" && !card.company.trim()) {
      toast.error("A company name is required to create a Contact");
      return false;
    }

    patchDraft(draft.id, { isSaving: true });
    try {
      const cardImageUrl = imageUrl ?? (await ensureImageUrl());
      const result = await createSalesforceRecord({
        recordType: selectedMatch ? selectedMatch.recordType : recordType,
        card,
        cardImageUrl,
        existingRecordId: selectedMatch?.recordId,
      });

      const entry: ScannedCard = {
        localId: `${Date.now()}-${draft.id}`,
        card,
        recordType: selectedMatch ? selectedMatch.recordType : recordType,
        recordId: result.recordId,
        accountName: result.accountName,
        accountCreated: result.accountCreated,
        linkedToExisting: result.linkedToExisting,
        cardImageUrl,
        createdAt: new Date().toISOString(),
      };
      setScanned((prev) => {
        const next = [entry, ...prev];
        saveScannedCards(next);
        return next;
      });

      if (result.linkedToExisting) {
        const label = selectedMatch?.recordType === "lead" ? "lead" : "contact";
        toast.success(
          `Linked to existing ${label}${result.existingName ? ` ${result.existingName}` : ""}`
        );
      } else {
        toast.success(
          recordType === "lead"
            ? `Lead created for ${cardName(card)}`
            : `Contact created${result.accountName ? ` under ${result.accountName}` : ""}`
        );
      }

      patchDraft(draft.id, { saved: true, isSaving: false });
      setExpandedId((cur) => (cur === draft.id ? null : cur));
      return true;
    } catch (err) {
      console.error("Failed to create record:", err);
      toast.error(err instanceof Error ? err.message : "Failed to create record");
      patchDraft(draft.id, { isSaving: false });
      return false;
    }
  };

  const handleSaveAll = async () => {
    const remaining = drafts.filter((d) => !d.saved);
    if (remaining.length === 0) return;
    setIsSavingAll(true);
    let ok = 0;
    try {
      const imageUrl = await ensureImageUrl();
      for (const draft of remaining) {
        const success = await saveDraft(draft, imageUrl);
        if (success) ok += 1;
      }
    } finally {
      setIsSavingAll(false);
    }
    toast.success(`${ok} of ${remaining.length} records created`);
  };

  const resetCapture = () => {
    setDrafts([]);
    setExpandedId(null);
    setFileBase64(null);
    setFile(null);
    setUploadedImageUrl(undefined);
  };

  const remainingCount = drafts.filter((d) => !d.saved).length;

  return (
    <div className="px-4 pt-6 pb-4 max-w-lg mx-auto space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-display font-bold text-foreground">Scan Business Card</h1>
        <p className="text-sm text-muted-foreground">
          Capture one or more cards to create leads or contacts in Salesforce
        </p>
      </div>

      <ReceiptCapture
        onImageCaptured={handleFileCaptured}
        isProcessing={isScanning}
        cameraLabel="Capture Card"
        title="Capture Card"
        processingLabel="Scanning business card…"
      />

      {drafts.length > 0 && (
        <div className="space-y-3 animate-fade-in">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-foreground">
              {drafts.length === 1 ? "1 card found" : `${drafts.length} cards found`}
            </p>
            <Button variant="ghost" size="sm" onClick={resetCapture}>
              Clear
            </Button>
          </div>

          {drafts.length > 1 && remainingCount > 0 && (
            <Button onClick={handleSaveAll} disabled={isSavingAll} className="w-full">
              {isSavingAll ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-1" /> Creating…
                </>
              ) : (
                `Create all remaining (${remainingCount})`
              )}
            </Button>
          )}

          {drafts.map((draft) => {
            const isOpen = expandedId === draft.id;
            const duplicate = draft.card.email
              ? scanned.find(
                  (s) => s.card.email.toLowerCase() === draft.card.email.toLowerCase()
                )
              : undefined;
            return (
              <Card key={draft.id} className="p-3 space-y-3">
                <button
                  type="button"
                  className="w-full flex items-center gap-2 text-left"
                  onClick={() => setExpandedId(isOpen ? null : draft.id)}
                >
                  {draft.saved ? (
                    <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />
                  ) : isOpen ? (
                    <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" />
                  ) : (
                    <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-foreground truncate">{cardName(draft.card)}</p>
                    <p className="text-xs text-muted-foreground truncate">
                      {[draft.card.title, draft.card.company].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  {draft.saved ? (
                    <Badge variant="secondary">Saved</Badge>
                  ) : draft.isMatching ? (
                    <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                  ) : draft.matches.length > 0 ? (
                    <Badge>Match</Badge>
                  ) : null}
                </button>

                {isOpen && !draft.saved && (
                  <CardDraftForm
                    draft={draft}
                    duplicateEmail={duplicate?.card.email}
                    onChangeField={(key, value) =>
                      patchDraft(draft.id, { card: { ...draft.card, [key]: value } })
                    }
                    onChangeRecordType={(type: RecordType) => patchDraft(draft.id, { recordType: type })}
                    onSelectMatch={(id) => {
                      const m = draft.matches.find((x) => x.recordId === id);
                      patchDraft(draft.id, {
                        selectedMatchId: id,
                        ...(m ? { recordType: m.recordType } : {}),
                      });
                    }}
                    onRecheck={() => lookupMatches(draft.id, draft.card)}
                    onSave={() => saveDraft(draft)}
                    onRemove={() => {
                      setDrafts((prev) => prev.filter((d) => d.id !== draft.id));
                      setExpandedId(null);
                    }}
                  />
                )}
              </Card>
            );
          })}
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
                <p className="font-medium text-foreground truncate">{cardName(s.card)}</p>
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
