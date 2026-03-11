import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'securstor-dev-secret';

export interface AuthRequest extends Request {
  user?: {
    id: string;
    username: string;
    role: string;
    riskScore: number;
  };
}

export const iapMiddleware = (req: AuthRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ 
      error: 'Access Denied', 
      message: 'Zero Trust validation failed: No valid identity token provided.' 
    });
  }

  const token = authHeader.split(' ')[1];

  try {
    // In a demo, we might just decode or a fixed "dev" token
    const decoded = jwt.verify(token, JWT_SECRET) as any;
    req.user = decoded;
    
    // Anomaly Detection Simulation: Block if risk score is too high
    if (decoded.riskScore > 80) {
      return res.status(403).json({
        error: 'Access Restricted',
        message: 'Security Engine detected high behavioral risk. Identity verification required.'
      });
    }

    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid Identity Token' });
  }
};
