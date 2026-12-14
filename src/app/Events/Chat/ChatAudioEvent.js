import { createEvent } from '../../../utils/event.js'
import ProcessChatAudioJob from '../../Jobs/ProcessChatAudioJob.js'

/**
 * Chat: o client emite chat:audio com { filename, data, sentAt }.
 * dataURL gerado pelo MediaRecorder pode incluir parâmetros de codec, ex.:
 *   data:audio/webm;codecs=opus;base64,...   (Chrome)
 *   data:audio/ogg;codecs=opus;base64,...    (Firefox)
 * A regex aceita o tipo base seguido de quaisquer parâmetros antes de ";base64,".
 */

// Tipos base aceitos (sem codec): webm, ogg, mp4, mpeg, wav
const AUDIO_MIME_RE = /^data:audio\/(webm|ogg|mp4|mpeg|wav)(;[^;,]+)*;base64,/

export default createEvent({
    name: 'chat:audio',

    handle: async (payload, context) => {
        const name     = context.socket.data.name
        const room     = context.socket.data.room
        const filename = String(payload?.filename ?? '').slice(0, 255)
        const data     = payload?.data
        const sentAt   = payload?.sentAt

        if (!name || !room) {
            console.warn('[ChatAudioEvent] rejeitado: name ou room ausente', { name, room })
            return
        }

        if (!filename) {
            console.warn('[ChatAudioEvent] rejeitado: filename ausente ou vazio')
            return
        }

        if (typeof data !== 'string') {
            console.warn('[ChatAudioEvent] rejeitado: data não é string', { type: typeof data })
            return
        }

        if (!AUDIO_MIME_RE.test(data)) {
            // Loga o início do dataURL (sem o conteúdo base64) para diagnóstico
            const prefix = data.split(';base64,')[0] ?? data.slice(0, 80)
            console.warn('[ChatAudioEvent] rejeitado: MIME não aceito', { prefix })
            return
        }

        const base64 = data.split(';base64,')[1]

        if (!base64) {
            console.warn('[ChatAudioEvent] rejeitado: base64 ausente após split')
            return
        }

        const bytes = Buffer.from(base64, 'base64').length

        if (bytes > 500 * 1024) {
            console.warn(`[ChatAudioEvent] rejeitado: tamanho ${bytes} bytes excede 500 KB`, { filename })
            return
        }

        console.log(`[ChatAudioEvent] aceito: ${filename} (${bytes} bytes) → fila audios`)
        await ProcessChatAudioJob.dispatch('audios', { senderId: context.socket.id, name, room, filename, data, sentAt })
    }
})
