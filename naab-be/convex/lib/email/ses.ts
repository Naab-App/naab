import { SESv2Client, SendEmailCommand } from '@aws-sdk/client-sesv2';
import { AppError, ERROR_CODES } from '../errors';

type SendSesEmailArgs = {
  to: string;
  subject: string;
  text: string;
  html?: string;
};

function sesEnv(name: string) {
  const value = process.env[name]?.trim();
  if (!value) throw new AppError(ERROR_CODES.SES_NOT_CONFIGURED);
  return value;
}

const part = (Data: string) => ({ Charset: 'UTF-8' as const, Data });

export async function sendSesEmail({
  to,
  subject,
  text,
  html
}: SendSesEmailArgs) {
  const client = new SESv2Client({
    region: sesEnv('AWS_SES_REGION'),
    credentials: {
      accessKeyId: sesEnv('AWS_SES_ACCESS_KEY_ID'),
      secretAccessKey: sesEnv('AWS_SES_SECRET_ACCESS_KEY')
    }
  });

  try {
    await client.send(
      new SendEmailCommand({
        FromEmailAddress: sesEnv('AWS_SES_FROM_EMAIL'),
        Destination: { ToAddresses: [to] },
        Content: {
          Simple: {
            Subject: part(subject),
            Body: {
              Text: part(text),
              ...(html ? { Html: part(html) } : {})
            }
          }
        }
      })
    );
  } catch {
    throw new AppError(ERROR_CODES.EMAIL_DELIVERY_FAILED);
  }
}
