const express = require('express');
const fs = require('fs').promises;
const path = require('path');

const app = express();
app.use(express.json());

const BOOKS_FILE = path.join(__dirname, 'books.json');


async function readBooks() {
    try {
        const data = await fs.readFile(BOOKS_FILE, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        return [];
    }
}


async function writeBooks(books) {
    await fs.writeFile(BOOKS_FILE, JSON.stringify(books, null, 2));
}


app.get('/books', async (req, res) => {
    try {
        const books = await readBooks();
        res.json(books);
    } catch (error) {
        res.status(500).json({ error: 'Error reading books' });
    }
});

app.get('/books/available', async (req, res) => {
    try {
        const books = await readBooks();
        const availableBooks = books.filter(book => book.available);
        res.json(availableBooks);
    } catch (error) {
        res.status(500).json({ error: 'Error reading books' });
    }
});

app.post('/books', async (req, res) => {
    try {
        const { title, author, available } = req.body;
        if (!title || !author || typeof available !== 'boolean') {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        const books = await readBooks();
        const maxId = books.reduce((max, book) => Math.max(max, book.id), 0);
        const newBook = {
            id: maxId + 1,
            title,
            author,
            available
        };

        books.push(newBook);
        await writeBooks(books);
        res.status(201).json(newBook);
    } catch (error) {
        res.status(500).json({ error: 'Error adding book' });
    }
});

app.put('/books/:id', async (req, res) => {
    try {
        const id = parseInt(req.params.id);
        const { title, author, available } = req.body;
        
        const books = await readBooks();
        const bookIndex = books.findIndex(book => book.id === id);
        
        if (bookIndex === -1) {
            return res.status(404).json({ error: 'Book not found' });
        }

        books[bookIndex] = {
            ...books[bookIndex],
            ...(title && { title }),
            ...(author && { author }),
            ...(typeof available === 'boolean' && { available })
        };

        await writeBooks(books);
        res.json(books[bookIndex]);
    } catch (error) {
        res.status(500).json({ error: 'Error updating book' });
    }
});

// DELETE /books/:id - Delete a book
app.delete('/books/:id', async (req, res) => {
    try {
        const id = parseInt(req.params.id);
        const books = await readBooks();
        const bookIndex = books.findIndex(book => book.id === id);
        
        if (bookIndex === -1) {
            return res.status(404).json({ error: 'Book not found' });
        }

        books.splice(bookIndex, 1);
        await writeBooks(books);
        res.status(204).send();
    } catch (error) {
        res.status(500).json({ error: 'Error deleting book' });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});