import { createEvent } from '../../../utils/event.js'

export default createEvent({
    name: 'chat:join',

    handle: async (payload, context) => {
        const name = String(payload?.name ?? '').trim().slice(0, 30)
        const room = payload?.room ?? 'geral'

        if (!name || !['geral', 'dev'].includes(room)) {
            return
        }

        const previousRoom = context.socket.data.room

        if (previousRoom && previousRoom !== room) {
            await context.socket.leave(previousRoom)
        }

        context.socket.data.name = name
        context.socket.data.room = room

        await context.socket.join(room)
        await context.presence.publish()

        await context.notify('chat:joined', { senderId: context.socket.id,
            name,
            room,
            sentAt: Date.now()
        })
    }
})
