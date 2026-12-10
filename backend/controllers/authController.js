const User = require('../models/User');
const { signToken } = require('../utils/jwt');

/**
 * Register a new campus user account.
 * POST /api/auth/register
 */
async function register(req, res, next) {
  try {
    const { name, email, password, studentId, department, phone, campusLocation } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required.' });
    }

    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    const user = await User.create({
      name,
      email,
      password,
      studentId: studentId || '',
      department: department || 'General Studies',
      phone: phone || '',
      campusLocation: campusLocation || 'Main Campus',
      role: 'user',
    });

    const token = signToken(user._id);
    res.status(201).json({
      token,
      user: user.toSafeObject(),
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Authenticate an existing user and return JWT.
 * POST /api/auth/login
 */
async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    if (!user.isActive) {
      return res.status(403).json({ message: 'Your account has been suspended. Contact campus admin.' });
    }

    const token = signToken(user._id);
    res.json({
      token,
      user: user.toSafeObject(),
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Get currently logged-in user's profile.
 * GET /api/auth/me
 */
async function getMe(req, res) {
  res.json({ user: req.user.toSafeObject() });
}

/**
 * Update current user's campus profile details.
 * PUT /api/auth/profile
 */
async function updateProfile(req, res, next) {
  try {
    const allowedFields = ['name', 'studentId', 'department', 'phone', 'campusLocation'];
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        req.user[field] = req.body[field];
      }
    }

    await req.user.save();
    res.json({ user: req.user.toSafeObject() });
  } catch (err) {
    next(err);
  }
}

module.exports = { register, login, getMe, updateProfile };
