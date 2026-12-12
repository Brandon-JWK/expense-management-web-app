const prisma = require('./prismaClient');
const bcrypt = require('bcrypt');

module.exports.createUser = async function createUser(email, password, name) {
  const hashedPassword = await bcrypt.hash(password, 10);
  
  return prisma.user.create({
    data: {
      email,
      password: hashedPassword,
      name,
    },
    select: {
      id: true,
      email: true,
      name: true,
      createdAt: true,
    },
  });
};

module.exports.findUserByEmail = async function findUserByEmail(email) {
  return prisma.user.findUnique({
    where: { email },
  });
};

module.exports.findUserById = async function findUserById(id) {
  return prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      email: true,
      name: true,
      createdAt: true,
    },
  });
};

module.exports.verifyPassword = async function verifyPassword(plainPassword, hashedPassword) {
  return bcrypt.compare(plainPassword, hashedPassword);
};