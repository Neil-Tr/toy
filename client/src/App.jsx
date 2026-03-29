import { useEffect, useMemo, useState } from 'react';
import {
  getCategories,
  getToys,
  createCategory,
  updateCategory,
  deleteCategory,
  createToy,
  updateToy,
  deleteToy,
} from './api.js';

const emptyCategoryForm = { id: null, name: '', photo_url: '' };
const emptyToyForm = {
  id: null,
  name: '',
  description: '',
  photo_url: '',
  price_cents: '',
  quantity_available: '',
  category_id: '',
};

function formatPrice(cents) {
  return `$${(cents / 100).toFixed(2)}`;
}

export default function App() {
  const [categories, setCategories] = useState([]);
  const [toys, setToys] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [categoryForm, setCategoryForm] = useState(emptyCategoryForm);
  const [toyForm, setToyForm] = useState(emptyToyForm);
  const [filterCategoryId, setFilterCategoryId] = useState('');
  const [actionStatus, setActionStatus] = useState({});

  const hasCategories = categories.length > 0;

  const setAction = (key, status) => {
    setActionStatus((prev) => ({
      ...prev,
      [key]: {
        loading: Boolean(status.loading),
        error: status.error || '',
      },
    }));
  };

  const api = useMemo(
    () => ({
      refresh: async (categoryId) => {
        const [categoriesData, toysData] = await Promise.all([
          getCategories(),
          getToys(categoryId),
        ]);
        setCategories(categoriesData);
        setToys(toysData);
      },
    }),
    []
  );

  useEffect(() => {
    let isMounted = true;

    async function load() {
      try {
        setLoading(true);
        setError('');
        const categoryId = filterCategoryId ? Number(filterCategoryId) : undefined;
        const [categoriesData, toysData] = await Promise.all([
          getCategories(),
          getToys(categoryId),
        ]);

        if (isMounted) {
          setCategories(categoriesData);
          setToys(toysData);
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message || 'Something went wrong');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    load();

    return () => {
      isMounted = false;
    };
  }, [filterCategoryId]);

  const handleCategorySubmit = async (event) => {
    event.preventDefault();
    const actionKey = categoryForm.id ? 'updateCategory' : 'createCategory';
    setAction(actionKey, { loading: true, error: '' });

    try {
      const payload = {
        name: categoryForm.name.trim(),
        photo_url: categoryForm.photo_url.trim() || null,
      };

      if (!payload.name) {
        throw new Error('Category name is required');
      }

      if (categoryForm.id) {
        await updateCategory(categoryForm.id, payload);
      } else {
        await createCategory(payload);
      }

      setCategoryForm(emptyCategoryForm);
      await api.refresh(filterCategoryId ? Number(filterCategoryId) : undefined);
    } catch (err) {
      setAction(actionKey, { loading: false, error: err.message || 'Request failed' });
      return;
    }

    setAction(actionKey, { loading: false, error: '' });
  };

  const handleCategoryEdit = (category) => {
    setCategoryForm({
      id: category.id,
      name: category.name,
      photo_url: category.photo_url || '',
    });
  };

  const handleCategoryDelete = async (category) => {
    if (!confirm(`Delete category "${category.name}"?`)) {
      return;
    }

    setAction('deleteCategory', { loading: true, error: '' });
    try {
      await deleteCategory(category.id);
      if (categoryForm.id === category.id) {
        setCategoryForm(emptyCategoryForm);
      }
      await api.refresh(filterCategoryId ? Number(filterCategoryId) : undefined);
    } catch (err) {
      setAction('deleteCategory', { loading: false, error: err.message || 'Delete failed' });
      return;
    }

    setAction('deleteCategory', { loading: false, error: '' });
  };

  const handleToySubmit = async (event) => {
    event.preventDefault();
    const actionKey = toyForm.id ? 'updateToy' : 'createToy';
    setAction(actionKey, { loading: true, error: '' });

    try {
      const payload = {
        name: toyForm.name.trim(),
        description: toyForm.description.trim() || null,
        photo_url: toyForm.photo_url.trim() || null,
        category_id: Number.parseInt(toyForm.category_id, 10),
        price_cents: Number.parseInt(toyForm.price_cents, 10),
        quantity_available: Number.parseInt(toyForm.quantity_available, 10),
      };

      if (!payload.name) {
        throw new Error('Toy name is required');
      }

      if (!Number.isInteger(payload.category_id)) {
        throw new Error('Category is required');
      }

      if (!Number.isInteger(payload.price_cents)) {
        throw new Error('Price is required');
      }

      if (!Number.isInteger(payload.quantity_available)) {
        throw new Error('Quantity is required');
      }

      if (toyForm.id) {
        await updateToy(toyForm.id, payload);
      } else {
        await createToy(payload);
      }

      setToyForm(emptyToyForm);
      await api.refresh(filterCategoryId ? Number(filterCategoryId) : undefined);
    } catch (err) {
      setAction(actionKey, { loading: false, error: err.message || 'Request failed' });
      return;
    }

    setAction(actionKey, { loading: false, error: '' });
  };

  const handleToyEdit = (toy) => {
    setToyForm({
      id: toy.id,
      name: toy.name,
      description: toy.description || '',
      photo_url: toy.photo_url || '',
      category_id: String(toy.category_id),
      price_cents: String(toy.price_cents),
      quantity_available: String(toy.quantity_available),
    });
  };

  const handleToyDelete = async (toy) => {
    if (!confirm(`Delete toy "${toy.name}"?`)) {
      return;
    }

    setAction('deleteToy', { loading: true, error: '' });
    try {
      await deleteToy(toy.id);
      if (toyForm.id === toy.id) {
        setToyForm(emptyToyForm);
      }
      await api.refresh(filterCategoryId ? Number(filterCategoryId) : undefined);
    } catch (err) {
      setAction('deleteToy', { loading: false, error: err.message || 'Delete failed' });
      return;
    }

    setAction('deleteToy', { loading: false, error: '' });
  };

  return (
    <div className="app">
      <header className="app__header">
        <h1>Toy Inventory</h1>
        <p>Simple inventory dashboard for categories and toys.</p>
      </header>

      {loading && <p className="status">Loading data...</p>}
      {error && <p className="status status--error">{error}</p>}

      {!loading && !error && (
        <div className="grid">
          <section className="panel">
            <div className="panel__heading">
              <h2>Categories</h2>
              <span className="pill">{categories.length}</span>
            </div>

            <form className="form" onSubmit={handleCategorySubmit}>
              <label>
                Name
                <input
                  type="text"
                  value={categoryForm.name}
                  onChange={(event) =>
                    setCategoryForm((prev) => ({ ...prev, name: event.target.value }))
                  }
                />
              </label>
              <label>
                Photo URL
                <input
                  type="text"
                  value={categoryForm.photo_url}
                  onChange={(event) =>
                    setCategoryForm((prev) => ({ ...prev, photo_url: event.target.value }))
                  }
                />
              </label>

              <div className="form__actions">
                <button type="submit" disabled={actionStatus.createCategory?.loading || actionStatus.updateCategory?.loading}>
                  {categoryForm.id ? 'Update category' : 'Add category'}
                </button>
                {categoryForm.id && (
                  <button type="button" className="ghost" onClick={() => setCategoryForm(emptyCategoryForm)}>
                    Cancel
                  </button>
                )}
              </div>

              {actionStatus.createCategory?.error && (
                <p className="status status--error">{actionStatus.createCategory.error}</p>
              )}
              {actionStatus.updateCategory?.error && (
                <p className="status status--error">{actionStatus.updateCategory.error}</p>
              )}
            </form>

            {categories.length === 0 ? (
              <p className="empty">No categories yet.</p>
            ) : (
              <ul className="list">
                {categories.map((category) => (
                  <li key={category.id}>
                    <div>
                      <strong>{category.name}</strong>
                      {category.photo_url && (
                        <span className="meta">Photo linked</span>
                      )}
                    </div>
                    <div className="list__actions">
                      <button type="button" className="ghost" onClick={() => handleCategoryEdit(category)}>
                        Edit
                      </button>
                      <button
                        type="button"
                        className="danger"
                        onClick={() => handleCategoryDelete(category)}
                        disabled={actionStatus.deleteCategory?.loading}
                      >
                        Delete
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            {actionStatus.deleteCategory?.error && (
              <p className="status status--error">{actionStatus.deleteCategory.error}</p>
            )}
          </section>

          <section className="panel">
            <div className="panel__heading">
              <h2>Toys</h2>
              <span className="pill">{toys.length}</span>
            </div>

            <label className="filter">
              Filter by category
              <select
                value={filterCategoryId}
                onChange={(event) => setFilterCategoryId(event.target.value)}
              >
                <option value="">All categories</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </label>

            <form className="form" onSubmit={handleToySubmit}>
              <label>
                Toy name
                <input
                  type="text"
                  value={toyForm.name}
                  onChange={(event) =>
                    setToyForm((prev) => ({ ...prev, name: event.target.value }))
                  }
                />
              </label>
              <label>
                Category
                <select
                  value={toyForm.category_id}
                  onChange={(event) =>
                    setToyForm((prev) => ({ ...prev, category_id: event.target.value }))
                  }
                  disabled={!hasCategories}
                >
                  <option value="">Select a category</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </label>
              <div className="form__row">
                <label>
                  Price (cents)
                  <input
                    type="number"
                    min="0"
                    value={toyForm.price_cents}
                    onChange={(event) =>
                      setToyForm((prev) => ({ ...prev, price_cents: event.target.value }))
                    }
                  />
                </label>
                <label>
                  Quantity
                  <input
                    type="number"
                    min="0"
                    value={toyForm.quantity_available}
                    onChange={(event) =>
                      setToyForm((prev) => ({ ...prev, quantity_available: event.target.value }))
                    }
                  />
                </label>
              </div>
              <label>
                Description
                <textarea
                  rows="3"
                  value={toyForm.description}
                  onChange={(event) =>
                    setToyForm((prev) => ({ ...prev, description: event.target.value }))
                  }
                />
              </label>
              <label>
                Photo URL
                <input
                  type="text"
                  value={toyForm.photo_url}
                  onChange={(event) =>
                    setToyForm((prev) => ({ ...prev, photo_url: event.target.value }))
                  }
                />
              </label>

              <div className="form__actions">
                <button type="submit" disabled={actionStatus.createToy?.loading || actionStatus.updateToy?.loading}>
                  {toyForm.id ? 'Update toy' : 'Add toy'}
                </button>
                {toyForm.id && (
                  <button type="button" className="ghost" onClick={() => setToyForm(emptyToyForm)}>
                    Cancel
                  </button>
                )}
              </div>

              {actionStatus.createToy?.error && (
                <p className="status status--error">{actionStatus.createToy.error}</p>
              )}
              {actionStatus.updateToy?.error && (
                <p className="status status--error">{actionStatus.updateToy.error}</p>
              )}
            </form>

            {toys.length === 0 ? (
              <p className="empty">No toys yet.</p>
            ) : (
              <ul className="list">
                {toys.map((toy) => (
                  <li key={toy.id}>
                    <div>
                      <strong>{toy.name}</strong>
                      <div className="meta">{formatPrice(toy.price_cents)} · Qty {toy.quantity_available}</div>
                    </div>
                    <div className="list__actions">
                      <button type="button" className="ghost" onClick={() => handleToyEdit(toy)}>
                        Edit
                      </button>
                      <button
                        type="button"
                        className="danger"
                        onClick={() => handleToyDelete(toy)}
                        disabled={actionStatus.deleteToy?.loading}
                      >
                        Delete
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            {actionStatus.deleteToy?.error && (
              <p className="status status--error">{actionStatus.deleteToy.error}</p>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
