export class AppError extends Error {
  constructor({
    code = "INTERNAL_ERROR",
    message = "שגיאה פנימית",
    statusCode = 500,
    fields = undefined,
    details = undefined,
  } = {}) {
    super(message);
    this.code = code;
    this.statusCode = statusCode;
    this.fields = fields;
    this.details = details;
    this.isOperational = true;
    this.name = "AppError";
  }
}
