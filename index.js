const express = require('express');
const path = require('path');
const app = express();
// ! novo, mysql2
const mysql = require('mysql2');

// serve a pasta site (os html, css e js do site ficam lá dentro)
app.use(express.static(path.join(__dirname, 'site')));

// lê o corpo json das requisições post e put
app.use(express.json());

// conexão com o banco
const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '1911',
    database: 'bdquadros',
    dateStrings: true
});

// tenta conectar e avisa no terminal se deu certo
db.connect((erro) => {
    if (erro) {
        console.error(':(', erro);
    }
    else {
        console.log('conectado ao banco!');
    }
});

// o banco.query é o que usamos pra mandar comandos sql (com await)
const banco = db.promise();

// cada item daqui é uma rota do site ligada a uma tabela do banco
// tabela: nome da tabela no mysql
// chave: nome do id da tabela
// campos: o que o formulário manda (tem que ser igual aos ids dos inputs do html e às colunas da tabela)
const tabelas = {
    quadros: {
        tabela: 'quadro',
        chave: 'idquadro',
        campos: ['titulo', 'descricao', 'imagem', 'descImagem', 'idartista', 'idcategoria']
    },
    usuarios: {
        tabela: 'usuario',
        chave: 'idusuario',
        campos: ['nome', 'email']
    },
    artistas: {
        tabela: 'artista',
        chave: 'idartista',
        campos: ['nome', 'historia']
    },
    categorias: {
        tabela: 'categoria',
        chave: 'idcategoria',
        campos: ['nome', 'descricao']
    },
    avaliacoes: {
        tabela: 'avaliacao',
        chave: 'idavaliacao',
        campos: ['nota', 'comentario', 'idusuario', 'idquadro']
    }
};

// descobre qual tabela foi pedida na url (ex. /api/quadros -> tabelas.quadros)
function acharTabela(req, res) {
    const tabela = tabelas[req.params.tabela];
    if (!tabela) {
        res.status(404).json({ erro: 'tabela não existe' });
    }
    return tabela;
}

// confere se todos os campos vieram preenchidos e copia eles pra "destino"
// devolve o texto do erro se faltar algum, ou null se estiver tudo certo
function copiarCampos(tabela, corpo, destino) {
    for (const campo of tabela.campos) {
        const valor = corpo[campo];
        if (valor === undefined || valor === null || String(valor).trim() === '') {
            return campo + ' é obrigatório';
        }
        destino[campo] = String(valor).trim();
    }
    return null;
}

