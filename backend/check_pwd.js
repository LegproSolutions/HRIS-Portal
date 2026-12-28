const bcrypt = require('bcryptjs');

async function check() {
  const isMatch = await bcrypt.compare('QVoiIBUp', '$2a$10$9r2XqooeyTTgb23bR3FhkuYL4a.J4wvh6dRdXPXcjbd0IVdSmE7Ri');
  console.log('Matches:', isMatch);
}

check();
