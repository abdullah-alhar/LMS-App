if (require.main === module) require('dotenv').config();
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const express = require('express')
const cors = require('cors')

const app = express() //create the app
app.use(cors()) //allow the mobile app to call us
app.use(express.json())  //read json sent in request bodies

//login and register routes
const authRoutes = require('./routes/authRoutes');
app.use('/api/auth', authRoutes);
app.get(['/', '/api/health'], (req, res) => {
    res.set('Cache-Control', 'no-store');
    if (mongoose.connection.readyState !== 1) {
        return res.status(503).json({ message: 'LMS API is running. MongoDB is unavailable.' });
    }
    if (req.path === '/') return res.json({ message: 'LMS API is running' });
    res.json({ status: 'ok', mongodb: 'connected' });
});

//user routes
const userRoutes = require('./routes/userRoutes');
app.use('/api/users', userRoutes);

//course routes
const courseRoutes = require('./routes/courseRoutes');
app.use('/api/courses', courseRoutes);

//quiz routes
const quizRoutes = require('./routes/quizRoutes');
app.use('/api/quizzes', quizRoutes);

const assignmentRoutes = require('./routes/assignmentRoutes');
app.use('/api/assignments', assignmentRoutes);

//error handling middleware (always LAST, after every route)
const {notFound, errorHandler} = require('./middleware/errorMiddleware');
app.use(notFound); //catch 404 errors
app.use(errorHandler); //catch all other errors

const connectDB = require('./config/db');

async function start() {
  const missing = ['MONGO_URI', 'JWT_SECRET', 'JWT_EXPIRE'].filter(key => !process.env[key]?.trim());
  if (missing.length) throw new Error('Missing required settings: ' + missing.join(', '));
  try {
    const probe = jwt.sign({}, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRE });
    const { iat, exp } = jwt.decode(probe);
    if (!(exp > iat)) throw new Error();
  } catch {
    throw new Error('JWT_EXPIRE must be a positive duration, for example 7d');
  }
  const port = Number(process.env.PORT?.trim() || 5001);
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error('PORT must be a valid port number');
  await connectDB();
  const server = app.listen(port);
  server.once('listening', () => console.log('Server running on port ' + server.address().port));
  server.once('error', async error => {
    console.error('Server startup failed:', error.message);
    process.exitCode = 1;
    await mongoose.disconnect();
  });
}

if (require.main === module) {
  start().catch(error => {
    console.error('Server startup failed:', error.message);
    process.exitCode = 1;
  });
}

module.exports = app;
