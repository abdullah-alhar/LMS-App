const Course = require('../models/Course');
const User = require('../models/User');
const Enrolment = require('../models/Enrolment');
const { deletePrivateVideo } = require('../utils/muxVideo');
const Material = require('../models/Material');
const Quiz = require('../models/Quiz');
const { deleteDocument } = require('../utils/documentFiles');
const { canManage } = require('../utils/permissions');
const QuizAttempt = require('../models/QuizAttempt');
const Assignment = require('../models/Assignment');
const AssignmentSubmission = require('../models/AssignmentSubmission');
const { uploadThumbnail, deleteThumbnail } = require('../utils/courseThumbnails');

async function saveCourse(course, file) {
    if (!file) return course.save();

    await course.validate();
    const previousId = course.thumbnail?.publicId;
    const thumbnail = await uploadThumbnail(file.buffer);
    course.thumbnail = thumbnail;
    if (!course.isNew) course.$where = { 'thumbnail.publicId': previousId ?? null };
    try {
        await course.save();
    } catch (error) {
        await deleteThumbnail(thumbnail.publicId);
        if (error.name === 'DocumentNotFoundError') {
            throw Object.assign(new Error('The course changed during the upload. Reload and try again.'), { statusCode: 409 });
        }
        throw error;
    }
    await deleteThumbnail(previousId);
}

//lecturer can create a course (post)
const createCourse = async (req, res) => {
    const { title, code, description, enrolKey, semester, year, lecturerId } = req.body || {};
    let lecturer = req.user._id;
    if (req.user.role === 'admin') {
        if (!lecturerId) return res.status(400).json({ message: 'Choose a lecturer for this course.' });
        const assignee = await User.findOne({ _id: lecturerId, role: 'lecturer', isApproved: true, isActive: { $ne: false } });
        if (!assignee) return res.status(400).json({ message: 'Choose an active, approved lecturer.' });
        lecturer = assignee._id;
    }

    const course = new Course({
        title,
        code,
        description,
        enrolKey,
        semester,
        year: year === '' ? undefined : year,
        lecturer,
    });
    await saveCourse(course, req.file);
    res.status(201).json(course);
};

//everyone can view all course (get)
const getCourses = async (req, res) => {
    const [courses, counts] = await Promise.all([
        Course.find()
            .populate('lecturer', 'name email isActive isApproved')
            .sort({ createdAt: -1 })
            .lean(),
        Enrolment.aggregate([{ $group: { _id: '$course', count: { $sum: 1 } } }]),
    ]);
    const countMap = new Map(counts.map((entry) => [String(entry._id), entry.count]));
    res.status(200).json(courses.map((course) => ({
        ...course,
        studentCount: countMap.get(String(course._id)) || 0,
    })));
};

//everyone can view one course (get /:id)
//a bad id like "abc" throws a CastError → errorHandler sends 400 "Invalid id"
const getCourse = async (req, res) => {
    const course = await Course.findById(req.params.id)
        .select('+enrolKey')
        .populate('lecturer', 'name email');

    if (!course) {
        return res.status(404).json({ message: 'Course not found' });
    }

    const payload = course.toObject();
    if (!canManage(course, req.user)) {
        delete payload.enrolKey;
    }

    res.status(200).json(payload);
};

