ALTER TABLE users RENAME COLUMN email TO identity_key;
CREATE TABLE oauth_flows (state TEXT PRIMARY KEY, browser TEXT NOT NULL, verifier TEXT NOT NULL, expires INTEGER NOT NULL);
DELETE FROM sessions;
DROP TABLE challenges;
