import AuthService from '../services/AuthService.js';
import { validateLogin } from '../validators/authValidator.js';
import UserRepository from '../repositories/UserRepository.js';

class AuthController {
  // Login Controller
  async login(req, res, next) {
    try {
      // 1. Validate request body
      const validation = validateLogin(req.body);
      if (!validation.success) {
        res.status(400);
        return next(new Error(validation.error.errors.map(e => e.message).join(', ')));
      }

      const { email, password } = req.body;
      
      // 2. Call Auth Service
      const authData = await AuthService.login(email, password);
      
      res.status(200).json(authData);
    } catch (error) {
      res.status(401);
      next(error);
    }
  }

  // Refresh Token Controller
  async refresh(req, res, next) {
    try {
      const { refreshToken } = req.body;
      const refreshData = await AuthService.refreshAccessToken(refreshToken);
      res.status(200).json(refreshData);
    } catch (error) {
      res.status(401);
      next(error);
    }
  }

  // Logout Controller
  async logout(req, res, next) {
    try {
      const result = await AuthService.logout(req.user._id);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  // Get current session user details
  async getMe(req, res, next) {
    try {
      res.status(200).json({
        id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        role: req.user.role,
      });
    } catch (error) {
      next(error);
    }
  }
}

export default new AuthController();
