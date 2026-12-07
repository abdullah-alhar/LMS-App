const express = require('express');
const {
  getAssignment,
  getMyTasks,
  updateAssignment,
  deleteAssignment,
  submitAssignment,
  getMySubmission,
  getSubmissions,
  gradeSubmission,
  getSubmissionFile,
} = require('../controllers/assignmentController');
const upload = require('../middleware/uploadMiddleware');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(protect);
router.get('/mine', authorize(['student', 'lecturer']), getMyTasks);

router.post('/:assignmentId/submit', authorize(['student']), upload.single('file'), submitAssignment);
router.get('/:assignmentId/my-submission', authorize(['student']), getMySubmission);
router.get('/:assignmentId/submissions', authorize(['lecturer', 'admin']), getSubmissions);
router.get('/submissions/:submissionId/file', getSubmissionFile);
router.patch('/submissions/:submissionId/grade', authorize(['lecturer', 'admin']), gradeSubmission);
router.route('/:assignmentId').get(getAssignment).patch(authorize(['lecturer', 'admin']), updateAssignment)
  .delete(authorize(['lecturer', 'admin']), deleteAssignment);

module.exports = router;
