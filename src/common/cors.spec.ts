import { corsOptions, origensPermitidas } from './cors';

function aceita(origens: (string | RegExp)[], origem: string): boolean {
  return origens.some((o) => (typeof o === 'string' ? o === origem : o.test(origem)));
}

describe('origensPermitidas', () => {
  it('sem CORS_ORIGINS, aceita localhost em qualquer porta e recusa outros domínios', () => {
    const origens = origensPermitidas(undefined);

    expect(aceita(origens, 'http://localhost:5173')).toBe(true);
    expect(aceita(origens, 'http://127.0.0.1:3001')).toBe(true);
    expect(aceita(origens, 'http://localhost')).toBe(true);
    expect(aceita(origens, 'https://evil.com')).toBe(false);
    expect(aceita(origens, 'http://localhost.evil.com')).toBe(false);
  });

  it('trata CORS_ORIGINS vazio como não definido', () => {
    expect(origensPermitidas(' , ')).toEqual(origensPermitidas(undefined));
  });

  it('com CORS_ORIGINS, aceita só as origens listadas, ignorando espaços e barra final', () => {
    const origens = origensPermitidas(' https://equideos.app/ , http://localhost:5173');

    expect(origens).toEqual(['https://equideos.app', 'http://localhost:5173']);
    expect(aceita(origens, 'https://equideos.app')).toBe(true);
    expect(aceita(origens, 'http://localhost:3001')).toBe(false);
  });

  it('libera os cabeçalhos usados pela API', () => {
    const options = corsOptions();

    expect(options.allowedHeaders).toEqual(['Content-Type', 'Authorization']);
    expect(options.methods).toContain('DELETE');
    expect(options.maxAge).toBe(3600);
  });
});
