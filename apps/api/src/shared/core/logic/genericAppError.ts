interface IGenericAppError {
  message: string;
}

export default abstract class GenericAppError extends Error implements IGenericAppError {
  public message: string;

  /** Código estável e traduzível pelo cliente (ex.: EMAIL_ALREADY_EXISTS). Opcional. */
  public code?: string;

  addPrefix(text: string): void {
    this.message = `${text} ${this.message}`;
  }

  constructor(message: string, code?: string) {
    super(message);
    this.code = code;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}
