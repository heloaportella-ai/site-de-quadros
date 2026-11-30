// modelo de um quadro (ainda não é usado em nenhum lugar!)
class Quadro {
    constructor(titulo, descricao, imagem, descImagem) {
        this.titulo = titulo;
        this.descricao = descricao;
        this.imagem = imagem;
        this.descImagem = descImagem;
    }
}

// pega a div que guarda todos os cards (esse script fica no fim do body, senão ela ainda não existe!)
const container = document.querySelector('.todosCards');

// busca os quadros cadastrados no formulário e coloca na tela, depois dos que já estão no html
fetch('/api/galeria')
    .then((data) => data.json())
    .then((json) => {
        // cuidado com maiúscula e minúscula: o nome do parâmetro tem que ser igual ao usado lá dentro
        json.forEach((quadro) => {
            container.innerHTML += `
            <div class = "card">
                <div class = "texto">
                    <h3>${quadro.titulo}</h3>
                    <p>${quadro.descricao}</p>
                    <p>por ${quadro.nomeArtista}</p>
                </div>
                <div class = "img">
                    <img src="${quadro.imagem}" alt="${quadro.descImagem}">
                </div>
            </div>
            `;
        });
    })
    .catch((err) => console.log(err));
