/**
 * Express Router for Nashka Resool Integration (`/api/admin/resool/*`).
 *
 * Phase 1 Scope:
 * - Exposes only `GET /health` protected by `requireAdminPermission('manageIntegrations')`.
 * - Explicitly blocks all mutating methods (POST/PUT/PATCH/DELETE) with HTTP 405.
 * - Sets `Cache-Control: no-store` and `X-Content-Type-Options: nosniff` on every response.
 */

import express from 'express';
import type { NextFunction, Request, RequestHandler, Response } from 'express';
import type { ServerPermissionKey } from '../operationsCore.ts';
import { ResoolApiClient } from './client.ts';
import { redactResoolSecrets } from './config.ts';

export interface ResoolRouterOptions {
  requireAdminPermission: (
    permission?: ServerPermissionKey | ServerPermissionKey[]
  ) => RequestHandler;
  rateLimitMiddleware?: RequestHandler;
  clientFactory?: () => ResoolApiClient;
}

export function createResoolAdminRouter(options: ResoolRouterOptions): express.Router {
  const router = express.Router();
  const buildClient = options.clientFactory || (() => new ResoolApiClient());

  router.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    next();
  });

  if (options.rateLimitMiddleware) {
    router.use(options.rateLimitMiddleware);
  }

  // Enforce staff auth & `manageIntegrations` permission across all Resool admin routes
  router.use(options.requireAdminPermission('manageIntegrations'));

  router.get('/health', async (_req: Request, res: Response) => {
    try {
      const client = buildClient();
      const report = await client.checkHealth();
      res.status(200).json(report);
    } catch (err) {
      const safeMsg = redactResoolSecrets(err, process.env.RESOOL_API_TOKEN);
      console.error(`[Resool Route Error] ${safeMsg}`);
      res.status(500).json({
        ok: false,
        phase: 'phase1_read_only',
        status: 'error',
        configured: false,
        enabled: true,
        liveCheckAttempted: false,
        baseUrl: 'https://api.resool.io/v1',
        errorCode: 'UPSTREAM_ERROR',
        messageAr: 'تعذر تنفيذ فحص الاتصال بـ Resool على الخادم حاليًا.',
        checkedAtIso: new Date().toISOString(),
      });
    }
  });

  // Phase 1 hard lock: disallow any create/update/delete endpoints
  router.all('*', (_req: Request, res: Response) => {
    res.status(405).json({
      ok: false,
      phase: 'phase1_read_only',
      error: 'هذا المسار غير متاح في المرحلة الأولى (قراءة وتشخيص فقط).',
    });
  });

  return router;
}
