import { Router, Request, Response } from 'express';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import rateLimit from 'express-rate-limit';
import { Admin } from '../models/Admin';
import { User } from '../models/User';
import { Product } from '../models/Product';
import { adminAuth, customerAuth, AuthRequest } from '../middleware/auth';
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
  limit: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many authentication attempts. Try again later.' }
});

const getJwtSecret = (): string | null => {
  const secret = process.env.JWT_SECRET?.trim();
  return secret || null;
};

const serializeCustomer = (user: any) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  mobile: user.mobile,
  addresses: user.addresses || [],
  wishlist: user.wishlist || []
});

router.post('/register', customerAuthLimiter, async (req: Request, res: Response): Promise<void> => {
  try {
    if (!isDatabaseConnected()) {
      res.status(503).json({ success: false, message: 'Database connection unavailable.' });
      return;
    }

    const secret = getJwtSecret();
    if (!secret) {
      res.status(500).json({ success: false, message: 'JWT authentication is not configured on the server.' });
      return;
    }

    const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const mobile = typeof req.body.mobile === 'string' ? req.body.mobile.trim() : '';
    const password = typeof req.body.password === 'string' ? req.body.password : '';

    if (
      name.length < 2 || name.length > 80 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      mobile.length < 10 || mobile.length > 15 || !/^[+()\d -]+$/.test(mobile) ||
      password.length < 8 || Buffer.byteLength(password, 'utf8') > 72
    ) {
      res.status(400).json({ success: false, message: 'Enter a valid name, email, 10-digit mobile number, and password (8–72 characters).' });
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
      secret,
      { expiresIn: '7d' }
    );

    res.status(201).json({
      success: true,
      message: 'Your Jeevan Shaili Ayurveda account is ready.',
      data: { token, user: serializeCustomer(user) }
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

    const secret = getJwtSecret();
    if (!secret) {
      res.status(500).json({ success: false, message: 'JWT authentication is not configured on the server.' });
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
      secret,
      { expiresIn: '7d' }
    );

    res.json({
      success: true,
      message: 'Welcome back to Jeevan Shaili Ayurveda.',
      data: { token, user: serializeCustomer(user) }
    });
  } catch (error: any) {
    console.error('Customer login error:', error);
    res.status(500).json({ success: false, message: 'Unable to sign in right now.' });
  }
});

// GET /api/auth/me — Current authenticated customer profile
router.get('/me', customerAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const user = await User.findById(req.user._id).populate('wishlist');
    if (!user) {
      res.status(404).json({ success: false, message: 'Account not found.' });
      return;
    }
    res.json({ success: true, data: serializeCustomer(user) });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Unable to load profile.' });
  }
});

// PUT /api/auth/profile — Update customer name and mobile
router.put('/profile', customerAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    const mobile = typeof req.body.mobile === 'string' ? req.body.mobile.trim() : '';

    if (name.length < 2 || name.length > 80 || mobile.length < 10 || mobile.length > 15 || !/^[+()\d -]+$/.test(mobile)) {
      res.status(400).json({ success: false, message: 'Enter a valid full name and mobile number.' });
      return;
    }

    const updated = await User.findByIdAndUpdate(
      req.user._id,
      { name, mobile },
      { new: true }
    ).populate('wishlist');

    res.json({
      success: true,
      message: 'Profile updated successfully.',
      data: serializeCustomer(updated)
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Unable to update profile.' });
  }
});

// PUT /api/auth/change-password — Authenticated password update
router.put('/change-password', customerAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const currentPassword = typeof req.body.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body.newPassword === 'string' ? req.body.newPassword : '';

    if (!currentPassword || newPassword.length < 8 || Buffer.byteLength(newPassword, 'utf8') > 72) {
      res.status(400).json({ success: false, message: 'Provide your current password and a new password (8–72 characters).' });
      return;
    }

    const user = await User.findById(req.user._id).select('+passwordHash');
    if (!user?.passwordHash || !(await bcrypt.compare(currentPassword, user.passwordHash))) {
      res.status(401).json({ success: false, message: 'Current password is incorrect.' });
      return;
    }

    user.passwordHash = await bcrypt.hash(newPassword, 12);
    await user.save();

    res.json({ success: true, message: 'Your password has been updated successfully.' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Unable to update password.' });
  }
});

