import { z } from 'zod'
import { createTool } from '../../utils/tool.js'
import ChatSearchService from '../Services/ChatSearchService.js'

/**
 * Procura mensagens do chat por palavra. A Tool só valida a entrada (zod) e delega ao Service.
 * A description é o "prompt" da Tool: é só ela (com o nome e o schema) que a IA lê para decidir chamá-la.
 */
export default createTool({
    name: 'buscar_mensagens',
    description:
        // 1. o que faz
        'Procura no histórico do chat da turma as mensagens que contêm uma palavra ou trecho de texto, ' +
        'ignorando maiúsculas e minúsculas. ' +
        // 2. quando usar (palavras-chave)
        'Use quando perguntarem se alguém falou, comentou, citou, mencionou ou perguntou sobre um assunto ' +
        '(ex.: "alguém falou de docker?", "procura o que disseram sobre prova", "tem mensagem com a palavra redis?"). ' +
        // 3. o que retorna
        'Devolve uma lista com autor, mensagem e horário, da mais nova para a mais antiga; ' +
        'se nada for encontrado, devolve uma lista vazia. ' +
        // 4. o que não faz
        'Não serve para ver as últimas mensagens sem um assunto (para isso use ultimas_mensagens), ' +
        'não conta quem mais fala (ranking_do_chat) e é só leitura: não envia, altera nem apaga mensagens. ' +
        // 5. os argumentos
        'Argumentos: termo (obrigatório, a palavra ou trecho procurado) e limite (opcional, de 1 a 50, padrão 10).',
    input: {
        termo: z.string().trim().min(1).max(100)
            .describe('Palavra ou trecho procurado dentro do texto das mensagens, sem aspas. Ex.: "docker", "prova de sexta".'),
        limite: z.number().int().min(1).max(50).default(10)
            .describe('Quantas mensagens devolver no máximo (inteiro de 1 a 50). Padrão: 10.')
    },
    handle: async ({ termo, limite }) => ChatSearchService.search(termo, limite)
})
