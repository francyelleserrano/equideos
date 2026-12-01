// Mock para @nestjs/typeorm que funciona com Jest/CommonJS
// Exporta os decoradores e funções mais usados com o mesmo comportamento de injeção do original

const { Inject } = require('@nestjs/common');

// Precisa registrar o token de injeção; um decorator no-op faz o Nest tentar
// resolver o tipo genérico `Repository`, quebrando a injeção nos testes.
function InjectRepository(entity) {
  return Inject(getRepositoryToken(entity));
}

function getRepositoryToken(entity) {
  if (entity && entity.name) {
    return `${entity.name}Repository`;
  }
  return 'DefaultRepository';
}

module.exports = {
  InjectRepository,
  getRepositoryToken,
  TypeOrmModule: {
    forRoot: () => ({ module: class TypeOrmCoreModule {} }),
    forFeature: () => ({ module: class TypeOrmFeatureModule {} }),
  },
};
