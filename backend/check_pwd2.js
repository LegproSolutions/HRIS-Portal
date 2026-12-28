const bcrypt = require('bcryptjs');

const hash = '$2a$10$9r2XqooeyTTgb23bR3FhkuYL4a.J4wvh6dRdXPXcjbd0IVdSmE7Ri';

async function check() {
  const variations = [
    'QVoiIBUp',
    'QVoilBUp',
    'QVoi1BUp',
    'QV0iIBUp',
    'QV0ilBUp',
    'QVoIlBUp',
    'QVoIIBUp'
  ];
  
  for (const v of variations) {
    if (await bcrypt.compare(v, hash)) {
      console.log('Match found:', v);
      return;
    }
  }
  console.log('No matches');
}

check();
