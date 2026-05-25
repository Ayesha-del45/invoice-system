import jwt from 'jsonwebtoken';
import UserRepository from '../repositories/UserRepository.js';

// Protect routes - ensure user is authenticated via JWT access token
export const protect = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    try {
      // Get token from header
      token = req.headers.authorization.split(' ')[1];

      // Verify token
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      // Get user from DB via Repository
      req.user = await UserRepository.findById(decoded.id);

      if (!req.user) {
        res.status(401);
        return next(new Error('Not authorized, user not found'));
      }

      next();
    } catch (error) {
      console.error('Token validation error:', error);
      res.status(401);
      
      if (error.name === 'TokenExpiredError') {
        return next(new Error('Token expired')); // Will trigger client refresh flow
      }
      
      return next(new Error('Not authorized, token failed'));
    }
  }

  if (!token) {
    res.status(401);
    return next(new Error('Not authorized, no token provided'));
  }
};

// Check if user role matches allowed roles
export const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      res.status(401);
      return next(new Error('Not authorized'));
    }

    if (!roles.includes(req.user.role)) {
      res.status(403);
      return next(new Error(`Role [${req.user.role}] is not authorized to access this resource`));
    }

    next();
  };
};
