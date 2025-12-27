export default () => ({
  app: {
    port: parseInt(process.env.PORT || '3000', 10),
    environment: process.env.NODE_ENV || 'development',
    corsOrigins: process.env.CORS_ORIGINS
      ? process.env.CORS_ORIGINS.split(',').map((origin) => origin.trim())
      : ['*'],
  },
  database: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3307', 10),
    username: process.env.DB_USERNAME || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_DATABASE || 'aavak_v2',
    synchronize: true,
    logging: process.env.NODE_ENV === 'development',
    loadentities: process.env.DB_LOAD_ENTITIES === 'true' || true,
  },
  jwt: {
    secret: process.env.JWT_SECRET || 'aavak-secret-key',
    expiresIn: process.env.JWT_EXPIRES_IN || '24h',
  },
  auth: {
    bcryptRounds: parseInt(process.env.BCRYPT_ROUNDS || '10', 10),
    otpExpiry: parseInt(process.env.OTP_EXPIRY || '300', 10),
  },
  sso: {
    baseUrl: process.env.SSO_BASE_URL || 'http://localhost:3001/api/v1',
  },
  gateway: {
      port: parseInt(process.env.GATEWAY_PORT || '3000', 10),
    },
  rabbitmq: {
    url: process.env.RABBITMQ_URL || 'amqp://aavak:aavak123@localhost:5672',
    categoryQueue: process.env.RABBITMQ_CATEGORY_QUEUE || 'category_rpc_queue',
  },
});
