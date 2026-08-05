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

export interface ScannedCard {
  localId: string;
  card: BusinessCardData;
  recordType: RecordType;
  recordId: string | null;
  accountName?: string;
  accountCreated?: boolean;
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

export async function extractBusinessCard(
  fileData: string,
  mimeType: string
): Promise<BusinessCardData> {
  const { data, error } = await supabase.functions.invoke("process-business-card", {
    body: { fileData, mimeType },
  });
  if (error) throw new Error(error.message || "Failed to read business card");
  if (data?.error) throw new Error(data.error);
  return { ...emptyCard, ...data };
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

export async function createSalesforceRecord(params: {
  recordType: RecordType;
  card: BusinessCardData;
  cardImageUrl?: string;
}): Promise<{ recordId: string | null; accountName?: string; accountCreated?: boolean }> {
  const { data, error } = await supabase.functions.invoke("create-salesforce-record", {
    body: params,
  });
  if (error) throw new Error(error.message || "Failed to create Salesforce record");
  if (data?.error) throw new Error(data.error);
  return {
    recordId: data?.recordId ?? null,
    accountName: data?.accountName,
    accountCreated: data?.accountCreated,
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
