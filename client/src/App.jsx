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

const emptyBrowseState = {
  view: 'home',
  category: null,
  toy: null,
};

function parseHash(hash) {
  const clean = hash.replace(/^#/, '');
  if (!clean || clean === '/') {
    return { view: 'home', tab: 'browse' };
  }

  const parts = clean.split('/').filter(Boolean);
  if (parts[0] === 'manage') {
    return { view: 'home', tab: 'manage' };
  }
  if (parts[0] === 'checkout') {
    return { view: 'checkout', tab: 'browse' };
  }
  if (parts[0] === 'category' && parts[1]) {
    const categoryId = Number.parseInt(parts[1], 10);
    if (Number.isInteger(categoryId)) {
      if (parts[2] === 'toy' && parts[3]) {
        const toyId = Number.parseInt(parts[3], 10);
        if (Number.isInteger(toyId)) {
          return { view: 'toy', categoryId, toyId, tab: 'browse' };
        }
      }
      return { view: 'category', categoryId, tab: 'browse' };
    }
  }

  return { view: 'home', tab: 'browse' };
}

function formatPrice(cents) {
  return `$${(cents / 100).toFixed(2)}`;
}

function normalizeDriveUrl(url) {
  if (!url) return '';
  const trimmed = url.trim();
  if (!trimmed) return '';

  const fileIdMatch = trimmed.match(/\/file\/d\/([^/]+)/);
  const idParamMatch = trimmed.match(/[?&]id=([^&]+)/);
  const shortLinkMatch = trimmed.match(/https?:\/\/drive\.google\.com\/open\?id=([^&]+)/);

  const fileId = fileIdMatch?.[1] || idParamMatch?.[1] || shortLinkMatch?.[1];
  if (fileId) {
    return `https://lh3.googleusercontent.com/d/${fileId}`;
  }

  return trimmed;
}

function PhotoCard({ title, subtitle, photoUrl, onClick }) {
  return (
    <button type="button" className="card" onClick={onClick}>
      {photoUrl ? (
        <img src={photoUrl} alt={title} />
      ) : (
        <div className="card__placeholder">No photo</div>
      )}
      <div className="card__body">
        <strong>{title}</strong>
        {subtitle && <span className="meta">{subtitle}</span>}
      </div>
    </button>
  );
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
  const [activeTab, setActiveTab] = useState('browse');
  const [browseState, setBrowseState] = useState(emptyBrowseState);
  const [cartItems, setCartItems] = useState([]);
  const [cartQuantity, setCartQuantity] = useState(1);
  const [cartOpen, setCartOpen] = useState(false);

  const hasCategories = categories.length > 0;
  const cartCount = cartItems.reduce((total, item) => total + item.quantity, 0);
  const cartTotal = cartItems.reduce((total, item) => total + item.quantity * item.toy.price_cents, 0);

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

  useEffect(() => {
    let cancelled = false;

    async function getCategoryById(categoryId) {
      let category = categories.find((item) => item.id === categoryId);
      if (!category) {
        const categoriesData = await getCategories();
        setCategories(categoriesData);
        category = categoriesData.find((item) => item.id === categoryId);
      }
      return category || null;
    }

    async function syncFromHash() {
      const route = parseHash(window.location.hash);

      if (route.tab === 'manage') {
        if (!cancelled) {
          setActiveTab('manage');
          setBrowseState(emptyBrowseState);
        }
        return;
      }

      if (route.view === 'checkout') {
        if (!cancelled) {
          setActiveTab('browse');
          setBrowseState({ view: 'checkout', category: null, toy: null });
        }
        return;
      }

      if (route.view === 'home') {
        if (!cancelled) {
          setActiveTab('browse');
          setBrowseState(emptyBrowseState);
        }
        await api.refresh(undefined);
        return;
      }

      if (route.view === 'category') {
        const category = await getCategoryById(route.categoryId);
        if (category) {
          if (!cancelled) {
            setActiveTab('browse');
            setBrowseState({ view: 'category', category, toy: null });
          }
          await api.refresh(route.categoryId);
        } else if (!cancelled) {
          setBrowseState(emptyBrowseState);
        }
        return;
      }

      if (route.view === 'toy') {
        const category = await getCategoryById(route.categoryId);
        if (category) {
          const toysForCategory = await getToys(route.categoryId);
          const toy = toysForCategory.find((item) => item.id === route.toyId);
          if (toy && !cancelled) {
            setActiveTab('browse');
            setBrowseState({ view: 'toy', category, toy });
            setToys(toysForCategory);
          } else if (!cancelled) {
            setActiveTab('browse');
            setBrowseState({ view: 'category', category, toy: null });
            setToys(toysForCategory);
          }
        }
      }
    }

    syncFromHash();

    const handler = () => {
      syncFromHash();
    };

    window.addEventListener('hashchange', handler);
    return () => {
      cancelled = true;
      window.removeEventListener('hashchange', handler);
    };
  }, [api, categories]);

  const handleCategorySubmit = async (event) => {
    event.preventDefault();
    const actionKey = categoryForm.id ? 'updateCategory' : 'createCategory';
    setAction(actionKey, { loading: true, error: '' });

    try {
      const payload = {
        name: categoryForm.name.trim(),
        photo_url: normalizeDriveUrl(categoryForm.photo_url) || null,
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
        photo_url: normalizeDriveUrl(toyForm.photo_url) || null,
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

  const openCategory = async (category) => {
    window.location.hash = `/category/${category.id}`;
  };

  const openToy = (toy) => {
    if (browseState.category) {
      window.location.hash = `/category/${browseState.category.id}/toy/${toy.id}`;
    }
  };

  const goHome = async () => {
    window.location.hash = '/';
  };

  const goToCategory = async () => {
    if (browseState.category) {
      window.location.hash = `/category/${browseState.category.id}`;
    }
  };

  const selectedCategoryName = browseState.category?.name || 'All categories';
  const selectedToyId = browseState.toy?.id;

  const updateCartQuantity = (toyId, nextQuantity) => {
    setCartItems((prev) =>
      prev
        .map((item) =>
          item.toy.id === toyId ? { ...item, quantity: Math.max(1, nextQuantity) } : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const removeFromCart = (toyId) => {
    setCartItems((prev) => prev.filter((item) => item.toy.id !== toyId));
  };

  return (
    <div className="app">
      <header className="app__header">
        <div>
          <h1>The Awesome Toy Shop</h1>
          <p>Browse the catalog or manage inventory.</p>
        </div>
        <div className="nav">
          <button type="button" className="cart" onClick={() => setCartOpen(true)}>
            Cart
            <span className="cart__badge">{cartCount}</span>
          </button>
          <nav className="tabs">
            <button
              type="button"
              className={activeTab === 'browse' ? 'tab tab--active' : 'tab'}
              onClick={() => {
              setActiveTab('browse');
              window.location.hash = '/';
            }}
          >
            Home
          </button>
            <button
              type="button"
              className={activeTab === 'manage' ? 'tab tab--active' : 'tab'}
              onClick={() => {
                setActiveTab('manage');
                window.location.hash = '/manage';
              }}
            >
              Manage
            </button>
            <button
              type="button"
              className={browseState.view === 'checkout' ? 'tab tab--active' : 'tab'}
              onClick={() => {
                setActiveTab('browse');
                window.location.hash = '/checkout';
              }}
            >
              Checkout
            </button>
          </nav>
        </div>
      </header>

      {loading && <p className="status">Loading data...</p>}
      {error && <p className="status status--error">{error}</p>}

      {cartOpen && (
        <div className="drawer-overlay" onClick={() => setCartOpen(false)}>
          <aside className="drawer" onClick={(event) => event.stopPropagation()}>
            <div className="drawer__header">
              <h2>Your Cart</h2>
              <button type="button" className="ghost" onClick={() => setCartOpen(false)}>
                Close
              </button>
            </div>

            {cartItems.length === 0 ? (
              <p className="empty">Your cart is empty.</p>
            ) : (
              <div className="drawer__content">
                {cartItems.map((item) => (
                  <div key={item.toy.id} className="cart-item">
                    {item.toy.photo_url ? (
                      <img src={item.toy.photo_url} alt={item.toy.name} />
                    ) : (
                      <div className="cart-item__placeholder">No photo</div>
                    )}
                    <div className="cart-item__info">
                      <strong>{item.toy.name}</strong>
                      <span className="meta">{formatPrice(item.toy.price_cents)}</span>
                      <div className="cart-item__controls">
                        <input
                          type="number"
                          min="1"
                          value={item.quantity}
                          onChange={(event) =>
                            updateCartQuantity(item.toy.id, Number(event.target.value))
                          }
                        />
                        <button
                          type="button"
                          className="ghost"
                          onClick={() => removeFromCart(item.toy.id)}
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="drawer__footer">
              <div className="drawer__total">
                <span>Total</span>
                <strong>{formatPrice(cartTotal)}</strong>
              </div>
              <button
                type="button"
                disabled={cartItems.length === 0}
                onClick={() => {
                  setCartOpen(false);
                  setActiveTab('browse');
                  window.location.hash = '/checkout';
                }}
              >
                Go to checkout
              </button>
            </div>
          </aside>
        </div>
      )}

      {!loading && !error && activeTab === 'browse' && (
        <section className="panel panel--wide">
          {browseState.view === 'checkout' && (
            <div className="checkout">
              <div className="panel__heading">
                <h2>Checkout</h2>
                <span className="pill">{cartCount} items</span>
              </div>
              {cartItems.length === 0 ? (
                <p className="empty">Your cart is empty.</p>
              ) : (
                <div className="checkout__grid">
                  <div className="checkout__items">
                    {cartItems.map((item) => (
                      <div key={item.toy.id} className="checkout-item">
                        <div>
                          <strong>{item.toy.name}</strong>
                          <span className="meta">{formatPrice(item.toy.price_cents)}</span>
                        </div>
                        <div className="checkout-item__qty">Qty {item.quantity}</div>
                      </div>
                    ))}
                  </div>
                  <div className="checkout__summary">
                    <h3>Order summary</h3>
                    <div className="checkout__row">
                      <span>Items</span>
                      <span>{cartCount}</span>
                    </div>
                    <div className="checkout__row">
                      <span>Total</span>
                      <strong>{formatPrice(cartTotal)}</strong>
                    </div>
                    <button type="button">Place order</button>
                  </div>
                </div>
              )}
            </div>
          )}
          {browseState.view === 'home' && (
            <>
              <div className="panel__heading">
                <h2>Categories</h2>
                <span className="pill">{categories.length}</span>
              </div>
              {categories.length === 0 ? (
                <p className="empty">No categories yet.</p>
              ) : (
                <div className="card-grid">
                  {categories.map((category) => (
                    <PhotoCard
                      key={category.id}
                      title={category.name}
                      subtitle={category.photo_url ? 'View collection' : 'No photo'}
                      photoUrl={category.photo_url}
                      onClick={() => openCategory(category)}
                    />
                  ))}
                </div>
              )}
            </>
          )}

          {browseState.view === 'category' && browseState.category && (
            <>
              <div className="panel__heading">
                <div>
                  <h2>{selectedCategoryName}</h2>
                  <p className="panel__subtitle">Browse toys in this category.</p>
                </div>
                <div className="panel__actions">
                  <button type="button" className="ghost" onClick={goHome}>
                    Back to categories
                  </button>
                </div>
              </div>

              {toys.length === 0 ? (
                <p className="empty">No toys yet.</p>
              ) : (
                <div className="card-grid">
                  {toys.map((toy) => (
                    <PhotoCard
                      key={toy.id}
                      title={toy.name}
                      subtitle={formatPrice(toy.price_cents)}
                      photoUrl={toy.photo_url}
                      onClick={() => openToy(toy)}
                    />
                  ))}
                </div>
              )}
            </>
          )}

          {browseState.view === 'toy' && browseState.toy && (
            <>
              <div className="panel__heading">
                <div>
                  <h2>{browseState.toy.name}</h2>
                  <p className="panel__subtitle">{selectedCategoryName}</p>
                </div>
                <div className="panel__actions">
                  <button type="button" className="ghost" onClick={goToCategory}>
                    Back to toys
                  </button>
                </div>
              </div>

              <div className="detail">
                {browseState.toy.photo_url ? (
                  <img src={browseState.toy.photo_url} alt={browseState.toy.name} />
                ) : (
                  <div className="detail__placeholder">No photo available</div>
                )}
                <div className="detail__content">
                  <div className="detail__price">{formatPrice(browseState.toy.price_cents)}</div>
                  <p className="detail__description">
                    {browseState.toy.description || 'No description available yet.'}
                  </p>
                  <div className="cart-action">
                    <label>
                      Quantity
                      <input
                        type="number"
                        min="1"
                        value={cartQuantity}
                        onChange={(event) => setCartQuantity(Number(event.target.value))}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        const quantity = Number.isInteger(cartQuantity) && cartQuantity > 0 ? cartQuantity : 1;
                        setCartItems((prev) => {
                          const existing = prev.find((item) => item.toy.id === selectedToyId);
                          if (existing) {
                            return prev.map((item) =>
                              item.toy.id === selectedToyId
                                ? { ...item, quantity: item.quantity + quantity }
                                : item
                            );
                          }
                          return [...prev, { toy: browseState.toy, quantity }];
                        });
                        setCartQuantity(1);
                      }}
                    >
                      Add to cart
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}
        </section>
      )}

      {!loading && !error && activeTab === 'manage' && (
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
