import { setupPostgresSchema } from './prisma/prisma-test-setup';

export default async function setup() {
  process.env.TRIAL_SIGNUP_ENABLED = 'true';

  await setupPostgresSchema();
}
