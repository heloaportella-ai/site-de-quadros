// o que o formulário de usuarios precisa dizer pro crud.js (não tem selects)
iniciarCrud({
    rota: '/api/usuarios',
    chave: 'idusuario',
    campos: ['nome', 'email'],
    colunas: ['nome', 'email']
});
