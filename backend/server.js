const express = require('express');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3001;
const NOTES_FILE = path.join(__dirname, 'notes.json');

// Middleware
app.use(cors({ origin: 'http://localhost:5173' }));
app.use(express.json());

// File I/O helpers
function readNotes() {
  try {
    if (!fs.existsSync(NOTES_FILE)) {
      fs.writeFileSync(NOTES_FILE, '[]', 'utf8');
      return [];
    }
    const data = fs.readFileSync(NOTES_FILE, 'utf8');
    return JSON.parse(data);
  } catch (err) {
    return [];
  }
}

function writeNotes(notes) {
  fs.writeFileSync(NOTES_FILE, JSON.stringify(notes, null, 2), 'utf8');
}

// Excerpt utility — strip markdown syntax and truncate to 150 chars
function makeExcerpt(content) {
  return content
    .replace(/#{1,6}\s/g, '')
    .replace(/[*_`~]/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\n+/g, ' ')
    .trim()
    .slice(0, 150);
}

// GET /api/notes — return list with id, title, excerpt, updatedAt
app.get('/api/notes', (req, res) => {
  try {
    const notes = readNotes();
    const list = notes.map(({ id, title, content, updatedAt }) => ({
      id,
      title,
      excerpt: makeExcerpt(content),
      updatedAt,
    }));
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: 'Failed to read notes' });
  }
});

// GET /api/notes/:id — return full note
app.get('/api/notes/:id', (req, res) => {
  try {
    const notes = readNotes();
    const note = notes.find((n) => n.id === req.params.id);
    if (!note) {
      return res.status(404).json({ error: 'Note not found' });
    }
    res.json(note);
  } catch (err) {
    res.status(500).json({ error: 'Failed to read note' });
  }
});

// POST /api/notes — create a new note
app.post('/api/notes', (req, res) => {
  try {
    const { title, content } = req.body;
    if (!title || content === undefined) {
      return res.status(400).json({ error: 'title and content are required' });
    }
    const now = new Date().toISOString();
    const note = {
      id: uuidv4(),
      title,
      content,
      createdAt: now,
      updatedAt: now,
    };
    const notes = readNotes();
    notes.push(note);
    writeNotes(notes);
    res.status(201).json(note);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create note' });
  }
});

// PUT /api/notes/:id — update a note
app.put('/api/notes/:id', (req, res) => {
  try {
    const { title, content } = req.body;
    if (title === undefined && content === undefined) {
      return res.status(400).json({ error: 'No fields to update' });
    }
    const notes = readNotes();
    const index = notes.findIndex((n) => n.id === req.params.id);
    if (index === -1) {
      return res.status(404).json({ error: 'Note not found' });
    }
    if (title !== undefined) notes[index].title = title;
    if (content !== undefined) notes[index].content = content;
    notes[index].updatedAt = new Date().toISOString();
    writeNotes(notes);
    res.json(notes[index]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update note' });
  }
});

// DELETE /api/notes/:id — delete a note
app.delete('/api/notes/:id', (req, res) => {
  try {
    const notes = readNotes();
    const index = notes.findIndex((n) => n.id === req.params.id);
    if (index === -1) {
      return res.status(404).json({ error: 'Note not found' });
    }
    notes.splice(index, 1);
    writeNotes(notes);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete note' });
  }
});

app.listen(PORT, () => {
  console.log(`Markdown Notes API running on port ${PORT}`);
});
