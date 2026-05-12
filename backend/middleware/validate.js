import ApiError from '../utils/ApiError.js';

const validate = (schema, source = 'body') => (req, _res, next) => {
  const result = schema.safeParse(req[source]);
  if (!result.success) {
    const details = result.error.errors.map((error) => ({
      path: error.path.join('.'),
      message: error.message
    }));
    throw new ApiError(422, 'Validation failed', details);
  }

  req[source] = result.data;
  next();
};

export default validate;
