# Google sign-in
Date: 2026-12-20
Chose: server-side OAuth code flow with httpx; read the id_token without a signature check
Because: the token comes straight from Google over TLS (OIDC Core 3.1.3.7), so no JWT dependency.
Accepted: no email linking; Google-only users set a password and delete by username without
re-auth, so a stolen session can do both (it already has full access).
