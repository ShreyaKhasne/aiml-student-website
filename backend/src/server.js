require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const bcrypt = require('bcryptjs');
const { initialize, run, get, all } = require('./db');
const { JWT_SECRET, signToken, authenticate, authorize } = require('./auth');

const app = express();
const httpServer = http.createServer(app);
const io = new Server(httpServer, {
  cors: { origin: process.env.CORS_ORIGIN || 'http://localhost:5173', credentials: true }
});
const emitUpdate = (resource, action, payload = {}) => io.emit('resource-updated', { resource, action, payload });
io.use(async (socket, next) => {
  const token = socket.handshake.auth?.token;
  if (!token) return next(new Error('Authentication required'));
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const user = await get(
      'SELECT id,name,role,approved,active FROM users WHERE id = ?',
      [payload.sub]
    );
    if (!user || !user.active || !user.approved) return next(new Error('Inactive or unapproved account'));
    socket.user = user;
    return next();
  } catch {
    return next(new Error('Invalid token'));
  }
});
io.on('connection', (socket) => {
  socket.join(`role:${socket.user.role}`);
  socket.on('exam:violation', async (event = {}) => {
    if (socket.user.role !== 'Student') return;
    const examId = Number(event.examId);
    if (!Number.isInteger(examId) || examId <= 0) return;
    const submission = await get(
      'SELECT id FROM submissions WHERE exam_id = ? AND student_id = ?',
      [examId, socket.user.id]
    );
    if (!submission) return;
    if (typeof event.type !== 'string' || event.type.length > 200) return;
    io.to('role:Faculty').to('role:Admin').emit('exam:violation', {
      studentId: socket.user.id,
      examId,
      type: event.type.trim(),
      at: new Date().toISOString()
    });
  });
});
app.use(helmet());
app.use(cors({ origin: process.env.CORS_ORIGIN || 'http://localhost:5173', credentials: true }));
app.use(express.json({ limit: '2mb' }));
app.use(morgan('dev'));

const asyncRoute = (handler) => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
const requireApproved = (req, res, next) => {
  if (!req.user.approved) return res.status(403).json({ message: 'Account awaiting approval' });
  next();
};

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

app.post('/api/auth/register', asyncRoute(async (req, res) => {
  const { name, identifier, email, password, role = 'Student' } = req.body;
  if (!name || !identifier || !password) return res.status(400).json({ message: 'Name, identifier and password are required' });
  if (!['Student', 'Faculty', 'Admin', 'Proctor'].includes(role)) return res.status(400).json({ message: 'Invalid role' });
  if (password.length < 8) return res.status(400).json({ message: 'Password must be at least 8 characters' });
  const exists = await get('SELECT id FROM users WHERE identifier = ? OR email = ?', [identifier.trim(), (email || '').trim()]);
  if (exists) return res.status(409).json({ message: 'Account already exists' });
  const result = await run(
    'INSERT INTO users (name, identifier, email, password_hash, role, approved) VALUES (?, ?, ?, ?, ?, ?)',
    [name.trim(), identifier.trim(), email?.trim() || null, await bcrypt.hash(password, 12), role, role === 'Student' ? 1 : 0]
  );
  emitUpdate('users', 'created', await get('SELECT id,name,identifier,email,role,approved,active,created_at FROM users WHERE id=?', [result.id]));
  res.status(201).json({ id: result.id, message: 'Account created', approved: role === 'Student' });
}));

app.post('/api/auth/login', asyncRoute(async (req, res) => {
  const { identifier, password, role } = req.body;
  if (!identifier || !password) return res.status(400).json({ message: 'Identifier and password are required' });
  const user = await get('SELECT * FROM users WHERE identifier = ? OR email = ?', [identifier.trim(), identifier.trim()]);
  if (!user || !(await bcrypt.compare(password, user.password_hash))) return res.status(401).json({ message: 'Invalid credentials' });
  if (!user.active) return res.status(403).json({ message: 'Account is inactive' });
  if (role && user.role.toLowerCase() !== role.toLowerCase()) return res.status(403).json({ message: 'Role does not match account' });
  res.json({
    token: signToken(user),
    user: { id: user.id, name: user.name, identifier: user.identifier, email: user.email, role: user.role, approved: !!user.approved }
  });
}));

