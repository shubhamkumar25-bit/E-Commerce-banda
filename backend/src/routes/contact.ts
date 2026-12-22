import { Router, Request, Response } from 'express';
import { ContactMessage } from '../models/ContactMessage';
import { publicFormLimiter } from '../middleware/rateLimit';

const router = Router();

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// POST /api/contact
router.post('/', publicFormLimiter, async (req: Request, res: Response): Promise<void> => {
  try {
    const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const mobile = typeof req.body.mobile === 'string' ? req.body.mobile.trim() : '';
    const subject = typeof req.body.subject === 'string' ? req.body.subject.trim() : '';
    const message = typeof req.body.message === 'string' ? req.body.message.trim() : '';

    if (!name || !email || !subject || !message) {
      res.status(400).json({ success: false, message: 'Please provide name, email, subject, and message' });
      return;
    }
    if (
      name.length > 100 ||
      !EMAIL_PATTERN.test(email) ||
      email.length > 254 ||
      mobile.length > 20 ||
      subject.length > 200 ||
      message.length > 5000
    ) {
      res.status(400).json({ success: false, message: 'Please check the length and format of your details.' });
      return;
    }

    const contact = await ContactMessage.create({
      name,
      email,
      mobile: mobile || undefined,
      subject,
      message
    });

    res.status(201).json({
      success: true,
      message: 'Thank you for reaching out to Jeevan Shaili Ayurveda. Our care team will get back to you shortly.',
      data: contact
    });
  } catch (error: any) {
    console.error('Contact form error:', error);
    res.status(500).json({ success: false, message: 'Unable to send your message right now. Please try again later.' });
  }
});

export default router;
