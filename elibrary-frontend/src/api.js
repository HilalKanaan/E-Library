const API = import.meta.env.VITE_API_URL || 'http://localhost:5000';

function headers(json = true){
  const h = {};
  if (json) h['Content-Type'] = 'application/json';
  const t = localStorage.getItem('token');
  if (t) h['Authorization'] = `Bearer ${t}`;
  return h;
}

/* ========== Auth ========== */
export async function login(username, password){
  const r = await fetch(`${API}/api/auth/login`, {
    method:'POST', headers: headers(), body: JSON.stringify({ username, password })
  });
  if(!r.ok) throw new Error('login failed'); 
  return r.json();
}

export async function register(data){
  const r = await fetch(`${API}/api/auth/register`, {
    method:'POST', headers: headers(), body: JSON.stringify(data)
  });
  if(!r.ok) throw new Error('register failed'); 
  return r.json();
}

export async function me(){
  const r = await fetch(`${API}/api/me`, { headers: headers(false) });
  if(!r.ok) throw new Error('me failed'); 
  return r.json();
}

/* ========== Books ========== */
export async function listBooks(params = {}){
  const qs = new URLSearchParams(params).toString();
  const r = await fetch(`${API}/api/books?${qs}`, { headers: headers(false) });
  if(!r.ok) throw new Error('list books failed'); 
  return r.json();
}

export async function getBook(id){
  const r = await fetch(`${API}/api/books/${id}`, { headers: headers(false) });
  if(!r.ok) throw new Error('get book failed'); 
  return r.json();
}

export async function getBookDetails(id){
  const r = await fetch(`${API}/api/books/${id}/details`, { headers: headers(false) });
  if(!r.ok) throw new Error('get book details failed'); 
  return r.json();
}

export async function createBook(book){
  const r = await fetch(`${API}/api/books`, {
    method:'POST', headers: headers(), body: JSON.stringify(book)
  });
  if(!r.ok) throw new Error('create book failed'); 
  return r.json();
}

export async function updateBook(id, book){
  const r = await fetch(`${API}/api/books/${id}`, {
    method:'PUT', headers: headers(), body: JSON.stringify(book)
  });
  if(!r.ok) throw new Error('update book failed'); 
  return true;
}

export async function deleteBook(id){
  const r = await fetch(`${API}/api/books/${id}`, {
    method:'DELETE', headers: headers(false)
  });
  if(!r.ok) throw new Error('delete book failed'); 
  return true;
}

/* ========== Borrows ========== */
export async function borrow(bookId){
  const r = await fetch(`${API}/api/borrows`, {
    method:'POST', headers: headers(), body: JSON.stringify({ bookId })
  });
  if(!r.ok) {
    const t = await r.text().catch(()=> '');
    const err = new Error(t || `borrow failed (${r.status})`);
    err.status = r.status;
    throw err;
  }
  return r.json();
}

export async function myBorrows(){
  const r = await fetch(`${API}/api/borrows/me`, { headers: headers(false) });
  if(!r.ok) throw new Error('my borrows failed'); 
  return r.json();
}

export async function returnBorrow(id){
  const r = await fetch(`${API}/api/borrows/${id}/return`, {
    method:'POST', headers: headers(false)
  });
  if(!r.ok) throw new Error('return failed'); 
  return r.json();
}

export async function renewBorrow(id){
  const r = await fetch(`${API}/api/borrows/${id}/renew`, {
    method:'POST', headers: headers(false)
  });
  if(!r.ok) throw new Error('renew failed'); 
  return r.json();
}

/* Borrow status for the current user & a specific book */
export async function borrowStatus(bookId) {
  const r = await fetch(`${API}/api/borrows/status/${bookId}`, {
    headers: headers(false)
  });
  if (!r.ok) {
    const t = await r.text().catch(()=> '');
    const err = new Error(t || `borrow status failed (${r.status})`);
    err.status = r.status;
    throw err;
  }
  return r.json(); // { borrowed: boolean, borrow: { id, borrowedAt, dueAt } | null }
}