app.get('/api/auth/me', authenticate, (req, res) => res.json({ user: req.user }));

app.use('/api', authenticate, requireApproved);

app.get('/api/state/:key', asyncRoute(async (req, res) => {
  if (!/^[a-z0-9][a-z0-9:_.-]{0,99}$/i.test(req.params.key)) {
    return res.status(400).json({ message: 'Invalid state key' });
  }
  const row = await get('SELECT key,value,updated_at FROM portal_state WHERE key=?', [req.params.key]);
  if (!row) return res.status(404).json({ message: 'State not found' });
  try {
    res.json({ key: row.key, value: JSON.parse(row.value), updatedAt: row.updated_at });
  } catch {
    res.status(500).json({ message: 'Stored state is invalid' });
  }
}));

app.put('/api/state/:key', asyncRoute(async (req, res) => {
  if (!/^[a-z0-9][a-z0-9:_.-]{0,99}$/i.test(req.params.key)) {
    return res.status(400).json({ message: 'Invalid state key' });
  }
  if (!Object.prototype.hasOwnProperty.call(req.body, 'value')) {
    return res.status(400).json({ message: 'value is required' });
  }
  let serialized;
  try {
    serialized = JSON.stringify(req.body.value);
  } catch {
    return res.status(400).json({ message: 'value must be JSON serializable' });
  }
  await run(`INSERT INTO portal_state (key,value,owner_id,updated_by,updated_at)
    VALUES (?,?,?,?,datetime('now'))
    ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_by=excluded.updated_by,updated_at=datetime('now')`,
    [req.params.key, serialized, req.user.id, req.user.id]);
  const row = await get('SELECT key,value,updated_at FROM portal_state WHERE key=?', [req.params.key]);
  const payload = { key: row.key, value: JSON.parse(row.value), updatedAt: row.updated_at };
  emitUpdate('portal-state', 'saved', payload);
  res.json(payload);
}));

app.get('/api/users', authorize('Admin'), asyncRoute(async (req, res) => {
  res.json(await all('SELECT id,name,identifier,email,role,approved,active,created_at FROM users ORDER BY created_at DESC'));
}));

app.patch('/api/users/:id', authorize('Admin'), asyncRoute(async (req, res) => {
  const allowed = ['approved', 'active', 'role', 'name'];
  const fields = Object.keys(req.body).filter((key) => allowed.includes(key));
  if (!fields.length) return res.status(400).json({ message: 'No supported fields provided' });
  await run(`UPDATE users SET ${fields.map((field) => `${field} = ?`).join(',')} WHERE id = ?`,
    [...fields.map((field) => req.body[field]), req.params.id]);
  emitUpdate('users', 'updated', await get('SELECT id,name,identifier,email,role,approved,active,created_at FROM users WHERE id = ?', [req.params.id]));
  res.json(await get('SELECT id,name,identifier,email,role,approved,active,created_at FROM users WHERE id = ?', [req.params.id]));
}));

app.get('/api/questions', authorize('Faculty', 'Admin'), asyncRoute(async (req, res) => {
  const rows = req.user.role === 'Admin'
    ? await all('SELECT * FROM questions ORDER BY id DESC')
    : await all('SELECT * FROM questions WHERE faculty_id = ? ORDER BY id DESC', [req.user.id]);
  res.json(rows.map((row) => ({ ...row, options: row.options ? JSON.parse(row.options) : null })));
}));

