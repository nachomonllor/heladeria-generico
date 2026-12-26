import { AyudaTraducida } from '../ayuda';
import { Lengua } from '../lengua';

const PORTUGUES: Lengua = {
  vacias:
    'conte o a os as um uma uns umas de do da dos das no na nos nas em ao aos e ou que qual quais quem como onde quando porque por para pra pro com sem eu me meu minha meus minhas voce seu sua seus suas nosso nossa ele ela isso este esta esse essa isto ser sao era foi ' +
    'tenho tem ter temos quero queria preciso posso pode poder faco fazer faz se so ja muito tambem oi ola bom dia obrigado obrigada favor tudo todo todos toda todas pagina site web app sistema hoje la aqui ai',
  giros: [
    // "¿Quién ganó el partido?" no es una pregunta sobre las ventas.
    [/\bquem ganhou\b/g, ' outracoisa '],
    [/\b(acabou|acabaram|acabei|sem estoque|nao (tem|temos|tenho|ha|sobrou) mais|fiquei sem|ficamos sem|esgotou|esgotad[oa]s?|em falta)\b/g, ' agotado '],
    [/\b(esqueci|nao (me )?lembro|perdi a senha)\b/g, ' olvidada '],
    [/\b(mais (vendid[oa]s?|pedid[oa]s?)|vende(m)? mais|sai mais|que mais (sai|vende))\b/g, ' masvendida '],
    [/\bnao (funciona|abre|carrega|esta funcionando|da para salvar|consigo salvar|me deixa)\b/g, ' nofunciona '],
    [/\b(voltar atras|desfazer|como estava antes)\b/g, ' deshacer '],
    [/\bmeio quilo\b/g, ' tamanho '],
  ],
  comidas:
    'sorvete sorvetes sabor sabores gosto produto produtos sobremesa sobremesas torta tortas bolo bombom bombons picole casquinha casquinhas calda chocolate limao morango baunilha doce leite creme cremes tramontana flocos menta banana abacaxi maracuja ' +
    'mascarpone frutas vermelhas coco pistache amendoa amendoas amargo branco pessego laranja uva cereja nozes framboesa tiramisu item itens manga',
  iguales: {
    imagem: 'foto', imagens: 'foto', fotos: 'foto', fotografia: 'foto',
    custo: 'preco', custa: 'preco', precos: 'preco', valor: 'preco', valores: 'preco', quanto: 'preco',
    excluir: 'apagar', deletar: 'apagar', remover: 'apagar', tirar: 'apagar', apaguei: 'apagar', eliminar: 'apagar', exclui: 'apagar',
    mudar: 'trocar', editar: 'trocar', alterar: 'trocar', atualizar: 'trocar', mudei: 'trocar', troquei: 'trocar', mudanca: 'trocar',
    criar: 'adicionar', novo: 'adicionar', nova: 'adicionar', cadastrar: 'adicionar', colocar: 'adicionar', coloco: 'adicionar', ponho: 'adicionar', por: 'adicionar', enviar: 'adicionar', subir: 'aumentar',
    delivery: 'entrega', entregar: 'entrega', frete: 'entrega', motoboy: 'entrega', entregamos: 'entrega',
    celular: 'telefone', numero: 'telefone', fone: 'telefone', zap: 'whatsapp', wpp: 'whatsapp', zapzap: 'whatsapp',
    cartao: 'pagar', pagamento: 'pagar', pagamentos: 'pagar', cobrar: 'pagar', pix: 'pagar', dinheiro: 'pagar', transferencia: 'pagar', pagam: 'pagar',
    hora: 'horario', horas: 'horario', horarios: 'horario', fechado: 'horario', fechamos: 'horario', feriado: 'horario', abro: 'horario', abrimos: 'horario',
    vendi: 'vender', vendas: 'vender', venda: 'vender', visitantes: 'visitas', gente: 'visitas', pessoas: 'visitas', estatistica: 'estatisticas',
    copia: 'backup', url: 'link',
    pote: 'tamanho', potes: 'tamanho', tamanhos: 'tamanho', quilo: 'tamanho', quilos: 'tamanho', kilo: 'tamanho', peso: 'tamanho', pesos: 'tamanho', gramas: 'tamanho', quarto: 'tamanho', quartos: 'tamanho',
    cores: 'cor', azul: 'cor', vermelho: 'cor', verde: 'cor', preto: 'cor', preta: 'cor',
    letras: 'letra', textos: 'texto', grande: 'maior',
    quebrou: 'nofunciona', erro: 'nofunciona', travou: 'nofunciona', caiu: 'nofunciona', errei: 'deshacer', estraguei: 'deshacer', cancelou: 'cancelar', cancelado: 'cancelar',
    escrever: 'mensagem', responder: 'mensagem', falar: 'mensagem', contatar: 'mensagem', icone: 'favicon', idiomas: 'idioma', lingua: 'idioma', esconder: 'ocultar',
  },
  terminaciones: /(acoes|acao|ando|endo|indo|aram|eram|iram|ados|adas|idos|idas|ado|ada|ido|ida|ar|er|ir)$/,
  finales: /(oes|es|os|as|s|a|o|e)$/,
  comunes: 'trocar corrigir loja cliente clientes velho antigo',
};

