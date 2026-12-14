import { createEvent } from '../../../utils/event.js'
import ProcessChatImageJob from '../../Jobs/ProcessChatImageJob.js'

const STICKER_ID_RE = /^[a-z0-9_-]+$/i

export default createEvent({
    name: 'chat:sticker',

    handle: async (payload, context) => {
        const name   = context.socket.data.name
        const room   = context.socket.data.room
        const sentAt = payload?.sentAt

        if (!name || !room) {
            console.warn('[ChatStickerEvent] rejeitado: name ou room ausente')
            return
        }

        const stickerId = String(payload?.stickerId ?? '').trim()

        if (!stickerId || stickerId.length > 50) {
            return
        }

        if (!STICKER_ID_RE.test(stickerId)) {
            console.warn('[ChatStickerEvent] rejeitado: stickerId inválido', { stickerId })
            return
        }

        await ProcessChatImageJob.dispatch('images', { senderId: context.socket.id,
            name,
            room,
            stickerId,
            sentAt,
            isSticker: true,
            filename: `sticker-${stickerId}`,
            data: '',
        })
    }
})
