// o que o formulário de categorias precisa dizer pro crud.js (não tem selects)
iniciarCrud({
    rota: '/api/categorias',
    chave: 'idcategoria',
    campos: ['nome', 'descricao'],
    colunas: ['nome', 'descricao']
});
