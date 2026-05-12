import ApiError from '../utils/ApiError.js';

const windowMs = 15 * 60 * 1000; // 15 minutes
const maxRequests = 100;
const rateLimits = new Map();

export const rateLimiter = (req, _res, next) => {
  const ip = req.ip || req.connection.remoteAddress;
  const now = Date.now();
  
  if (!rateLimits.has(ip)) {
    rateLimits.set(ip, { count: 1, resetTime: now + windowMs });
    return next();
  }

  const record = rateLimits.get(ip);
  if (now > record.resetTime) {
    record.count = 1;
    record.resetTime = now + windowMs;
    return next();
  }

  if (record.count >= maxRequests) {
    throw new ApiError(429, 'Too many requests, please try again later.');
  }

  record.count += 1;
  next();
};

export const authRateLimiter = (req, _res, next) => {
  const ip = req.ip || req.connection.remoteAddress;
  const now = Date.now();
  const authWindowMs = 15 * 60 * 1000; // 15 minutes
  const authMaxRequests = 10; // Stricter for auth routes
  
  if (!rateLimits.has(`auth_${ip}`)) {
    rateLimits.set(`auth_${ip}`, { count: 1, resetTime: now + authWindowMs });
    return next();
  }

  const record = rateLimits.get(`auth_${ip}`);
  if (now > record.resetTime) {
    record.count = 1;
    record.resetTime = now + authWindowMs;
    return next();
  }

  if (record.count >= authMaxRequests) {
    throw new ApiError(429, 'Too many login attempts, please try again later.');
  }

  record.count += 1;
  next();
};
