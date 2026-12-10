// A custom error that carries an HTTP status code (400, 401, 404...)
export default class AppError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
  }
}