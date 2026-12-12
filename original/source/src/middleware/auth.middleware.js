const jwt = require('jsonwebtoken');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

module.exports.authenticateToken = async function authenticateToken(req, res, next) {
    try {
        const authHeader = req.headers['authorization'];
        const token = authHeader && authHeader.split(' ')[1]; // Extract Bearer TOKEN

        if (!token) {
            console.log('Auth failed: No token provided');
            return res.status(401).json({ error: 'Access token required' });
        }

        // 1. Verify the JWT
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        
        // 2. Fetch User from NeonDB using Prisma
        // We only select fields that exist in your current schema
        const user = await prisma.user.findUnique({
            where: { 
                id: Number(decoded.userId) 
            },
            select: {
                id: true,
                name: true,
                email: true
            }
        });

        if (!user) {
            console.log('Auth failed: User not found in database');
            return res.status(401).json({ error: 'User not found' });
        }

        // 3. Attach user to request object for use in routers
        req.user = user;
        next();
        
    } catch (error) {
        console.error('Authentication error:', error.message);
        
        if (error.name === 'JsonWebTokenError') {
            return res.status(403).json({ error: 'Invalid token' });
        }
        if (error.name === 'TokenExpiredError') {
            return res.status(403).json({ error: 'Token expired' });
        }
        return res.status(500).json({ error: 'Authentication failed' });
    }
};