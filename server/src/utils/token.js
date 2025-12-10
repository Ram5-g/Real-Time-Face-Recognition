import jwt from 'jsonwebtoken';

export function createToken(payload, secret, options = {}) {
  return jwt.sign(payload, secret, {
    expiresIn: '12h',
    ...options,
  });
}

export function verifyToken(token, secret) {
  return jwt.verify(token, secret);
}

