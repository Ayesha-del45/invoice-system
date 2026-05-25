import jwt from 'jsonwebtoken';
import UserRepository from '../repositories/UserRepository.js';

class AuthService {
  // Generate Access Token (short-lived, e.g. 15 mins)
  generateAccessToken(user) {
    return jwt.sign(
      { id: user._id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_ACCESS_EXPIRY || '15m' }
    );
  }

  // Generate Refresh Token (long-lived, e.g. 7 days)
  generateRefreshToken(user) {
    return jwt.sign(
      { id: user._id },
      process.env.JWT_REFRESH_SECRET,
      { expiresIn: process.env.JWT_REFRESH_EXPIRY || '7d' }
    );
  }

  // Login business logic
  async login(email, password) {
    const user = await UserRepository.findByEmail(email);
    if (!user) {
      throw new Error('Invalid email or password');
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      throw new Error('Invalid email or password');
    }

    const accessToken = this.generateAccessToken(user);
    const refreshToken = this.generateRefreshToken(user);

    // Save refresh token to user record
    await UserRepository.updateRefreshToken(user._id, refreshToken);

    return {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
      accessToken,
      refreshToken,
    };
  }

  // Refresh Token Flow
  async refreshAccessToken(token) {
    if (!token) {
      throw new Error('Refresh token is required');
    }

    try {
      // Decode and verify refresh token
      const decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
      
      const user = await UserRepository.findById(decoded.id);
      if (!user || user.refreshToken !== token) {
        throw new Error('Invalid refresh token');
      }

      // Generate a brand new access token
      const accessToken = this.generateAccessToken(user);

      return {
        accessToken,
      };
    } catch (error) {
      throw new Error('Token expired or invalid. Please log in again.');
    }
  }

  // Logout / Terminate Session
  async logout(userId) {
    await UserRepository.clearRefreshToken(userId);
    return { message: 'Logged out successfully' };
  }
}

export default new AuthService();
