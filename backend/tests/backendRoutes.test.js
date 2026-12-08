const { test } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { Duplex } = require('node:stream');
const { spawnSync } = require('node:child_process');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const app = require('../server');
const User = require('../models/User');
const Quiz = require('../models/Quiz');
const QuizAttempt = require('../models/QuizAttempt');
const { errorHandler } = require('../middleware/errorMiddleware');


const student = { _id: new mongoose.Types.ObjectId(), role: 'student' };
process.env.JWT_SECRET = 'test-only-secret';
const authorization = 'Bearer ' + jwt.sign({ id: student._id }, process.env.JWT_SECRET);

// Exercise the mounted Express routes through Node's HTTP parser without binding a port.
async function request(path, { method = 'GET', headers = {}, body = '' } = {}) {
    const chunks = [];
    const socket = new Duplex({
        read() {},
        write(chunk, encoding, done) { chunks.push(Buffer.from(chunk)); done(); },
    });
    const server = http.createServer();
    const finished = new Promise((resolve, reject) => {
        server.once('request', (req, res) => {
            res.once('finish', resolve);
            app(req, res);
        });
        socket.once('error', reject);
    });
    server.emit('connection', socket);
    const lines = [
        method + ' ' + path + ' HTTP/1.1', 'Host: localhost', 'Connection: close',
        'Content-Length: ' + Buffer.byteLength(body),
        ...Object.entries(headers).map(([name, value]) => name + ': ' + value),
    ];
    socket.push(lines.join('\r\n') + '\r\n\r\n' + body);
    await finished;
    socket.destroy();
    const raw = Buffer.concat(chunks).toString();
    return {
        status: Number(raw.split(' ')[1]),
        json: () => JSON.parse(raw.slice(raw.indexOf('\r\n\r\n') + 4)),
    };
}

async function expectError(response, status) {
    assert.equal(response.status, status);
    const body = await response.json();
    assert.deepEqual(Object.keys(body), ['message']);
    assert.ok(typeof body.message === 'string' && body.message.trim());
    return body.message;
}

test('missing startup settings exit with a clear error', () => {
    for (const key of ['MONGO_URI', 'JWT_SECRET', 'JWT_EXPIRE']) {
        const env = { ...process.env, MONGO_URI: 'mongodb://127.0.0.1/test', JWT_EXPIRE: '1h', [key]: '' };
        const result = spawnSync(process.execPath, [require.resolve('../server')], { env, encoding: 'utf8' });
        assert.equal(result.status, 1);
        assert.match(result.stderr, new RegExp('Missing required settings: ' + key));
    }
});

test('health and root reflect the database connection', async t => {
    for (const path of ['/', '/api/health']) {
        assert.match(await expectError(await request(path), 503), /MongoDB is unavailable/);
    }
    const connection = mongoose.connection;
    Object.defineProperty(connection, 'readyState', { configurable: true, value: 1 });
    t.after(() => { delete connection.readyState; });
    const response = await request('/api/health');
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { status: 'ok', mongodb: 'connected' });
});

test('unknown route, malformed JSON, bad input and bad credentials use message errors', async t => {
    await expectError(await request('/missing'), 404);
    for (const route of ['login', 'register']) {
        for (const body of ['{', '{"email":17,"password":"example"}']) {
            await expectError(await request('/api/auth/' + route, {
                method: 'POST', headers: { 'Content-Type': 'application/json' }, body,
            }), 400);
        }
    }
    t.mock.method(User.collection, 'findOne', async () => null);
    await expectError(await request('/api/auth/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'student@example.com', password: 'wrong' }),
    }), 401);
    await expectError(await request('/api/auth/me', { headers: { authorization: 'Bearer invalid' } }), 401);
});

test('oversized upload returns 413 with a message', () => {
    const res = { status(code) { this.code = code; return this; }, json(body) { this.body = body; } };
    errorHandler({ name: 'MulterError', code: 'LIMIT_FILE_SIZE' }, {}, res);
    assert.equal(res.code, 413);
    assert.deepEqual(res.body, { message: 'File is too large (max 10 MB)' });
});

test('a valid token survives a database outage and works after recovery', async t => {
    const timeout = mongoose.get('bufferTimeoutMS');
    mongoose.set('bufferTimeoutMS', 5);
    t.after(() => mongoose.set('bufferTimeoutMS', timeout));
    const me = () => request('/api/auth/me', { headers: { authorization } });
    await expectError(await me(), 503);
    t.mock.method(User.collection, 'findOne', async () => student);
    assert.equal((await me()).status, 200);
});

test('quiz submit writes selected and skipped answers with the score, and rejects a second submission', async t => {
    const quizId = new mongoose.Types.ObjectId();
    const record = { _id: new mongoose.Types.ObjectId(), quiz: quizId, student: student._id,
        status: 'in-progress', startedAt: new Date(), totalMarks: 2, __v: 0 };
    const question = { text: 'Choose one', options: ['A', 'B'], correctIndex: 0, marks: 1 };
    t.mock.method(User.collection, 'findOne', async () => student);
    t.mock.method(Quiz.collection, 'findOne', async () => ({
        _id: quizId, timeLimit: 5, questions: [question, question],
    }));
    t.mock.method(QuizAttempt.collection, 'findOne', async filter => {
        assert.equal(String(filter.quiz), String(quizId));
        assert.equal(String(filter.student), String(student._id));
        return { ...record };
    });
    const write = t.mock.method(QuizAttempt.collection, 'updateOne', async (filter, update) => {
        assert.equal(String(filter._id), String(record._id));
        Object.assign(record, update.$set);
        return { matchedCount: 1 };
    });
    const submit = answers => request('/api/quizzes/' + quizId + '/submit', {
        method: 'POST', headers: { authorization, 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers }),
    });
    await expectError(await submit([4, null]), 400);
    assert.equal(write.mock.callCount(), 0);
    const result = await submit([0, null]);
    assert.equal(result.status, 200);
    assert.equal((await result.json()).percentage, 50);
    assert.deepEqual(Array.from(record.answers), [0, null]);
    assert.equal(record.score, 1);
    assert.equal(record.status, 'submitted');
    await expectError(await submit([1, 1]), 409);
    assert.equal(write.mock.callCount(), 1);
});
