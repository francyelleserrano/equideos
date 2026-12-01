export const LIMITE_PADRAO = 10;

// Compara sem diferenciar maiúsculas nem acentos: "alazao" encontra "Alazão"
export function normalizar(texto: string): string {
    return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

// Filtra os itens cujo texto contém o termo; os que começam com ele vêm primeiro, depois em ordem alfabética
export function sugerir<T>(itens: T[], texto: (item: T) => string, termo?: string, limite = LIMITE_PADRAO): T[] {
    const busca = normalizar(termo ?? '');

    return itens
        .map((item) => ({ item, valor: normalizar(texto(item)) }))
        .filter(({ valor }) => valor.includes(busca))
        .sort((a, b) => {
            const prefixoA = a.valor.startsWith(busca) ? 0 : 1;
            const prefixoB = b.valor.startsWith(busca) ? 0 : 1;
            return prefixoA - prefixoB || a.valor.localeCompare(b.valor, 'pt-BR');
        })
        .slice(0, limite)
        .map(({ item }) => item);
}
