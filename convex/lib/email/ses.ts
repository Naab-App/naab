import { SESv2Client, SendEmailCommand } from '@aws-sdk/client-sesv2';
import { AppError, ERROR_CODES } from '../errors';

type SendSesEmailArgs = {
  to: string;
  subject: string;
  text: string;
  html?: string;
};

function isSesMessageRejectedError(error: unknown): boolean {
  if (!error || typeof error !== 'object') {
    return false;
  }

  return (error as { name?: unknown }).name === 'MessageRejected';
}

function requireEnv(name: string) {
  const value = process.env[name]?.trim();

  if (!value) {
    throw new AppError(ERROR_CODES.SES_NOT_CONFIGURED);
  }

  return value;
}

function createSesClient() {
  return new SESv2Client({
    region: requireEnv('AWS_SES_REGION'),
    credentials: {
      accessKeyId: requireEnv('AWS_SES_ACCESS_KEY_ID'),
      secretAccessKey: requireEnv('AWS_SES_SECRET_ACCESS_KEY')
    }
  });
}

export async function sendSesEmail({
  to,
  subject,
  text,
  html
}: SendSesEmailArgs) {
  const client = createSesClient();
  const command = new SendEmailCommand({
    FromEmailAddress: requireEnv('AWS_SES_FROM_EMAIL'),
    Destination: {
      ToAddresses: [to]
    },
    Content: {
      Simple: {
        Subject: {
          Charset: 'UTF-8',
          Data: subject
        },
        Body: {
          Text: {
            Charset: 'UTF-8',
            Data: text
          },
          ...(html
            ? {
                Html: {
                  Charset: 'UTF-8',
                  Data: html
                }
              }
            : {})
        }
      }
    }
  });

  try {
    return await client.send(command);
  } catch (error) {
    if (isSesMessageRejectedError(error)) {
      throw new AppError(ERROR_CODES.EMAIL_DELIVERY_FAILED);
    }

    throw error;
  }
}
