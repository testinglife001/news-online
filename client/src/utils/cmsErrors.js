export const describeCmsError = (error, area = "CMS") => {
  const status = error?.response?.status;
  const message = error?.response?.data?.message;
  const details = error?.response?.data?.errors;

  if (status === 401) return `${area} request failed: please log in again.`;
  if (status === 403) return `${area} request failed: your account does not have permission for this action.`;
  if (status === 409) return `${area} request failed: this draft changed elsewhere. Reload latest before saving.`;
  if (status >= 500) return `${area} server error: check the backend terminal and MongoDB connection.`;
  if (Array.isArray(details) && details.length) return `${area} validation failed: ${details.join(" ")}`;
  if (message) return `${area} request failed: ${message}`;
  if (error?.code === "ERR_NETWORK") return `${area} API is unreachable. Confirm the backend is running on port 5000.`;
  return `${area} request failed. Check API connection and permissions.`;
};
