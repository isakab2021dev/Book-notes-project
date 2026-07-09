CREATE TABLE books (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  author VARCHAR(255) NOT NULL,
  isbn VARCHAR(20),
  rating NUMERIC(3,1) CHECK (rating >= 0 AND rating <= 10),
  notes TEXT,
  date_read DATE,
  created_at TIMESTAMP DEFAULT NOW()
);

INSERT INTO books (title,author,isbn,rating,notes,date_read)
VALUES ('Atomic Habits', 'James Clear', '978-1847941831',8,'Small Habits Compound Massively Over Time',2026-06-21)