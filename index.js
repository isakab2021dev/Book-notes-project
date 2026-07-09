import dotenv from "dotenv";
dotenv.config();
import express from "express";
import bodyParser from "body-parser";
import pg from "pg";
import methodOverride from "method-override";
import axios from "axios";



const app = express();
const port = 3000;

const db = new pg.Client({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT,
});

db.connect();

app.use(express.static("public"));
app.set("view engine", "ejs");

app.use(express.json()); 

// Parse URL-encoded payloads (form submissions)
app.use(express.urlencoded({ extended: true }));

app.use(methodOverride("_method")); 

let bookCollection = [];

async function getBooks() {
  const response = await db.query("SELECT * from books")
  bookCollection = response.rows
  return bookCollection
}

app.get("/lookup/:isbn", async (req, res) =>{
  const isbn = req.params.isbn
try{
const response = await axios.get(`https://openlibrary.org/isbn/${isbn}.json`)
res.json({ 
  title: response.data.title
});
} catch (err){
console.error(err.message);
    res.status(404).json({ error: "Book not found for that ISBN" });
}
});

app.get("/", async (req, res) =>{
  const retrievedBooks = await getBooks();
  res.render("index.ejs", { books : retrievedBooks })
})

app.get("/books/new", (req, res) => {
  res.render("create.ejs");
});

app.post("/books", async (req, res) =>{
const newBook = req.body

 const { title, author, isbn, rating, date_read, notes } = req.body;
try{

   const formattedDate = date_read === "" ? null : date_read;

    const response = await db.query(
      "INSERT INTO books (title, author, isbn, rating, date_read, notes) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id",
      [title, author, isbn, rating, formattedDate, notes]
    );

    const newBookId = response.rows[0].id

     res.redirect(`/books/${newBookId}`);

} catch (err) {
console.error(err);
    res.status(500).send("Server Error");
}
});

app.get("/books/:id", async (req, res) => {
  try {
    const requestedBookId = req.params.id;
    
    
    

    const response = await db.query("SELECT * FROM books WHERE id = $1", [requestedBookId]);
    
   
    const bookData = response.rows[0]; 

    res.render("view.ejs", {
      book: bookData
    });
  } catch (err) {
    console.error(err);
    res.status(500).send("Server Error");
  }
});

app.get("/books/:id/edit", async (req, res) =>{
const editId = req.params.id
try{
  const result = await db.query("SELECT * FROM books WHERE id = $1", 
    [editId]
  )
  const bookToEdit = result.rows[0]

  res.render("edit.ejs", {
    book : bookToEdit
  })

} catch (err) {
  console.error(err);
    res.status(500).send("Server Error");
}
});


app.put("/books/:id", async (req, res) =>{
  const updateId = req.params.id
  
 const { title, author, isbn, rating, date_read, notes } = req.body;
  try{
const response = await db.query("UPDATE books SET title = $1, author = $2, isbn = $3, rating = $4, date_read = $5, notes = $6 WHERE id = $7",
   [title, author, isbn, rating, date_read, notes, updateId]
)
 res.redirect(`/books/${updateId}`);
  } catch (err){
     console.error(err);
    res.status(500).send("Server Error");
  }
});

app.delete("/books/:id", async (req, res) =>{
const bookToDeleteId = req.params.id
try {
    // Delete the entry where the ID matches
    await db.query("DELETE FROM books WHERE id = $1", [bookToDeleteId]);
    
    // Redirect back to the home page (the book shelf)
    res.redirect("/");
  } catch (err) {
    console.error(err);
    res.status(500).send("Server Error");
  }
});

app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});