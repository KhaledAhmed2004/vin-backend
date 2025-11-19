import { Request, Response } from 'express';
import admin from '../config/firebase'; // Firebase Admin SDK
import User from '../models/user.model'; 
import jwt from 'jsonwebtoken';
import config from '../config';

export const registerUser = async (req: Request, res: Response):Promise<any> => {
  try {
    const { uid, email, name, photoURL } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ uid });
    if (existingUser) {
      return res.status(200).json({ message: 'User already exists' });
    }

    // Create new user
    const user = new User({ uid, email, name, photoURL });
    await user.save();

    res.status(201).json({ message: 'User registered successfully' });
  } catch (error) {
    console.error('Register User Error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const loginUser = async (req: Request, res: Response):Promise<any>=> {
  try {
    const { token } = req.body;

    // Verify Firebase token
    const decodedToken = await admin.auth().verifyIdToken(token);
    const { uid } = decodedToken;

    // Find user
    const user = await User.findOne({ uid });
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    console.log("env",config.nodeEnv);
    // Create your own JWT token valid for 30 minutes
    const yourToken = jwt.sign(
      { uid: user.uid, email: user.email },
      config.jwtSecret,
      { expiresIn: '30m' }
    );
    res
  .cookie('yourToken', yourToken, {
    httpOnly: true, // prevent JavaScript access
    secure: config.nodeEnv === 'production', // only HTTPS in production
    maxAge: 30 * 60 * 1000, // 30 minutes
    sameSite: 'strict',
  })
  .json({ message: 'Login successful', user });
  } catch (error) {
    console.error('Login Error:', error);
    res.status(401).json({ message: 'Invalid token' });
  }
};
export const logout = async (req: any, res: Response): Promise<any> => {
  try {
    res.clearCookie("yourToken", {
      httpOnly: true,
      secure: config.nodeEnv === "production",
      sameSite: "strict",
      path: "/", // Important: same as cookie path when set
    });

    return res.status(200).json({ message: "Logged out successfully" });
  } catch (error) {
    console.error("Logout error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};