app.post('/api/questions', authorize('Faculty', 'Admin'), asyncRoute(async (req, res) => {
  const { subject, type = 'MCQ', prompt, options, correctAnswer, marks = 1, difficulty = 'Medium' } = req.body;
  if (!subject || !prompt) return res.status(400).json({ message: 'Subject and prompt are required' });
  const result = await run(
    'INSERT INTO questions (faculty_id,subject,type,prompt,options,correct_answer,marks,difficulty) VALUES (?,?,?,?,?,?,?,?)',
    [req.user.id, subject, type, prompt, options ? JSON.stringify(options) : null, correctAnswer || null, marks, difficulty]
  );
  emitUpdate('questions', 'created', await get('SELECT * FROM questions WHERE id = ?', [result.id]));
  res.status(201).json(await get('SELECT * FROM questions WHERE id = ?', [result.id]));
}));

app.put('/api/questions/:id', authorize('Faculty', 'Admin'), asyncRoute(async (req, res) => {
  const question = await get('SELECT * FROM questions WHERE id = ?', [req.params.id]);
  if (!question) return res.status(404).json({ message: 'Question not found' });
  if (req.user.role !== 'Admin' && question.faculty_id !== req.user.id) return res.status(403).json({ message: 'Forbidden' });
  const { subject, type, prompt, options, correctAnswer, marks, difficulty } = req.body;
  await run(
    'UPDATE questions SET subject=?,type=?,prompt=?,options=?,correct_answer=?,marks=?,difficulty=? WHERE id=?',
    [subject ?? question.subject, type ?? question.type, prompt ?? question.prompt,
      options ? JSON.stringify(options) : question.options, correctAnswer ?? question.correct_answer,
      marks ?? question.marks, difficulty ?? question.difficulty, req.params.id]
  );
  emitUpdate('questions', 'updated', await get('SELECT * FROM questions WHERE id = ?', [req.params.id]));
  res.json(await get('SELECT * FROM questions WHERE id = ?', [req.params.id]));
}));

app.delete('/api/questions/:id', authorize('Faculty', 'Admin'), asyncRoute(async (req, res) => {
  const question = await get('SELECT * FROM questions WHERE id = ?', [req.params.id]);
  if (!question) return res.status(404).json({ message: 'Question not found' });
  if (req.user.role === 'Faculty' && question.faculty_id !== req.user.id) {
    return res.status(403).json({ message: 'Forbidden' });
  }
  await run('DELETE FROM questions WHERE id = ?', [req.params.id]);
  emitUpdate('questions', 'deleted', { id: Number(req.params.id) });
  res.status(204).end();
}));

app.get('/api/exams', asyncRoute(async (req, res) => {
  const rows = req.user.role === 'Faculty'
    ? await all('SELECT * FROM exams WHERE faculty_id = ? ORDER BY id DESC', [req.user.id])
    : await all('SELECT * FROM exams ORDER BY id DESC');
  res.json(rows);
}));

app.post('/api/exams', authorize('Faculty', 'Admin'), asyncRoute(async (req, res) => {
  const { title, subject, description, durationMinutes, startAt, endAt, status = 'Draft', questionIds = [] } = req.body;
  if (!title || !subject || !durationMinutes) return res.status(400).json({ message: 'Title, subject and duration are required' });
  const result = await run(
    'INSERT INTO exams (faculty_id,title,subject,description,duration_minutes,start_at,end_at,status) VALUES (?,?,?,?,?,?,?,?)',
    [req.user.id, title, subject, description || null, durationMinutes, startAt || null, endAt || null, status]
  );
  for (let i = 0; i < questionIds.length; i++) {
    await run('INSERT OR IGNORE INTO exam_questions (exam_id,question_id,sequence) VALUES (?,?,?)', [result.id, questionIds[i], i]);
  }
  emitUpdate('exams', 'created', await get('SELECT * FROM exams WHERE id = ?', [result.id]));
  res.status(201).json(await get('SELECT * FROM exams WHERE id = ?', [result.id]));
}));

