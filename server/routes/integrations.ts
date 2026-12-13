import { Router, type Request } from 'express';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import { PrismaClient, type Integration } from '@prisma/client';
import { requirePermission } from '../auth/middleware.ts';

/**
 * Store connectors. Each connected store has a webhook secret; every inbound
 * webhook is verified against the platform's signature scheme before anything
 * is written. Order webhooks become leads, so a merchant's sales land in the CRM
 * without a second inbox.
 *
 * Installing the app in a merchant's store is a manual step (Salla app review,
 * Shopify custom app token, WooCommerce webhook setup); what lives here is the
 * receiving and mapping half, which is the part this application owns.
 */

const prisma = new PrismaClient();

const CreateSchema = z.object({
  platform: z.enum(['SALLA', 'SHOPIFY', 'WOOCOMMERCE']),
  label: z.string().min(2).max(120),
  storeDomain: z.string().min(3).max(200),
  webhookSecret: z.string().min(8).max(200),
  accessToken: z.string().max(400).optional(),
});

function audit(req: Request, action: string, entityId?: string) {
  // Reuse the repository audit trail so integration changes show up with the rest.
  void import('../data/index.ts').then(({ getRepository }) =>
    getRepository().addAudit({
      ...(req.auth ? { actorId: req.auth.user.id, actorEmail: req.auth.user.email } : {}),
      action,
      entity: 'integration',
      ...(entityId ? { entityId } : {}),
    })
  );
}

function publicIntegration(row: Integration) {
  return {
    id: row.id,
    platform: row.platform,
    label: row.label,
    storeDomain: row.storeDomain,
    isActive: row.isActive,
    createdAt: row.createdAt.toISOString(),
    hasAccessToken: Boolean(row.accessToken),
  };
}

/** Shopify: base64 HMAC-SHA256 of the raw body in X-Shopify-Hmac-Sha256. */
/** WooCommerce: base64 HMAC-SHA256 of the raw body in X-WC-Webhook-Signature. */
/** Salla: hex HMAC-SHA256 of the raw body in X-Salla-Signature. */
function verifySignature(platform: string, secret: string, raw: Buffer, header: string | undefined): boolean {
  if (!header) return false;
  const expected =
    platform === 'SALLA'
      ? createHmac('sha256', secret).update(raw).digest('hex')
      : createHmac('sha256', secret).update(raw).digest('base64');
  const a = Buffer.from(expected);
  const b = Buffer.from(header);
  return a.length === b.length && timingSafeEqual(a, b);
}

export const integrationsRouter = Router();

integrationsRouter.get('/integrations', requirePermission('cms:write'), async (_req, res, next) => {
  try {
    const rows = await prisma.integration.findMany({ orderBy: { createdAt: 'desc' } });
    res.json({ integrations: rows.map(publicIntegration) });
  } catch (error) {
    next(error);
  }
});

integrationsRouter.post('/integrations', requirePermission('cms:write'), async (req, res, next) => {
  const parsed = CreateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Provide platform, label, store domain and webhook secret.' });
    return;
  }
  try {
    const row = await prisma.integration.create({
      data: {
        platform: parsed.data.platform,
        label: parsed.data.label,
        storeDomain: parsed.data.storeDomain.toLowerCase(),
        webhookSecret: parsed.data.webhookSecret,
        accessToken: parsed.data.accessToken ?? null,
      },
    });
    audit(req, 'integration.created', row.id);
    res.status(201).json({ integration: publicIntegration(row) });
  } catch (error) {
    next(error);
  }
});

integrationsRouter.patch('/integrations/:id', requirePermission('cms:write'), async (req, res, next) => {
  const parsed = z
    .object({ isActive: z.boolean().optional(), webhookSecret: z.string().min(8).max(200).optional() })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid integration update.' });
    return;
  }
  try {
    const row = await prisma.integration.update({
      where: { id: req.params.id },
      data: {
        ...(parsed.data.isActive !== undefined ? { isActive: parsed.data.isActive } : {}),
        ...(parsed.data.webhookSecret ? { webhookSecret: parsed.data.webhookSecret } : {}),
      },
    });
    audit(req, 'integration.updated', row.id);
    res.json({ integration: publicIntegration(row) });
  } catch (error) {
    next(error);
  }
});

