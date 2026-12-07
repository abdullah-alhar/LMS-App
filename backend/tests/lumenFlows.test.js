const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const Course = require('../models/Course');
const Material = require('../models/Material');
const User = require('../models/User');
const Assignment = require('../models/Assignment');
const AssignmentSubmission = require('../models/AssignmentSubmission');
const Enrolment = require('../models/Enrolment');
const { createCourse, getCourse, getDashboardStats } = require('../controllers/courseController');
const { updateMaterial } = require('../controllers/materialController');
const { getMyTasks } = require('../controllers/assignmentController');
const { requestPasswordReset, resetPassword } = require('../controllers/passwordResetController');
const Quiz = require('../models/Quiz');
const QuizAttempt = require('../models/QuizAttempt');
const { startQuiz } = require('../controllers/attemptController');

function response() {
    return {
        status(code) { this.code = code; return this; },
        json(body) { this.body = body; },
    };
}

test('admin course creation requires an approved lecturer and persists the semester and year', async (t) => {
    const lecturer = new mongoose.Types.ObjectId();
    const admin = { _id: new mongoose.Types.ObjectId(), role: 'admin' };
    const assignee = t.mock.method(User, 'findOne', async () => ({ _id: lecturer }));
    const save = t.mock.method(Course.collection, 'insertOne', async (course) => ({ insertedId: course._id }));
    const missing = response();
    await createCourse({ user: admin, body: { title: 'Algebra' } }, missing);
    assert.equal(missing.code, 400);
    assert.equal(save.mock.callCount(), 0);

    const result = response();
    await createCourse({
        user: admin,
        body: { title: 'Algebra', code: 'M101', lecturerId: lecturer, semester: 'Spring', year: '2027' },
    }, result);
    assert.equal(result.code, 201);
    assert.equal(result.body.lecturer, lecturer);
    assert.equal(result.body.semester, 'Spring');
    assert.equal(result.body.year, 2027);
    assert.equal(assignee.mock.calls[0].arguments[0].isApproved, true);
});

test('material edit checks course ownership and persists a module name', async (t) => {
    const owner = new mongoose.Types.ObjectId();
    const courseId = new mongoose.Types.ObjectId();
    const material = Material.hydrate({
        _id: new mongoose.Types.ObjectId(), course: courseId, title: 'Reading',
        type: 'link', url: 'https://example.com/old', uploadedBy: owner,
    });
    t.mock.method(Material, 'findOne', async () => material);
    t.mock.method(Course, 'findById', async () => ({ lecturer: owner }));
    const save = t.mock.method(Material.collection, 'updateOne', async () => ({ matchedCount: 1 }));
    const req = {
        params: { id: courseId, materialId: material._id },
        body: { title: 'Reading list', moduleTitle: 'Module 1', url: 'https://example.com/new' },
        user: { _id: new mongoose.Types.ObjectId(), role: 'lecturer' },
    };
    const denied = response();
    await updateMaterial(req, denied);
    assert.equal(denied.code, 403);
    assert.equal(save.mock.callCount(), 0);

    const result = response();
    await updateMaterial({ ...req, user: { ...req.user, _id: owner } }, result);
    assert.equal(result.body.moduleTitle, 'Module 1');
    assert.equal(save.mock.calls[0].arguments[1].$set.url, req.body.url);
});

test('reset code is consumed atomically and revokes previous sessions', async (t) => {
    const code = 'a'.repeat(48);
    let consumed = false;
    t.mock.method(User, 'exists', async () => true);
    const update = t.mock.method(User, 'updateOne', async () => {
        if (consumed) return { matchedCount: 0 };
        consumed = true;
        return { matchedCount: 1 };
    });
    const req = { body: { code, password: 'new-password' } };
    const first = response();
    await resetPassword(req, first);
    assert.match(first.body.message, /Password reset/);
    const [filter, changes] = update.mock.calls[0].arguments;
    assert.equal(filter.passwordResetDigest, createHash('sha256').update(code).digest('hex'));
    assert.equal(changes.$unset.passwordResetDigest, '');
    assert.equal(changes.$inc.passwordVersion, 1);
    assert.equal(await bcrypt.compare(req.body.password, changes.$set.password), true);
    const repeated = response();
    await resetPassword(req, repeated);
    assert.equal(repeated.code, 400);
});

test('password reset stores only the digest of the code sent by email', async (t) => {
    process.env.RESEND_API_KEY = 'test-key';
    process.env.PASSWORD_RESET_FROM = 'Lumen <reset@example.com>';
    const email = 'student@example.com';
    const store = t.mock.method(User, 'findOneAndUpdate', async () => ({ email }));
    const deliver = t.mock.method(globalThis, 'fetch', async () => ({ ok: true }));
    const result = response();
    await requestPasswordReset({ body: { email } }, result);
    assert.equal(result.code, 202);
    const [filter, update] = store.mock.calls[0].arguments;
    const mail = JSON.parse(deliver.mock.calls[0].arguments[1].body);
    const code = mail.text.match(/[a-f0-9]{48}/)[0];
    assert.equal(filter.email, email);
    assert.equal(update.$set.passwordResetDigest, createHash('sha256').update(code).digest('hex'));
    assert.deepEqual(mail.to, [email]);
    assert.equal(JSON.stringify(result.body).includes(code), false);
});

