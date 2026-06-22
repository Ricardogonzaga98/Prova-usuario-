const bcrypt = require('bcryptjs');
const db = require('../utils/database');
const { generateAccessToken, generateRefreshToken, verifyRefreshToken, JWT_EXPIRES_IN } = require('../utils/jwt.utils');

// ─── POST /api/auth/login ─────────────────────────────────────────────────────
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Busca usuário
    const user = db.users.findByEmail(email);
    if (!user) {
      return res.status(401).json({ success: false, message: 'E-mail ou senha inválidos' });
    }

    // Verifica se está ativo
    if (!user.active) {
      return res.status(403).json({ success: false, message: 'Conta desativada. Contate o suporte.' });
    }

    // Valida senha
    const senhaValida = await bcrypt.compare(password, user.password);
    if (!senhaValida) {
      return res.status(401).json({ success: false, message: 'E-mail ou senha inválidos' });
    }

    // Gera tokens
    const payload = { id: user.id, email: user.email, role: user.role };
    const accessToken = generateAccessToken(payload);
    const refreshToken = generateRefreshToken(payload);

    // Salva refresh token
    db.refreshTokens.add(refreshToken);

    return res.status(200).json({
      success: true,
      message: 'Login realizado com sucesso',
      data: {
        accessToken,
        refreshToken,
        expiresIn: JWT_EXPIRES_IN,
        user: { id: user.id, name: user.name, email: user.email, role: user.role }
      }
    });
  } catch (err) {
    console.error('[login]', err);
    res.status(500).json({ success: false, message: 'Erro interno do servidor' });
  }
};

// ─── POST /api/auth/refresh ────────────────────────────────────────────────────
const refresh = (req, res) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return res.status(400).json({ success: false, message: 'refreshToken é obrigatório' });
    }

    if (!db.refreshTokens.has(refreshToken)) {
      return res.status(401).json({ success: false, message: 'Token inválido ou expirado' });
    }

    const decoded = verifyRefreshToken(refreshToken);
    const user = db.users.findById(decoded.id);
    if (!user || !user.active) {
      return res.status(401).json({ success: false, message: 'Usuário não encontrado ou inativo' });
    }

    // Rotaciona refresh token (invalidar o antigo, gerar novo)
    db.refreshTokens.delete(refreshToken);
    const payload = { id: user.id, email: user.email, role: user.role };
    const newAccessToken = generateAccessToken(payload);
    const newRefreshToken = generateRefreshToken(payload);
    db.refreshTokens.add(newRefreshToken);

    return res.status(200).json({
      success: true,
      message: 'Token renovado com sucesso',
      data: { accessToken: newAccessToken, refreshToken: newRefreshToken, expiresIn: JWT_EXPIRES_IN }
    });
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Token inválido ou expirado' });
  }
};

// ─── POST /api/auth/logout ────────────────────────────────────────────────────
const logout = (req, res) => {
  try {
    const { refreshToken } = req.body;
    if (refreshToken) {
      db.refreshTokens.delete(refreshToken);
    }
    return res.status(200).json({ success: true, message: 'Logout realizado com sucesso' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Erro interno do servidor' });
  }
};

// ─── POST /api/auth/validate ──────────────────────────────────────────────────
const validate = (req, res) => {
  // O middleware já decodificou o token; se chegou aqui, é válido
  const user = db.users.findById(req.user.id);
  if (!user || !user.active) {
    return res.status(401).json({ success: false, message: 'Usuário inativo ou não encontrado' });
  }
  return res.status(200).json({
    success: true,
    message: 'Token válido',
    data: { id: user.id, name: user.name, email: user.email, role: user.role }
  });
};

module.exports = { login, refresh, logout, validate };
