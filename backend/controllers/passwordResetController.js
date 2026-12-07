const { createHash, randomBytes } = require('node:crypto');
const bcrypt = require('bcryptjs');
const User = require('../models/User');

const digest = (value) => createHash('sha256').update(value).digest('hex');
const genericMessage = 'If the account exists, a reset code will be sent to its email address.';

async function requestPasswordReset(req, res) {
    const { email } = req.body || {};
    if (typeof email !== 'string' || !/^\S+@\S+\.\S+$/.test(email.trim()) || email.length > 254) {
        return res.status(400).json({ message: 'Enter a valid email address.' });
    }
    const { RESEND_API_KEY, PASSWORD_RESET_FROM } = process.env;
    if (!RESEND_API_KEY || !PASSWORD_RESET_FROM) {
        return res.status(503).json({ message: 'Password reset email is unavailable. Contact your administrator.' });
    }
    const now = new Date();
    const code = randomBytes(24).toString('hex');
    const user = await User.findOneAndUpdate({
        email: email.trim().toLowerCase(),
        isActive: { $ne: false },
        $or: [
            { passwordResetSentAt: null },
            { passwordResetSentAt: { $lte: new Date(now.getTime() - 60000) } },
        ],
    }, { $set: {
        passwordResetDigest: digest(code),
        passwordResetSentAt: now,
        passwordResetExpiresAt: new Date(now.getTime() + 20 * 60000),
    } });
    res.status(202).json({ message: genericMessage });
    if (!user) return;
    try {
        const delivery = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({
                from: PASSWORD_RESET_FROM,
                to: [user.email],
                subject: 'Reset your Lumen password',
                text: `Paste this code into Lumen to reset your password: ${code}\n\nThis code expires in 20 minutes.`,
            }),
            signal: AbortSignal.timeout(10000),
        });
        if (!delivery.ok) throw new Error(`Email delivery returned ${delivery.status}`);
    } catch (error) {
        console.error('Could not send password reset email', error.message);
    }
}

async function resetPassword(req, res) {
    const { code, password } = req.body || {};
    if (typeof code !== 'string' || !/^[a-f0-9]{48}$/i.test(code.trim()) ||
        typeof password !== 'string' || password.length < 6 || Buffer.byteLength(password) > 72) {
        return res.status(400).json({ message: 'Enter the emailed code and a password of at least 6 characters and at most 72 bytes.' });
    }
    const filter = {
        passwordResetDigest: digest(code.trim().toLowerCase()),
        passwordResetExpiresAt: { $gt: new Date() },
        isActive: { $ne: false },
    };
    if (!(await User.exists(filter))) return res.status(400).json({ message: 'Reset code is invalid or expired.' });
    const updated = await User.updateOne({ ...filter, passwordResetExpiresAt: { $gt: new Date() } }, {
        $set: { password: await bcrypt.hash(password, 10) },
        $inc: { passwordVersion: 1 },
        $unset: { passwordResetDigest: '', passwordResetExpiresAt: '', passwordResetSentAt: '' },
    });
    if (!updated.matchedCount) return res.status(400).json({ message: 'Reset code is invalid or expired.' });
    res.json({ message: 'Password reset. Sign in with your new password.' });
}

module.exports = { requestPasswordReset, resetPassword };
