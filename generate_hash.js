const bcrypt = require('bcryptjs');

async function hashPassword() {
    const password = (process.env.INITIAL_USER_PASSWORD || (() => { throw new Error("Set INITIAL_USER_PASSWORD in env"); })());
    const hash = await bcrypt.hash(password, 10);
    console.log("Password hashed from env");
    console.log("Hash:", hash);
}

hashPassword();
