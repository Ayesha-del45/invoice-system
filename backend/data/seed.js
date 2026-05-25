import dns from 'node:dns';
dns.setServers(['8.8.8.8', '1.1.1.1']);

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from '../models/User.js';

dotenv.config();

const users = [
  {
    name: 'Admin Coordinator',
    email: 'admin@fieldvisit.com',
    password: 'adminpassword123',
    role: 'admin',
  },
  {
    name: 'Field Agent A',
    email: 'agent@fieldvisit.com',
    password: 'agentpassword123',
    role: 'field_agent',
  },
];

const seedDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB for seeding...');

    // Clear existing users
    await User.deleteMany();
    console.log('Cleared existing users.');

    // Seed users
    // Note: User model pre-save hook will hash passwords automatically
    await User.create(users);
    console.log('Seeded initial users successfully!');
    
    console.log('-----------------------------------------------');
    console.log('Seeded accounts information:');
    console.log('1. Admin: admin@fieldvisit.com / adminpassword123');
    console.log('2. Agent: agent@fieldvisit.com / agentpassword123');
    console.log('-----------------------------------------------');

    process.exit(0);
  } catch (error) {
    console.error('Seeding database failed:', error);
    process.exit(1);
  }
};

seedDB();
