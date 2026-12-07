import dotenv from 'dotenv';
import { z } from 'zod';
import path from 'node:path';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });
dotenv.config({ path: path.resolve(process.cwd(), '../../.env') });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  FRONTEND_URL: z.string().default('http://localhost:3000'),
  MONGODB_URI: z.string().optional().default(''),
  MONGODB_DATABASE: z.string().default('wicket_royale'),
  JWT_ACCESS_SECRET: z
    .string()
    .min(16)
    .default('dev-only-wicket-royale-access-secret-key'),
  JWT_REFRESH_SECRET: z
    .string()
    .min(16)
    .default('dev-only-wicket-royale-refresh-secret-key'),
  SESSION_SECRET: z
    .string()
    .min(16)
    .default('dev-only-wicket-royale-session-secret-key'),
  CLOUDINARY_CLOUD_NAME: z.string().optional().default(''),
  CLOUDINARY_API_KEY: z.string().optional().default(''),
  CLOUDINARY_API_SECRET: z.string().optional().default(''),
  RESEND_API_KEY: z.string().optional().default(''),
  EMAIL_FROM: z.string().default('noreply@wicketroyale.local'),
  LOG_LEVEL: z.string().default('info'),
}).superRefine((config, ctx) => {
  if (config.NODE_ENV !== 'production') return;
  for (const key of ['JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET', 'SESSION_SECRET'] as const) {
    if (config[key].startsWith('dev-only-') || config[key].startsWith('replace-with-')) {
      ctx.addIssue({ code: 'custom', path: [key], message: 'Set a private production secret' });
    }
  }
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;