test('student tasks only search enrolled courses and mark personal submissions', async (t) => {
    const course = { _id: new mongoose.Types.ObjectId(), title: 'Algebra' };
    const student = new mongoose.Types.ObjectId();
    const task = { _id: new mongoose.Types.ObjectId(), course };
    const enrolments = t.mock.method(Enrolment, 'distinct', async () => [course._id]);
    const query = { select: () => query, populate: () => query, sort: () => query, lean: async () => [task] };
    const assignments = t.mock.method(Assignment, 'find', () => query);
    const submissions = t.mock.method(AssignmentSubmission, 'distinct', async () => [task._id]);
    const result = response();
    await getMyTasks({ user: { _id: student, role: 'student' } }, result);
    assert.deepEqual(enrolments.mock.calls[0].arguments, ['course', { student }]);
    assert.deepEqual(assignments.mock.calls[0].arguments, [{ course: { $in: [course._id] } }]);
    assert.deepEqual(submissions.mock.calls[0].arguments[1].student, student);
    assert.deepEqual(result.body, [{ ...task, submitted: true }]);
});

test('getCourse exposes enrolKey only to course managers', async (t) => {
    const owner = new mongoose.Types.ObjectId();
    const courseDoc = Course.hydrate({
        _id: new mongoose.Types.ObjectId(),
        title: 'Networks',
        code: 'IT2030',
        lecturer: owner,
        enrolKey: 'LUM-2030',
    });
    const chain = {
        select() { return this; },
        populate: async () => courseDoc,
    };
    t.mock.method(Course, 'findById', () => chain);

    const studentRes = response();
    await getCourse({ params: { id: courseDoc._id }, user: { _id: new mongoose.Types.ObjectId(), role: 'student' } }, studentRes);
    assert.equal(studentRes.code, 200);
    assert.equal(studentRes.body.enrolKey, undefined);

    const lecturerRes = response();
    await getCourse({ params: { id: courseDoc._id }, user: { _id: owner, role: 'lecturer' } }, lecturerRes);
    assert.equal(lecturerRes.code, 200);
    assert.equal(lecturerRes.body.enrolKey, 'LUM-2030');
});

test('admin and lecturer dashboard stats aggregate real counts', async (t) => {
    t.mock.method(Course, 'countDocuments', async () => 4);
    t.mock.method(Course, 'distinct', async () => [new mongoose.Types.ObjectId()]);
    t.mock.method(User, 'countDocuments', async ({ role, isApproved }) => (
        role === 'lecturer' ? (isApproved === false ? 2 : 3) : 22
    ));
    t.mock.method(Enrolment, 'countDocuments', async () => 18);
    t.mock.method(AssignmentSubmission, 'find', () => ({ select: () => ({ lean: async () => [] }) }));

    const adminRes = response();
    await getDashboardStats({ user: { _id: new mongoose.Types.ObjectId(), role: 'admin' } }, adminRes);
    assert.deepEqual(adminRes.body, {
        role: 'admin', totalCourses: 4, totalLecturers: 3, totalStudents: 22, totalEnrollments: 18, pendingApprovals: 2,
    });

    const lecturerRes = response();
    await getDashboardStats({ user: { _id: new mongoose.Types.ObjectId(), role: 'lecturer' } }, lecturerRes);
    assert.deepEqual(lecturerRes.body, {
        role: 'lecturer', totalCourses: 1, totalStudents: 18, toGradeCount: 0, pendingAssignment: null,
    });
});

test('startQuiz enforces quizKey when configured and hides it from response', async (t) => {
    const owner = new mongoose.Types.ObjectId();
    const quizId = new mongoose.Types.ObjectId();
    const course = { _id: new mongoose.Types.ObjectId(), lecturer: owner };
    const quizDoc = Quiz.hydrate({
        _id: quizId,
        course,
        title: 'Loops Quiz',
        timeLimit: 10,
        isPublished: true,
        quizKey: 'QUIZ-1010',
        questions: [{ text: 'Q1', options: ['a', 'b'], correctIndex: 0, marks: 1 }],
        createdBy: owner,
    });
    t.mock.method(Quiz, 'findById', () => ({ select: () => ({ populate: async () => quizDoc }) }));
    t.mock.method(Enrolment, 'exists', async () => true);
    t.mock.method(QuizAttempt, 'findOne', async () => null);
    t.mock.method(QuizAttempt, 'create', async (payload) => ({ ...payload, _id: new mongoose.Types.ObjectId(), startedAt: new Date() }));

    const denied = response();
    await startQuiz({ params: { quizId }, user: { _id: new mongoose.Types.ObjectId(), role: 'student' }, body: { quizKey: 'WRONG' } }, denied);
    assert.equal(denied.code, 403);

    const allowed = response();
    await startQuiz({ params: { quizId }, user: { _id: new mongoose.Types.ObjectId(), role: 'student' }, body: { quizKey: 'quiz-1010' } }, allowed);
    assert.equal(allowed.code, 201);
    assert.equal(allowed.body.quiz.quizKey, undefined);
    assert.equal(allowed.body.quiz.hasQuizKey, true);
});
