import logging
import smtplib
from email.message import EmailMessage

from app.config import settings
from app.models import TimeCapsule, User

logger = logging.getLogger(__name__)


def _smtp_configured() -> bool:
    return bool(settings.smtp_host and settings.smtp_from)


def send_time_capsule_ready_email(user: User, capsule: TimeCapsule) -> bool:
    if not user.email:
        logger.info("Skip time capsule email for user %s: no email", user.id)
        return False

    if not _smtp_configured():
        logger.info(
            "SMTP not configured — time capsule %s ready for %s (logged only)",
            capsule.id,
            user.email,
        )
        return True

    link = f"{settings.app_public_url.rstrip('/')}/time-capsule"
    subject = "你的时间胶囊已到期 · Stellar Memories"
    body = (
        f"你好 {user.nickname or user.email}，\n\n"
        f"你在 {capsule.created_at.strftime('%Y-%m-%d')} 封存的时间胶囊「{capsule.title}」已到期。\n"
        f"点击链接打开：{link}\n\n"
        "星尘正在等待破碎，未来信即将揭晓。\n"
        "— 星忆录"
    )

    msg = EmailMessage()
    msg["Subject"] = subject
    msg["From"] = settings.smtp_from
    msg["To"] = user.email
    msg.set_content(body)

    try:
        with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=15) as server:
            server.starttls()
            if settings.smtp_user:
                server.login(settings.smtp_user, settings.smtp_password)
            server.send_message(msg)
        return True
    except Exception:
        logger.exception("Failed to send time capsule email to %s", user.email)
        return False
