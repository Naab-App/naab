export interface SubmitWaitlistApplicationBody {
  firstName?: string;
  lastName?: string;
  email: string;
}

export interface SubmitWaitlistApplicationResponse {
  success: true;
  data: { received: true };
  timestamp: string;
}
