type SendSesEmailArgs = {
    to: string;
    subject: string;
    text: string;
    html?: string;
};
export declare function sendSesEmail({ to, subject, text, html }: SendSesEmailArgs): Promise<import("@aws-sdk/client-sesv2").SendEmailCommandOutput>;
export {};
