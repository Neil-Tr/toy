const express = require('express');
const db = require('../db');

const router = express.Router();

function badRequest(message, details) {
  const err = new Error(message);
  err.status = 400;
  if (details) err.details = details;
  return err;
}

function parseIntField(value, fieldName) {
  const parsed = Number.parseInt(value, 10);
  if (!Number.isInteger(parsed)) {
    throw badRequest(`${fieldName} must be an integer`);
  }
  return parsed;
}

function validateToyPayload(payload) {
  const { name, category_id, price_cents, quantity_available } = payload;

  if (!name || typeof name !== 'string' || !name.trim()) {
    throw badRequest('Toy name is required');
  }

  const categoryId = parseIntField(category_id, 'category_id');
  const priceCents = parseIntField(price_cents, 'price_cents');
  const quantityAvailable = parseIntField(quantity_available, 'quantity_available');

  if (priceCents < 0) {
    throw badRequest('price_cents must be >= 0');
  }

  if (quantityAvailable < 0) {
    throw badRequest('quantity_available must be >= 0');
  }

  return {
    name: name.trim(),
    categoryId,
    priceCents,
    quantityAvailable,
  };
}

router.get('/', async (req, res, next) => {
  try {
    const categoryId = req.query.categoryId ? Number.parseInt(req.query.categoryId, 10) : null;
    if (req.query.categoryId && !Number.isInteger(categoryId)) {
      throw badRequest('categoryId must be an integer');
    }

    const { rows } = await db.query(
      `SELECT id, category_id, name, description, photo_url, price_cents, quantity_available, created_at, updated_at
       FROM toys
       ${categoryId ? 'WHERE category_id = $1' : ''}
       ORDER BY name ASC`,
      categoryId ? [categoryId] : []
    );

    res.json(rows);
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const { name, description, photo_url, category_id, price_cents, quantity_available } = req.body;
    const validated = validateToyPayload({
      name,
      category_id,
      price_cents,
      quantity_available,
    });

    const { rows } = await db.query(
      `INSERT INTO toys (category_id, name, description, photo_url, price_cents, quantity_available)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, category_id, name, description, photo_url, price_cents, quantity_available, created_at, updated_at`,
      [
        validated.categoryId,
        validated.name,
        description || null,
        photo_url || null,
        validated.priceCents,
        validated.quantityAvailable,
      ]
    );

    res.status(201).json(rows[0]);
  } catch (err) {
    if (err.code === '23503') {
      err.status = 409;
      err.message = 'Category does not exist';
    }
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const id = parseIntField(req.params.id, 'id');

    const { rows } = await db.query(
      `SELECT id, category_id, name, description, photo_url, price_cents, quantity_available, created_at, updated_at
       FROM toys
       WHERE id = $1`,
      [id]
    );

    if (rows.length === 0) {
      const err = new Error('Toy not found');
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
    const id = parseIntField(req.params.id, 'id');
    const { name, description, photo_url, category_id, price_cents, quantity_available } = req.body;
    const validated = validateToyPayload({
      name,
      category_id,
      price_cents,
      quantity_available,
    });

    const { rows } = await db.query(
      `UPDATE toys
       SET category_id = $1,
           name = $2,
           description = $3,
           photo_url = $4,
           price_cents = $5,
           quantity_available = $6,
           updated_at = NOW()
       WHERE id = $7
       RETURNING id, category_id, name, description, photo_url, price_cents, quantity_available, created_at, updated_at`,
      [
        validated.categoryId,
        validated.name,
        description || null,
        photo_url || null,
        validated.priceCents,
        validated.quantityAvailable,
        id,
      ]
    );

    if (rows.length === 0) {
      const err = new Error('Toy not found');
      err.status = 404;
      throw err;
    }

    res.json(rows[0]);
  } catch (err) {
    if (err.code === '23503') {
      err.status = 409;
      err.message = 'Category does not exist';
    }
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const id = parseIntField(req.params.id, 'id');

    const { rows } = await db.query('DELETE FROM toys WHERE id = $1 RETURNING id', [id]);

    if (rows.length === 0) {
      const err = new Error('Toy not found');
      err.status = 404;
      throw err;
    }

    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

module.exports = router;
