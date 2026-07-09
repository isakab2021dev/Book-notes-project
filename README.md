# Book Notes

A personal book tracking app built with Node.js, Express, EJS, and PostgreSQL.
Inspired by Derek Sivers' book notes site.

## Setup

1. Clone the repo
2. Run `npm install`
3. Create a `.env` file using `.env.example` as a template
4. Create the database in psql: `CREATE DATABASE Book_notes;`
5. Run the schema: `psql -U postgres -d Book_notes -f db/schema.sql`
6. Start the server: `node index.js`
7. Visit `http://localhost:3000`

## Features

- Add, edit, and delete book entries
- Auto-fill title and author from ISBN via Open Library API
- Sort books by recency, rating, or title
- Search by title or author