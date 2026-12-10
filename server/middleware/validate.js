import { validationResult } from "express-validator";

// Runs after the rules above. If anything failed, stop and reply 400.
export default function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      message: errors.array()[0].msg,   // first problem, in plain words
      errors: errors.array(),
    });
  }
  next();
}