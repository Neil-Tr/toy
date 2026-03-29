const express = require('express');
const db = require('../db');

const router = express.Router();

function badRequest(message, details) {
  const err = new Error(message);
  err.status = 400;
  if (details) err.details = details;
  return err;
}

router.get('/', async (req, res, next) => {
  try {
    const { rows } = await db.query(
      'SELECT id, name, photo_url, created_at, updated_at FROM categories ORDER BY name ASC'
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const { name, photo_url } = req.body;
    if (!name || typeof name !== 'string' || !name.trim()) {
      throw badRequest('Category name is required');
    }

    const { rows } = await db.query(
      `INSERT INTO categories (name, photo_url)
       VALUES ($1, $2)
       RETURNING id, name, photo_url, created_at, updated_at`,
      [name.trim(), photo_url || null]
    );

    res.status(201).json(rows[0]);
  } catch (err) {
    if (err.code === '23505') {
      err.status = 409;
      err.message = 'Category name must be unique';
    }
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id)) {
      throw badRequest('Category id must be an integer');
    }

    const { rows } = await db.query(
      'SELECT id, name, photo_url, created_at, updated_at FROM categories WHERE id = $1',
      [id]
    );

    if (rows.length === 0) {
      const err = new Error('Category not found');
      err.status = 404;
      throw err;
    }

    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id)) {
      throw badRequest('Category id must be an integer');
    }

    const { name, photo_url } = req.body;
    if (!name || typeof name !== 'string' || !name.trim()) {
      throw badRequest('Category name is required');
    }

    const { rows } = await db.query(
      `UPDATE categories
       SET name = $1,
           photo_url = $2,
           updated_at = NOW()
       WHERE id = $3
       RETURNING id, name, photo_url, created_at, updated_at`,
      [name.trim(), photo_url || null, id]
    );

    if (rows.length === 0) {
      const err = new Error('Category not found');
      err.status = 404;
      throw err;
    }

    res.json(rows[0]);
  } catch (err) {
    if (err.code === '23505') {
      err.status = 409;
      err.message = 'Category name must be unique';
    }
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id)) {
      throw badRequest('Category id must be an integer');
    }

    const { rows } = await db.query(
      'DELETE FROM categories WHERE id = $1 RETURNING id',
      [id]
    );

    if (rows.length === 0) {
      const err = new Error('Category not found');
      err.status = 404;
      throw err;
    }

    res.status(204).send();
  } catch (err) {
    if (err.code === '23503') {
      err.status = 409;
      err.message = 'Cannot delete category with existing toys';
    }
    next(err);
  }
});

module.exports = router;
