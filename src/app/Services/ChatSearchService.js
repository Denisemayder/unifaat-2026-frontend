import { Op } from 'sequelize'
import MessageModel from '../Models/MessageModel.js'

/**
 * Busca mensagens do chat por palavra ou trecho, ignorando maiúsculas e minúsculas (ILIKE do Postgres).
 * O termo vai como parâmetro do Sequelize (nunca concatenado no SQL). Só leitura.
 * Fica no Service para ser reaproveitado por qualquer porta de entrada: Tool MCP, Controller HTTP, Command...
 */
export default {
    async search(termo, limite = 10) {
        // % e _ são curingas do LIKE: escapados, o texto digitado é procurado literalmente
        const literal = termo.replace(/[\\%_]/g, (char) => `\\${char}`)

        const messages = await MessageModel.findAll({
            where: { message: { [Op.iLike]: `%${literal}%` } },
            order: [['date', 'DESC'], ['id', 'DESC']],
            limit: limite,
            attributes: ['name', 'message', 'date'],
            raw: true
        })

        return messages.map((message) => ({
            autor: message.name,
            mensagem: message.message,
            horario: message.date
        }))
    }
}
