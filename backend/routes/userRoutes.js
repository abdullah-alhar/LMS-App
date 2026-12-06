const express = require('express');
const {
    getUsers, getUser, createUser, updateUser, getPendingLecturer, approveLecturer,
} = require('../controllers/userController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect, authorize(['admin'])); //every route below is admin-only

router.get('/pending-lecturers', getPendingLecturer);
router.put('/approve-lecturer/:id', approveLecturer);

router.get('/', getUsers);
router.post('/', createUser);
router.get('/:id', getUser);
router.patch('/:id', updateUser);

module.exports = router;
