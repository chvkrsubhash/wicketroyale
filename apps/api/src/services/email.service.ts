import { Resend } from 'resend';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';

const resend = env.RESEND_API_KEY ? new Resend(env.RESEND_API_KEY) : null;

export async function sendTransactionalEmail(params: {
  to: string;
  subject: string;
  html: string;
}): Promise<{ delivered: boolean; mode: 'resend' | 'dev-log' }> {
  if (!resend) {
    logger.info(
      { to: params.to, subject: params.subject },
      'RESEND_API_KEY not configured — transactional email logged locally'
    );
    return { delivered: true, mode: 'dev-log' };
  }

  try {
    await resend.emails.send({
      from: env.EMAIL_FROM,
      to: params.to,
      subject: params.subject,
      html: params.html,
    });
    return { delivered: true, mode: 'resend' };
  } catch (error) {
    logger.error({ err: error, to: params.to }, 'Failed to send email via Resend');
    return { delivered: false, mode: 'resend' };
  }
}

