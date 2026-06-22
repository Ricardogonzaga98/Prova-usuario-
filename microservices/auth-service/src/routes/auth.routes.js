const router = require('express').Router();
const { body, validationResult } = require('express-validator');
const authController = require('../controllers/auth.controller');
const { authenticate } = require('../middlewares/auth.middleware');

// Helper de validação
const runValidation = (validations) => async (req, res, next) => {
  await Promise.all(validations.map(v => v.run(req)));
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({ success: false, message: 'Dados inválidos', errors: errors.array() });
  }
  next();
};

/**
 * @swagger
 * tags:
 *   - name: Autenticação
 *     description: Endpoints de login, logout e gerenciamento de tokens
 */

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: Realiza login e retorna tokens JWT
 *     tags: [Autenticação]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/LoginRequest'
 *           example:
 *             email: admin@sistema.com
 *             password: admin123
 *     responses:
 *       200:
 *         description: Login bem-sucedido
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AuthResponse'
 *       401:
 *         description: Credenciais inválidas
 *       422:
 *         description: Dados inválidos
 */
router.post(
  '/login',
  runValidation([
    body('email').isEmail().withMessage('E-mail inválido').normalizeEmail(),
    body('password').notEmpty().withMessage('Senha é obrigatória').isLength({ min: 6 }).withMessage('Mínimo 6 caracteres')
  ]),
  authController.login
);

/**
 * @swagger
 * /api/auth/refresh:
 *   post:
 *     summary: Renova o access token usando o refresh token
 *     tags: [Autenticação]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [refreshToken]
 *             properties:
 *               refreshToken:
 *                 type: string
 *     responses:
 *       200:
 *         description: Tokens renovados com sucesso
 *       401:
 *         description: Refresh token inválido ou expirado
 */
router.post(
  '/refresh',
  runValidation([body('refreshToken').notEmpty().withMessage('refreshToken é obrigatório')]),
  authController.refresh
);

/**
 * @swagger
 * /api/auth/logout:
 *   post:
 *     summary: Realiza logout invalidando o refresh token
 *     tags: [Autenticação]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               refreshToken:
 *                 type: string
 *     responses:
 *       200:
 *         description: Logout realizado com sucesso
 */
router.post('/logout', authenticate, authController.logout);

/**
 * @swagger
 * /api/auth/validate:
 *   get:
 *     summary: Valida o access token e retorna dados do usuário
 *     tags: [Autenticação]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Token válido — retorna dados do usuário autenticado
 *       401:
 *         description: Token inválido ou expirado
 */
router.get('/validate', authenticate, authController.validate);

module.exports = router;
