import { createJob } from '../../utils/job.js'
import rabbit from '../../database/connections/rabbit.js'

/**
 * Processa áudio do chat recebido via fila "audios".
 * Simula o processamento (3 s) e publica o resultado no exchange "results".
 * O websocket assina o "results" e entrega chat:audio à sala.
 */
export default createJob({
    name: 'ProcessChatAudioJob',

    handle: async (payload) => {
        const { senderId, name, room, filename, data } = payload

        // Processamento simulado (transcoding, validação de duração, etc.)
        await new Promise(resolve => setTimeout(resolve, 1000))

        await rabbit.notify('results', 'chat:audio', {
            senderId,
            name,
            room,
            filename,
            data,
            sentAt: Date.now()
        })

        console.log(`Áudio ${filename} processado para a sala ${room}`)
    }
})
