import os
import smtplib
import ssl
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart

def _get_email_html(otp: str) -> str:
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>BuildiX Verification Code</title>
</head>
<body style="margin:0;padding:0;background:#0a0a0f;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#0a0a0f;padding:40px 20px;">
    <tr>
      <td align="center">
        <table width="560" cellpadding="0" cellspacing="0" style="background:#0d0d14;border:1px solid rgba(255,255,255,0.08);border-radius:16px;overflow:hidden;max-width:560px;">
          <!-- Header -->
          <tr>
            <td style="background:linear-gradient(135deg,#7c6eff 0%,#5b4de8 100%);padding:32px;text-align:center;">
              <div style="display:inline-flex;align-items:center;gap:10px;">
                <div style="width:40px;height:40px;background:rgba(255,255,255,0.15);border-radius:10px;display:inline-flex;align-items:center;justify-content:center;">
                  <span style="color:white;font-size:20px;">⌨</span>
                </div>
                <span style="color:white;font-size:22px;font-weight:700;letter-spacing:-0.5px;">BuildiX</span>
              </div>
            </td>
          </tr>
          <!-- Body -->
          <tr>
            <td style="padding:40px 48px;">
              <h1 style="margin:0 0 8px 0;color:#fff;font-size:24px;font-weight:700;">Welcome to BuildiX</h1>
              <p style="margin:0 0 32px 0;color:#888899;font-size:15px;line-height:1.6;">
                Your verification code is ready. Enter it in the app to activate your account.
              </p>
              <!-- OTP Box -->
              <div style="background:#12121c;border:1px solid rgba(124,110,255,0.25);border-radius:12px;padding:28px;text-align:center;margin-bottom:32px;">
                <p style="margin:0 0 12px 0;color:#666680;font-size:12px;letter-spacing:2px;text-transform:uppercase;font-weight:600;">Your Verification Code</p>
                <div style="font-size:48px;font-weight:800;letter-spacing:12px;color:#7c6eff;font-family:'Courier New',monospace;line-height:1;">{otp}</div>
                <p style="margin:16px 0 0 0;color:#555568;font-size:12px;">This code expires in <strong style="color:#888899;">10 minutes</strong></p>
              </div>
              <p style="margin:0;color:#555568;font-size:13px;line-height:1.6;">
                If you did not request this code, you can safely ignore this email. Someone may have entered your email address by mistake.
              </p>
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="padding:20px 48px;border-top:1px solid rgba(255,255,255,0.05);">
              <p style="margin:0;color:#333344;font-size:12px;text-align:center;">
                © 2025 BuildiX · Secured with end-to-end encryption
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>"""

def send_otp_email(to_email: str, otp: str) -> bool:
    """
    Send OTP email. Falls back to console print if OTP_DEV_MODE=true or SMTP not configured.
    Returns True on success, False on failure.
    """
    dev_mode = os.getenv("OTP_DEV_MODE", "true").lower() == "true"
    smtp_host = os.getenv("SMTP_HOST", "")
    smtp_user = os.getenv("SMTP_USER", "")
    smtp_password = os.getenv("SMTP_PASSWORD", "")

    if dev_mode or not smtp_host or not smtp_user or not smtp_password:
        # Dev mode: print OTP to console (ASCII-safe for Windows terminals)
        border = "=" * 55
        print(f"\n{border}", flush=True)
        print(f"  [OTP EMAIL]  DEV MODE - no real email sent", flush=True)
        print(f"{border}", flush=True)
        print(f"  To      : {to_email}", flush=True)
        print(f"  Subject : BuildiX Verification Code", flush=True)
        print(f"  OTP     : {otp}", flush=True)
        print(f"  Expires : 10 minutes", flush=True)
        print(f"{border}\n", flush=True)
        return True

    # Real SMTP sending
    try:
        smtp_port = int(os.getenv("SMTP_PORT", "587"))
        smtp_from = os.getenv("SMTP_FROM", smtp_user)

        msg = MIMEMultipart("alternative")
        msg["Subject"] = "BuildiX Verification Code"
        msg["From"] = f"BuildiX <{smtp_from}>"
        msg["To"] = to_email

        # Plain text fallback
        text_body = (
            f"Welcome to BuildiX.\n\n"
            f"Your verification code is: {otp}\n\n"
            f"This code expires in 10 minutes.\n\n"
            f"If you did not request this code, please ignore this email."
        )
        msg.attach(MIMEText(text_body, "plain"))
        msg.attach(MIMEText(_get_email_html(otp), "html"))

        context = ssl.create_default_context()
        with smtplib.SMTP(smtp_host, smtp_port) as server:
            server.ehlo()
            server.starttls(context=context)
            server.login(smtp_user, smtp_password)
            server.sendmail(smtp_from, to_email, msg.as_string())
        return True
    except Exception as e:
        print(f"[EMAIL ERROR] Failed to send OTP email to {to_email}: {e}", flush=True)
        return False
