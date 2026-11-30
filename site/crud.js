// esse arquivo é o "motor" dos formulários!
// ele faz o crud (criar, ler, editar e excluir) de qualquer tabela
// cada formulário só chama iniciarCrud() passando as informações dele (veja o crudQuadro.js, por exemplo)
// isso facilita muito, e é por isso que todos os arquvios de crud se parecem tanto

// aqui a gente vai ter a criação de muitas funções: lembra da aula do Pramps?
// é algo que a gente cria pra usar depois de uma forma bem mais fácil, então não se assusta, linda

function iniciarCrud(config) {
    // pega os elementos da página (todos os formulários usam esses mesmos ids)
    const formulario = document.getElementById('formCrud');
    const corpoTabela = document.getElementById('corpoTabela');
    const botaoSalvar = document.getElementById('btSalvar');
    const botaoCancelar = document.getElementById('btCancelar');
    const aviso = document.getElementById('aviso');

    // os selects são as caixinhas de escolher (ex. escolher o artista do quadro)
    // se o formulário não tiver nenhum, fica vazio
    const selects = config.selects || {};

    // guarda os nomes que aparecem nos selects, ex. opcoes.idartista[1] = 'van gogh'
    // serve pra mostrar o nome na tabela em vez do número do id
    const opcoes = {};

    // guarda os registros que vieram do servidor
    let registros = [];

    // guarda o id de quem está sendo editado (null quer dizer que está criando um novo)
    let idEditando = null;

    // busca no servidor os itens de cada select e coloca eles como opção
    function carregarOpcoes() {
        const promessas = [];

        Object.keys(selects).forEach((campo) => {
            const info = selects[campo];

            const promessa = fetch(info.rota)
                .then((resposta) => resposta.json())
                .then((itens) => {
                    const select = document.getElementById(campo);
                    select.innerHTML = '<option value="">selecione</option>';
                    opcoes[campo] = {};

                    itens.forEach((item) => {
                        const opcao = document.createElement('option');
                        opcao.value = item[info.valor];
                        opcao.textContent = item[info.texto];
                        select.appendChild(opcao);
                        opcoes[campo][item[info.valor]] = item[info.texto];
                    });

                    // se não tem nada pra escolher, avisa onde cadastrar antes
                    if (itens.length === 0) {
                        aviso.textContent = 'cadastre antes em: ' + info.nome;
                    }
                });

            promessas.push(promessa);
        });

        // espera todos os selects terminarem de carregar
        return Promise.all(promessas);
    }

    // cria um botão pequeno (usado no editar e no excluir)
    function criarBotao(texto, acao) {
        const botao = document.createElement('button');
        botao.type = 'button';
        botao.className = 'btAcao';
        botao.textContent = texto;
        botao.addEventListener('click', acao);
        return botao;
    }

    // desenha a tabela com os registros
    function mostrarTabela() {
        corpoTabela.innerHTML = '';

        registros.forEach((registro) => {
            const linha = document.createElement('tr');

            // uma célula pra cada coluna
            config.colunas.forEach((campo) => {
                const celula = document.createElement('td');
                if (opcoes[campo]) {
                    // é um select: mostra o nome (ex. o nome do artista) e não o id
                    celula.textContent = opcoes[campo][registro[campo]];
                } else {
                    celula.textContent = registro[campo];
                }
                linha.appendChild(celula);
            });

            // última célula: botões de editar e excluir
            const acoes = document.createElement('td');
            acoes.appendChild(criarBotao('editar', () => editar(registro)));
            acoes.appendChild(criarBotao('excluir', () => excluir(registro)));
            linha.appendChild(acoes);

            corpoTabela.appendChild(linha);
        });
    }

    // busca os registros no servidor e atualiza a tabela
    function carregar() {
        return fetch(config.rota)
            .then((resposta) => resposta.json())
            .then((dados) => {
                registros = dados;
                mostrarTabela();
            });
    }

    // limpa o formulário e volta pro modo "criar"
    function cancelar() {
        formulario.reset();
        idEditando = null;
        botaoSalvar.value = 'criar';
        botaoCancelar.hidden = true;
        aviso.textContent = '';
    }

    // joga os dados do registro no formulário pra poder editar
    function editar(registro) {
        config.campos.forEach((campo) => {
            document.getElementById(campo).value = registro[campo];
        });
        idEditando = registro[config.chave];
        botaoSalvar.value = 'salvar';
        botaoCancelar.hidden = false;
        aviso.textContent = '';
        formulario.scrollIntoView();
    }

    // exclui um registro (pergunta antes!)
    function excluir(registro) {
        if (!confirm('excluir este registro?')) return;

        fetch(config.rota + '/' + registro[config.chave], { method: 'DELETE' })
            .then((resposta) => resposta.json().then((dados) => ({ ok: resposta.ok, dados: dados })))
            .then((resultado) => {
                if (!resultado.ok) {
                    // o servidor recusou (ex. artista que ainda tem quadro)
                    aviso.textContent = resultado.dados.erro;
                    return;
                }
                if (idEditando === registro[config.chave]) cancelar();
                aviso.textContent = '';
                carregar();
            })
            .catch(() => {
                aviso.textContent = 'erro de conexão';
            });
    }

    // quando clica em criar/salvar
    formulario.addEventListener('submit', (evento) => {
        // não deixa a página recarregar
        evento.preventDefault();
        aviso.textContent = '';

        // monta o que vai ser enviado: { titulo: '...', descricao: '...' }
        const corpo = {};
        config.campos.forEach((campo) => {
            corpo[campo] = document.getElementById(campo).value;
        });

        // se está editando usa put (com o id na url), se não usa post
        let url = config.rota;
        let metodo = 'POST';
        if (idEditando !== null) {
            url = config.rota + '/' + idEditando;
            metodo = 'PUT';
        }

        fetch(url, {
            method: metodo,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(corpo)
        })
            .then((resposta) => resposta.json().then((dados) => ({ ok: resposta.ok, dados: dados })))
            .then((resultado) => {
                if (!resultado.ok) {
                    aviso.textContent = resultado.dados.erro;
                    return;
                }
                cancelar();
                carregar();
            })
            .catch(() => {
                aviso.textContent = 'erro de conexão';
            });
    });

    botaoCancelar.addEventListener('click', cancelar);

    // quando a página abre: carrega os selects primeiro e depois a tabela
    carregarOpcoes().then(carregar);
}
