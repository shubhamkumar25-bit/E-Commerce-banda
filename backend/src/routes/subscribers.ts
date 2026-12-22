import { Router, Request, Response } from 'express';
import { Subscriber } from '../models/Subscriber';
import { publicFormLimiter } from '../middleware/rateLimit';

const router = Router();

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// POST /api/subscribers
router.post('/', publicFormLimiter, async (req: Request, res: Response): Promise<void> => {
  try {
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';

    if (!email || email.length > 254 || !EMAIL_PATTERN.test(email)) {
      res.status(400).json({ success: false, message: 'Valid email address is required' });
      return;
    }

    const existing = await Subscriber.findOne({ email });
    if (existing) {
      res.json({
        success: true,
        message: 'You are already subscribed to Jeevan Shaili Ayurveda updates!'
      });
      return;
    }

    await Subscriber.create({ email });

    res.status(201).json({
      success: true,
      message: 'Thank you for subscribing to Jeevan Shaili Ayurveda updates!'
    });
  } catch (error: any) {
    console.error('Subscriber error:', error);
    res.status(500).json({ success: false, message: 'Unable to subscribe right now. Please try again later.' });
  }
});

export default router;
