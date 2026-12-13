export interface MailMessage {
  to: string;
  subject: string;
  text: string;
}

export interface MailResult {
  delivered: boolean;
  provider: 'resend' | 'outbox';
  /** Provider message id, so delivery can be checked afterwards. */
  id?: string;
  error?: string;
}

const outbox: Array<MailMessage & { sentAt: string }> = [];

/** Test/dev-only inspection of messages that would have been sent. */
export function getOutbox(): Array<MailMessage & { sentAt: string }> {
  return outbox.slice();
}

export function clearOutbox(): void {
  outbox.length = 0;
}

export async function sendMail(message: MailMessage): Promise<MailResult> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM || 'StepInside <onboarding@resend.dev>';

  if (!apiKey) {
    outbox.push({ ...message, sentAt: new Date().toISOString() });
    if (outbox.length > 50) outbox.shift();
    console.warn(
      `[mailer] RESEND_API_KEY is not set; message to ${message.to} was not delivered (kept in the local outbox).`
    );
    return { delivered: false, provider: 'outbox' };
  }

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ from, to: [message.to], subject: message.subject, text: message.text }),
    });
    if (!res.ok) {
      const detail = await res.text();
      console.error(`[mailer] Resend rejected the message: ${res.status} ${detail.slice(0, 300)}`);
      return { delivered: false, provider: 'resend', error: `resend_${res.status}` };
    }
    const payload = (await res.json().catch(() => ({}))) as { id?: string };
    console.log(`[mailer] Resend accepted message ${payload.id ?? '(no id)'} for ${message.to}`);
    return { delivered: true, provider: 'resend', ...(payload.id ? { id: payload.id } : {}) };
  } catch (error) {
    console.error('[mailer] Resend request failed', error);
    return { delivered: false, provider: 'resend', error: 'network_error' };
  }
}
