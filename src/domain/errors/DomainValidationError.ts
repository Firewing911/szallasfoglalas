export class DomainValidationError extends Error {
  constructor(
    message: string,
    public readonly field?: string,
  ) {
    super(message);
    this.name = "DomainValidationError";
    Object.setPrototypeOf(this, DomainValidationError.prototype);
  }
}