export default {
  lengua: PORTUGUES,
  temas: {
    'ver-pedidos': {
      titulo: 'Ver os pedidos',
      pasos: ['Toque em “Pedidos” no menu de cima.', 'Os pedidos ficam um embaixo do outro. Em cada um você vê o que pediram, o total, se é retirada ou entrega, e o telefone.', 'Com os botões de cima (Pendente, Em preparo, Pronto…) você vê só os que estão assim.'],
      nota: 'O pedido fica salvo aqui mesmo que o cliente não envie a mensagem do WhatsApp.',
      frases: ['onde vejo os pedidos', 'o que me pediram', 'como sei se chegou um pedido', 'lista de pedidos novos', 'pedidos de hoje', 'nao chegou o whatsapp do pedido', 'endereco do cliente', 'chegou um pedido'],
    },
    'estado-pedido': {
      titulo: 'Marcar um pedido como pronto ou entregue',
      pasos: ['Toque em “Pedidos”.', 'Procure o pedido e toque na lista que diz “Pendente”.', 'Escolha “Em preparo”, “Pronto”, “Entregue” ou “Cancelado”. Salva sozinho.'],
      frases: ['mudar o status do pedido', 'marcar entregue', 'marcar que esta pronto', 'ja entreguei o pedido', 'cancelar um pedido', 'o cliente cancelou', 'pedido pendente para pronto'],
    },
    'contestar-cliente': {
      titulo: 'Escrever para o cliente que fez um pedido',
      pasos: ['Toque em “Pedidos”.', 'No pedido, toque no botão verde “WhatsApp”. Abre a conversa com esse cliente.'],
      frases: ['responder ao cliente', 'falar com o cliente', 'mandar mensagem ao cliente', 'responder um pedido', 'confirmar o pedido ao cliente'],
    },
    'borrar-pedido': {
      titulo: 'Apagar um pedido, ou recuperar um apagado',
      pasos: ['Toque em “Pedidos”.', 'No pedido, toque em “Apagar”. Ele vai para a lixeira, não se perde.', 'Para recuperar, toque em “Lixeira” em cima (deslize os botões com o dedo) e depois em “Restaurar”.'],
      frases: ['apagar um pedido', 'excluir pedido de teste', 'apaguei um pedido sem querer', 'recuperar um pedido', 'sumiu um pedido', 'tirar pedidos antigos'],
    },
    agotado: {
      titulo: 'Avisar que acabou um sabor, ou que resta pouco',
      pasos: ['Toque em “Sabores”.', 'Procure o sabor e toque em “Acabou”. Na hora ele deixa de poder ser pedido.', 'Se resta pouco, toque até que tamanho dá: “Até ½ kg”, por exemplo. Nos potes maiores não vai dar para escolher.', 'Quando tiver de novo, toque em “Tem”.'],
      nota: 'A página não desconta sozinha o que você vende no balcão: quem avisa é você, com um toque.',
      frases: ['acabou o chocolate', 'nao tem mais limao', 'fiquei sem', 'sem estoque', 'resta pouco de um sabor', 'nao da para um quilo', 'so tem meio balde', 'que nao possam pedir', 'voltou a ter', 'tem de novo', 'quanto resta de cada sabor', 'pouco estoque'],
    },
    agregar: {
      titulo: 'Adicionar um sabor novo ou uma sobremesa',
      pasos: ['Para um sabor, toque em “Sabores” e depois em “+ Adicionar sabor”. Para uma sobremesa ou torta, “Outros produtos”.', 'Escreva o nome. Em “Categoria” diga onde vai: Cremes, Chocolates, Frutas à base de água.', 'Se for sobremesa, coloque também o preço. Os sabores não têm: o preço é do tamanho.', 'Se tiver uma foto, toque em “Escolher foto”.', 'Toque em “Salvar”.'],
      frases: ['adicionar sabor', 'novo sabor', 'cadastrar um sabor', 'comecar a vender outra coisa', 'adicionar um produto', 'adicionar uma sobremesa', 'criar sabor', 'colocar uma torta', 'fazer uma promocao', 'falta um sabor'],
    },
    foto: {
      titulo: 'Colocar ou trocar a foto de um sorvete',
      pasos: ['Toque em “Sabores”, “Tamanhos” ou “Outros produtos”.', 'Procure e toque em “Adicionar foto” (nos sabores, primeiro em “Mais opções”). Se já tiver uma, o botão diz “Trocar foto”.', 'Escolha a foto do seu celular. Salva sozinha e já aparece na sua página.'],
      nota: 'As fotos ficam melhores com luz do dia e o sorvete bem de perto.',
      frases: ['enviar foto', 'trocar foto do sabor', 'colocar imagem', 'adicionar imagem', 'carregar fotos', 'tirar a foto', 'a foto ficou ruim', 'foto do pote'],
    },
    borrar: {
      titulo: 'Apagar um sabor, ou recuperar um apagado',
      pasos: ['Toque em “Sabores”. Para um tamanho ou uma sobremesa, a seção dela.', 'Procure, toque em “Mais opções” e depois em “Apagar”. Vai para a lixeira, não se perde.', 'Para recuperar, toque em “Lixeira” em cima e depois em “Restaurar”.'],
      nota: 'Se acabou só por hoje, é melhor “Acabou”. Se você não faz mais por enquanto, “Ocultar”.',
      frases: ['apagar um sabor', 'excluir produto', 'tirar um sabor da lista', 'apaguei algo sem querer', 'recuperar um sabor apagado', 'lixeira', 'sumiu um sabor', 'ocultar um sabor', 'nao fazemos mais', 'para sempre'],
    },
    editar: {
      titulo: 'Corrigir o nome ou a descrição de um sabor',
      pasos: ['Toque em “Sabores”. Para uma sobremesa, “Outros produtos”.', 'Procure, toque em “Mais opções” e depois em “Editar”.', 'Corrija o nome, a descrição ou a categoria.', 'Toque em “Salvar”.'],
      frases: ['mudar o nome de um sabor', 'mudar os ingredientes', 'adicionar um ingrediente', 'corrigir a descricao', 'esta escrito errado', 'editar um sabor', 'mudar de categoria'],
    },
    orden: {
      titulo: 'Escolher o que aparece primeiro',
      pasos: ['Toque em “Sabores”, “Tamanhos” ou “Outros produtos”.', 'Com as setas ▲ e ▼ você sobe ou desce cada um na lista.', 'Em tamanhos e outros produtos, “Destacar” mostra na página inicial. Cabem até seis.'],
      frases: ['mudar a ordem', 'ordenar os sabores', 'colocar primeiro', 'destacar uma sobremesa', 'que apareca no inicio', 'mover para cima', 'destaques'],
    },
    precio: {
      titulo: 'Mudar um preço',
      pasos: ['Para o quarto, o meio ou o quilo, toque em “Tamanhos”. Para uma sobremesa, “Outros produtos”.', 'Procure e toque em “Editar”.', 'Escreva o preço novo, só o número: 16000.', 'Toque em “Salvar”. A mudança já aparece na sua página.'],
      nota: 'O preço é do tamanho, não do sabor: você muda uma vez e vale para todos.',
      frases: ['mudar preco', 'aumentar os precos', 'subir o preco do quilo', 'atualizar precos', 'baixar o preco', 'quanto custa', 'onde coloco o preco', 'o preco esta errado', 'preco novo', 'reajustar'],
    },
    tamanos: {
      titulo: 'Mudar os tamanhos e quantos sabores cabem',
      pasos: ['Toque em “Tamanhos”.', 'Toque em “Editar” no que quiser mudar, ou em “+ Adicionar tamanho” para um novo.', 'Coloque o peso em gramas (meio quilo é 500) e quantos sabores cabem.', 'Toque em “Salvar”. Vale para todos os sabores.'],
      frases: ['adicionar um tamanho', 'vender tres quartos', 'quantos sabores cabem', 'quantidade de sabores por pote', 'mudar o peso', 'maximo de sabores', 'adicionar pote de dois quilos', 'que caibam mais sabores', 'novo tamanho'],
    },
    horarios: {
      titulo: 'Mudar os horários',
      pasos: ['Toque em “Meu negócio” e desça até “Horários”.', 'Corrija os dias e as horas. Com “+ Adicionar horário” você soma outra linha.', 'Toque em “Salvar mudanças”.'],
      nota: 'Os horários são informativos: a página recebe pedidos mesmo com a loja fechada.',
      frases: ['mudar horario', 'a que horas abro', 'fechamos na segunda', 'feriado fechado', 'estou de ferias', 'dias que abrimos', 'fecho mais cedo'],
    },
    whatsapp: {
      titulo: 'Mudar o WhatsApp que recebe os pedidos',
      pasos: ['Toque em “Meu negócio”.', 'Em “WhatsApp que recebe os pedidos” escreva o número tudo junto: 54 9, código de área e número. Por exemplo: 5491122334455.', 'Toque em “Salvar mudanças”.', 'Faça um pedido de teste para ver se chega.'],
      frases: ['mudar whatsapp', 'tenho outro whatsapp', 'mudei o numero do celular', 'os pedidos vao para o celular velho', 'numero novo', 'os pedidos chegam em outro telefone'],
    },
    datos: {
      titulo: 'Mudar o nome, o endereço ou as redes',
      pasos: ['Toque em “Meu negócio”.', 'Em “Dados e contato” corrija o nome, o endereço, a cidade, o Instagram ou o Facebook.', 'Toque em “Salvar mudanças”.'],
      frases: ['mudar o endereco', 'mudamos de local', 'colocar instagram', 'adicionar facebook', 'mudar o nome da loja', 'o mapa esta errado', 'google maps', 'redes sociais', 'onde estamos'],
    },
    portada: {
      titulo: 'Trocar a foto grande do início',
      pasos: ['Toque em “Meu negócio” e desça até “Foto grande do início”.', 'Toque em “Adicionar foto” ou “Trocar foto” e escolha uma.', 'Toque em “Salvar mudanças”.'],
      frases: ['foto grande do inicio', 'foto da loja', 'foto de capa', 'imagem principal', 'foto da fachada', 'foto da pagina inicial'],
    },
    logo: {
      titulo: 'Colocar seu logo e o ícone da aba',
      pasos: ['Toque em “Meu negócio” e desça até “Logo”.', 'Toque em “Enviar uma imagem” e escolha seu logo.', 'Mais abaixo, em “Ícone da aba”, você pode escolher outro desenhinho para o navegador.', 'Toque em “Salvar mudanças”.'],
      frases: ['mudar logo', 'colocar meu logo', 'favicon', 'icone da aba', 'icone do navegador', 'minha marca'],
    },
    textos: {
      titulo: 'Mudar os textos da página',
      pasos: ['Toque em “Meu negócio” e desça até “Textos da minha página”.', 'Escreva a frase principal, a apresentação ou o texto que quiser mudar.', 'Toque em “Salvar mudanças”.'],
      nota: 'Se deixar um texto vazio, é usado o sugerido que aparece em cinza.',
      frases: ['mudar os textos', 'mudar a frase principal', 'slogan', 'apresentacao do negocio', 'titulo da pagina', 'escrever quem somos', 'texto de boas vindas', 'perguntas frequentes'],
    },
    'mostrar-precios': {
      titulo: 'Mostrar ou ocultar todos os preços',
      pasos: ['Toque em “Meu negócio” e desça até “Preços”.', 'Ligue ou desligue “Mostrar os preços na minha página”. Ali também se escolhe a moeda.', 'Toque em “Salvar mudanças”.'],
      frases: ['ocultar os precos', 'nao mostrar precos', 'esconder os precos', 'mudar a moeda', 'precos em dolares'],
    },
    idioma: {
      titulo: 'Mudar o idioma da sua página',
      pasos: ['Toque em “Idioma”.', 'Toque no que quiser. Muda na hora, no seu painel e na página que seus clientes veem.', 'Embaixo aparece o que ficou como você escreveu, caso queira mudar.'],
      frases: ['mudar o idioma', 'colocar a pagina em espanhol', 'ingles', 'frances', 'portugues', 'traduzir a pagina', 'clientes estrangeiros', 'turistas'],
    },
    colores: {
      titulo: 'Mudar as cores ou o fundo',
      pasos: ['Toque em “Aparência”.', 'Escolha uma cor de fundo, ou uma imagem. Mais abaixo está a cor dos botões.', 'Veja como fica na prévia.', 'Toque em “Salvar aparência”.'],
      frases: ['mudar cor', 'cor de fundo', 'mudar o fundo', 'imagem de fundo', 'cor dos botoes', 'deixar a pagina preta', 'nao gosto das cores', 'mudar o visual'],
    },
    resumen: {
      titulo: 'Ver quanto se vende e quanta gente entra',
      pasos: ['Toque em “Resumo”.', 'Em cima, escolha 7, 15 ou 30 dias.', 'Você vê as visitas, os pedidos e o que mais pedem.', 'Com “Copiar resumo” você pode colar em um WhatsApp.'],
      nota: 'Conta os pedidos feitos pela página, não os que chegam por telefone ou na loja.',
      frases: ['estatisticas', 'quanto vendi', 'quantas visitas tenho', 'sabor mais vendido', 'o que mais pedem', 'quanta gente entra na pagina', 'vendas do mes', 'quantos pedidos tive', 'ganhos', 'quanto ganhei'],
    },
    respaldo: {
      titulo: 'Guardar uma cópia de tudo',
      pasos: ['Toque em “Configurações” e desça até “Backup”.', 'Toque em “Baixar um backup”. É baixado um arquivo com os dados, o cardápio e os pedidos.', 'Guarde, ou mande para o seu e-mail. Uma vez por semana está bom.'],
      nota: 'Esse arquivo tem nomes e telefones dos seus clientes: não compartilhe.',
      frases: ['fazer um backup', 'copia de seguranca', 'baixar os dados', 'guardar uma copia', 'nao perder os dados', 'baixar tudo', 'restaurar uma copia'],
    },
    clave: {
      titulo: 'Mudar a senha',
      pasos: ['Toque em “Configurações”.', 'Em “Mudar a senha” digite a nova duas vezes.', 'Toque em “Mudar senha”.'],
      frases: ['mudar senha', 'nova senha', 'viram minha senha', 'seguranca da conta', 'saiu um funcionario que sabia a senha'],
    },
    entrar: {
      titulo: 'Entrar no painel',
      pasos: ['Entre no endereço da sua página e acrescente /admin no final. Também pode tocar em “Entrada do dono”, bem no fim da sua página.', 'Digite seu e-mail e sua senha.', 'Toque em “Entrar”.'],
      nota: 'Se esqueceu a senha, escreva para quem fez sua página: vão ajudar a colocar uma nova.',
      frases: ['como entro no painel', 'fazer login', 'esqueci a senha', 'nao consigo entrar', 'entrar de outro celular', 'entrar pelo computador'],
    },
    'volver-atras': {
      titulo: 'Desfazer uma mudança',
      pasos: ['Se mudou um sabor, um tamanho ou uma sobremesa: toque em “Editar” ali mesmo e desça até “Versões anteriores”.', 'Se mudou dados, textos ou cores: “Meu negócio”, e desça até “Versões anteriores”.', 'Procure como estava antes e toque em “Usar esta versão”.'],
      frases: ['desfazer uma mudanca', 'voltar atras', 'errei', 'como estava antes', 'versao anterior', 'estraguei algo', 'mudei algo sem querer', 'recuperar o preco anterior'],
    },
    compartir: {
      titulo: 'Ver e compartilhar sua página',
      pasos: ['Toque em “Ver minha página”, em cima à direita.', 'Copie o endereço que aparece no topo do navegador.', 'Cole no seu Instagram, no status do WhatsApp ou na ficha do Google.'],
      frases: ['ver minha pagina', 'como fica minha pagina', 'compartilhar o link', 'qual e o endereco da minha pagina', 'colocar o link no instagram', 'mandar a pagina para os clientes', 'como os clientes veem'],
    },
    lectura: {
      titulo: 'Aumentar a letra da sua página: o botão “Aa”',
      pasos: ['Fica em cima à direita da sua página, e cada cliente usa se quiser.', '“Letra maior” aumenta os textos. “Mais contraste” deixa mais marcados e tira a foto de fundo.', 'Cada um muda só no seu telefone ou computador: os outros continuam vendo a página como você montou.'],
      frases: ['o que e o botao aa', 'letra maior', 'aumentar a letra', 'letra muito pequena', 'nao da para ler', 'os clientes nao conseguem ler', 'mais contraste', 'acessibilidade'],
    },
    cobrar: {
      titulo: 'Cobrar com cartão, transferência ou Mercado Pago',
      pasos: ['A página não cobra: só recebe o pedido.', 'Combine o pagamento com o cliente pelo WhatsApp ou na entrega.', 'Se aceita transferência, pode avisar em “Meu negócio”, em “Textos da minha página” ou em “Perguntas frequentes”.'],
      frases: ['cobrar com mercado pago', 'pagar com cartao', 'transferencia', 'como me pagam', 'cobrar online', 'dinheiro', 'pix', 'formas de pagamento', 'fazer nota fiscal'],
    },
    envio: {
      titulo: 'Custo e região de entrega',
      pasos: ['A página não calcula a entrega: o total é só do sorvete.', 'Avise o custo ao cliente pelo WhatsApp quando confirmar o pedido.', 'Também pode deixar escrito em “Meu negócio”, em “Perguntas frequentes”: por exemplo, até onde você vai e quanto custa.'],
      frases: ['cobrar a entrega', 'custo do delivery', 'regiao de entrega', 'quanto custa a entrega', 'ate onde entregamos', 'preco do frete', 'motoboy'],
    },
    problema: {
      titulo: 'Algo não funciona',
      pasos: ['Veja se tem internet: tente abrir outra página.', 'Feche a página e abra de novo.', 'Se continuar igual, faça uma captura de tela e mande para quem fez sua página, contando o que estava fazendo.'],
      frases: ['nao funciona', 'a pagina quebrou', 'da erro', 'nao carrega', 'caiu', 'nao me deixa salvar', 'travou', 'falar com alguem', 'preciso de ajuda', 'suporte tecnico'],
    },
  },
} satisfies AyudaTraducida;
