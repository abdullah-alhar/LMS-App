const mongoose = require('mongoose');
const User = require('../models/User');

const getUsers = async (req, res) => {
    const users = await User.find().sort({ createdAt: -1, _id: -1 });
    res.json(users);
};

const getUser = async (req, res) => {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user);
};

const createUser = async (req, res) => {
    const { name, email, password, role } = req.body || {};
    if (typeof name !== 'string' || typeof email !== 'string' || typeof password !== 'string') {
        return res.status(400).json({ message: 'Name, email and password must be strings' });
    }
    if (!['student', 'lecturer', 'admin'].includes(role)) {
        return res.status(400).json({ message: 'Role must be student, lecturer or admin' });
    }

    const user = await User.create({ name, email, password, role, isApproved: true });
    const account = user.toObject();
    delete account.password;
    res.status(201).json(account);
};

const updateUser = async (req, res) => {
    const { name, email, isActive } = req.body || {};
    if (name === undefined && email === undefined && isActive === undefined) {
        return res.status(400).json({ message: 'Provide a name, email or active status' });
    }
    if ((name !== undefined && typeof name !== 'string') ||
        (email !== undefined && typeof email !== 'string') ||
        (isActive !== undefined && typeof isActive !== 'boolean')) {
        return res.status(400).json({ message: 'Name and email must be strings and active status must be a boolean' });
    }

    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (isActive === false && user.role === 'admin') {
        return res.status(400).json({ message: 'Admin accounts cannot be deactivated' });
    }

    if (name !== undefined) user.name = name;
    if (email !== undefined) user.email = email;
    if (isActive !== undefined) user.isActive = isActive;
    await user.save();
    res.json(user);
};

//get pending lecturer requests
//errors are sent to errorHandler automatically (Express 5)
const getPendingLecturer = async (req, res) => {
    const lecturers = await User.find({ role: 'lecturer', isApproved: false });
    res.status(200).json(lecturers);
};

//approve lecturer request
const approveLecturer = async (req, res) => {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
        return res.status(400).json({ message: 'Invalid User ID' });
    }

    const user = await User.findById(id);
    if (!user) {
        return res.status(404).json({ message: 'User not found' });
    }

    if (user.role !== 'lecturer') {
        return res.status(400).json({ message: 'Only lecturers need approval' });
    }

    user.isApproved = true;
    await user.save();

    res.status(200).json({ message: 'Lecturer approved', user });
};

module.exports = { getUsers, getUser, createUser, updateUser, getPendingLecturer, approveLecturer };