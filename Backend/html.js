export function htmlCode(code) {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
</head>
<body style="margin:0;padding:0;background:#f4f7fb;font-family:Arial,Helvetica,sans-serif;">

  <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 0;">
    <tr>
      <td align="center">

        <table width="600" cellpadding="0" cellspacing="0"
          style="background:#ffffff;border-radius:12px;padding:40px;border:1px solid #e5e7eb;">

          <tr>
            <td align="center">
              <h1 style="margin:0;color:#4F46E5;font-size:32px;">
                OneChat
              </h1>
            </td>
          </tr>

          <tr>
            <td style="padding-top:30px;">
              <h2 style="margin:0;color:#222;font-size:24px;">
                Password Reset Request
              </h2>
            </td>
          </tr>

          <tr>
            <td style="padding-top:20px;color:#555;font-size:16px;line-height:28px;">
              Hello,
              <br><br>
              We received a request to reset your OneChat account password.
              Use the verification code below to continue.
            </td>
          </tr>

          <tr>
            <td align="center" style="padding:35px 0;">
              <div
                style="
                  display:inline-block;
                  background:#4F46E5;
                  color:#ffffff;
                  font-size:36px;
                  font-weight:bold;
                  letter-spacing:8px;
                  padding:18px 40px;
                  border-radius:10px;
                ">
                ${code}
              </div>
            </td>
          </tr>

          <tr>
            <td style="color:#555;font-size:16px;line-height:28px;">
              This code is valid for <strong>10 minutes</strong>.
              <br><br>
              If you did not request a password reset, you can safely ignore this email.
            </td>
          </tr>

          <tr>
            <td style="padding-top:40px;">
              <hr style="border:none;border-top:1px solid #ececec;">
            </td>
          </tr>

          <tr>
            <td
              align="center"
              style="padding-top:20px;color:#777;font-size:14px;line-height:24px;">
              This is an automated email. Please do not reply.
              <br>
              © ${new Date().getFullYear()} OneChat. All rights reserved.
            </td>
          </tr>

        </table>

      </td>
    </tr>
  </table>

</body>
</html>
`;
}

export function textCode(code) {
  return `
OneChat Password Reset

Your verification code is: ${code}

This code will expire in 10 minutes.

If you didn't request this, you can ignore this email.

- OneChat Team
`;
}
