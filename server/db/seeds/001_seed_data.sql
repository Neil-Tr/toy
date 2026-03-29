BEGIN;

INSERT INTO categories (name, photo_url)
VALUES
  ('Action Figures', 'https://drive.google.com/file/d/14s42otNqoL0uFyavQulY_sACskl07AeA/view?usp=drive_link'),
  ('Board Games', 'https://drive.google.com/file/d/1he7XuQbD-Vp52jiqFo6HtU8HF2hhCkq_/view?usp=drive_link'),
  ('Plush Toys', 'https://drive.google.com/file/d/1ktJm99TQbAGCqi0i-qS6UVimRNqO0rm7/view?usp=drive_link')
ON CONFLICT (name) DO NOTHING;

INSERT INTO toys (category_id, name, description, photo_url, price_cents, quantity_available)
VALUES
  ((SELECT id FROM categories WHERE name = 'Action Figures'),
   'Galaxy Ranger', 'Poseable 6-inch figure with accessories',
   'https://drive.google.com/file/d/1g8_chOSRd_oGmBUh2D_uJztiHObjNCfT/view?usp=drive_link', 1299, 24),
  ((SELECT id FROM categories WHERE name = 'Action Figures'),
   'Mecha Pilot', 'Articulated figure with removable helmet',
   'https://drive.google.com/file/d/1JS4e3ZfknEqvYc7WazbpOLmtd--m8HoW/view?usp=drive_link', 1599, 12),
  ((SELECT id FROM categories WHERE name = 'Board Games'),
   'Treasure Trail', 'Family strategy game for ages 8+',
   'https://drive.google.com/file/d/1M6qipEAhWmLP8YNgfX0b2khIAvxoC_Vp/view?usp=drive_link', 2499, 8),
  ((SELECT id FROM categories WHERE name = 'Board Games'),
   'Castle Builders', 'Tile-laying game for 2-4 players',
   'https://drive.google.com/file/d/1Zl9uZXCm5go6diZoVZoWKJDTeL9N88St/view?usp=drive_link', 2199, 6),
  ((SELECT id FROM categories WHERE name = 'Plush Toys'),
   'Sunny Bear', 'Soft plush bear, 12-inch',
   'https://drive.google.com/file/d/16jDdGREr0_RXaJWjYokt06pqbJ1Txqu3/view?usp=drive_link', 1899, 15);

COMMIT;