// quando o mysql recusa alguma coisa, traduz o erro dele pra uma mensagem que aparece no formulário
// o errno é o número do erro do mysql
function erroDoBanco(res, erro) {
    if (erro.errno === 1452) {
        // chave estrangeira que não existe (ex. quadro com artista que não existe)
        return res.status(400).json({ erro: 'registro relacionado não existe' });
    }
    if (erro.errno === 1451) {
        // tentou excluir algo que outra tabela usa (ex. artista que já tem quadro)
        // o nome da outra tabela vem escondido dentro da mensagem do mysql
        const outra = /\(`[^`]+`\.`([^`]+)`/.exec(erro.sqlMessage || '');
        return res.status(409).json({ erro: 'registro em uso' + (outra ? ' em ' + outra[1] : '') });
    }
    if (erro.errno === 1062) {
        // valor repetido em campo unique (o email do usuario)
        return res.status(409).json({ erro: 'registro já existe' });
    }
    if (erro.errno === 3819) {
        // quebrou o check da tabela (a nota só pode ir de 0 a 10)
        return res.status(400).json({ erro: 'nota deve ser de 0 a 10' });
    }
    console.error('erro no banco :(', erro);
    res.status(500).json({ erro: 'erro no banco' });
}

// ! novo, join
// as 3 rotas abaixo usam select com join (junta mais de uma tabela)
// elas ficam ANTES da rota get de baixo, por isso são elas que respondem quando a url é igual!

// quadros com o nome do artista e o nome da categoria (tela de quadros)
app.get('/api/quadros', async (req, res) => {
    try {
        const [registros] = await banco.query(
            `SELECT quadro.*, artista.nome AS nomeArtista, categoria.nome AS nomeCategoria
             FROM quadro
             INNER JOIN artista ON quadro.idartista = artista.idartista
             INNER JOIN categoria ON quadro.idcategoria = categoria.idcategoria
             ORDER BY quadro.idquadro`);
        res.json(registros);
    } catch (erro) {
        erroDoBanco(res, erro);
    }
});

// avaliacoes com o titulo do quadro e o nome do usuario (tela de avaliações)
app.get('/api/avaliacoes', async (req, res) => {
    try {
        const [registros] = await banco.query(
            `SELECT avaliacao.*, quadro.titulo AS tituloQuadro, usuario.nome AS nomeUsuario
             FROM avaliacao
             INNER JOIN quadro ON avaliacao.idquadro = quadro.idquadro
             INNER JOIN usuario ON avaliacao.idusuario = usuario.idusuario
             ORDER BY avaliacao.idavaliacao`);
        res.json(registros);
    } catch (erro) {
        erroDoBanco(res, erro);
    }
});

// quadros com o nome do artista, só o que os cards da home precisam (tela home)
app.get('/api/galeria', async (req, res) => {
    try {
        const [registros] = await banco.query(
            `SELECT quadro.titulo, quadro.descricao, quadro.imagem, quadro.descImagem, artista.nome AS nomeArtista
             FROM quadro
             INNER JOIN artista ON quadro.idartista = artista.idartista
             ORDER BY quadro.idquadro`);
        res.json(registros);
    } catch (erro) {
        erroDoBanco(res, erro);
    }
});

// get: devolve a tabela inteira (a home e as tabelas dos formulários usam isso)
app.get('/api/:tabela', async (req, res) => {
    const tabela = acharTabela(req, res);
    if (!tabela) return;

    try {
        // os ?? viram nomes (tabela e coluna) e os ? viram valores, assim ninguém consegue bagunçar o sql
        const [registros] = await banco.query('SELECT * FROM ?? ORDER BY ??', [tabela.tabela, tabela.chave]);
        res.json(registros);
    } catch (erro) {
        erroDoBanco(res, erro);
    }
});

// post: cria um registro novo
app.post('/api/:tabela', async (req, res) => {
    const tabela = acharTabela(req, res);
    if (!tabela) return;

    const valores = {};
    const erro = copiarCampos(tabela, req.body || {}, valores);
    if (erro) return res.status(400).json({ erro: erro });

    try {
        // INSERT ... SET ? coloca todos os campos de uma vez
        const [info] = await banco.query('INSERT INTO ?? SET ?', [tabela.tabela, valores]);
        // o insertId é o id que o mysql criou sozinho (auto_increment)
        valores[tabela.chave] = info.insertId;
        res.status(201).json(valores);
    } catch (erro) {
        erroDoBanco(res, erro);
    }
});

// put: edita um registro que já existe (o id vem na url, ex. /api/quadros/2)
app.put('/api/:tabela/:id', async (req, res) => {
    const tabela = acharTabela(req, res);
    if (!tabela) return;

    const valores = {};
    const erro = copiarCampos(tabela, req.body || {}, valores);
    if (erro) return res.status(400).json({ erro: erro });

    try {
        const [info] = await banco.query('UPDATE ?? SET ? WHERE ?? = ?', [tabela.tabela, valores, tabela.chave, req.params.id]);
        if (info.affectedRows === 0) return res.status(404).json({ erro: 'não encontrado' });
        valores[tabela.chave] = req.params.id;
        res.json(valores);
    } catch (erro) {
        erroDoBanco(res, erro);
    }
});

// delete: exclui um registro
app.delete('/api/:tabela/:id', async (req, res) => {
    const tabela = acharTabela(req, res);
    if (!tabela) return;

    try {
        const [info] = await banco.query('DELETE FROM ?? WHERE ?? = ?', [tabela.tabela, tabela.chave, req.params.id]);
        if (info.affectedRows === 0) return res.status(404).json({ erro: 'não encontrado' });
        res.json({ status: 'sucesso' });
    } catch (erro) {
        erroDoBanco(res, erro);
    }
});

app.listen(3000, () => console.log('escutando'));
