const ApiError = require('../utils/ApiError');

const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse({
    body: req.body,
    query: req.query,
    params: req.params,
  });

  if (!result.success) {
    const formattedErrors = result.error.issues.map((issue) => ({
      path: issue.path.join('.'),
      message: issue.message,
    }));
    return next(
      new ApiError(400, 'VALIDATION_ERROR', 'Invalid request data', formattedErrors)
    );
  }

  req.validated = result.data;
  next();
};

module.exports = validate;
