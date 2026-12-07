const bcrypt = require('bcryptjs');
const User = require('../models/User');
const generateToken = require('../utils/generateToken');
const { uploadImage, deleteImage } = require('../utils/imageUploads');

const updateProfile = async (req, res) => {
    const { name, email } = req.body || {};
    if (email !== undefined) {
        return res.status(400).json({ message: 'Email cannot be changed from your profile.' });
    }
    if (name === undefined && !req.file) {
        return res.status(400).json({ message: 'Provide a name or profile photo.' });
    }
    if (name !== undefined && (typeof name !== 'string' || name.trim().length > 100)) {
        return res.status(400).json({ message: 'Enter a name up to 100 characters.' });
    }

    const user = req.user;
    if (name !== undefined) user.name = name;

    const previousId = user.avatar?.publicId;
    let uploaded;
    if (req.file) {
        await user.validate();
        uploaded = await uploadImage(req.file.buffer, 'lms/profile-photos', 512);
        user.avatar = uploaded;
        user.$where = { 'avatar.publicId': previousId ?? null };
    }

    try {
        await user.save();
    } catch (error) {
        await deleteImage(uploaded?.publicId);
        if (error.name === 'DocumentNotFoundError') {
            return res.status(409).json({ message: 'Your profile changed. Reload it and try again.' });
        }
        throw error;
    }
    if (uploaded) await deleteImage(previousId);
    res.json({ name: user.name, email: user.email, avatar: user.avatar });
};

const changePassword = async (req, res) => {
    const { currentPassword, newPassword } = req.body || {};
    if (typeof currentPassword !== 'string' || !currentPassword ||
        typeof newPassword !== 'string' || newPassword.length < 6 || Buffer.byteLength(newPassword) > 72) {
        return res.status(400).json({ message: 'Enter your current password and a new password of at least 6 characters and at most 72 bytes.' });
    }

    const user = await User.findById(req.user._id).select('+password +passwordVersion +passwordResetDigest +passwordResetExpiresAt +passwordResetSentAt');
    if (!user || user.passwordVersion !== req.user.passwordVersion) {
        return res.status(401).json({ message: 'Sign in again to change your password.' });
    }
    if (!(await bcrypt.compare(currentPassword, user.password))) {
        return res.status(400).json({ message: 'Current password is incorrect.' });
    }
    if (await bcrypt.compare(newPassword, user.password)) {
        return res.status(400).json({ message: 'Choose a different password.' });
    }

    user.$where = { password: user.password, isActive: { $ne: false } };
    user.password = newPassword;
    user.passwordResetDigest = undefined;
    user.passwordResetExpiresAt = undefined;
    user.passwordResetSentAt = undefined;
    user.passwordVersion = (user.passwordVersion ?? 0) + 1;
    const token = generateToken(user);
    try {
        await user.save();
    } catch (error) {
        if (error.name === 'DocumentNotFoundError') {
            return res.status(409).json({ message: 'Your account changed. Sign in again and retry.' });
        }
        throw error;
    }
    res.json({ token });
};

module.exports = { updateProfile, changePassword };
