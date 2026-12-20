CREATE SEQUENCE links_position_seq START 1;

CREATE TABLE links (
    name TEXT PRIMARY KEY,
    url TEXT NOT NULL,
    position INTEGER NOT NULL DEFAULT nextval('links_position_seq')
);