/**
 * Webhook receiver. The store is identified by :platform and :store, the raw
 * body is verified against that store's secret, the event is stored, and order
 * events become leads.
 */
integrationsRouter.post('/webhooks/:platform/:store', async (req, res, next) => {
  const platform = String(req.params.platform).toUpperCase();
  const store = String(req.params.store).toLowerCase();
  try {
    const integration = await prisma.integration.findFirst({
      where: { platform: platform as 'SALLA' | 'SHOPIFY' | 'WOOCOMMERCE', storeDomain: store },
    });
    if (!integration || !integration.isActive) {
      res.status(404).json({ error: 'Unknown or inactive integration.' });
      return;
    }

    const raw =
      (req as unknown as { rawBody?: Buffer }).rawBody ?? Buffer.from(JSON.stringify(req.body ?? {}));
    const header =
      (req.headers['x-shopify-hmac-sha256'] as string | undefined) ??
      (req.headers['x-wc-webhook-signature'] as string | undefined) ??
      (req.headers['x-salla-signature'] as string | undefined);
    const signatureOk = verifySignature(platform, integration.webhookSecret, raw, header);
    const topic = String(
      req.headers['x-shopify-topic'] ?? req.headers['x-wc-webhook-topic'] ?? req.body?.event ?? 'unknown'
    );

    const event = await prisma.integrationEvent.create({
      data: {
        integrationId: integration.id,
        topic,
        signatureOk,
        status: signatureOk ? 'RECEIVED' : 'REJECTED',
        payload: (req.body ?? {}) as object,
      },
    });

    if (!signatureOk) {
      res.status(401).json({ error: 'Signature verification failed.', eventId: event.id });
      return;
    }

    if (/order/i.test(topic)) {
      const order = req.body?.order ?? req.body?.data ?? req.body ?? {};
      const customer = order.customer ?? order.customer_details ?? {};
      const email = String(customer.email ?? order.email ?? '');
      if (email) {
        const repo = (await import('../data/index.ts')).getRepository();
        await repo.createLead({
          id: `lead-${Date.now()}`,
          name: String(customer.name ?? customer.first_name ?? 'Store customer').slice(0, 120),
          email: email.slice(0, 180),
          phone: String(customer.phone ?? order.phone ?? 'n/a').slice(0, 40),
          company: String(order.company ?? integration.label).slice(0, 140),
          country: String(order.shipping_address?.country ?? 'n/a').slice(0, 80),
          industry: 'Retail',
          inquiryType: 'Store order',
          serviceOfInterest: 'Store connector',
          timeline: 'Now',
          projectDescription: `Order ${String(order.name ?? order.id ?? '')} received from ${integration.label}.`,
          source: `${integration.platform} (${integration.storeDomain})`,
          status: 'NEW',
          score: 70,
          assignedTo: 'Unassigned',
          followUpDate: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
          notes: [],
          createdAt: new Date().toISOString(),
        });
        await prisma.integrationEvent.update({ where: { id: event.id }, data: { status: 'MAPPED' } });
      }
    }

    res.status(202).json({ ok: true, eventId: event.id });
  } catch (error) {
    next(error);
  }
});

/** Embed snippet a merchant pastes into a product page. */
integrationsRouter.get('/embeds/:slug', async (req, res) => {
  const slug = String(req.params.slug).replace(/[^a-z0-9-]/gi, '');
  const origin = (process.env.APP_URL || '').replace(/\/+$/, '') || 'https://stepinside-platform.vercel.app';
  const snippet = `<div id="stepinside-viewer" data-model="${slug}"></div>\n<script src="${origin}/embed.js" async data-model="${slug}"></script>`;
  res.json({ slug, snippet, docs: `${origin}/integrations` });
});
