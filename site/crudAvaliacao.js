// o que o formulário de avaliações precisa dizer pro crud.js
// aqui tem dois selects: o usuario que avaliou e o quadro avaliado
iniciarCrud({
    rota: '/api/avaliacoes',
    chave: 'idavaliacao',
    campos: ['idquadro', 'idusuario', 'nota', 'comentario'],
    // tituloQuadro e nomeUsuario vêm do join que está no index.js
    colunas: ['tituloQuadro', 'nomeUsuario', 'nota', 'comentario'],
    selects: {
        idquadro: { rota: '/api/quadros', valor: 'idquadro', texto: 'titulo', nome: 'quadros' },
        idusuario: { rota: '/api/usuarios', valor: 'idusuario', texto: 'nome', nome: 'usuarios' }
    }
});