/* ========== Reviews ========== */
export async function listReviews(bookId){
  const r = await fetch(`${API}/api/reviews/book/${bookId}`, { headers: headers(false) });
  if(!r.ok) throw new Error('list reviews failed'); 
  return r.json();
}

export async function upsertReview(bookId, rating, comment){
  const r = await fetch(`${API}/api/reviews`, {
    method:'POST', headers: headers(), body: JSON.stringify({ bookId, rating, comment })
  });
  if(!r.ok) throw new Error('review failed'); 
  return r.json();
}

/* ========== Follows ========== */
export async function listFollows(){
  const r = await fetch(`${API}/api/follows`, { headers: headers(false) });
  if(!r.ok) throw new Error('follows failed'); 
  return r.json();
}

// GUID detector
const GUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function followAuthor(input){
  let body = null;
  if (typeof input === 'string') {
    const s = input.trim();
    body = GUID_RE.test(s) ? { authorId: s } : { authorName: s };
  } else if (input && typeof input === 'object') {
    if (input.authorId || input.id) body = { authorId: input.authorId || input.id };
    else if (input.authorName || input.name) body = { authorName: input.authorName || input.name };
  }
  if (!body) throw new Error('followAuthor: missing authorId/authorName');

  const r = await fetch(`${API}/api/follows`, {
    method:'POST', headers: headers(), body: JSON.stringify(body)
  });
  if(!r.ok){ const t = await r.text(); throw new Error(t || 'follow failed'); }
  return r.json();
}

export async function unfollowAuthor(input){
  const key = typeof input === 'string'
    ? input
    : (input.id || input.authorId || input.name || input.authorName);

  let r = await fetch(`${API}/api/follows/${encodeURIComponent(key)}`, {
    method:'DELETE', headers: headers(false)
  });

  if (r.status === 405 || r.status === 404) {
    const body = GUID_RE.test(key) ? { authorId: key } : { authorName: key };
    r = await fetch(`${API}/api/follows`, {
      method:'DELETE', headers: headers(), body: JSON.stringify(body)
    });
  }

  if(!r.ok){ const t = await r.text(); throw new Error(t || 'unfollow failed'); }
  return true;
}

/* ========== Notifications ========== */
export async function listNotifications(unreadOnly = true){
  const r = await fetch(`${API}/api/notifications?unreadOnly=${unreadOnly}`, {
    headers: headers(false)
  });
  if(!r.ok) throw new Error('notifications failed'); 
  return r.json();
}

export async function markNotificationRead(id){
  const r = await fetch(`${API}/api/notifications/${id}/read`, {
    method:'POST', headers: headers(false)
  });
  if(!r.ok) throw new Error('mark read failed'); 
  return true;
}

export async function markAllNotificationsRead(){
  const r = await fetch(`${API}/api/notifications/read-all`, {
    method:'POST', headers: headers(false)
  });
  if(!r.ok) throw new Error('mark all read failed'); 
  return true;
}

/* ========== Authors ========== */
export async function listAuthors(q = ""){
  const r = await fetch(`${API}/api/authors${q ? `?q=${encodeURIComponent(q)}` : ""}`, {
    headers: headers(false)
  });
  if(!r.ok) throw new Error('list authors failed'); 
  return r.json();
}

export async function getAuthor(id){
  const r = await fetch(`${API}/api/authors/${id}`, { headers: headers(false) });
  if(!r.ok) throw new Error('get author failed'); 
  return r.json();
}

export async function createAuthor(nameOrData){
  const body = typeof nameOrData === 'string' ? { name: nameOrData } : nameOrData;
  const r = await fetch(`${API}/api/authors`, {
    method:'POST', headers: headers(), body: JSON.stringify(body)
  });
  if(!r.ok){ const t = await r.text(); throw new Error(t || 'create author failed'); }
  return r.json();
}

