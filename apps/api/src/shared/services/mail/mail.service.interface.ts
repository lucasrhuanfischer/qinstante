export interface SendMailInput {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export interface IMailService {
  send(input: SendMailInput): Promise<void>;
}

export const IMailServiceSymbol = Symbol('IMailService');