app.get('/api/exams/:id', asyncRoute(async (req, res) => {
  const exam = await get('SELECT * FROM exams WHERE id = ?', [req.params.id]);
  if (!exam) return res.status(404).json({ message: 'Exam not found' });
  const questions = await all(
    `SELECT q.id,q.subject,q.type,q.prompt,q.options,q.marks,q.difficulty
     FROM exam_questions eq JOIN questions q ON q.id=eq.question_id
     WHERE eq.exam_id=? ORDER BY eq.sequence`, [exam.id]
  );
  res.json({ ...exam, questions });
}));

app.patch('/api/exams/:id', authorize('Faculty', 'Admin'), asyncRoute(async (req, res) => {
  const exam = await get('SELECT * FROM exams WHERE id = ?', [req.params.id]);
  if (!exam) return res.status(404).json({ message: 'Exam not found' });
  if (req.user.role === 'Faculty' && exam.faculty_id !== req.user.id) {
    return res.status(403).json({ message: 'Forbidden' });
  }
  const fields = ['title', 'subject', 'description', 'duration_minutes', 'start_at', 'end_at', 'status'];
  const present = fields.filter((field) => req.body[field] !== undefined);
  if (present.length) await run(`UPDATE exams SET ${present.map((field) => `${field}=?`).join(',')} WHERE id=?`,
    [...present.map((field) => req.body[field]), req.params.id]);
  if (Array.isArray(req.body.questionIds)) {
    await run('DELETE FROM exam_questions WHERE exam_id=?', [req.params.id]);
    for (let i = 0; i < req.body.questionIds.length; i++) {
      await run('INSERT INTO exam_questions (exam_id,question_id,sequence) VALUES (?,?,?)', [req.params.id, req.body.questionIds[i], i]);
    }
  }
  emitUpdate('exams', 'updated', await get('SELECT * FROM exams WHERE id=?', [req.params.id]));
  res.json(await get('SELECT * FROM exams WHERE id=?', [req.params.id]));
}));

app.get('/api/schedules', asyncRoute(async (req, res) => {
  res.json(await all('SELECT * FROM schedules ORDER BY date, time'));
}));

app.post('/api/schedules', authorize('Faculty', 'Admin'), asyncRoute(async (req, res) => {
  const { examId, name, subject, date, time } = req.body;
  if (!name || !subject || !date || !time) return res.status(400).json({ message: 'Name, subject, date and time are required' });
  if (req.user.role === 'Faculty' && examId) {
    const exam = await get('SELECT faculty_id FROM exams WHERE id=?', [examId]);
    if (!exam || exam.faculty_id !== req.user.id) return res.status(403).json({ message: 'Forbidden' });
  }
  if (req.user.role === 'Faculty' && !examId) return res.status(400).json({ message: 'A faculty-created schedule must reference an owned exam' });
  const result = await run('INSERT INTO schedules (exam_id,name,subject,date,time) VALUES (?,?,?,?,?)',
    [examId || null, name, subject, date, time]);
  emitUpdate('schedules', 'created', await get('SELECT * FROM schedules WHERE id=?', [result.id]));
  res.status(201).json(await get('SELECT * FROM schedules WHERE id=?', [result.id]));
}));

app.put('/api/schedules/:id', authorize('Faculty', 'Admin'), asyncRoute(async (req, res) => {
  const schedule = await get('SELECT * FROM schedules WHERE id=?', [req.params.id]);
  if (!schedule) return res.status(404).json({ message: 'Schedule not found' });
  if (req.user.role === 'Faculty') {
    const exam = schedule.exam_id ? await get('SELECT faculty_id FROM exams WHERE id=?', [schedule.exam_id]) : null;
    if (!exam || exam.faculty_id !== req.user.id) return res.status(403).json({ message: 'Forbidden' });
  }
  await run('UPDATE schedules SET exam_id=?,name=?,subject=?,date=?,time=? WHERE id=?',
    [req.body.examId ?? schedule.exam_id, req.body.name ?? schedule.name, req.body.subject ?? schedule.subject,
      req.body.date ?? schedule.date, req.body.time ?? schedule.time, req.params.id]);
  emitUpdate('schedules', 'updated', await get('SELECT * FROM schedules WHERE id=?', [req.params.id]));
  res.json(await get('SELECT * FROM schedules WHERE id=?', [req.params.id]));
}));

