CREATE TABLE app_data (
  id integer PRIMARY KEY CHECK (id = 1),
  data jsonb NOT NULL
);

INSERT INTO app_data (id, data)
VALUES (1, '{"users": [], "topics": [], "sessions": {}}');
