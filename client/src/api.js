const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:4000';

async function request(path, options) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers || {}),
    },
    ...options,
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    const message = body?.error?.message || 'Request failed';
    throw new Error(message);
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

export function getCategories() {
  return request('/api/categories');
}

export function getToys(categoryId) {
  const query = categoryId ? `?categoryId=${categoryId}` : '';
  return request(`/api/toys${query}`);
}

export function createCategory(payload) {
  return request('/api/categories', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateCategory(id, payload) {
  return request(`/api/categories/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function deleteCategory(id) {
  return request(`/api/categories/${id}`, {
    method: 'DELETE',
  });
}

export function createToy(payload) {
  return request('/api/toys', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateToy(id, payload) {
  return request(`/api/toys/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function deleteToy(id) {
  return request(`/api/toys/${id}`, {
    method: 'DELETE',
  });
}
