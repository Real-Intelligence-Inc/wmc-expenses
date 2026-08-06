import { Loader2, Building2, UserPlus, Link2, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type {
  BusinessCardData,
  RecordType,
  SalesforceMatch,
} from "@/services/businessCardService";

export interface CardDraft {
  id: string;
  card: BusinessCardData;
  recordType: RecordType;
  matches: SalesforceMatch[];
  selectedMatchId: string | null;
  isMatching: boolean;
  isSaving: boolean;
  saved: boolean;
}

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

interface Props {
  draft: CardDraft;
  duplicateEmail?: string;
  onChangeField: (key: keyof BusinessCardData, value: string) => void;
  onChangeRecordType: (type: RecordType) => void;
  onSelectMatch: (id: string | null) => void;
  onRecheck: () => void;
  onSave: () => void;
  onRemove: () => void;
}

const CardDraftForm = ({
  draft,
  duplicateEmail,
  onChangeField,
  onChangeRecordType,
  onSelectMatch,
  onRecheck,
  onSave,
  onRemove,
}: Props) => {
  const { card, matches, recordType, selectedMatchId } = draft;
  const selectedMatch = matches.find((m) => m.recordId === selectedMatchId) ?? null;

  return (
    <div className="space-y-4">
      {draft.isMatching && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          Checking Salesforce for an existing match…
        </div>
      )}

      {matches.length > 0 && (
        <div className="space-y-2 rounded-lg border border-primary/40 bg-primary/5 p-3">
          <p className="text-sm font-medium text-foreground">
            {matches.length === 1 ? "Existing record found" : `${matches.length} existing records found`}
          </p>
          <p className="text-xs text-muted-foreground">
            Matched on email or phone. Linking fills in blank fields and appends your notes instead of
            creating a duplicate.
          </p>
          <div className="space-y-2">
            {matches.map((m) => (
              <button
                key={m.recordId}
                type="button"
                onClick={() => onSelectMatch(m.recordId)}
                className={`w-full text-left rounded-md border p-2 transition-colors ${
                  selectedMatchId === m.recordId
                    ? "border-primary bg-primary/10"
                    : "border-border bg-card hover:bg-muted"
                }`}
              >
                <div className="flex items-center gap-2">
                  <Link2 className="h-4 w-4 text-primary shrink-0" />
                  <span className="font-medium text-foreground truncate">{m.name}</span>
                  <Badge variant={m.recordType === "lead" ? "secondary" : "default"} className="ml-auto">
                    {m.recordType === "lead" ? "Lead" : "Contact"}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground truncate">
                  {[m.company, m.email || m.phone].filter(Boolean).join(" · ")} · matched on {m.matchedOn}
                </p>
              </button>
            ))}
            <button
              type="button"
              onClick={() => onSelectMatch(null)}
              className={`w-full text-left rounded-md border p-2 text-sm transition-colors ${
                selectedMatchId === null
                  ? "border-primary bg-primary/10"
                  : "border-border bg-card hover:bg-muted"
              }`}
            >
              Create a new record instead
            </button>
          </div>
        </div>
      )}

      {!draft.isMatching && matches.length === 0 && (card.email || card.phone || card.mobile) && (
        <Button type="button" variant="outline" size="sm" onClick={onRecheck}>
          <Search className="h-4 w-4 mr-1" /> Re-check Salesforce for matches
        </Button>
      )}

      <div className={`space-y-2 ${selectedMatch ? "opacity-50 pointer-events-none" : ""}`}>
        <Label>Create as</Label>
        <div className="grid grid-cols-2 gap-2">
          <Button
            type="button"
            variant={recordType === "lead" ? "default" : "outline"}
            onClick={() => onChangeRecordType("lead")}
            className="justify-center"
          >
            <UserPlus className="h-4 w-4 mr-1" /> Lead
          </Button>
          <Button
            type="button"
            variant={recordType === "contact" ? "default" : "outline"}
            onClick={() => onChangeRecordType("contact")}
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

      {duplicateEmail && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-foreground">
          You already saved a card for {duplicateEmail}. Saving again will create another record.
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        {fields.map(({ key, label, type }) => (
          <div key={key} className="space-y-1">
            <Label htmlFor={`${draft.id}-${key}`} className="text-xs">{label}</Label>
            <Input
              id={`${draft.id}-${key}`}
              type={type || "text"}
              value={card[key]}
              onChange={(e) => onChangeField(key, e.target.value)}
            />
          </div>
        ))}
      </div>

      <div className="space-y-1">
        <Label htmlFor={`${draft.id}-notes`} className="text-xs">Notes</Label>
        <Textarea
          id={`${draft.id}-notes`}
          value={card.notes}
          onChange={(e) => onChangeField("notes", e.target.value)}
          placeholder="Where you met, follow-up details…"
          className="min-h-[80px]"
        />
      </div>

      <div className="flex gap-2">
        <Button onClick={onSave} disabled={draft.isSaving} className="flex-1">
          {draft.isSaving ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin mr-1" /> Saving…
            </>
          ) : selectedMatch ? (
            `Link to ${selectedMatch.recordType === "lead" ? "Lead" : "Contact"}`
          ) : (
            `Create ${recordType === "lead" ? "Lead" : "Contact"}`
          )}
        </Button>
        <Button variant="outline" onClick={onRemove} disabled={draft.isSaving}>
          Discard
        </Button>
      </div>
    </div>
  );
};

export default CardDraftForm;
