from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=(".env", "../.env", "../.env.local"), extra="ignore")

    database_url: str = ""
    direct_url: str = ""
    jwt_secret: str = "stellar-memories-dev-secret-change-in-production"
    jwt_algorithm: str = "HS256"
    jwt_expire_hours: int = 72
    jwt_refresh_expire_days: int = 30
    cors_origins: str = "http://localhost:3000,http://localhost:3001,http://127.0.0.1:3000,http://127.0.0.1:3001"
    upload_dir: str = "uploads"
    sentry_dsn: str = ""
    environment: str = "development"
    app_env: str = "production"
    seed_admin_username: str = ""
    seed_admin_password: str = ""
    cron_secret: str = ""
    smtp_host: str = ""
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_password: str = ""
    smtp_from: str = ""
    app_public_url: str = "http://localhost:3000"
    llm_api_key: str = ""
    llm_base_url: str = "https://api.openai.com/v1"
    llm_model: str = "gpt-4o-mini"

    @property
    def db_url(self) -> str:
        return self.direct_url or self.database_url


settings = Settings()
