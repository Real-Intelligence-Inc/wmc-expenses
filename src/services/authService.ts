const API_URL = "https://api.realintelligence.com/api/specific-wmc-member-email.py";
const ORG_ID = "00D5e000000HEcP";

export interface MemberData {
  email: string;
  name: string;
  firstName: string;
  lastName: string;
  contactId: string;
  phone?: string;
  jobTitle?: string;
  membership?: string;
}

export interface AuthResult {
  success: boolean;
  member?: MemberData;
  error?: string;
}

function parseXMLMember(xmlString: string): MemberData | null {
  try {
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(xmlString, "text/xml");
    
    const memberElement = xmlDoc.querySelector("member");
    if (!memberElement) {
      return null;
    }

    const getText = (tag: string): string => {
      const element = memberElement.querySelector(tag);
      return element?.textContent?.trim() || "";
    };

    const id = getText("id");
    const email = getText("email");
    const name = getText("name");
    const firstName = getText("firstname");
    const lastName = getText("lastname");

    if (!id || !email) {
      return null;
    }

    return {
      contactId: id,
      email: email.toLowerCase(),
      name,
      firstName,
      lastName,
      phone: getText("phone") || getText("mobile"),
      jobTitle: getText("jobtitle"),
      membership: getText("membership"),
    };
  } catch (error) {
    console.error("XML parsing error:", error);
    return null;
  }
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

    const text = await response.text();
    
    // Parse XML response
    const member = parseXMLMember(text);
    
    if (member) {
      return {
        success: true,
        member,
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
