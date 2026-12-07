const jwt = require("jsonwebtoken");

const generateToken = (user) => {
    return jwt.sign(
        {id: user._id, role: user.role, passwordVersion: user.passwordVersion ?? 0},
        process.env.JWT_SECRET,
        {expiresIn: process.env.JWT_EXPIRE}
    )
};

module.exports = generateToken;
