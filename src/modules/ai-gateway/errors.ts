// Typed AI-gateway errors, shared by the gateway and API error mapping.

/**
 * The AI API call itself failed at the network/HTTP level (timeout, 5xx, DNS,
 * non-JSON HTTP envelope). Purpose helpers MAY fall back to the mock generator
 * for this class of failure (pre-existing behavior).
 */
export class AiApiError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AiApiError";
  }
}

/**
 * A REAL API was configured and responded, but its output could not be turned
 * into a valid spec/diff. This is NEVER silently mapped to the mock: the user
 * pays for a real model and must not be charged mock results. Surfaced to
 * clients as `AI_OUTPUT_INVALID` (HTTP 502) with a friendly message.
 */
export class AiOutputInvalidError extends Error {
  code = "AI_OUTPUT_INVALID";
  constructor(message = "The AI service returned an unexpected response. Please try again.") {
    super(message);
    this.name = "AiOutputInvalidError";
  }
}
