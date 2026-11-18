import { normalizar, sugerir } from './autocomplete';

describe('autocomplete', () => {
  const racas = ['Mangalarga Marchador', 'Crioulo', 'Quarto de Milha', 'Mangalarga Paulista', 'Árabe', 'Campolina'];

  it('ignora maiúsculas e acentos', () => {
    expect(normalizar('  Árabe ')).toBe('arabe');
    expect(sugerir(racas, (r) => r, 'ARAB')).toEqual(['Árabe']);
  });

  it('coloca quem começa com o termo antes de quem só o contém', () => {
    expect(sugerir(racas, (r) => r, 'ar')).toEqual([
      'Árabe',
      'Mangalarga Marchador',
      'Mangalarga Paulista',
      'Quarto de Milha',
    ]);
  });

  it('sem termo, devolve tudo em ordem alfabética', () => {
    expect(sugerir(racas, (r) => r)).toEqual([
      'Árabe',
      'Campolina',
      'Crioulo',
      'Mangalarga Marchador',
      'Mangalarga Paulista',
      'Quarto de Milha',
    ]);
  });

  it('respeita o limite', () => {
    expect(sugerir(racas, (r) => r, '', 2)).toEqual(['Árabe', 'Campolina']);
  });
});
