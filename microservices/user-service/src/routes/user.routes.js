const router = require('express').Router();
const { body, query, param, validationResult } = require('express-validator');
const ctrl = require('../controllers/user.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');

const validate = (validations) => async (req, res, next) => {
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
 *   - name: Usuários
 *     description: Gerenciamento de usuários (CRUD completo)
 */

/**
 * @swagger
 * /api/users/me:
 *   get:
 *     summary: Retorna o perfil do usuário autenticado
 *     tags: [Usuários]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Perfil do usuário
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/UserResponse'
 *       401:
 *         description: Não autenticado
 */
router.get('/me', authenticate, ctrl.getMe);

/**
 * @swagger
 * /api/users:
 *   get:
 *     summary: Lista todos os usuários (paginado)
 *     tags: [Usuários]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *         description: Número da página
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 10 }
 *         description: Itens por página
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *         description: Filtrar por nome ou e-mail
 *       - in: query
 *         name: role
 *         schema: { type: string, enum: [admin, user] }
 *         description: Filtrar por papel
 *     responses:
 *       200:
 *         description: Lista de usuários paginada
 *         headers:
 *           X-Total-Count:
 *             schema: { type: integer }
 *             description: Total de registros
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/UserListResponse'
 *       401:
 *         description: Não autenticado
 *       403:
 *         description: Acesso negado — apenas admins
 */
router.get(
  '/',
  authenticate,
  authorize('admin'),
  validate([
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('role').optional().isIn(['admin', 'user'])
  ]),
  ctrl.getAll
);

/**
 * @swagger
 * /api/users/{id}:
 *   get:
 *     summary: Busca um usuário pelo ID
 *     tags: [Usuários]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Dados do usuário
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/UserResponse'
 *       404:
 *         description: Usuário não encontrado
 */
router.get('/:id', authenticate, validate([param('id').notEmpty()]), ctrl.getById);

/**
 * @swagger
 * /api/users:
 *   post:
 *     summary: Cria um novo usuário
 *     tags: [Usuários]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CreateUserRequest'
 *           example:
 *             name: João Silva
 *             email: joao@email.com
 *             password: senha123
 *             role: user
 *     responses:
 *       201:
 *         description: Usuário criado com sucesso
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/UserResponse'
 *       409:
 *         description: E-mail já cadastrado
 *       422:
 *         description: Dados inválidos
 */
router.post(
  '/',
  authenticate,
  validate([
    body('name').trim().notEmpty().withMessage('Nome é obrigatório').isLength({ min: 2, max: 100 }),
    body('email').isEmail().withMessage('E-mail inválido').normalizeEmail(),
    body('password').isLength({ min: 6 }).withMessage('Senha deve ter no mínimo 6 caracteres'),
    body('role').optional().isIn(['admin', 'user']).withMessage('Role deve ser admin ou user')
  ]),
  ctrl.create
);

/**
 * @swagger
 * /api/users/{id}:
 *   put:
 *     summary: Atualiza dados de um usuário
 *     tags: [Usuários]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/UpdateUserRequest'
 *     responses:
 *       200:
 *         description: Usuário atualizado com sucesso
 *       404:
 *         description: Usuário não encontrado
 *       409:
 *         description: E-mail já em uso
 */
router.put(
  '/:id',
  authenticate,
  validate([
    param('id').notEmpty(),
    body('name').optional().trim().isLength({ min: 2, max: 100 }),
    body('email').optional().isEmail().normalizeEmail(),
    body('password').optional().isLength({ min: 6 }),
    body('role').optional().isIn(['admin', 'user']),
    body('active').optional().isBoolean()
  ]),
  ctrl.update
);

/**
 * @swagger
 * /api/users/{id}:
 *   delete:
 *     summary: Remove um usuário (soft delete)
 *     tags: [Usuários]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Usuário removido com sucesso
 *       403:
 *         description: Apenas administradores podem remover usuários
 *       404:
 *         description: Usuário não encontrado
 */
router.delete('/:id', authenticate, authorize('admin'), validate([param('id').notEmpty()]), ctrl.remove);

module.exports = router;
