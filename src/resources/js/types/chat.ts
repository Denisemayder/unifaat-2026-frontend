// Salas disponíveis
export type ChatRoom = "geral" | "dev"

// Mensagem de texto na sala
export type ChatMessage = {
    senderId: string
    name: string
    room: ChatRoom
    text: string
    sentAt: number
}

// Usuários online
export type OnlineUser = {
    id: string
    name: string
    ip: string
}

// Entrada na sala
export type ChatJoin = {
    senderId: string
    name: string
    room: ChatRoom
    sentAt: number
}

// Saída da sala
export type ChatLeave = {
    senderId: string
    name: string
    room: ChatRoom
    sentAt: number
}

// Usuário digitando
export type ChatTyping = {
    senderId: string
    name: string
    room: ChatRoom
}

// Resultado do processamento de imagem (vem do exchange results via ProcessChatImageJob)
export type ChatImage = {
    senderId: string
    name: string
    room: ChatRoom
    filename: string
    thumb: string   // dataURL base64 da miniatura gerada pelo worker
    sentAt: number
}

// Resultado do processamento de áudio (vem do exchange results via ProcessChatAudioJob)
export type ChatAudio = {
    senderId: string
    name: string
    room: ChatRoom
    filename: string
    data: string    // dataURL base64 do áudio processado pelo worker
    sentAt: number
}

// Figurinha enviada no chat
export type ChatSticker = {
    senderId: string
    name: string
    room: ChatRoom
    stickerId: string
    thumb: string
    sentAt: number
}

// Itens do feed do chat
export type ChatFeedItem =
    | { kind: "message"; message: ChatMessage }
    | { kind: "join";    join:    ChatJoin    }
    | { kind: "leave";   leave:   ChatLeave   }
    | { kind: "image";   image:   ChatImage   }
    | { kind: "audio";   audio:   ChatAudio   }
    | { kind: "sticker"; sticker: ChatSticker }
