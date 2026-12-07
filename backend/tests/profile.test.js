const { test } = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const User = require('../models/User');
const cloudinary = require('../config/cloudinary');
const { updateProfile, changePassword } = require('../controllers/profileController');
const { protect } = require('../middleware/authMiddleware');

process.env.JWT_SECRET = 'test-profile-secret';
process.env.JWT_EXPIRE = '1h';

function response() {
    return {
        status(code) { this.code = code; return this; },
        json(body) { this.body = body; },
    };
}

test('self-service profile updates ignore attempts to change the account role', async (t) => {
    const user = User.hydrate({
        _id: new mongoose.Types.ObjectId(),
        name: 'Student',
        email: 'student@example.com',
        role: 'student',
    }, { password: 0, passwordVersion: 0 });
    const save = t.mock.method(User.collection, 'updateOne', async () => ({ matchedCount: 1 }));
    const result = response();
    await updateProfile({
        user,
        body: { name: ' New Name ', role: 'admin' },
    }, result);
    assert.equal(result.body.name, 'New Name');
    assert.equal(result.body.email, 'student@example.com');
    const [[filter, update]] = save.mock.calls.map((call) => call.arguments);
    assert.equal(filter._id, user._id);
    assert.equal(update.$set.role, undefined);
    assert.equal(user.role, 'student');
});

test('self-service profile updates reject email changes before saving', async (t) => {
    const user = { email: 'student@example.com', save: t.mock.fn() };
    const result = response();
    await updateProfile({ user, body: { email: 'other@example.com' } }, result);
    assert.equal(result.code, 400);
    assert.equal(user.email, 'student@example.com');
    assert.equal(user.save.mock.callCount(), 0);
});

test('replacing a profile photo updates MongoDB before deleting the old image', async (t) => {
    const user = User.hydrate({
        _id: new mongoose.Types.ObjectId(),
        name: 'Lecturer',
        email: 'lecturer@example.com',
        avatar: { publicId: 'old-photo', url: 'https://images.example/old-photo' },
    }, { password: 0 });
    const buffer = Buffer.from('test image');
    t.mock.method(cloudinary.uploader, 'upload_stream', (options, done) => ({
        end(data) {
            assert.equal(data, buffer);
            assert.equal(options.folder, 'lms/profile-photos');
            done(null, { public_id: 'new-photo', secure_url: 'https://images.example/new-photo' });
        },
    }));
    const destroy = t.mock.method(cloudinary.uploader, 'destroy', async () => {});
    t.mock.method(User.collection, 'updateOne', async (filter, update) => {
        assert.equal(filter['avatar.publicId'], 'old-photo');
        assert.equal(update.$set.avatar.publicId, 'new-photo');
        assert.equal(destroy.mock.callCount(), 0);
        return { matchedCount: 1 };
    });

    const result = response();
    await updateProfile({ user, file: { buffer } }, result);
    assert.equal(result.body.avatar.url, 'https://images.example/new-photo');
    assert.equal(destroy.mock.calls[0].arguments[0], 'old-photo');
});

test('password changes verify the old password, hash the new one, and invalidate old tokens', async (t) => {
    const previousHash = await bcrypt.hash('previous-password', 4);
    const user = User.hydrate({
        _id: new mongoose.Types.ObjectId(),
        name: 'Student',
        email: 'student@example.com',
        password: previousHash,
        role: 'student',
    });
    t.mock.method(User, 'findById', () => ({ select: async () => user }));
    const save = t.mock.method(User.collection, 'updateOne', async () => ({ matchedCount: 1 }));
    const oldToken = jwt.sign({ id: user._id }, process.env.JWT_SECRET);
    const oldRequest = { headers: { authorization: `Bearer ${oldToken}` } };
    const next = t.mock.fn();
    await protect(oldRequest, response(), next);
    assert.equal(next.mock.callCount(), 1);

    const userSession = { _id: user._id, passwordVersion: 0 };
    const denied = response();
    await changePassword({
        user: userSession,
        body: { currentPassword: 'wrong-password', newPassword: 'updated-password' },
    }, denied);
    assert.equal(denied.code, 400);
    assert.equal(save.mock.callCount(), 0);

    const changed = response();
    await changePassword({
        user: userSession,
        body: { currentPassword: 'previous-password', newPassword: 'updated-password' },
    }, changed);
    const [filter, update] = save.mock.calls[0].arguments;
    assert.equal(filter.password, previousHash);
    assert.equal(update.$set.passwordVersion, 1);
    assert.equal(await bcrypt.compare('updated-password', update.$set.password), true);

    const expired = response();
    await protect(oldRequest, expired, next);
    assert.equal(expired.code, 401);
    assert.equal(next.mock.callCount(), 1);
    await protect({ headers: { authorization: `Bearer ${changed.body.token}` } }, response(), next);
    assert.equal(next.mock.callCount(), 2);
});
