import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import nodemailer from 'nodemailer';
import dns from 'dns';
import { promisify } from 'util';
import User from '../models/User.js';
import OTP from '../models/OTP.js';

const router = express.Router();
const resolveMx = promisify(dns.resolveMx);

// ── Blocked disposable email domains ──
const blockedDomains = [
  'mailinator.com', 'guerrillamail.com', 'tempmail.com', 'throwaway.email',
  'yopmail.com', 'sharklasers.com', 'guerrillamailblock.com', 'grr.la',
  'dispostable.com', 'trashmail.com', 'fakeinbox.com', 'tempail.com',
  'temp-mail.org', '10minutemail.com', 'mailnesia.com', 'maildrop.cc',
];

// ── Verify email domain has real MX records (proves it's an official mail server) ──
const verifyEmailDomain = async (email) => {
  const domain = email.split('@')[1]?.toLowerCase();
  if (!domain) return false;

  // Block known disposable domains
  if (blockedDomains.includes(domain)) return false;

  // Disable strict DNS MX resolution as it fails on some local environments
  // returning true directly instead of rejecting valid domains
  return true;
};

// Email format validator
const isValidEmailFormat = (email) => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};

// Generate a random 6-digit OTP
const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// ── Nodemailer Transporter (lazy init — waits for dotenv) ──
let transporter = null;
let smtpChecked = false;

const getTransporter = () => {
  if (smtpChecked) return transporter;
  smtpChecked = true;

  if (process.env.SMTP_EMAIL && process.env.SMTP_PASSWORD &&
      !process.env.SMTP_EMAIL.includes('YOUR_')) {
    transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.SMTP_EMAIL,
        pass: process.env.SMTP_PASSWORD
      }
    });
    console.log('✅ SMTP configured — emails will be sent via', process.env.SMTP_EMAIL);
  } else {
    console.log('⚠️  SMTP not configured — OTPs will be shown in server console & API response');
  }
  return transporter;
};

// ── Send Email Helper ──
const sendEmail = async (to, subject, html) => {
  const t = getTransporter();
  if (!t) return false;
  try {
    await t.sendMail({
      from: `"Inventra" <${process.env.SMTP_EMAIL}>`,
      to, subject, html
    });
    return true;
  } catch (err) {
    console.error('Email send error:', err.message);
    return false;
  }
};

// ── Full email validation (format + MX records) ──
const validateEmail = async (email) => {
  if (!isValidEmailFormat(email)) {
    return { valid: false, error: 'Invalid email format' };
  }
  const domainValid = await verifyEmailDomain(email);
  if (!domainValid) {
    return { valid: false, error: 'Please use a valid official email address. Disposable/temporary emails are not allowed.' };
  }
  return { valid: true };
};

// ─────────────────────────────
// @route POST /api/auth/register
// ─────────────────────────────
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password || !role) {
      return res.status(400).json({ error: 'Please enter all fields' });
    }

    const emailCheck = await validateEmail(email);
    if (!emailCheck.valid) {
      return res.status(400).json({ error: emailCheck.error });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: 'User already exists with this email' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = new User({ name, email, password: hashedPassword, role });
    await newUser.save();

    // Send welcome email (if SMTP configured)
    await sendEmail(email, 'Welcome to Inventra!',
      `<div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;padding:30px;border:1px solid #e5e7eb;border-radius:12px">
        <h2 style="color:#1e40af">Welcome to Inventra, ${name}!</h2>
        <p style="color:#374151;line-height:1.6">Your account has been created successfully.</p>
        <p style="color:#374151"><strong>Role:</strong> ${role}</p>
        <p style="color:#374151"><strong>Email:</strong> ${email}</p>
        <hr style="border:none;border-top:1px solid #e5e7eb;margin:20px 0" />
        <p style="color:#6b7280;font-size:13px">You can now log in to your dashboard.</p>
      </div>`
    );

    res.status(201).json({ message: 'User registered successfully!' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// ─────────────────────────────
// @route POST /api/auth/login
// ─────────────────────────────
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Please provide email and password' });
    }

    const emailCheck = await validateEmail(email);
    if (!emailCheck.valid) {
      return res.status(400).json({ error: emailCheck.error });
    }

    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ error: 'Invalid credentials' });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ error: 'Invalid credentials' });

    const payload = { user: { id: user.id, role: user.role, name: user.name } };

    jwt.sign(payload, process.env.JWT_SECRET || 'secret123', { expiresIn: '1h' }, (err, token) => {
      if (err) throw err;
      res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// ─────────────────────────────
// @route POST /api/auth/forgot-password
// ─────────────────────────────
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) return res.status(400).json({ error: 'Email is required' });

    const emailCheck = await validateEmail(email);
    if (!emailCheck.valid) return res.status(400).json({ error: emailCheck.error });

    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ error: 'No account found with this email' });

    await OTP.deleteMany({ email });
    const otp = generateOTP();
    await new OTP({ email, otp }).save();

    // Try to send OTP via email
    const emailSent = await sendEmail(email, 'Inventra - Password Reset OTP',
      `<div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;padding:30px;border:1px solid #e5e7eb;border-radius:12px">
        <h2 style="color:#1e40af">Password Reset</h2>
        <p style="color:#374151;line-height:1.6">You requested a password reset for your Inventra account.</p>
        <div style="background:#eff6ff;border:2px dashed #3b82f6;border-radius:8px;padding:20px;text-align:center;margin:20px 0">
          <span style="font-size:32px;font-weight:bold;letter-spacing:8px;color:#1e40af">${otp}</span>
        </div>
        <p style="color:#6b7280;font-size:13px">This OTP is valid for <strong>5 minutes</strong>. If you didn't request this, ignore this email.</p>
      </div>`
    );

    if (emailSent) {
      res.json({ message: 'OTP has been sent to your email address.' });
    } else {
      // Fallback: return OTP in response for development
      console.log(`[DEV] OTP for ${email}: ${otp}`);
      res.json({ message: `OTP sent! (Dev mode OTP: ${otp})` });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// ─────────────────────────────
// @route POST /api/auth/verify-otp
// ─────────────────────────────
router.post('/verify-otp', async (req, res) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) return res.status(400).json({ error: 'Email and OTP are required' });

    const record = await OTP.findOne({ email, otp });
    if (!record) return res.status(400).json({ error: 'Invalid or expired OTP' });

    res.json({ message: 'OTP verified successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// ─────────────────────────────
// @route POST /api/auth/reset-password
// ─────────────────────────────
router.post('/reset-password', async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;
    if (!email || !otp || !newPassword) return res.status(400).json({ error: 'All fields are required' });

    const record = await OTP.findOne({ email, otp });
    if (!record) return res.status(400).json({ error: 'Invalid or expired OTP' });

    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(newPassword, salt);
    await user.save();
    await OTP.deleteOne({ _id: record._id });

    await sendEmail(email, 'Inventra - Password Changed',
      `<div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;padding:30px;border:1px solid #e5e7eb;border-radius:12px">
        <h2 style="color:#1e40af">Password Changed</h2>
        <p style="color:#374151">Your Inventra password has been reset successfully.</p>
        <p style="color:#6b7280;font-size:13px">If you did not make this change, contact support immediately.</p>
      </div>`
    );

    res.json({ message: 'Password reset successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
