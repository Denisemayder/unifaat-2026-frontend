import { createJob } from '../../utils/job.js'
import rabbit from '../../database/connections/rabbit.js'

export default createJob({
    name: 'ProcessChatImageJob',

    handle: async (payload) => {
        const { senderId, name, room, filename, data, isSticker, stickerId } = payload

        await new Promise(resolve => setTimeout(resolve, isSticker ? 300 : 3000))

        const routingKey = isSticker === true ? 'chat:sticker' : 'chat:image'

        const result = {
            senderId,
            name,
            room,
            filename: filename ?? `sticker-${stickerId}`,
            thumb:    isSticker === true ? '' : data,
            sentAt:   Date.now(),
            ...(isSticker === true ? { stickerId } : {}),
        }

        await rabbit.notify('results', routingKey, result)

        console.log(`[ProcessChatImageJob] ${routingKey}: ${result.filename} → sala ${room}`)
    }
})