// POST /api/auth/forgot-password — Request password reset link via email
router.post('/forgot-password', customerAuthLimiter, async (req: Request, res: Response): Promise<void> => {
  try {
    if (!isDatabaseConnected()) {
      res.status(503).json({ success: false, message: 'Database connection unavailable.' });
      return;
    }

    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ success: false, message: 'Enter a valid email address.' });
      return;
    }

    const resendKey = process.env.RESEND_API_KEY?.trim();
    const emailFrom = process.env.EMAIL_FROM?.trim() || 'Jeevan Shaili Ayurveda <onboarding@resend.dev>';
    if (!resendKey) {
      res.status(503).json({
        success: false,
        message: 'Email reset delivery is not configured on the server (set RESEND_API_KEY in backend/.env). Please sign in and use Change Password, or contact support.'
      });
      return;
    }

    const user = await User.findOne({ email, isGuest: false });
    if (user) {
      const rawToken = crypto.randomBytes(32).toString('hex');
      const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
      user.resetPasswordToken = tokenHash;
      user.resetPasswordExpires = new Date(Date.now() + 60 * 60 * 1000);
      await user.save();

      const frontendUrl = process.env.FRONTEND_URL?.replace(/\/$/, '') || 'http://localhost:5173';
      const resetLink = `${frontendUrl}/account?resetToken=${rawToken}`;

      const emailRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          from: emailFrom,
          to: [email],
          subject: 'Reset your Jeevan Shaili Ayurveda password',
          html: `<p>Hello ${user.name},</p><p>Click the link below to reset your Jeevan Shaili Ayurveda account password (valid for 1 hour):</p><p><a href="${resetLink}">${resetLink}</a></p><p>If you did not request this, you can safely ignore this email.</p>`
        })
      });

      if (!emailRes.ok) {
        res.status(502).json({ success: false, message: 'Unable to send password reset email right now. Please try again later.' });
        return;
      }
    }

    res.json({
      success: true,
      message: 'If an account exists for that email address, a password reset link has been sent.'
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Unable to process password reset request.' });
  }
});

// POST /api/auth/reset-password — Complete password reset using emailed token
router.post('/reset-password', customerAuthLimiter, async (req: Request, res: Response): Promise<void> => {
  try {
    if (!isDatabaseConnected()) {
      res.status(503).json({ success: false, message: 'Database connection unavailable.' });
      return;
    }

    const token = typeof req.body.token === 'string' ? req.body.token.trim() : '';
    const newPassword = typeof req.body.newPassword === 'string' ? req.body.newPassword : '';
    if (!token || newPassword.length < 8 || Buffer.byteLength(newPassword, 'utf8') > 72) {
      res.status(400).json({ success: false, message: 'Valid reset token and new password (8–72 characters) are required.' });
      return;
    }

    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const user = await User.findOne({
      isGuest: false,
      resetPasswordToken: tokenHash,
      resetPasswordExpires: { $gt: new Date() }
    }).select('+resetPasswordToken +resetPasswordExpires +passwordHash');

    if (!user) {
      res.status(400).json({ success: false, message: 'Password reset link is invalid or has expired.' });
      return;
    }

    user.passwordHash = await bcrypt.hash(newPassword, 12);
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    res.json({ success: true, message: 'Your password has been reset. You can now sign in with your new password.' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Unable to reset password.' });
  }
});

// Address Management Routes (Customer)
router.post('/addresses', customerAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { label, recipientName, mobile, house, street, landmark, city, state, pincode, isDefault } = req.body;
    if (!house?.trim() || !street?.trim() || !city?.trim() || !state?.trim() || !/^\d{6}$/.test(String(pincode || '').trim())) {
      res.status(400).json({ success: false, message: 'Complete address with a valid 6-digit PIN code is required.' });
      return;
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      res.status(404).json({ success: false, message: 'Account not found.' });
      return;
    }

    const makeDefault = Boolean(isDefault) || user.addresses.length === 0;
    if (makeDefault) {
      user.addresses.forEach((addr) => { addr.isDefault = false; });
    }

    user.addresses.push({
      label: label?.trim() || 'Home',
      recipientName: recipientName?.trim() || user.name,
      mobile: mobile?.trim() || user.mobile,
      house: house.trim(),
      street: street.trim(),
      landmark: landmark?.trim() || '',
      city: city.trim(),
      state: state.trim(),
      pincode: String(pincode).trim(),
      isDefault: makeDefault
    });

    await user.save();
    res.status(201).json({ success: true, message: 'Address saved.', data: user.addresses });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Unable to save address.' });
  }
});

