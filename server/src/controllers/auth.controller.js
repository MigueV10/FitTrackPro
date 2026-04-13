import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import prisma from '../prisma.js';


dotenv.config();

const JWT_SECRET = process.env.JWT_SECRET || 'supersecret';
const TOKEN_EXPIRES = '7d';

const generateToken = (user) => jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, { expiresIn: TOKEN_EXPIRES });

const isValidBirthDate = (dateStr) => {
  if (!dateStr) return false;
  const date = new Date(dateStr);
  const now = new Date();
  if (Number.isNaN(date.getTime()) || date > now) return false;
  const ageDiff = now.getFullYear() - date.getFullYear();
  const monthDiff = now.getMonth() - date.getMonth();
  const dayDiff = now.getDate() - date.getDate();
  const age = monthDiff < 0 || (monthDiff === 0 && dayDiff < 0) ? ageDiff - 1 : ageDiff;
  return age >= 13;
};

export const registerPatient = async (req, res) => {
  try {
    const { email, password, name, birthDate } = req.body;
    if (!email || !password || !name || !birthDate) {
      return res.status(400).json({ success: false, message: 'Email, password, name and birthDate are required' });
    }

    if (!isValidBirthDate(birthDate)) {
      return res.status(400).json({ success: false, message: 'Birth date is invalid (must be 13+ years and not in the future)' });
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return res.status(409).json({ success: false, message: 'User already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: { email, password: hashedPassword, name, birthDate: new Date(birthDate), role: 'PATIENT' }
    });

    return res.status(201).json({ success: true, data: { id: user.id, email: user.email, name: user.name, role: user.role } });
  } catch (error) {
    console.error('registerPatient error', error);
    return res.status(500).json({ success: false, message: 'Error creating patient' });
  }
};
//Función login y validaciones de credenciales | 
// Se valida usuario y contraseña antes de emitir JWT.
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required' });
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    const token = generateToken(user);
    return res.json({
      success: true,
      data: { token, user: { id: user.id, email: user.email, name: user.name, role: user.role } }
    });
  } catch (error) {
    console.error('login error', error);
    return res.status(500).json({ success: false, message: 'Login failed' });
  }
};

export const me = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    return res.json({ success: true, data: { id: user.id, email: user.email, name: user.name, role: user.role } });
  } catch (error) {
    console.error('me error', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch profile' });
  }
};
