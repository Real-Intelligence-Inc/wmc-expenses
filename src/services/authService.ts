const API_URL = "https://api.realintelligence.com/api/specific-wmc-member-email.py";
const ORG_ID = "00D5e000000HEcP";

export interface MemberData {
  email: string;
  name?: string;
  contactId?: string;
}

export interface AuthResult {
  success: boolean;
  member?: MemberData;
  error?: string;
}

export async function validateMemberEmail(email: string): Promise<AuthResult> {
  try {
    const params = new URLSearchParams({
      orgId: ORG_ID,
      email: email.trim().toLowerCase(),
      sandbox: "False",
    });

    const response = await fetch(`${API_URL}?${params.toString()}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      if (response.status === 404) {
        return {
          success: false,
          error: "Email not found. Please use a valid WMC member email.",
        };
      }
      throw new Error(`API error: ${response.status}`);
    }

    const data = await response.json();

    // Check if the response indicates a valid member
    if (data && (data.Id || data.email || data.Email)) {
      return {
        success: true,
        member: {
          email: data.Email || data.email || email,
          name: data.Name || data.name,
          contactId: data.Id || data.id,
        },
      };
    }

    return {
      success: false,
      error: "Email not found. Please use a valid WMC member email.",
    };
  } catch (error) {
    console.error("Auth validation error:", error);
    return {
      success: false,
      error: "Unable to verify email. Please try again.",
    };
  }
}
