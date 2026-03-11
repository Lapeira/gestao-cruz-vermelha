const jwt = require('jsonwebtoken');

// Middleware to authenticate JWT token
const authenticateToken = async (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    
    if (!token) {
        console.log('Authentication failed: No token provided');
        return res.status(401).json({ 
            success: false, 
            message: 'Token de autenticação não fornecido' 
        });
    }

    jwt.verify(
        token, 
        process.env.JWT_SECRET || 'your_jwt_secret', 
        async (err, user) => {
            if (err) {
                console.log('Authentication failed: Token invalid or expired', err);
                return res.status(403).json({ 
                    success: false, 
                    message: 'Token inválido ou expirado' 
                });
            }
            
            // Fetch permissions from database
            try {
                const db = require('../../db');
                const [rows] = await db.query('SELECT permission FROM user_permissions WHERE user_id = ?', [user.id]);
                user.permissions = rows.map(row => row.permission);
            } catch (error) {
                console.error('Error fetching user permissions:', error);
                user.permissions = [];
            }

            req.user = user;
            next();
        }
    );
};

// Middleware to authorize specific roles or permissions
const authorizeRoles = (...allowedPermissions) => {
    return (req, res, next) => {
        if (!req.user || !req.user.permissions) {
            return res.status(403).json({ 
                success: false, 
                message: 'Acesso não autorizado para este perfil' 
            });
        }
        const hasPermission = allowedPermissions.some(permission => req.user.permissions.includes(permission) || req.user.role === 'admin');
        if (!hasPermission) {
            return res.status(403).json({ 
                success: false, 
                message: 'Acesso não autorizado para este perfil' 
            });
        }
        next();
    };
};

module.exports = {
    authenticateToken,
    authorizeRoles
};
