# Password hashing with pwdlib
Date: 2026-12-18
Chose: pwdlib with Argon2id over stdlib scrypt (supersedes the hashing part of 0008)
Because: OWASP's first choice for password hashing; hashes record their own parameters.
