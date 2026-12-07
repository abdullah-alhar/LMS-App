const { test } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const Course = require('../models/Course');
const cloudinary = require('../config/cloudinary');
const { createCourse, updateCourse } = require('../controllers/courseController');

function response() {
    return {
        status(code) { this.code = code; return this; },
        json(body) { this.body = body; },
    };
}

test('course uploads persist the thumbnail and replace the previous image after saving', async (t) => {
    const lecturer = new mongoose.Types.ObjectId();
    const buffer = Buffer.from('test image');
    let uploaded = 0;
    t.mock.method(cloudinary.uploader, 'upload_stream', (options, done) => ({
        end(data) {
            assert.equal(data, buffer);
            assert.equal(options.resource_type, 'image');
            const publicId = `image-${++uploaded}`;
            done(null, { public_id: publicId, secure_url: `https://images.example/${publicId}` });
        },
    }));
    const destroy = t.mock.method(cloudinary.uploader, 'destroy', async () => {});
    let stored;
    t.mock.method(Course.collection, 'insertOne', async (document) => {
        stored = document;
        return { insertedId: document._id };
    });

    const createResult = response();
    await createCourse({
        body: { title: 'Math', code: 'm01', enrolKey: 'key' },
        user: { _id: lecturer },
        file: { buffer },
    }, createResult);
    assert.equal(createResult.code, 201);
    assert.deepEqual(stored.thumbnail, { publicId: 'image-1', url: 'https://images.example/image-1' });

    t.mock.method(Course, 'findById', async () => Course.hydrate(stored));
    t.mock.method(Course.collection, 'updateOne', async (filter, update) => {
        assert.equal(filter['thumbnail.publicId'], 'image-1');
        assert.equal(destroy.mock.callCount(), 0);
        assert.equal(update.$set.thumbnail.publicId, 'image-2');
        return { matchedCount: 1 };
    });

    const updateResult = response();
    await updateCourse({
        params: { id: stored._id },
        user: { _id: lecturer, role: 'lecturer' },
        file: { buffer },
    }, updateResult);
    assert.equal(updateResult.code, 200);
    assert.equal(updateResult.body.thumbnail.url, 'https://images.example/image-2');
    assert.equal(destroy.mock.calls[0].arguments[0], 'image-1');
});
