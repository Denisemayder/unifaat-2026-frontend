import { createJob } from '../../utils/job.js'
import MessageModel from '../Models/MessageModel.js'
import redis from '../../database/connections/redis.js'

// Chaves de cache que dependem da tabela messages: quem grava a mensagem é quem sabe que elas ficaram velhas
const STALE_CACHE_KEYS = ['report:chat-recent', 'report:chat-ranking']

/**
 * Fila save-message. Disparado pelo Event chat:message do websocket: o websocket só distribui a mensagem
 * e entrega este job a um worker, que grava no Postgres (ip, name, message, date) fora do túnel.
 */
export default createJob({
    name: 'SaveMessageJob',
    handle: async (payload) => {
        const { ip, name, message, sentAt } = payload

        await MessageModel.create({ ip, name, message, date: new Date(sentAt) })

        // Invalidação: o próximo GET é MISS e já traz a mensagem nova, sem esperar o TTL
        await redis.del(STALE_CACHE_KEYS)

        console.log(`Mensagem de ${name} (${ip}) salva no Postgres; cache invalidado: ${STALE_CACHE_KEYS.join(', ')}`)
    }
})
