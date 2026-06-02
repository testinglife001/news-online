export const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000";
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
export const SITE_NAME = process.env.NEXT_PUBLIC_SITE_NAME || "News Online";
export const SITE_LOGO_URL = process.env.NEXT_PUBLIC_SITE_LOGO_URL || "";

export const site = {
  name: SITE_NAME,
  url: SITE_URL,
  logo: SITE_LOGO_URL
};
