import asyncio
import html
import smtplib
from datetime import datetime, timezone, timedelta
from email.message import EmailMessage
from typing import Optional
import httpx
from app.core.config import settings
from app.core.logging import logger

IST = timezone(timedelta(hours=5, minutes=30))


def _send_via_smtp(recipient: str, subject: str, html_body: str, text_body: str) -> None:
    msg = EmailMessage()
    msg["Subject"] = subject
    msg["From"] = settings.EMAIL_FROM or settings.SMTP_USER
    msg["To"] = recipient
    msg.set_content(text_body)
    msg.add_alternative(html_body, subtype="html")

    if settings.SMTP_USE_SSL or settings.SMTP_PORT == 465:
        with smtplib.SMTP_SSL(settings.SMTP_HOST, settings.SMTP_PORT, timeout=15) as server:
            if settings.SMTP_USER and settings.SMTP_PASSWORD:
                server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
            server.send_message(msg)
    else:
        with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=15) as server:
            server.ehlo()
            server.starttls()
            server.ehlo()
            if settings.SMTP_USER and settings.SMTP_PASSWORD:
                server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
            server.send_message(msg)


async def send_email(
    recipient: str, subject: str, html_body: str, text_body: str
) -> bool:
    """Send an email via Resend HTTPS API (preferred on Render) or SMTP TLS."""
    recipient = (recipient or "").strip()
    if not recipient:
        return False

    if settings.RESEND_API_KEY:
        sender = settings.EMAIL_FROM or "Brotherhood School <onboarding@resend.dev>"
        try:
            async with httpx.AsyncClient(timeout=15) as client:
                resp = await client.post(
                    "https://api.resend.com/emails",
                    headers={
                        "Authorization": f"Bearer {settings.RESEND_API_KEY}",
                        "Content-Type": "application/json",
                    },
                    json={
                        "from": sender,
                        "to": [recipient],
                        "subject": subject,
                        "html": html_body,
                        "text": text_body,
                    },
                )
            if 200 <= resp.status_code < 300:
                logger.info(f"Email alert delivered via Resend to {recipient}.")
                return True
            logger.error(f"Resend API failed ({resp.status_code}): {resp.text}")
        except Exception as exc:
            logger.error(f"Resend email error: {str(exc)}")

    if settings.SMTP_HOST and settings.SMTP_USER and settings.SMTP_PASSWORD:
        try:
            await asyncio.to_thread(
                _send_via_smtp, recipient, subject, html_body, text_body
            )
            logger.info(f"Email alert delivered via SMTP to {recipient}.")
            return True
        except Exception as exc:
            logger.error(f"SMTP email error: {str(exc)}")
            return False

    logger.warning(
        f"Login alert email to {recipient} skipped: configure RESEND_API_KEY or SMTP_HOST/SMTP_USER/SMTP_PASSWORD."
    )
    return False


async def send_login_alert_email(
    admin_name: str,
    admin_email: str,
    admin_role: str,
    client_ip: Optional[str] = None,
) -> bool:
    """Send an instant security alert email whenever an admin signs into /admin."""
    target = (settings.LOGIN_ALERT_EMAIL or "").strip()
    if not target:
        return False

    now_ist = datetime.now(IST).strftime("%d %b %Y, %I:%M:%S %p IST")
    safe_name = html.escape(admin_name or "Admin")
    safe_email = html.escape(admin_email)
    safe_role = html.escape(admin_role)
    safe_ip = html.escape(client_ip or "Unknown")

    subject = f"[Brotherhood Admin Alert] Sign-in by {admin_name} ({admin_email})"
    text_body = (
        f"Brotherhood School Admin Login Alert\n"
        f"------------------------------------\n"
        f"Admin Name : {admin_name}\n"
        f"Admin Email: {admin_email}\n"
        f"Role       : {admin_role}\n"
        f"Time       : {now_ist}\n"
        f"IP Address : {client_ip or 'Unknown'}\n\n"
        f"If this login was not authorized, sign in immediately and remove the account or change passwords."
    )
    html_body = f"""
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; border: 1px solid #d4af37; border-radius: 12px; overflow: hidden;">
      <div style="background: #05140b; color: #f9e596; padding: 18px 24px;">
        <h2 style="margin: 0; font-size: 18px;">Brotherhood School — Admin Sign-In Alert</h2>
      </div>
      <div style="padding: 22px 24px; background: #ffffff; color: #1c2e24;">
        <p style="margin-top: 0;">An administrator signed into the School Admin Console:</p>
        <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
          <tr><td style="padding: 6px 0; font-weight: bold;">Name:</td><td>{safe_name}</td></tr>
          <tr><td style="padding: 6px 0; font-weight: bold;">Email:</td><td>{safe_email}</td></tr>
          <tr><td style="padding: 6px 0; font-weight: bold;">Role:</td><td>{safe_role}</td></tr>
          <tr><td style="padding: 6px 0; font-weight: bold;">Time:</td><td>{now_ist}</td></tr>
          <tr><td style="padding: 6px 0; font-weight: bold;">IP Address:</td><td>{safe_ip}</td></tr>
        </table>
        <p style="margin-top: 18px; font-size: 12px; color: #55695d;">
          If you did not recognize this login, sign in to the Admin Access panel and revoke or change the password immediately.
        </p>
      </div>
    </div>
    """
    return await send_email(target, subject, html_body, text_body)
