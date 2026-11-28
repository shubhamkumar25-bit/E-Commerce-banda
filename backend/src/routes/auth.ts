import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import { Admin } from '../models/Admin';
import { User } from '../models/User';
import { adminAuth, AuthRequest } from '../middleware/auth';
import { isDatabaseConnected } from '../config/database';

const router = Router();
const adminLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many login attempts. Try again later.' }
});
const customerAuthLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many authentication attempts. Try again later.' }
});

router.post('/register', customerAuthLimiter, async (req: Request, res: Response): Promise<void> => {
  try {
    if (!isDatabaseConnected()) {
      res.status(503).json({ success: false, message: 'Database connection unavailable.' });
      return;
    }

    const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const mobile = typeof req.body.mobile === 'string' ? req.body.mobile.trim() : '';
    const password = typeof req.body.password === 'string' ? req.body.password : '';

    if (name.length < 2 || name.length > 80 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      mobile.length < 8 || mobile.length > 20 || !/^[+()\d -]+$/.test(mobile) ||
      password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) {
      res.status(400).json({ success: false, message: 'Enter a valid name, email, mobile number, and password (8–72 characters).' });
      return;
    }

    const existingAccount = await User.findOne({ email, isGuest: false });
    if (existingAccount) {
      res.status(409).json({ success: false, message: 'An account with this email already exists. Please sign in.' });
      return;
    }

    const user = await User.create({
      name,
      email,
      mobile,
      passwordHash: await bcrypt.hash(password, 12),
      isGuest: false
    });
    const token = jwt.sign(
      { id: user._id, email: user.email, role: 'customer' },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.status(201).json({
      success: true,
      message: 'Your Jeevan Shaili Ayurveda account is ready.',
      data: { token, user: { id: user._id, name: user.name, email: user.email, mobile: user.mobile } }
    });
  } catch (error: any) {
    console.error('Customer registration error:', error);
    res.status(500).json({ success: false, message: 'Unable to create your account right now.' });
  }
});

router.post('/login', customerAuthLimiter, async (req: Request, res: Response): Promise<void> => {
  try {
    if (!isDatabaseConnected()) {
      res.status(503).json({ success: false, message: 'Database connection unavailable.' });
      return;
    }

    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    if (!email || !password) {
      res.status(400).json({ success: false, message: 'Email and password are required.' });
      return;
    }

    const user = await User.findOne({ email, isGuest: false }).select('+passwordHash');
    if (!user?.passwordHash || !(await bcrypt.compare(password, user.passwordHash))) {
      res.status(401).json({ success: false, message: 'Invalid email or password.' });
      return;
    }

    const token = jwt.sign(
      { id: user._id, email: user.email, role: 'customer' },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );
    res.json({
      success: true,
      message: 'Welcome back to Jeevan Shaili Ayurveda.',
      data: { token, user: { id: user._id, name: user.name, email: user.email, mobile: user.mobile } }
    });
  } catch (error: any) {
    console.error('Customer login error:', error);
    res.status(500).json({ success: false, message: 'Unable to sign in right now.' });
  }
});

// POST /api/auth/admin/login
router.post('/admin/login', adminLoginLimiter, async (req: Request, res: Response): Promise<void> => {
  try {
    if (!isDatabaseConnected()) {
      res.status(503).json({ success: false, message: 'Database connection unavailable.' });
      return;
    }
    const { email, password } = req.body;
    if (!email || !password) {
      res.status(400).json({ success: false, message: 'Email and password are required' });
      return;
    }

    const admin = await Admin.findOne({ email: email.toLowerCase().trim() });
    if (!admin) {
      res.status(401).json({ success: false, message: 'Invalid email or password' });
      return;
    }

    if (!admin.isActive) {
      res.status(403).json({ success: false, message: 'Your account has been deactivated' });
      return;
    }

    const isMatch = await bcrypt.compare(password, admin.password);
    if (!isMatch) {
      res.status(401).json({ success: false, message: 'Invalid email or password' });
      return;
    }

    admin.lastLogin = new Date();
    await admin.save();

    const token = jwt.sign(
      { id: admin._id, email: admin.email, role: admin.role },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      success: true,
      message: 'Welcome back to Jeevan Shaili Ayurveda Admin Portal',
      data: {
        token,
        admin: {
          id: admin._id,
          name: admin.name,
          email: admin.email,
          role: admin.role,
          lastLogin: admin.lastLogin
        }
      }
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
});

// GET /api/auth/admin/me
router.get('/admin/me', adminAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  res.json({
    success: true,
    data: req.admin
  });
});

// POST /api/auth/admin/logout
router.post('/admin/logout', adminAuth, (req: Request, res: Response) => {
  res.json({ success: true, message: 'Successfully logged out' });
});

export default router;