const getDashboardStats = async (req, res) => {
    if (req.user.role === 'admin') {
        const [totalCourses, totalLecturers, totalStudents, totalEnrollments, pendingApprovals] = await Promise.all([
            Course.countDocuments(),
            User.countDocuments({ role: 'lecturer', isApproved: true, isActive: { $ne: false } }),
            User.countDocuments({ role: 'student', isActive: { $ne: false } }),
            Enrolment.countDocuments(),
            User.countDocuments({ role: 'lecturer', isApproved: false, isActive: { $ne: false } }),
        ]);
        return res.status(200).json({
            role: 'admin',
            totalCourses,
            totalLecturers,
            totalStudents,
            totalEnrollments,
            pendingApprovals,
        });
    }

    if (req.user.role === 'lecturer') {
        const courseIds = await Course.distinct('_id', { lecturer: req.user._id });
        const [totalStudents, ungraded] = await Promise.all([
            Enrolment.countDocuments({ course: { $in: courseIds } }),
            AssignmentSubmission.find({ course: { $in: courseIds }, gradedAt: null })
                .select('assignment')
                .lean(),
        ]);

        let pendingAssignment = null;
        if (ungraded.length > 0) {
            const byAssignment = new Map();
            for (const sub of ungraded) {
                const key = String(sub.assignment);
                byAssignment.set(key, (byAssignment.get(key) || 0) + 1);
            }
            const [topId, pendingCount] = [...byAssignment.entries()].sort((a, b) => b[1] - a[1])[0];
            const assignment = await Assignment.findById(topId).populate('course', 'title code').lean();
            if (assignment) {
                pendingAssignment = {
                    _id: assignment._id,
                    title: assignment.title,
                    dueDate: assignment.dueDate,
                    course: assignment.course,
                    pendingCount,
                };
            }
        }

        return res.status(200).json({
            role: 'lecturer',
            totalCourses: courseIds.length,
            totalStudents,
            toGradeCount: ungraded.length,
            pendingAssignment,
        });
    }

    const enrolledIds = await Enrolment.distinct('course', { student: req.user._id });
    const upcomingIds = await Assignment.find({
        course: { $in: enrolledIds },
        dueDate: { $gt: new Date() },
    }).distinct('_id');
    const submittedIds = await AssignmentSubmission.distinct('assignment', {
        student: req.user._id,
        assignment: { $in: upcomingIds },
    });
    return res.status(200).json({
        role: 'student',
        enrolledCount: enrolledIds.length,
        pendingTasksCount: Math.max(0, upcomingIds.length - submittedIds.length),
    });
};

//owner lecturer or admin can edit a course (patch /:id)
const updateCourse = async (req, res) => {
    const course = await Course.findById(req.params.id);

    //check order: exists? (404) → yours? (403) → then change it
    if (!course) {
        return res.status(404).json({ message: 'Course not found' });
    }
    if (!canManage(course, req.user)) {
        return res.status(403).json({ message: 'You can only edit your own courses' });
    }

    //only change the fields that were sent; "lecturer" is never taken from the body
    const { title, code, description, enrolKey, semester, year } = req.body || {};
    if (title !== undefined) course.title = title;
    if (code !== undefined) course.code = code;
    if (description !== undefined) course.description = description;
    if (enrolKey !== undefined) course.enrolKey = enrolKey;
    if (semester !== undefined) course.semester = semester;
    if (year !== undefined) course.year = year === '' ? undefined : year;

    await saveCourse(course, req.file);
    res.status(200).json(course);
};

//owner lecturer or admin can delete a course (delete /:id)
const deleteCourse = async (req, res) => {
    const course = await Course.findById(req.params.id);

    if (!course) {
        return res.status(404).json({ message: 'Course not found' });
    }
    if (!canManage(course, req.user)) {
        return res.status(403).json({ message: 'You can only delete your own courses' });
    }

    // cascade delete: remove Cloudinary files, materials and enrolments so none are left orphaned
    const materials = await Material.find({ course: course._id });
    for (const m of materials) {
        if (m.publicId) await deleteDocument(m);
        if (m.type === 'private-video') await deletePrivateVideo(m);
    }
    const quizIds = await Quiz.find({ course: course._id }).distinct('_id');
    await QuizAttempt.deleteMany({ quiz: { $in: quizIds } });

    await Material.deleteMany({ course: course._id });
    await Enrolment.deleteMany({ course: course._id });
    await Quiz.deleteMany({ course: course._id });
    const assignmentIds = await Assignment.find({ course: course._id }).distinct('_id');
    const assignmentSubmissions = await AssignmentSubmission.find({ assignment: { $in: assignmentIds } });
    for (const submission of assignmentSubmissions) {
        if (submission.publicId) {
            await deleteDocument(submission);
        }
    }
    await AssignmentSubmission.deleteMany({ assignment: { $in: assignmentIds } });
    await Assignment.deleteMany({ course: course._id });
    const deleted = await Course.findByIdAndDelete(course._id);
    await deleteThumbnail(deleted?.thumbnail?.publicId);
    res.status(200).json({ message: 'Course deleted' });
};

module.exports = { createCourse, getCourses, getCourse, getDashboardStats, updateCourse, deleteCourse };
