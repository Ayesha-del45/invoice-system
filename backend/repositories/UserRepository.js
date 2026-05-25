import User from '../models/User.js';

class UserRepository {
  async findById(id) {
    return await User.findById(id);
  }

  async findByEmail(email) {
    return await User.findOne({ email });
  }

  async create(userData) {
    const user = new User(userData);
    return await user.save();
  }

  async updateRefreshToken(userId, token) {
    return await User.findByIdAndUpdate(
      userId,
      { refreshToken: token },
      { new: true }
    );
  }

  async clearRefreshToken(userId) {
    return await User.findByIdAndUpdate(
      userId,
      { refreshToken: null },
      { new: true }
    );
  }

  async findAllAgents() {
    return await User.find({ role: 'field_agent' }).select('-password');
  }
}

export default new UserRepository();
