import "dotenv/config";

process.env.DATABASE_URL = process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL;
process.env.ENCRYPTION_KEY ??= "0".repeat(64);
process.env.SIGNING_SECRET ??= "test-signing-secret-at-least-32-chars-long";
process.env.LOG_LEVEL = "silent";
process.env.EMAIL_TRANSPORT = "log";
process.env.STORAGE_LOCAL_DIR = `${process.env.TMPDIR ?? "/tmp"}/kairn-test-storage`;
process.env.STRIPE_WEBHOOK_SECRET ??= "whsec_local_test_only";
