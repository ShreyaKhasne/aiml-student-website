require('dotenv').config();
const bcrypt = require('bcryptjs');
const { initialize, get, run, absolutePath } = require('./db');

async function seed() {
  await initialize();
  const users = [
    ['System Administrator', 'admin', 'admin@sanjivani.edu.in', 'Admin', 'Admin@123'],
    ['Faculty Demo', 'faculty', 'faculty@sanjivani.edu.in', 'Faculty', 'Faculty@123'],
    ['Student Demo', 'student', 'student@sanjivani.edu.in', 'Student', 'Student@123'],
    ['Proctor Demo', 'proctor', 'proctor@sanjivani.edu.in', 'Proctor', 'Proctor@123']
  ];

  for (const [name, identifier, email, role, password] of users) {
    const exists = await get('SELECT id FROM users WHERE identifier = ? OR email = ?', [identifier, email]);
    if (!exists) {
      await run(
        'INSERT INTO users (name, identifier, email, password_hash, role, approved) VALUES (?, ?, ?, ?, ?, 1)',
        [name, identifier, email, await bcrypt.hash(password, 12), role]
      );
    }
  }
  console.log(`Seed complete: ${absolutePath}`);
  process.exit(0);
}

seed().catch((error) => {
  console.error(error);
  process.exit(1);
});
