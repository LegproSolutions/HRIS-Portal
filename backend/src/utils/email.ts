import nodemailer from 'nodemailer';

const getSmtpSettings = () => {
  const smtpHost = process.env.SMTP_HOST?.trim();
  const smtpPort = Number(process.env.SMTP_PORT);
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS;

  if (!smtpHost || !Number.isInteger(smtpPort) || smtpPort < 1 || smtpPort > 65535 || !smtpUser || !smtpPass) {
    throw new Error('SMTP configuration is incomplete or invalid. Configure SMTP_HOST, SMTP_PORT, SMTP_USER, and SMTP_PASS.');
  }

  const sender = process.env.SMTP_FROM?.trim() || smtpUser;
  const address = sender.match(/<([^<>]+)>/)?.[1]?.trim() || sender;
  if (!/^[^\s@<>]+@[^\s@<>]+$/.test(address)) {
    throw new Error('SMTP_FROM must be a valid email address, or left unset to use SMTP_USER.');
  }

  const senderName = process.env.SMTP_FROM_NAME?.trim() || 'LEGPRO HRIS';
  const auth = { user: smtpUser, pass: smtpPass };
  const transporter = smtpHost.toLowerCase().includes('gmail.com')
    ? nodemailer.createTransport({ service: 'gmail', auth })
    : nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpPort === 465,
        auth,
      });

  return { transporter, from: { name: senderName, address } };
};

const getConfiguredFrontendUrl = () => {
  const configuredUrl = process.env.FRONTEND_URL?.trim();
  if (!configuredUrl) {
    throw new Error('FRONTEND_URL must be configured before sending password reset emails.');
  }

  let frontendUrl: URL;
  try {
    frontendUrl = new URL(configuredUrl);
  } catch {
    throw new Error('FRONTEND_URL must be a valid absolute URL.');
  }

  if (!['http:', 'https:'].includes(frontendUrl.protocol)) {
    throw new Error('FRONTEND_URL must use HTTP or HTTPS.');
  }
  if (process.env.NODE_ENV === 'production' && frontendUrl.protocol !== 'https:') {
    throw new Error('FRONTEND_URL must use HTTPS in production.');
  }

  return frontendUrl;
};

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, character => {
  const entities: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  };
  return entities[character];
});

