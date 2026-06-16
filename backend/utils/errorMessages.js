/**
 * Generic error messages to prevent information leakage (enumeration attacks).
 * All auth endpoints should use these instead of revealing whether an email exists.
 */
const AUTH_MESSAGES = {
  INVALID_CREDENTIALS: "Invalid email or password",
  ACCOUNT_DISABLED: "This account has been deactivated. Please contact support.",
  INVALID_TOKEN: "Invalid or expired session. Please log in again.",
  SESSION_EXPIRED: "Session expired. Please log in again.",
  NOT_AUTHENTICATED: "Authentication required. Please log in.",
  EMAIL_IN_USE: "An account with this email already exists",
  REGISTRATION_FAILED: "Registration failed. Please check your input and try again.",
};

module.exports = { AUTH_MESSAGES };
