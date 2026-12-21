ALTER TABLE comments
ADD CONSTRAINT comments_content_not_empty
CHECK (content IS NULL OR length(trim(content)) > 0);

ALTER TABLE comments
ADD CONSTRAINT comments_post_id_id_unique
UNIQUE (post_id, id);

ALTER TABLE comments
ADD CONSTRAINT comments_response_same_post_fkey
FOREIGN KEY (post_id, response_to)
REFERENCES comments (post_id, id);

ALTER TABLE comments
DROP CONSTRAINT comments_response_to_fkey;
