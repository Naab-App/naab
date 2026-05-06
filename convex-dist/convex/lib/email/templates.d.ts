type VerificationCodeEmailParams = {
    code: string;
    firstName?: string;
};
export declare function createVerificationCodeEmail({ code, firstName }: VerificationCodeEmailParams): {
    subject: string;
    text: string;
    html: string;
};
export {};
