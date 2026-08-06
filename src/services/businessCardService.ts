import { supabase } from "@/integrations/supabase/client";

export interface BusinessCardData {
  firstName: string;
  lastName: string;
  title: string;
  company: string;
  email: string;
  phone: string;
  mobile: string;
  website: string;
  street: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  notes: string;
}

export type RecordType = "lead" | "contact";

export interface SalesforceMatch {
  recordType: RecordType;
  recordId: string;
  name: string;
  email?: string;
  phone?: string;
  company?: string;
  matchedOn: "email" | "phone";
}

export interface ScannedCard {
  localId: string;
  card: BusinessCardData;
  recordType: RecordType;
  recordId: string | null;
  accountName?: string;
  accountCreated?: boolean;
  linkedToExisting?: boolean;
  cardImageUrl?: string;
  createdAt: string;
}

export const emptyCard: BusinessCardData = {
  firstName: "",
  lastName: "",
  title: "",
  company: "",
  email: "",
  phone: "",
  mobile: "",
  website: "",
  street: "",
  city: "",
  state: "",
  postalCode: "",
  country: "",
  notes: "",
};

export async function extractBusinessCards(
  fileData: string,
  mimeType: string
): Promise<BusinessCardData[]> {
  const { data, error } = await supabase.functions.invoke("process-business-card", {
    body: { fileData, mimeType },
  });
  if (error) throw new Error(error.message || "Failed to read business card");
  if (data?.error) throw new Error(data.error);
  const raw = Array.isArray(data?.cards) ? data.cards : data ? [data] : [];
  const cards = raw
    .map((c: Partial<BusinessCardData>) => ({ ...emptyCard, ...c }))
    .filter((c: BusinessCardData) =>
      Object.values(c).some((v) => typeof v === "string" && v.trim() !== "")
    );
  if (cards.length === 0) throw new Error("Could not read the business card");
  return cards;
}

export async function uploadCardImage(params: {
  userName: string;
  fileName: string;
  mimeType: string;
  fileData: string;
}): Promise<string | undefined> {
  const { data, error } = await supabase.functions.invoke("upload-receipt", {
    body: { ...params, subFolder: "Business Cards" },
  });
  if (error) {
    console.warn("Card image upload failed (continuing):", error.message);
    return undefined;
  }
  if (data?.error) {
    console.warn("Card image upload failed (continuing):", data.error);
    return undefined;
  }
  return data?.webViewLink || undefined;
}

export async function findSalesforceMatches(card: {
  email?: string;
  phone?: string;
  mobile?: string;
}): Promise<SalesforceMatch[]> {
  const { data, error } = await supabase.functions.invoke("find-salesforce-match", {
    body: { email: card.email, phone: card.phone, mobile: card.mobile },
  });
  if (error) {
    console.warn("Salesforce match lookup failed (continuing):", error.message);
    return [];
  }
  if (data?.error) {
    console.warn("Salesforce match lookup failed (continuing):", data.error);
    return [];
  }
  return (data?.matches ?? []) as SalesforceMatch[];
}

export async function createSalesforceRecord(params: {
  recordType: RecordType;
  card: BusinessCardData;
  cardImageUrl?: string;
  existingRecordId?: string;
}): Promise<{
  recordId: string | null;
  accountName?: string;
  accountCreated?: boolean;
  linkedToExisting?: boolean;
  existingName?: string;
  updatedFields?: string[];
}> {
  const { data, error } = await supabase.functions.invoke("create-salesforce-record", {
    body: params,
  });
  if (error) throw new Error(error.message || "Failed to create Salesforce record");
  if (data?.error) throw new Error(data.error);
  return {
    recordId: data?.recordId ?? null,
    accountName: data?.accountName,
    accountCreated: data?.accountCreated,
    linkedToExisting: data?.linkedToExisting,
    existingName: data?.existingName,
    updatedFields: data?.updatedFields,
  };
}

const STORAGE_KEY = "expenseApp_scannedCards";

export function loadScannedCards(): ScannedCard[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as ScannedCard[]) : [];
  } catch {
    return [];
  }
}

export function saveScannedCards(cards: ScannedCard[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(cards.slice(0, 50)));
}
