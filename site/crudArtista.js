// o que o formulário de artistas precisa dizer pro crud.js (não tem selects)
iniciarCrud({
    rota: '/api/artistas',
    chave: 'idartista',
    campos: ['nome', 'historia'],
    colunas: ['nome', 'historia']
});
