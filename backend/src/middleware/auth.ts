import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { Admin } from '../models/Admin';
import { User } from '../models/User';
import { isDatabaseConnected } from '../config/database';

export interface AuthRequest extends Request {
  admin?: any;
  user?: any;
}

export const adminAuth = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!isDatabaseConnected()) {
      res.status(503).json({ success: false, message: 'Database connection unavailable.' });
      return;
    }

    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ success: false, message: 'Authentication required. No token provided.' });
      return;
    }

    const token = authHeader.split(' ')[1];
    const secret = process.env.JWT_SECRET?.trim();
    if (!secret) {
      res.status(500).json({ success: false, message: 'JWT authentication is not configured on the server.' });
      return;
    }
    const decoded = jwt.verify(token, secret) as any;

    if (!decoded?.role || !['admin', 'superadmin'].includes(decoded.role)) {
      res.status(403).json({ success: false, message: 'Administrator privileges are required.' });
      return;
    }

    const admin = await Admin.findById(decoded.id).select('-password');
    if (!admin || !admin.isActive) {
      res.status(401).json({ success: false, message: 'Admin account not found or deactivated.' });
      return;
    }

    req.admin = admin;
    next();
  } catch (error) {
    res.status(401).json({ success: false, message: 'Invalid or expired authentication token.' });
  }
};

export const customerAuth = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!isDatabaseConnected()) {
      res.status(503).json({ success: false, message: 'Database connection unavailable.' });
      return;
    }

    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ success: false, message: 'Please sign in to access your account.' });
      return;
    }

    const token = authHeader.split(' ')[1];
    const secret = process.env.JWT_SECRET?.trim();
    if (!secret) {
      res.status(500).json({ success: false, message: 'JWT authentication is not configured on the server.' });
      return;
    }

    const decoded = jwt.verify(token, secret) as any;
    if (decoded?.role !== 'customer') {
      res.status(401).json({ success: false, message: 'Customer authentication required.' });
      return;
    }

    const user = await User.findOne({ _id: decoded.id, isGuest: false });
    if (!user) {
      res.status(401).json({ success: false, message: 'Account not found. Please sign in again.' });
      return;
    }

    req.user = user;
    next();
  } catch (error) {
    res.status(401).json({ success: false, message: 'Invalid or expired session. Please sign in again.' });
  }
};

export const optionalCustomerAuth = async (req: AuthRequest, _res: Response, next: NextFunction): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    const secret = process.env.JWT_SECRET?.trim();
    if (authHeader && authHeader.startsWith('Bearer ') && secret && isDatabaseConnected()) {
      const token = authHeader.split(' ')[1];
      const decoded = jwt.verify(token, secret) as any;
      if (decoded?.role === 'customer' && decoded.id) {
        const user = await User.findOne({ _id: decoded.id, isGuest: false });
        if (user) {
          req.user = user;
        }
      }
    }
  } catch {
    // Ignore invalid optional token and continue as guest
  }
  next();
};
