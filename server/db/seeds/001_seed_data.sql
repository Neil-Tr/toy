BEGIN;

-- Remove existing seeded rows so rerunning the seed keeps a fixed set.
DELETE FROM toys
WHERE name IN (
  'Galaxy Ranger',
  'Mecha Pilot',
  'Treasure Trail',
  'Castle Builders',
  'Sunny Bear'
);

DELETE FROM categories
WHERE name IN (
  'Action Figures',
  'Board Games',
  'Plush Toys'
);

INSERT INTO categories (name, photo_url)
VALUES
  ('Action Figures', 'https://lh3.googleusercontent.com/d/14s42otNqoL0uFyavQulY_sACskl07AeA'),
  ('Board Games', 'https://lh3.googleusercontent.com/d/1he7XuQbD-Vp52jiqFo6HtU8HF2hhCkq_'),
  ('Plush Toys', 'https://lh3.googleusercontent.com/d/1ktJm99TQbAGCqi0i-qS6UVimRNqO0rm7');

INSERT INTO toys (category_id, name, description, photo_url, price_cents, quantity_available)
VALUES
  ((SELECT id FROM categories WHERE name = 'Action Figures'),
   'Galaxy Ranger', 'Poseable 6-inch figure with accessories',
   'https://lh3.googleusercontent.com/d/1g8_chOSRd_oGmBUh2D_uJztiHObjNCfT', 1299, 24),
  ((SELECT id FROM categories WHERE name = 'Action Figures'),
   'Mecha Pilot', 'Articulated figure with removable helmet',
   'https://lh3.googleusercontent.com/d/1JS4e3ZfknEqvYc7WazbpOLmtd--m8HoW', 1599, 12),
  ((SELECT id FROM categories WHERE name = 'Board Games'),
   'Treasure Trail', 'Family strategy game for ages 8+',
   'https://lh3.googleusercontent.com/d/1M6qipEAhWmLP8YNgfX0b2khIAvxoC_Vp', 2499, 8),
  ((SELECT id FROM categories WHERE name = 'Board Games'),
   'Castle Builders', 'Tile-laying game for 2-4 players',
   'https://lh3.googleusercontent.com/d/1Zl9uZXCm5go6diZoVZoWKJDTeL9N88St', 2199, 6),
  ((SELECT id FROM categories WHERE name = 'Plush Toys'),
   'Sunny Bear', 'Soft plush bear, 12-inch',
   'https://lh3.googleusercontent.com/d/16jDdGREr0_RXaJWjYokt06pqbJ1Txqu3', 1899, 15);

COMMIT;
