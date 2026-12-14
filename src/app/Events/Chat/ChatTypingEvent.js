import { createEvent } from '../../../utils/event.js'

export default createEvent({
    name: 'chat:typing',

    handle: async (payload, context) => {
        const name = context.socket.data.name

        const room = context.socket.data.room

        if (!name || !room) {
            return
        }

        await context.notify('chat:typing', { senderId: context.socket.id, name, room })
    }
})
