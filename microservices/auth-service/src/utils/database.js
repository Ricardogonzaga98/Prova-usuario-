// ─── Banco de dados em memória (substitua por DB real em produção) ─────────────
// Para produção: use PostgreSQL, MySQL, MongoDB etc.

const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require ? require('uuid') : { v4: () => Math.random().toString(36).substr(2, 9) };

let users = [];
let refreshTokens = new Set();

// Seed inicial
const seed = async () => {
  const hashedPassword = await bcrypt.hash('admin123', 12);
  users.push({
    id: '1',
    name: 'Administrador',
    email: 'admin@sistema.com',
    password: hashedPassword,
    role: 'admin',
    active: true,
    createdAt: new Date().toISOString()
  });
};
seed();

const db = {
  users: {
    findByEmail: (email) => users.find(u => u.email === email.toLowerCase()),
    findById: (id) => users.find(u => u.id === id),
    create: async (data) => {
      const hashedPassword = await bcrypt.hash(data.password, 12);
      const user = {
        id: String(users.length + 1),
        name: data.name,
        email: data.email.toLowerCase(),
        password: hashedPassword,
        role: data.role || 'user',
        active: true,
        createdAt: new Date().toISOString()
      };
      users.push(user);
      return user;
    },
    update: (id, data) => {
      const idx = users.findIndex(u => u.id === id);
      if (idx === -1) return null;
      users[idx] = { ...users[idx], ...data, updatedAt: new Date().toISOString() };
      return users[idx];
    },
    getAll: () => users
  },
  refreshTokens: {
    add: (token) => refreshTokens.add(token),
    has: (token) => refreshTokens.has(token),
    delete: (token) => refreshTokens.delete(token)
  }
};

module.exports = db;
