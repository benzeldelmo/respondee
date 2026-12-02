"""Sends email over SMTP when RESPONDEE_SMTP_HOST is set. Standard library only."""
import os
import smtplib
from email.message import EmailMessage


def configured() -> bool:
    return bool(os.environ.get("RESPONDEE_SMTP_HOST"))


def send(to: str, subject: str, body: str) -> bool:
    """True when the message was handed to the SMTP server."""
    if not configured():
        return False
    msg = EmailMessage()
    msg["From"] = os.environ.get("RESPONDEE_MAIL_FROM") or os.environ.get("RESPONDEE_SMTP_USER", "")
    msg["To"] = to
    msg["Subject"] = subject
    msg.set_content(body)
    try:
        with smtplib.SMTP(os.environ["RESPONDEE_SMTP_HOST"], int(os.environ.get("RESPONDEE_SMTP_PORT", "587")), timeout=15) as s:
            s.starttls()
            if os.environ.get("RESPONDEE_SMTP_USER"):
                s.login(os.environ["RESPONDEE_SMTP_USER"], os.environ.get("RESPONDEE_SMTP_PASSWORD", ""))
            s.send_message(msg)
        return True
    except (OSError, smtplib.SMTPException):
        return False