app.delete('/api/schedules/:id', authorize('Faculty', 'Admin'), asyncRoute(async (req, res) => {
  const schedule = await get('SELECT * FROM schedules WHERE id=?', [req.params.id]);
  if (!schedule) return res.status(404).json({ message: 'Schedule not found' });
  if (req.user.role === 'Faculty') {
    const exam = schedule.exam_id ? await get('SELECT faculty_id FROM exams WHERE id=?', [schedule.exam_id]) : null;
    if (!exam || exam.faculty_id !== req.user.id) return res.status(403).json({ message: 'Forbidden' });
  }
  await run('DELETE FROM schedules WHERE id=?', [req.params.id]);
  emitUpdate('schedules', 'deleted', { id: Number(req.params.id) });
  res.status(204).end();
}));

app.post('/api/exams/:id/submissions', authorize('Student'), asyncRoute(async (req, res) => {
  const exam = await get('SELECT * FROM exams WHERE id=?', [req.params.id]);
  if (!exam) return res.status(404).json({ message: 'Exam not found' });
  const now = Date.now();
  if (exam.start_at && now < new Date(exam.start_at).getTime()) return res.status(409).json({ message: 'Exam has not started' });
  if (exam.end_at && now > new Date(exam.end_at).getTime()) return res.status(409).json({ message: 'Exam has ended' });
  let submission = await get('SELECT * FROM submissions WHERE exam_id=? AND student_id=?', [exam.id, req.user.id]);
  if (!submission) {
    const result = await run('INSERT INTO submissions (exam_id,student_id,started_at,status) VALUES (?,?,datetime(\'now\'),\'In Progress\')',
      [exam.id, req.user.id]);
    submission = await get('SELECT * FROM submissions WHERE id=?', [result.id]);
  }
  emitUpdate('submissions', 'started', submission);
  res.status(201).json(submission);
}));

app.put('/api/submissions/:id/answers', authorize('Student'), asyncRoute(async (req, res) => {
  const submission = await get('SELECT * FROM submissions WHERE id=?', [req.params.id]);
  if (!submission || submission.student_id !== req.user.id) return res.status(404).json({ message: 'Submission not found' });
  if (submission.status === 'Submitted') return res.status(409).json({ message: 'Submission is already final' });
  if (!Array.isArray(req.body.answers)) return res.status(400).json({ message: 'answers must be an array' });
  for (const item of req.body.answers) {
    await run('INSERT INTO answers (submission_id,question_id,answer) VALUES (?,?,?) ON CONFLICT(submission_id,question_id) DO UPDATE SET answer=excluded.answer',
      [submission.id, item.questionId, item.answer]);
  }
  emitUpdate('submissions', 'answers-updated', { id: submission.id, examId: submission.exam_id });
  res.json({ message: 'Answers saved' });
}));

