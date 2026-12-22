import 'dotenv/config';

const secret = process.env.JWT_SECRET;
if (!secret) throw new Error('Set JWT_SECRET in backend/.env');
export const JWT_SECRET = secret;
