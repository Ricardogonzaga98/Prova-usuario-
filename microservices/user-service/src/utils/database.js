const bcrypt = require('bcryptjs');

// ─── Banco de dados em memória (substitua por DB real em produção) ─────────────
let users = [];
let nextId = 1;

const seed = async () => {
  const hash = await bcrypt.hash('admin123', 12);
  users.push({
    id: '1',
    name: 'Administrador',
    email: 'admin@sistema.com',
    password: hash,
    role: 'admin',
    active: true,
    createdAt: new Date().toISOString(),
    updatedAt: null
  });
  nextId = 2;
};
seed();

const db = {
  findAll: ({ page = 1, limit = 10, search = '', role = '' } = {}) => {
    let result = users.filter(u => u.active !== undefined);
    if (search) {
      const q = search.toLowerCase();
      result = result.filter(u => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q));
    }
    if (role) result = result.filter(u => u.role === role);
    const total = result.length;
    const offset = (page - 1) * limit;
    const data = result.slice(offset, offset + limit).map(sanitize);
    return { data, total, page: Number(page), limit: Number(limit), totalPages: Math.ceil(total / limit) };
  },
  findById: (id) => users.find(u => u.id === id),
  findByEmail: (email) => users.find(u => u.email === email.toLowerCase()),
  create: async (data) => {
    const hash = await bcrypt.hash(data.password, 12);
    const user = {
      id: String(nextId++),
      name: data.name.trim(),
      email: data.email.toLowerCase().trim(),
      password: hash,
      role: data.role || 'user',
      active: true,
      createdAt: new Date().toISOString(),
      updatedAt: null
    };
    users.push(user);
    return sanitize(user);
  },
  update: async (id, data) => {
    const idx = users.findIndex(u => u.id === id);
    if (idx === -1) return null;
    if (data.password) data.password = await bcrypt.hash(data.password, 12);
    users[idx] = { ...users[idx], ...data, updatedAt: new Date().toISOString() };
    return sanitize(users[idx]);
  },
  delete: (id) => {
    const idx = users.findIndex(u => u.id === id);
    if (idx === -1) return false;
    users[idx].active = false;
    users[idx].updatedAt = new Date().toISOString();
    return true;
  }
};

// Remove senha da resposta
const sanitize = (user) => {
  const { password, ...safe } = user;
  return safe;
};

module.exports = db;
