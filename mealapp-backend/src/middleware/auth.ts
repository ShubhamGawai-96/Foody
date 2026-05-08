import { Request, Response, NextFunction } from 'express';
import { getFirebaseAdmin } from '../services/firebase';

export interface AuthedRequest extends Request {
  user?: {
    uid: string;
    email?: string;
    email_verified?: boolean;
  };
}

const extractToken = (req: Request): string | null => {
  const header = req.headers.authorization ?? '';
  if (!header.startsWith('Bearer ')) return null;
  return header.slice('Bearer '.length).trim() || null;
};

export const requireAuth = async (
  req: AuthedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const token = extractToken(req);
  if (!token) {
    res.status(401).json({ error: 'unauthenticated' });
    return;
  }
  try {
    const decoded = await getFirebaseAdmin().auth().verifyIdToken(token);
    req.user = {
      uid: decoded.uid,
      email: decoded.email,
      email_verified: decoded.email_verified,
    };
    next();
  } catch (err) {
    console.warn('Token verification failed:', err);
    res.status(401).json({ error: 'invalid_token' });
  }
};

export const optionalAuth = async (
  req: AuthedRequest,
  _res: Response,
  next: NextFunction,
): Promise<void> => {
  const token = extractToken(req);
  if (!token) return next();
  try {
    const decoded = await getFirebaseAdmin().auth().verifyIdToken(token);
    req.user = {
      uid: decoded.uid,
      email: decoded.email,
      email_verified: decoded.email_verified,
    };
  } catch {
    // silently anonymous
  }
  next();
};
