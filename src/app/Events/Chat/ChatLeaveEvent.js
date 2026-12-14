import { createEvent } from '../../../utils/event.js'

export default createEvent({
    name: 'chat:leave',

    handle: async (payload, context) => {
        const name = context.socket.data.name
        const room = context.socket.data.room

        if (!name || !room) {
            return
        }

        await context.socket.leave(room)

        delete context.socket.data.room

        await context.notify('chat:left', { senderId: context.socket.id,
            name,
            room,
            sentAt: Date.now()
        })
    }
})
