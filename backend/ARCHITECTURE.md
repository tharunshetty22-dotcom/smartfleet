
## Accounts and database access
- Manager accounts: there is no public sign-up. A logged-in manager creates other manager accounts through POST /api/auth/users, which requires a token. Passwords must be 12 to 72 characters and are hashed with bcrypt. Duplicate usernames return 409, ignoring case. The hash is never returned.
- Limit: every account is a full manager. There are no roles, no way to disable or delete accounts and no password reset yet.
- Database access: the app connects to MongoDB Atlas with a limited user that can only read and write the smartfleet database. The original admin user was removed, so a leaked connection string cannot manage the whole cluster.
