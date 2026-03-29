Plan to build an inventory website / app for a toy shop

Goal
- A simple inventory manager for categories and toys with full CRUD.
- Version 0.1 has no auth; anyone with access can use it.

Tech stack
1. Front-end: React
2. Backend: Node.js (Express)
3. Database: PostgreSQL

Data model
- category (1) -> toys (many)

Tables
- categories
  - id (PK)
  - name (required, unique)
  - photo_url (optional)
  - created_at
  - updated_at

- toys
  - id (PK)
  - category_id (FK -> categories.id, required)
  - name (required)
  - description (optional)
  - photo_url (optional)
  - price_cents (required, integer)
  - quantity_available (required, integer)
  - created_at
  - updated_at

MVP features
- List categories
- Create, edit, delete categories
- List toys (all + filter by category)
- Create, edit, delete toys
- Basic validation and error messages
- Empty states (no categories, no toys)

API design (REST)
- GET /api/categories
- POST /api/categories
- GET /api/categories/:id
- PUT /api/categories/:id
- DELETE /api/categories/:id

- GET /api/toys
- GET /api/toys?categoryId=:id
- POST /api/toys
- GET /api/toys/:id
- PUT /api/toys/:id
- DELETE /api/toys/:id

Build steps
1. Initialize repo
   - Create `client/` (React) and `server/` (Node/Express).
   - Add shared `.env` files for DB connection and ports.

2. Database setup
   - Create DB and user.
   - Write SQL migrations for tables.
   - Seed sample categories and toys.

3. Backend (server/)
   - Set up Express app, CORS, JSON parsing.
   - Connect to Postgres with a DB client (pg).
   - Implement CRUD routes for categories and toys.
   - Add validation (required fields, price/quantity >= 0).
   - Return consistent JSON errors.

4. Frontend (client/)
   - Pages: Categories list, Category detail, Toys list.
   - Forms: Category form, Toy form (create/edit).
   - Use fetch/axios for API calls.
   - Client-side validation and loading/error states.

5. UI polish
   - Simple layout, clear actions for CRUD.
   - Confirm before deletes.
   - Use placeholders for missing photos.

6. Testing & QA
   - Manual test all CRUD flows.
   - Verify empty states and validation errors.
   - Check DB constraints match UI validation.

7. Deployment (optional for v0.1)
   - Build React app.
   - Serve client from Node or deploy separately.

Notes / decisions to confirm
- Price stored as integer cents for accuracy.
- Photo stored as URL string (no file upload in v0.1).
- Allow deleting categories only if no toys or cascade delete (pick one).