router.put('/addresses/:addressId', customerAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      res.status(404).json({ success: false, message: 'Account not found.' });
      return;
    }

    const addr = user.addresses.find((a) => a._id?.toString() === req.params.addressId);
    if (!addr) {
      res.status(404).json({ success: false, message: 'Address not found.' });
      return;
    }

    const { label, recipientName, mobile, house, street, landmark, city, state, pincode, isDefault } = req.body;
    if (pincode !== undefined && !/^\d{6}$/.test(String(pincode).trim())) {
      res.status(400).json({ success: false, message: 'Enter a valid 6-digit PIN code.' });
      return;
    }

    if (label !== undefined) addr.label = label.trim() || 'Home';
    if (recipientName !== undefined) addr.recipientName = recipientName.trim();
    if (mobile !== undefined) addr.mobile = mobile.trim();
    if (house !== undefined) addr.house = house.trim();
    if (street !== undefined) addr.street = street.trim();
    if (landmark !== undefined) addr.landmark = landmark.trim();
    if (city !== undefined) addr.city = city.trim();
    if (state !== undefined) addr.state = state.trim();
    if (pincode !== undefined) addr.pincode = String(pincode).trim();

    if (isDefault) {
      user.addresses.forEach((a) => { a.isDefault = a._id?.toString() === req.params.addressId; });
    }

    await user.save();
    res.json({ success: true, message: 'Address updated.', data: user.addresses });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Unable to update address.' });
  }
});

router.delete('/addresses/:addressId', customerAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      res.status(404).json({ success: false, message: 'Account not found.' });
      return;
    }

    const beforeCount = user.addresses.length;
    user.addresses = user.addresses.filter((a) => a._id?.toString() !== req.params.addressId);
    if (user.addresses.length === beforeCount) {
      res.status(404).json({ success: false, message: 'Address not found.' });
      return;
    }

    if (user.addresses.length > 0 && !user.addresses.some((a) => a.isDefault)) {
      user.addresses[0].isDefault = true;
    }

    await user.save();
    res.json({ success: true, message: 'Address removed.', data: user.addresses });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Unable to remove address.' });
  }
});

router.patch('/addresses/:addressId/default', customerAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      res.status(404).json({ success: false, message: 'Account not found.' });
      return;
    }

    const exists = user.addresses.some((a) => a._id?.toString() === req.params.addressId);
    if (!exists) {
      res.status(404).json({ success: false, message: 'Address not found.' });
      return;
    }

    user.addresses.forEach((a) => { a.isDefault = a._id?.toString() === req.params.addressId; });
    await user.save();
    res.json({ success: true, message: 'Default address updated.', data: user.addresses });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Unable to update default address.' });
  }
});

// Wishlist Routes (Customer)
router.get('/wishlist', customerAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const user = await User.findById(req.user._id).populate({
      path: 'wishlist',
      match: { isActive: true },
      populate: { path: 'category', select: 'name slug' }
    });
    res.json({ success: true, data: user?.wishlist || [] });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Unable to load wishlist.' });
  }
});

router.post('/wishlist/:productId', customerAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { productId } = req.params;
    if (!mongoose.isValidObjectId(productId)) {
      res.status(400).json({ success: false, message: 'Invalid product ID.' });
      return;
    }
    const product = await Product.findOne({ _id: productId, isActive: true });
    if (!product) {
      res.status(404).json({ success: false, message: 'Product not found.' });
      return;
    }

    await User.findByIdAndUpdate(req.user._id, {
      $addToSet: { wishlist: new mongoose.Types.ObjectId(productId) }
    });

    const user = await User.findById(req.user._id).populate({
      path: 'wishlist',
      match: { isActive: true },
      populate: { path: 'category', select: 'name slug' }
    });
    res.json({ success: true, message: 'Added to wishlist.', data: user?.wishlist || [] });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Unable to update wishlist.' });
  }
});

router.delete('/wishlist/:productId', customerAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { productId } = req.params;
    if (!mongoose.isValidObjectId(productId)) {
      res.status(400).json({ success: false, message: 'Invalid product ID.' });
      return;
    }

    await User.findByIdAndUpdate(req.user._id, {
      $pull: { wishlist: new mongoose.Types.ObjectId(productId) }
    });

    const user = await User.findById(req.user._id).populate({
      path: 'wishlist',
      match: { isActive: true },
      populate: { path: 'category', select: 'name slug' }
    });
    res.json({ success: true, message: 'Removed from wishlist.', data: user?.wishlist || [] });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Unable to update wishlist.' });
  }
});

// POST /api/auth/admin/login
router.post('/admin/login', adminLoginLimiter, async (req: Request, res: Response): Promise<void> => {
  try {
    if (!isDatabaseConnected()) {
      res.status(503).json({ success: false, message: 'Database connection unavailable.' });
      return;
    }
    const secret = getJwtSecret();
    if (!secret) {
      res.status(500).json({ success: false, message: 'JWT authentication is not configured on the server.' });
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
      secret,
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
router.post('/admin/logout', adminAuth, (_req: Request, res: Response) => {
  res.json({ success: true, message: 'Successfully logged out' });
});

export default router;
