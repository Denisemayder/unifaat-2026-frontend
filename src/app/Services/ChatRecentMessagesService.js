import MessageModel from '../Models/MessageModel.js'

const RECENT_LIMIT = 10

/**
 * As 10 últimas mensagens do chat (tabela messages), da mais nova para a mais antiga.
 * Só consulta o banco: quem decide usar o cache é o Controller (igual ao ReportController).
 */
export default {
    async recent() {
        return MessageModel.findAll({
            attributes: ['id', 'name', 'message', 'date'],
            order: [['date', 'DESC'], ['id', 'DESC']],
            limit: RECENT_LIMIT,
            raw: true
        })
    }
}
