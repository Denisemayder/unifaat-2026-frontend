import { createEvent } from '../../../utils/event.js'
import ProcessChatImageJob from '../../Jobs/ProcessChatImageJob.js'

export default createEvent({
    name: 'chat:image',

    handle: async (payload, context) => {
        const name = context.socket.data.name
        const room = context.socket.data.room
        const filename = String(payload?.filename ?? '').slice(0, 255)
        const data = payload?.data

        if (!name || !room || !filename) {
            return
        }

        if (typeof data !== 'string') {
            return
        }

        if (!/^data:image\/(png|jpeg|gif|webp);base64,/.test(data)) {
            return
        }

        const base64 = data.split(',')[1]

        if (Buffer.from(base64, 'base64').length > 500 * 1024) {
            return
        }

        await ProcessChatImageJob.dispatch('images', { senderId: context.socket.id,
            name,
            room,
            filename,
            data
        })
    }
})