export const sendWelcomeEmail = async (
  email: string,
  employeeName: string,
  tempPassword: string
): Promise<{ messageId: string; response: string }> => {
  const subject = 'Your employee account invitation from LEGPRO HRIS';
  const configuredFrontendUrl = process.env.FRONTEND_URL?.trim();
  if (process.env.NODE_ENV === 'production' && !configuredFrontendUrl) {
    throw new Error('FRONTEND_URL must be configured to the public employee portal before sending invitations.');
  }
  const frontendUrl = (configuredFrontendUrl || 'http://localhost:5173').replace(/\/+$/, '');
  let portalUrl: URL;
  try {
    portalUrl = new URL(frontendUrl);
  } catch {
    throw new Error('FRONTEND_URL must be a valid absolute URL.');
  }
  if (process.env.NODE_ENV === 'production' && portalUrl.protocol !== 'https:') {
    throw new Error('FRONTEND_URL must use HTTPS in production.');
  }
  const loginUrl = new URL(`${frontendUrl}/login`).toString();
  const displayName = employeeName || 'Employee';
  const htmlName = escapeHtml(displayName);
  const htmlEmail = escapeHtml(email);
  const htmlPassword = escapeHtml(tempPassword);
  const htmlLoginUrl = escapeHtml(loginUrl);
  const body = `Hello ${displayName},

Your employee account has been created by your HR administrator. Use the details below to sign in to LEGPRO HRIS.

Sign-in details

Email: ${email}
Temporary password: ${tempPassword}
Sign in: ${loginUrl}

The temporary password expires in 24 hours. After signing in, choose a new password and complete your onboarding profile.

If you were not expecting this account, contact your HR administrator.

Regards,
Human Resources
LEGPRO HRIS`;

  const html = `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:24px;background:#f4f6f8;font-family:Arial,Helvetica,sans-serif;color:#243041">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e3e8ee;border-radius:8px">
      <tr>
        <td style="padding:32px">
          <p style="margin:0 0 8px;color:#526174;font-size:13px;font-weight:600;letter-spacing:.04em">LEGPRO HRIS</p>
          <h1 style="margin:0 0 20px;font-size:22px;line-height:1.35;color:#172334">Your employee account is ready</h1>
          <p style="margin:0 0 16px;font-size:15px;line-height:1.6">Hello ${htmlName},</p>
          <p style="margin:0 0 22px;font-size:15px;line-height:1.6">Your HR administrator created an employee account for you. Use the sign-in details below to access LEGPRO HRIS.</p>
          <table role="presentation" cellspacing="0" cellpadding="0" style="width:100%;margin:0 0 22px;background:#f7f9fb;border:1px solid #e3e8ee;border-radius:6px">
            <tr><td style="padding:16px 18px;font-size:14px;line-height:1.8">
              <strong>Email:</strong> ${htmlEmail}<br>
              <strong>Temporary password:</strong> ${htmlPassword}
            </td></tr>
          </table>
          <p style="margin:0 0 22px">
            <a href="${htmlLoginUrl}" style="display:inline-block;padding:12px 20px;background:#244b75;border-radius:5px;color:#ffffff;text-decoration:none;font-size:14px;font-weight:600">Sign in to LEGPRO HRIS</a>
          </p>
          <p style="margin:0 0 14px;font-size:13px;line-height:1.6;color:#526174">The temporary password expires in 24 hours. After signing in, choose a new password and complete your onboarding profile.</p>
          <p style="margin:0;font-size:13px;line-height:1.6;color:#526174">If you were not expecting this account, contact your HR administrator.</p>
          <p style="margin:24px 0 0;font-size:13px;line-height:1.6;color:#526174">Regards,<br>Human Resources<br>LEGPRO HRIS</p>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  // Check for SMTP config in environment variables
  const smtpHost = process.env.SMTP_HOST;
  const smtpPort = process.env.SMTP_PORT;
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;

  if (!smtpHost || !smtpPort || !smtpUser || !smtpPass) {
    throw new Error('SMTP configuration is incomplete. Set SMTP_HOST, SMTP_PORT, SMTP_USER, and SMTP_PASS.');
  }

  const configuredFrom = process.env.SMTP_FROM?.trim() || smtpUser;
  const senderAddress = configuredFrom.match(/<([^<>]+)>/)?.[1]?.trim() || configuredFrom;
  if (!/^[^\s@<>]+@[^\s@<>]+$/.test(senderAddress)) {
    throw new Error('SMTP_FROM must be a valid email address, or left unset to use SMTP_USER.');
  }
  const senderName = process.env.SMTP_FROM_NAME?.trim() || 'LEGPRO HRIS';

  const transportConfig: any = {
    host: smtpHost,
    port: parseInt(smtpPort, 10),
    secure: smtpPort === '465',
    auth: {
      user: smtpUser,
      pass: smtpPass,
    },
  };

  if (smtpHost.toLowerCase().includes('gmail.com')) {
    delete transportConfig.host;
    delete transportConfig.port;
    delete transportConfig.secure;
    transportConfig.service = 'gmail';
  }

  const transporter = nodemailer.createTransport(transportConfig);
  const info = await transporter.sendMail({
    from: { name: senderName, address: senderAddress },
    replyTo: { name: senderName, address: senderAddress },
    to: email,
    subject,
    text: body,
    html,
  });

  if (!info.accepted?.length) {
    throw new Error(info.response || 'SMTP did not accept the invitation recipient.');
  }

  return {
    messageId: info.messageId,
    response: info.response,
  };
};

export const sendPasswordResetEmail = async (
  email: string,
  employeeName: string,
  token: string
): Promise<void> => {
  const resetUrl = getConfiguredFrontendUrl();
  resetUrl.pathname = `${resetUrl.pathname.replace(/\/+$/, '')}/reset-password`.replace(/^\/\//, '/');
  resetUrl.search = '';
  resetUrl.hash = '';
  resetUrl.searchParams.set('token', token);

  const displayName = employeeName || 'Employee';
  const safeName = escapeHtml(displayName);
  const safeResetUrl = escapeHtml(resetUrl.toString());
  const { transporter, from } = getSmtpSettings();
  const info = await transporter.sendMail({
    from,
    to: email,
    subject: 'Reset your LEGPRO HRIS password',
    text: `Hello ${displayName},\n\nUse the link below to reset your password. This link expires in 1 hour and can only be used once.\n\n${resetUrl.toString()}\n\nIf you did not request a password reset, you can ignore this email.`,
    html: `<!doctype html><html lang="en"><body><p>Hello ${safeName},</p><p>Use the link below to reset your LEGPRO HRIS password. This link expires in 1 hour and can only be used once.</p><p><a href="${safeResetUrl}">Reset password</a></p><p>If you did not request a password reset, you can ignore this email.</p></body></html>`,
  });

  if (!info.accepted?.length) {
    throw new Error('SMTP did not accept the password reset recipient.');
  }
};

export const sendOfferLetterEmail = async (
  email: string,
  candidateName: string,
  designation: string,
  companyName: string,
  offerLetterUrl: string,
  id: string
) => {
  const subject = `Offer Letter – ${designation} at ${companyName}`;
  const body = `Hello ${candidateName},

We are pleased to offer you the position of ${designation} at ${companyName}!

Your offer letter has been generated. Please download it by clicking the link below:

Download PDF: ${offerLetterUrl}

Please respond to this offer using one of the links below:
I Accept the Offer: http://localhost:5173/offer-letters/${id}/respond?choice=accept
Thank You for Your Offer: http://localhost:5173/offer-letters/${id}/respond?choice=thankyou
I Am Not Interested: http://localhost:5173/offer-letters/${id}/respond?choice=reject

Thank you,
HR Team
${companyName}`;

  const html = `<p>Hello <strong>${candidateName}</strong>,</p>
<p>We are pleased to offer you the position of <strong>${designation}</strong> at <strong>${companyName}</strong>!</p>
<p>Your offer letter has been generated. Please download your offer letter by clicking the button below:</p>
<p style="margin: 24px 0;">
  <a href="${offerLetterUrl}" style="background-color: #6366F1; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block; box-shadow: 0 4px 6px rgba(99,102,241,0.2);">
    Click here to Download pdf
  </a>
</p>
<p style="margin: 24px 0; text-align: left;">
  <a href="http://localhost:5173/offer-letters/${id}/respond?choice=accept" style="background-color: white; color: #1E3A8A; padding: 10px 20px; text-decoration: none; border: 1px solid #CBD5E1; border-radius: 8px; font-weight: 500; font-size: 14px; display: inline-block; margin-right: 12px;">I accept the offer.</a>
  <a href="http://localhost:5173/offer-letters/${id}/respond?choice=thankyou" style="background-color: white; color: #1E3A8A; padding: 10px 20px; text-decoration: none; border: 1px solid #CBD5E1; border-radius: 8px; font-weight: 500; font-size: 14px; display: inline-block; margin-right: 12px;">Thank you for your offer.</a>
  <a href="http://localhost:5173/offer-letters/${id}/respond?choice=reject" style="background-color: white; color: #1E3A8A; padding: 10px 20px; text-decoration: none; border: 1px solid #CBD5E1; border-radius: 8px; font-weight: 500; font-size: 14px; display: inline-block;">I am not interested.</a>
</p>
<p>Thank you,</p>
<p><strong>HR Team</strong><br><strong>${companyName}</strong></p>`;

  const smtpHost = process.env.SMTP_HOST;
  const smtpPort = process.env.SMTP_PORT;
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;
  const smtpFrom = process.env.SMTP_FROM || 'no-reply@yourcompany.com';

  if (smtpHost && smtpPort && smtpUser && smtpPass) {
    try {
      const transportConfig: any = {
        host: smtpHost,
        port: parseInt(smtpPort, 10),
        secure: smtpPort === '465',
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      };

      if (smtpHost.toLowerCase().includes('gmail.com')) {
        delete transportConfig.host;
        delete transportConfig.port;
        delete transportConfig.secure;
        transportConfig.service = 'gmail';
      }

      const transporter = nodemailer.createTransport(transportConfig);

      await transporter.sendMail({
        from: smtpFrom,
        to: email,
        subject: subject,
        text: body,
        html: html,
      });

      console.log(`[Email Service] Offer letter email successfully sent to ${email}`);
    } catch (error) {
      console.error(`[Email Service] Failed to send offer letter email to ${email}:`, error);
      throw error;
    }
  } else {
    console.log(`
======================================================================
[LOCAL DEV EMAIL LOG - OFFER LETTER]
To: ${email}
Subject: ${subject}
----------------------------------------------------------------------
${body}
======================================================================
`);
  }
};

