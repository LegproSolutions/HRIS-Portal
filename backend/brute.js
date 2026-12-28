const bcrypt = require('bcryptjs');

const hash = '$2a$10$9r2XqooeyTTgb23bR3FhkuYL4a.J4wvh6dRdXPXcjbd0IVdSmE7Ri';

const o_opts = ['o', '0', 'O'];
const i_opts = ['i', 'l', '1', 'I'];
const I2_opts = ['I', 'l', '1', 'i'];
const B_opts = ['B', '8'];
const U_opts = ['U', 'u', 'V'];
const p_opts = ['p', 'P'];

async function brute() {
  console.log("Starting brute force...");
  for (const o of o_opts) {
    for (const i of i_opts) {
      for (const I2 of I2_opts) {
        for (const B of B_opts) {
          for (const U of U_opts) {
            for (const p of p_opts) {
              const pwd = `QV${o}${i}${I2}${B}${U}${p}`;
              if (await bcrypt.compare(pwd, hash)) {
                console.log('MATCH FOUND:', pwd);
                return;
              }
            }
          }
        }
      }
    }
  }
  console.log("No match found in permutations.");
}

brute().catch(console.error);
