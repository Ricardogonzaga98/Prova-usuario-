const db = require('../utils/database');

// GET /api/users
const getAll = async (req, res) => {
  try {
    const { page = 1, limit = 10, search = '', role = '' } = req.query;
    const result = db.findAll({ page: Number(page), limit: Number(limit), search, role });
    res.setHeader('X-Total-Count', result.total);
    return res.status(200).json({ success: true, ...result });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Erro ao listar usuários' });
  }
};

// GET /api/users/:id
const getById = async (req, res) => {
  try {
    const user = db.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'Usuário não encontrado' });

    // Usuário comum só pode ver próprio perfil
    if (req.user.role !== 'admin' && req.user.id !== req.params.id) {
      return res.status(403).json({ success: false, message: 'Acesso negado' });
    }

    const { password, ...safe } = user;
    return res.status(200).json({ success: true, data: safe });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Erro ao buscar usuário' });
  }
};

// POST /api/users
const create = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    const exists = db.findByEmail(email);
    if (exists) {
      return res.status(409).json({ success: false, message: 'E-mail já cadastrado' });
    }

    // Apenas admins podem criar outros admins
    const assignedRole = (req.user?.role === 'admin' && role) ? role : 'user';

    const user = await db.create({ name, email, password, role: assignedRole });
    return res.status(201).json({ success: true, message: 'Usuário criado com sucesso', data: user });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Erro ao criar usuário' });
  }
};

// PUT /api/users/:id
const update = async (req, res) => {
  try {
    const { id } = req.params;
    const user = db.findById(id);
    if (!user) return res.status(404).json({ success: false, message: 'Usuário não encontrado' });

    // Usuário comum só pode editar próprio perfil
    if (req.user.role !== 'admin' && req.user.id !== id) {
      return res.status(403).json({ success: false, message: 'Acesso negado' });
    }

    // Apenas admins podem mudar role
    const allowedFields = ['name', 'email', 'password'];
    if (req.user.role === 'admin') allowedFields.push('role', 'active');

    const updateData = {};
    allowedFields.forEach(f => { if (req.body[f] !== undefined) updateData[f] = req.body[f]; });

    if (updateData.email && updateData.email !== user.email) {
      const emailExists = db.findByEmail(updateData.email);
      if (emailExists) return res.status(409).json({ success: false, message: 'E-mail já em uso' });
    }

    const updated = await db.update(id, updateData);
    return res.status(200).json({ success: true, message: 'Usuário atualizado com sucesso', data: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Erro ao atualizar usuário' });
  }
};

// DELETE /api/users/:id  (soft delete)
const remove = async (req, res) => {
  try {
    const { id } = req.params;
    const user = db.findById(id);
    if (!user) return res.status(404).json({ success: false, message: 'Usuário não encontrado' });

    db.delete(id);
    return res.status(200).json({ success: true, message: 'Usuário removido com sucesso' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Erro ao remover usuário' });
  }
};

// GET /api/users/me
const getMe = async (req, res) => {
  try {
    const user = db.findById(req.user.id);
    if (!user) return res.status(404).json({ success: false, message: 'Usuário não encontrado' });
    const { password, ...safe } = user;
    return res.status(200).json({ success: true, data: safe });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Erro ao buscar perfil' });
  }
};

module.exports = { getAll, getById, create, update, remove, getMe };
