import { z } from "zod";

const EnvSchema = z.object({
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required").optional(),
  DIRECT_URL: z.string().min(1).optional(),
  SUPABASE_URL: z.string().url("SUPABASE_URL must be a valid URL"),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(10, "SUPABASE_SERVICE_ROLE_KEY is required"),
  SUPABASE_WEBHOOK_SECRET: z.string().min(8, "SUPABASE_WEBHOOK_SECRET is required").optional(),
  PAYU_KEY: z.string().optional(),
  PAYU_SALT: z.string().optional(),
  PAYU_BASE_URL: z.string().url().optional(),
  RESEND_API_KEY: z.string().optional(),
  EMAIL_FROM: z.string().optional(),
  TRUSTED_ORIGINS: z.string().optional(),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
});

export type EnvConfig = z.infer<typeof EnvSchema>;

let validatedEnv: EnvConfig | null = null;

export function validateEnv(): EnvConfig {
  if (validatedEnv) return validatedEnv;

  // In test environment, provide sensible defaults for missing vars so unit tests run
  const isTest = process.env.NODE_ENV === "test";

  const envData = {
    DATABASE_URL: process.env.DATABASE_URL,
    DIRECT_URL: process.env.DIRECT_URL,
    SUPABASE_URL: process.env.SUPABASE_URL || (isTest ? "https://test.supabase.co" : undefined),
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY || (isTest ? "test_service_role_key_for_testing_purposes" : undefined),
    SUPABASE_WEBHOOK_SECRET: process.env.SUPABASE_WEBHOOK_SECRET,
    PAYU_KEY: process.env.PAYU_KEY,
    PAYU_SALT: process.env.PAYU_SALT,
    PAYU_BASE_URL: process.env.PAYU_BASE_URL,
    RESEND_API_KEY: process.env.RESEND_API_KEY,
    EMAIL_FROM: process.env.EMAIL_FROM,
    TRUSTED_ORIGINS: process.env.TRUSTED_ORIGINS,
    NODE_ENV: (process.env.NODE_ENV as any) || "development",
  };

  const result = EnvSchema.safeParse(envData);
  if (!result.success) {
    const formatted = result.error.format();
    console.error("[CRITICAL FATAL] Environment validation failed at startup:", JSON.stringify(formatted, null, 2));
    throw new Error(`Production Environment Configuration Invalid: ${result.error.issues.map(i => `${i.path.join('.')}: ${i.message}`).join(', ')}`);
  }

  validatedEnv = result.data;
  return validatedEnv;
}
