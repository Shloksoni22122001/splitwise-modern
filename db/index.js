const path = require('path');
const { Sequelize, DataTypes } = require('sequelize');

const DIALECT = process.env.DB_DIALECT || 'sqlite'; // 'sqlite' | 'mysql'

let sequelize;
if (DIALECT === 'mysql') {
  sequelize = new Sequelize(
    process.env.DB_NAME || 'splitwise',
    process.env.DB_USER || 'root',
    process.env.DB_PASSWORD || '',
    {
      host: process.env.DB_HOST || '127.0.0.1',
      port: process.env.DB_PORT ? Number(process.env.DB_PORT) : 3306,
      dialect: 'mysql',
      logging: false,
    }
  );
} else {
  // default to SQLite
  const storage = process.env.SQLITE_FILE || path.join(__dirname, '..', 'data', 'database.sqlite');
  sequelize = new Sequelize({ dialect: 'sqlite', storage, logging: false });
}

// Models
const User = sequelize.define(
  'User',
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    name: { type: DataTypes.STRING, allowNull: false },
    email: { type: DataTypes.STRING, allowNull: false, unique: true },
    passwordHash: { type: DataTypes.STRING, allowNull: false },
  },
  { tableName: 'users', underscored: true }
);

const Group = sequelize.define(
  'Group',
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    name: { type: DataTypes.STRING, allowNull: false },
  },
  { tableName: 'groups', underscored: true }
);

const GroupMember = sequelize.define(
  'GroupMember',
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  },
  { tableName: 'group_members', underscored: true }
);

const Expense = sequelize.define(
  'Expense',
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    description: { type: DataTypes.STRING, allowNull: false },
    amount: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
  },
  { tableName: 'expenses', underscored: true }
);

const ExpenseSplit = sequelize.define(
  'ExpenseSplit',
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    amount: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
  },
  { tableName: 'expense_splits', underscored: true }
);

// Associations
User.belongsToMany(Group, { through: GroupMember, foreignKey: 'user_id' });
Group.belongsToMany(User, { through: GroupMember, foreignKey: 'group_id' });

Group.belongsTo(User, { as: 'creator', foreignKey: 'creator_id' });

Expense.belongsTo(Group, { foreignKey: 'group_id' });
Group.hasMany(Expense, { foreignKey: 'group_id' });

Expense.belongsTo(User, { as: 'payer', foreignKey: 'payer_id' });
User.hasMany(Expense, { as: 'paidExpenses', foreignKey: 'payer_id' });

ExpenseSplit.belongsTo(Expense, { foreignKey: 'expense_id' });
Expense.hasMany(ExpenseSplit, { foreignKey: 'expense_id' });

ExpenseSplit.belongsTo(User, { as: 'user', foreignKey: 'user_id' });
User.hasMany(ExpenseSplit, { as: 'splits', foreignKey: 'user_id' });

async function initDb(syncForce = false) {
  await sequelize.authenticate();
  await sequelize.sync({ force: syncForce, alter: !syncForce });
}

module.exports = { sequelize, User, Group, GroupMember, Expense, ExpenseSplit, initDb };
