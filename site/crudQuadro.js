// o que o formulário de quadros precisa dizer pro crud.js
iniciarCrud({
    rota: '/api/quadros', // endereço no servidor (está no index.js)
    chave: 'idquadro', // nome do id desse registro
    campos: ['titulo', 'descricao', 'imagem', 'descImagem', 'idartista', 'idcategoria'], // ids dos inputs do html
    // nomeArtista e nomeCategoria vêm do join que está no index.js
    colunas: ['titulo', 'nomeArtista', 'nomeCategoria', 'descricao'], // o que aparece na tabela (na mesma ordem dos th do html)
    // selects: o campo guarda o id, mas o usuário escolhe pelo nome
    // rota: de onde vêm as opções / valor: o campo do id / texto: o campo que aparece / nome: só pro aviso
    selects: {
        idartista: { rota: '/api/artistas', valor: 'idartista', texto: 'nome', nome: 'artistas' },
        idcategoria: { rota: '/api/categorias', valor: 'idcategoria', texto: 'nome', nome: 'categorias' }
    }
});
