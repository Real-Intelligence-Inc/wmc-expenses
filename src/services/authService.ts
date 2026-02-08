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

interface XMLMemberResult {
  member: MemberData | null;
  password: string | null;
}

function parseXMLMember(xmlString: string): XMLMemberResult {
  try {
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(xmlString, "text/xml");
    
    const memberElement = xmlDoc.querySelector("member");
    if (!memberElement) {
      return { member: null, password: null };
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
    const password = getText("ripassword");

    if (!id || !email) {
      return { member: null, password: null };
    }

    return {
      member: {
        contactId: id,
        email: email.toLowerCase(),
        name,
        firstName,
        lastName,
        phone: getText("phone") || getText("mobile"),
        jobTitle: getText("jobtitle"),
        membership: getText("membership"),
      },
      password,
    };
  } catch (error) {
    console.error("XML parsing error:", error);
    return { member: null, password: null };
  }
}

export async function validateMemberLogin(email: string, password: string): Promise<AuthResult> {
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
    const { member, password: storedPassword } = parseXMLMember(text);
    
    if (!member) {
      return {
        success: false,
        error: "Email not found. Please use a valid WMC member email.",
      };
    }

    // Validate password
    if (!storedPassword || password !== storedPassword) {
      return {
        success: false,
        error: "Invalid password. Please try again.",
      };
    }

    return {
      success: true,
      member,
    };
  } catch (error) {
    console.error("Auth validation error:", error);
    return {
      success: false,
      error: "Unable to verify credentials. Please try again.",
    };
  }
}
