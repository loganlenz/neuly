import { logger } from '../utils/logger.js';

/**
 * Optional outbound webhook for recruiting events (new participant lead,
 * new trial-match registration). Point RECRUITING_WEBHOOK_URL at a Zapier
 * catch hook or a CRM inbound webhook (HubSpot, GoHighLevel, ...) to mirror
 * them there. Fire-and-forget: a failing hook never fails the request.
 */
export async function recruitingWebhook(event: string, payload: Record<string, unknown>): Promise<void> {
  const url = process.env.RECRUITING_WEBHOOK_URL;
  if (!url) return;
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(process.env.RECRUITING_WEBHOOK_SECRET ? { 'X-Neuly-Secret': process.env.RECRUITING_WEBHOOK_SECRET } : {})
      },
      body: JSON.stringify({ event, occurredAt: new Date().toISOString(), ...payload }),
      signal: AbortSignal.timeout(8000)
    });
    if (!response.ok) logger.warn(`[webhook] ${event} → HTTP ${response.status}`);
  } catch (error) {
    logger.warn(`[webhook] ${event} failed: ${error instanceof Error ? error.message : error}`);
  }
}