app.post('/api/submissions/:id/submit', authorize('Student'), asyncRoute(async (req, res) => {
  const submission = await get('SELECT * FROM submissions WHERE id=?', [req.params.id]);
  if (!submission || submission.student_id !== req.user.id) return res.status(404).json({ message: 'Submission not found' });
  if (submission.status === 'Submitted') return res.status(409).json({ message: 'Submission is already final' });
  const exam = await get('SELECT * FROM exams WHERE id=?', [submission.exam_id]);
  if (!exam) return res.status(404).json({ message: 'Exam not found' });
  const now = Date.now();
  if (exam.start_at && now < new Date(exam.start_at).getTime()) return res.status(409).json({ message: 'Exam has not started' });
  if (exam.end_at && now > new Date(exam.end_at).getTime()) return res.status(409).json({ message: 'Exam has ended' });
  if (submission.started_at) {
    const startedAt = new Date(submission.started_at.replace(' ', 'T') + 'Z').getTime();
    if (Number.isFinite(startedAt) && now > startedAt + exam.duration_minutes * 60 * 1000) {
      return res.status(409).json({ message: 'Exam duration has expired' });
    }
  }
  const examQuestions = await all(
    'SELECT q.id,q.correct_answer,q.marks FROM exam_questions eq JOIN questions q ON q.id=eq.question_id WHERE eq.exam_id=?',
    [submission.exam_id]
  );
  const answers = await all('SELECT * FROM answers WHERE submission_id=?', [submission.id]);
  let score = 0;
  for (const question of examQuestions) {
    const answer = answers.find((item) => item.question_id === question.id);
    const awarded = answer && String(answer.answer) === String(question.correct_answer) ? question.marks : 0;
    score += awarded;
    await run('UPDATE answers SET marks_awarded=? WHERE submission_id=? AND question_id=?',
      [awarded, submission.id, question.id]);
  }
  const maxMarks = examQuestions.reduce((sum, question) => sum + question.marks, 0);
  await run('UPDATE submissions SET status=?,submitted_at=datetime(\'now\'),score=? WHERE id=?',
    ['Submitted', score, submission.id]);
  await run(`INSERT INTO results (submission_id,marks,max_marks,percentage,published)
    VALUES (?,?,?,?,0)
    ON CONFLICT(submission_id) DO UPDATE SET
      marks=excluded.marks,max_marks=excluded.max_marks,percentage=excluded.percentage`,
    [submission.id, score, maxMarks, maxMarks ? (score / maxMarks) * 100 : 0]);
  emitUpdate('submissions', 'submitted', await get('SELECT * FROM submissions WHERE id=?', [submission.id]));
  emitUpdate('results', 'updated', await get('SELECT * FROM results WHERE submission_id=?', [submission.id]));
  res.json(await get('SELECT * FROM submissions WHERE id=?', [submission.id]));
}));

app.get('/api/results', asyncRoute(async (req, res) => {
  if (req.user.role === 'Student') {
    return res.json(await all(
      `SELECT r.*,e.title,e.subject,s.student_id FROM results r JOIN submissions s ON s.id=r.submission_id JOIN exams e ON e.id=s.exam_id
       WHERE s.student_id=? ORDER BY r.created_at DESC`, [req.user.id]));
  }
  res.json(await all(
    `SELECT r.*,e.title,e.subject,s.student_id,u.name AS student_name FROM results r JOIN submissions s ON s.id=r.submission_id
     JOIN exams e ON e.id=s.exam_id JOIN users u ON u.id=s.student_id ORDER BY r.created_at DESC`));
}));

app.patch('/api/results/:id/publish', authorize('Faculty', 'Admin'), asyncRoute(async (req, res) => {
  await run('UPDATE results SET published=? WHERE id=?', [req.body.published ? 1 : 0, req.params.id]);
  emitUpdate('results', 'published', await get('SELECT * FROM results WHERE id=?', [req.params.id]));
  res.json(await get('SELECT * FROM results WHERE id=?', [req.params.id]));
}));

app.use((req, res) => res.status(404).json({ message: 'Route not found' }));
app.use((error, req, res, next) => {
  console.error(error);
  res.status(error.status || 500).json({ message: error.message || 'Internal server error' });
});

async function start() {
  await initialize();
  const port = Number(process.env.PORT) || 4000;
  httpServer.listen(port, () => console.log(`Sanjivani backend listening on http://localhost:${port}`));
}

start().catch((error) => {
  console.error('Unable to start backend:', error);
  process.exit(1);
});
