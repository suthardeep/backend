export interface AppConfig {
  port: number;
  environment: string;
  corsOrigin: string;
}

export interface DatabaseConfig {
  host: string;
  port: number;
  username: string;
  password: string;
  database: string;
  loadentities: boolean;
  synchronize: boolean;
  logging: boolean;
}

export interface JwtConfig {
  secret: string;
  expiresIn: string;
}

export interface AuthConfig {
  bcryptRounds: number;
  otpExpiry: number;
}

export interface SsoConfig {
  baseUrl: string;
  keycloakBaseUrl: string;
  realm: string;
}

export interface Configuration {
  app: AppConfig;
  database: DatabaseConfig;
  jwt: JwtConfig;
  auth: AuthConfig;
  sso: SsoConfig;
}
