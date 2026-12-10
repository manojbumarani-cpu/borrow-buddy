process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret';

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const fs = require('node:fs');
const path = require('node:path');

const connectDB = require('../config/db');
const createApp = require('../app');
const User = require('../models/User');
const { Product } = require('../models/Product');
const { Rental } = require('../models/Rental');
const Review = require('../models/Review');

const TEST_MONGO_URI = 'mongodb://127.0.0.1:27017/borrowbuddy_test';

let server;
let baseUrl;
const uploadedFilesToCleanup = [];

async function apiFetch(route, options = {}) {
  const res = await fetch(`${baseUrl}${route}`, options);
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

describe('BorrowBuddy End-to-End API Tests', () => {
  let ownerToken;
  let borrowerToken;
  let adminToken;
  let productId;
  let rentalId;

  before(async () => {
    await connectDB(TEST_MONGO_URI);
    await Promise.all([
      User.deleteMany({}),
      Product.deleteMany({}),
      Rental.deleteMany({}),
      Review.deleteMany({}),
    ]);

    const app = createApp();
    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}/api`;
        resolve();
      });
    });

    const adminUser = await User.create({
      name: 'Test Admin',
      email: 'admin@test.edu',
      password: 'Password123',
      role: 'admin',
    });
    assert.ok(adminUser._id);
  });

  after(async () => {
    for (const relPath of uploadedFilesToCleanup) {
      const fullPath = path.join(__dirname, '..', relPath.replace(/^\//, ''));
      if (fs.existsSync(fullPath)) {
        fs.unlinkSync(fullPath);
      }
    }
    await mongoose.connection.dropDatabase();
    await mongoose.connection.close();
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it('GET /api/health returns database connected', async () => {
    const { status, data } = await apiFetch('/health');
    assert.equal(status, 200);
    assert.equal(data.status, 'ok');
    assert.equal(data.database, 'connected');
  });

  it('registers owner & borrower, logs in admin, and verifies JWT auth', async () => {
    const ownerRes = await apiFetch('/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Owner Student',
        email: 'owner@test.edu',
        password: 'Password123',
        department: 'CSE',
        campusLocation: 'Hostel A',
      }),
    });
    assert.equal(ownerRes.status, 201);
    assert.ok(ownerRes.data.token);
    ownerToken = ownerRes.data.token;

    const dupRes = await apiFetch('/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Duplicate',
        email: 'owner@test.edu',
        password: 'Password123',
      }),
    });
    assert.equal(dupRes.status, 409);

    const borrowerRes = await apiFetch('/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Borrower Student',
        email: 'borrower@test.edu',
        password: 'Password123',
        department: 'ECE',
      }),
    });
    assert.equal(borrowerRes.status, 201);
    borrowerToken = borrowerRes.data.token;

    const adminLogin = await apiFetch('/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@test.edu', password: 'Password123' }),
    });
    assert.equal(adminLogin.status, 200);
    assert.equal(adminLogin.data.user.role, 'admin');
    adminToken = adminLogin.data.token;

    const unauth = await apiFetch('/auth/me');
    assert.equal(unauth.status, 401);

    const me = await apiFetch('/auth/me', {
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    assert.equal(me.status, 200);
    assert.equal(me.data.user.email, 'owner@test.edu');
  });

  it('creates product with image upload and filters marketplace', async () => {
    const form = new FormData();
    form.append('title', 'Texas Instruments TI-84 Plus');
    form.append('description', 'Graphing calculator for math and engineering exams');
    form.append('category', 'Electronics');
    form.append('condition', 'Like New');
    form.append('dailyRate', '50');
    form.append('campusLocation', 'Central Library');
    const fakePng = new Blob([Buffer.from('89504e470d0a1a0a', 'hex')], { type: 'image/png' });
    form.append('image', fakePng, 'calc.png');

    const createRes = await apiFetch('/products', {
      method: 'POST',
      headers: { Authorization: `Bearer ${ownerToken}` },
      body: form,
    });
    assert.equal(createRes.status, 201);
    assert.match(createRes.data.product.imageUrl, /^\/uploads\/.*\.png$/);
    uploadedFilesToCleanup.push(createRes.data.product.imageUrl);
    productId = createRes.data.product._id;

    // Non-owner cannot edit
    const forbidEdit = await apiFetch(`/products/${productId}`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${borrowerToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ title: 'Hacked Title' }),
    });
    assert.equal(forbidEdit.status, 403);

    // Search & category filter
    const searchRes = await apiFetch('/products?q=TI-84&category=Electronics');
    assert.equal(searchRes.status, 200);
    assert.equal(searchRes.data.products.length, 1);

    const freeRes = await apiFetch('/products?freeOnly=true');
    assert.equal(freeRes.status, 200);
    assert.equal(freeRes.data.products.length, 0);
  });

  it('handles full rental booking, overlap protection, approval, pickup, and return', async () => {
    // Owner cannot rent own item
    const selfBook = await apiFetch('/rentals', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${ownerToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        productId,
        startDate: '2026-12-15',
        endDate: '2026-12-16',
      }),
    });
    assert.equal(selfBook.status, 400);

    // Borrower requests 2 days
    const bookRes = await apiFetch('/rentals', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${borrowerToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        productId,
        startDate: '2026-12-15',
        endDate: '2026-12-16',
        notes: 'Need for midterms',
      }),
    });
    assert.equal(bookRes.status, 201);
    assert.equal(bookRes.data.rental.totalDays, 2);
    assert.equal(bookRes.data.rental.estimatedTotal, 100);
    assert.equal(bookRes.data.rental.status, 'pending');
    rentalId = bookRes.data.rental._id;

    // Owner approves
    const approveRes = await apiFetch(`/rentals/${rentalId}/status`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${ownerToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ status: 'approved' }),
    });
    assert.equal(approveRes.status, 200);
    assert.equal(approveRes.data.rental.status, 'approved');

    // Overlapping booking is blocked
    const overlapRes = await apiFetch('/rentals', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${adminToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        productId,
        startDate: '2026-12-16',
        endDate: '2026-12-18',
      }),
    });
    assert.equal(overlapRes.status, 409);

    // Mark active (picked up) -> product becomes unavailable
    const activeRes = await apiFetch(`/rentals/${rentalId}/status`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${ownerToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ status: 'active' }),
    });
    assert.equal(activeRes.status, 200);
    assert.equal(activeRes.data.rental.status, 'active');

    const prodMid = await apiFetch(`/products/${productId}`);
    assert.equal(prodMid.data.product.isAvailable, false);

    // Mark returned -> product becomes available again and rentalCount increments
    const returnRes = await apiFetch(`/rentals/${rentalId}/status`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${ownerToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        status: 'returned',
        returnConditionNotes: 'Returned cleanly',
      }),
    });
    assert.equal(returnRes.status, 200);
    assert.equal(returnRes.data.rental.status, 'returned');

    const prodAfter = await apiFetch(`/products/${productId}`);
    assert.equal(prodAfter.data.product.isAvailable, true);
    assert.equal(prodAfter.data.product.rentalCount, 1);
  });

  it('supports ratings & reviews and restricts admin routes to admins', async () => {
    const revRes = await apiFetch(`/reviews/product/${productId}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${borrowerToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ rating: 5, comment: 'Worked reliably for my exam!' }),
    });
    assert.equal(revRes.status, 201);
    assert.equal(revRes.data.averageRating, 5);
    assert.equal(revRes.data.reviewCount, 1);

    const nonAdminStats = await apiFetch('/admin/stats', {
      headers: { Authorization: `Bearer ${borrowerToken}` },
    });
    assert.equal(nonAdminStats.status, 403);

    const adminStats = await apiFetch('/admin/stats', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(adminStats.status, 200);
    assert.equal(adminStats.data.stats.totalUsers, 3);
    assert.equal(adminStats.data.stats.totalProducts, 1);
    assert.equal(adminStats.data.stats.totalRentals, 1);
    assert.equal(adminStats.data.stats.totalReviews, 1);
  });
});