export async function updateAuthor(id, data){
  const r = await fetch(`${API}/api/authors/${id}`, {
    method:'PUT', headers: headers(), body: JSON.stringify(data)
  });
  if(!r.ok){ const t = await r.text(); throw new Error(t || 'update author failed'); }
  return true;
}

export async function deleteAuthor(id){
  const r = await fetch(`${API}/api/authors/${id}`, {
    method:'DELETE', headers: headers(false)
  });
  if(!r.ok){ const t = await r.text(); throw new Error(t || 'delete author failed'); }
  return true;
}

export async function getMyProfile(){
  const r = await fetch(`${API}/api/profile/me`, { headers: headers(false) });
  if(!r.ok) throw new Error('profile failed');
  return r.json();
}

/* ========== Favorites ========== */
export async function favoriteIds() {
  const r = await fetch(`${API}/api/favorites/ids`, { headers: headers(false) });
  if (!r.ok) throw new Error('favorite ids failed');
  return r.json();
}

export async function addFavorite(bookId) {
  const r = await fetch(`${API}/api/favorites/${bookId}`, {
    method: 'POST',
    headers: headers(false),
  });
  if (!r.ok) throw new Error('add favorite failed');
  return true;
}

export async function removeFavorite(bookId) {
  const r = await fetch(`${API}/api/favorites/${bookId}`, {
    method: 'DELETE',
    headers: headers(false),
  });
  if (!r.ok) throw new Error('remove favorite failed');
  return true;
}

export async function listFavorites(page = 1, pageSize = 24) {
  const r = await fetch(`${API}/api/favorites?page=${page}&pageSize=${pageSize}`, {
    headers: headers(false),
  });
  if (!r.ok) throw new Error('list favorites failed');
  return r.json();
}

/* ========== Admin / Discover / Recs ========== */
export async function adminOverview(days = 30){
  const r = await fetch(`${API}/api/admin/overview?days=${days}`, {
    headers: headers(false)
  });
  if(!r.ok) throw new Error('admin overview failed');
  return r.json();
}

export async function adminListUsers(q = "", page = 1, pageSize = 20){
  const qs = new URLSearchParams({ q, page, pageSize }).toString();
  const r = await fetch(`${API}/api/admin/users?${qs}`, { headers: headers(false) });
  if(!r.ok) throw new Error("admin list users failed");
  return r.json();
}

export async function adminGetUser(id){
  const r = await fetch(`${API}/api/admin/users/${id}`, { headers: headers(false) });
  if(!r.ok) throw new Error("admin get user failed");
  return r.json();
}

export async function recommendedForMe(take = 24){
  const r = await fetch(`${API}/api/recommendations/me?take=${take}`, {
    headers: headers(false)
  });
  if(!r.ok) throw new Error('recs failed'); 
  return r.json();
}

export async function discoverTrending(limit = 24, days = 7){
  const r = await fetch(`${API}/api/discover/trending?limit=${limit}&days=${days}`, { headers: headers(false) });
  if(!r.ok) throw new Error('discover trending failed');
  return r.json();
}

export async function discoverNew(limit = 24){
  const r = await fetch(`${API}/api/discover/new?limit=${limit}`, { headers: headers(false) });
  if(!r.ok) throw new Error('discover new failed');
  return r.json();
}

export async function discoverMostReviewed(limit = 24, days = 30){
  const r = await fetch(`${API}/api/discover/most-reviewed?limit=${limit}&days=${days}`, { headers: headers(false) });
  if(!r.ok) throw new Error('discover most-reviewed failed');
  return r.json();
}

export async function discoverUnderrated(limit = 24, minRating = 4.3, maxReviews = 20){
  const r = await fetch(`${API}/api/discover/underrated?limit=${limit}&minRating=${minRating}&maxReviews=${maxReviews}`, { headers: headers(false) });
  if(!r.ok) throw new Error('discover underrated failed');
  return r.json();
}

export async function discoverGenres(){
  const r = await fetch(`${API}/api/discover/genres`, { headers: headers(false) });
  if(!r.ok) throw new Error('discover genres failed');
  return r.json();
}
