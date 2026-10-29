export default () => ({
  isTest: process.env.NODE_ENV === 'test',
  isProduction: process.env.NODE_ENV === 'production',
  isDev: !process.env.NODE_ENV || process.env.NODE_ENV === 'development',
  port: process.env.PORT ? parseInt(process.env.PORT) : 4000,
  database: {
    host: process.env.POSTGRES_HOST,
    port: process.env.POSTGRES_PORT ? parseInt(process.env.POSTGRES_PORT) : 5432,
    username: process.env.POSTGRES_USER,
    password: process.env.POSTGRES_PASSWORD,
    databaseName: process.env.POSTGRES_NAME,
  },
  jwt: {
    secret: process.env.JWT_SECRET,
    refreshSecret: process.env.JWT_REFRESH_SECRET,
    eventSecret: process.env.JWT_EVENT_SECRET,
  },
  s3: {
    region: process.env.AWS_S3_REGION,
    accessKeyId: process.env.AWS_S3_KEY,
    secretAccessKey: process.env.AWS_S3_SECRET,
    assetsBucket: process.env.AWS_S3_ASSETS_BUCKET,
  },
  sqs: {
    prefix: process.env.AWS_SQS_PREFIX,
    region: process.env.AWS_SQS_REGION,
    accessKeyId: process.env.AWS_SQS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SQS_SECRET_ACCESS_KEY,
  },
  crypto: {
    key: process.env.CRYPTO_KEY,
  },
  newRelic: {
    appName: process.env.NEW_RELIC_APP_NAME,
    key: process.env.NEW_RELIC_LICENSE_KEY,
    logUrl: process.env.NEW_RELIC_LOG_URL,
  },
  stripe: {
    secretKey: process.env.STRIPE_SECRET_KEY,
    webhookSecret: process.env.STRIPE_WEBHOOK_SECRET,
    successUrl: process.env.SUCCESS_EVENT_PAYMENT_URL,
  },
  app: {
    /** Base do front (usada para montar o magic link). */
    frontendUrl: process.env.FRONTEND_URL || 'https://qinstante.com.br',
  },
  trial: {
    /** Liga o cadastro só com e-mail e o CTA de evento trial da home. Só ligar com a entrega de e-mail verificada. */
    signupEnabled: process.env.TRIAL_SIGNUP_ENABLED === 'true',
  },
  mail: {
    host: process.env.SMTP_HOST,
    port: process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT) : 587,
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
    from: process.env.MAIL_FROM || 'Qinstante <no-reply@qinstante.com.br>',
  },
});
