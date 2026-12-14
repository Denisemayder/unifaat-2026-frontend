import { AudioPlayer } from "./AudioPlayer"
import { useEffect, useRef, useState } from "react"
import type { FormEvent, MouseEvent, ChangeEvent } from "react"
import { io } from "socket.io-client"
import type { Socket } from "socket.io-client"
import type {
    ChatAudio, ChatFeedItem, ChatImage, ChatJoin,
    ChatMessage, ChatRoom, ChatLeave, ChatTyping, OnlineUser,
} from "../types/chat"
import { LoadButton } from "./LoadButton"

// ─── Constantes ───────────────────────────────────────────────────────────────

const MAX_BYTES        = 500 * 1024
const MAX_RECORD_MS    = 30_000
const TYPING_THROTTLE  = 1500
const TYPING_TIMEOUT   = 3000

// Emojis originais do TF + categorias adicionais
const EMOJI_CATEGORIES = [
    { label: "Originais",      items: ["🔥", "💣", "😉", "💧", "🎉"] },
    { label: "Expressões",     items: ["😂", "😍", "🤔", "😎", "🥺", "😡", "🤯", "😴", "🤩", "😱"] },
    { label: "Corações",       items: ["❤️", "🧡", "💛", "💚", "💙", "💜", "🖤", "🤍", "💔", "💕"] },
    { label: "Gestos",         items: ["👍", "👎", "👏", "🙌", "🤝", "🤜", "✌️", "🤞", "🙏", "💪"] },
    { label: "Animais",        items: ["🐶", "🐱", "🐭", "🐸", "🦊", "🐺", "🦁", "🐯", "🐧", "🦄"] },
    { label: "Alimentos",      items: ["🍕", "🍔", "🌮", "🍜", "🍣", "🍦", "🎂", "☕", "🍺", "🥑"] },
    { label: "Comemorações",   items: ["🎊", "🎈", "🥳", "🎁", "🏆", "🎯", "🚀", "⭐", "🌟", "💥"] },
]

// ─── Tokens de design GTA VI ─────────────────────────────────────────────────
// Fundo do feed: gradiente de pôr do sol neon em CSS puro (sem imagem externa)
const VICE_CITY_DATA_URI = 'linear-gradient(180deg, #1a0b2e 0%, #4a1259 45%, #b8336a 80%, #ff8c42 100%)'

const STYLE_CHAT = `
/* ── Paleta GTA VI ── */
.chat-layout {
  --gta-pink:    #FF2D95;
  --gta-purple:  #9333EA;
  --gta-teal:    #00D9E8;
  --gta-orange:  #FF8A50;
  --gta-bg-deep: #241035;
  --gta-bg-dark: #121212;
  --gta-green:   #39FF88;
}

/* ── Cabeçalho ── */
.chat-header-red {
  background: linear-gradient(135deg, var(--gta-purple) 0%, var(--gta-pink) 60%, var(--gta-orange) 100%);
  color: #fff;
}

/* ── Botão primário (Enviar / Entrar) ── */
.chat-btn-red {
  background: linear-gradient(135deg, var(--gta-pink), var(--gta-purple));
  border: none;
  color: #fff;
  box-shadow: 0 0 8px var(--gta-pink);
}
.chat-btn-red:hover, .chat-btn-red:focus {
  background: linear-gradient(135deg, var(--gta-purple), var(--gta-pink));
  color: #fff;
  box-shadow: 0 0 16px var(--gta-pink);
}
.chat-btn-red:disabled { opacity: .55; }

/* ── Balões ── */
.chat-bubble-mine  { background: var(--gta-purple); color: #fff; }
.chat-bubble-other { background: #1e1b2e; color: #e5e7eb; }

/* ── Abas de sala ── */
.chat-tab {
  border: none;
  border-radius: 999px;
  padding: 4px 16px;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.18s, color 0.18s, box-shadow 0.18s;
}
.chat-tab-active {
  background: var(--gta-pink);
  color: #fff;
  box-shadow: 0 0 10px var(--gta-pink);
}
.chat-tab-active:hover, .chat-tab-active:focus { background: var(--gta-purple); box-shadow: 0 0 10px var(--gta-purple); color: #fff; }
.chat-tab-inactive { background: #2d2d3a; color: #9ca3af; }
.chat-tab-inactive:hover { background: #3d3d50; color: #e5e7eb; }
.chat-tab:disabled { opacity: .45; cursor: not-allowed; }

/* ── Botão Sair (rodapé) ── */
.chat-btn-sair {
  background: var(--gta-bg-deep);
  border: 1.5px solid var(--gta-pink);
  border-radius: 999px;
  color: #fff;
  font-weight: 700;
  padding: 6px 20px;
  font-size: 0.85rem;
  cursor: pointer;
  box-shadow: 0 0 6px var(--gta-pink);
  transition: box-shadow 0.18s, background 0.18s;
}
.chat-btn-sair:hover, .chat-btn-sair:focus { background: var(--gta-pink); box-shadow: 0 0 14px var(--gta-pink); color: #fff; outline: none; }

/* ── Avisos de sistema ── */
.chat-event-badge {
  display: inline-block;
  padding: 2px 10px;
  border-radius: 999px;
  background: rgba(147,51,234,0.15);
  color: #c084fc;
  font-size: 0.75rem;
  border: 1px solid rgba(147,51,234,0.3);
}
/* "saiu da sala" em outra cor (amarelo/aviso), diferente do "entrou" */
.chat-event-badge.chat-event-badge--leave {
  background: rgba(234,179,8,0.15);
  color: #facc15;
  border-color: rgba(234,179,8,0.4);
}

/* ── Botões HUD GTA VI ── */
.gta-hud-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 48px;
  min-height: 48px;
  width: 48px;
  height: 48px;
  background: rgba(18,18,18,0.80);
  border: 1.5px solid currentColor;
  border-radius: 12px;
  font-size: 1.4rem;
  cursor: pointer;
  transition: transform 0.12s, box-shadow 0.18s;
  position: relative;
}
.gta-hud-btn:hover { box-shadow: 0 0 12px currentColor; }
.gta-hud-btn:active { transform: scale(0.92); box-shadow: 0 0 6px currentColor; }
.gta-hud-btn:disabled { opacity: .40; cursor: not-allowed; }
@media (max-width: 767px) {
  .gta-hud-btn { min-width: 48px; min-height: 48px; }
}

/* ── Sino de notificação ── */
.chat-btn-sino {
  background: transparent;
  border: none;
  font-size: 1rem;
  cursor: pointer;
  padding: 2px 4px;
  border-radius: 4px;
  opacity: 0.85;
  transition: opacity 0.15s;
  color: #fff;
}
.chat-btn-sino:hover, .chat-btn-sino:focus { opacity: 1; outline: none; }

/* ── Seletor de emojis ── */
.emoji-grid { display: grid; grid-template-columns: repeat(5,1fr); gap: 4px; }
.emoji-btn  { background: none; border: none; font-size: 1.5rem; cursor: pointer; border-radius: 6px; padding: 4px; transition: background 0.12s; }
.emoji-btn:hover { background: rgba(255,45,149,0.15); }

/* ── Feed: papel de parede Vice City ── */
.chat-feed-wrap {
  position: relative;
}
.chat-feed {
  min-height: 45vh;
  max-height: 45vh;
  overflow-y: auto;
  padding: 16px;
  background-image: ${VICE_CITY_DATA_URI};
  background-size: cover;
  background-position: center;
  background-repeat: no-repeat;
}
.chat-feed::before {
  content: '';
  position: absolute;
  inset: 0;
  background: rgba(18,8,32,0.72);
  pointer-events: none;
  z-index: 0;
}
.chat-feed > * { position: relative; z-index: 1; }

/* ── Layout de duas colunas ── */
.chat-layout { display: flex; gap: 1rem; align-items: flex-start; width: 100%; }
.chat-main   { flex: 3; min-width: 0; }
.chat-aside  { flex: 1; min-width: 0; }

/* ── Tela de entrada ── */
.chat-login-wrap { display: flex; justify-content: center; width: 100%; }
.chat-login-card {
  width: 100%;
  max-width: 400px;
  border-radius: 1rem;
  background: rgba(18,8,32,0.88);
  border: 1.5px solid var(--gta-pink);
  box-shadow: 0 0 24px var(--gta-pink), 0 4px 32px rgba(0,0,0,0.6);
}
.chat-login-card .form-control {
  background: rgba(36,16,53,0.9);
  border-color: rgba(255,45,149,0.4);
  color: #fff;
}
.chat-login-card .form-control::placeholder { color: #9ca3af; }
.chat-login-card .form-control:focus {
  border-color: var(--gta-teal);
  box-shadow: 0 0 0 0.2rem rgba(0,217,232,0.25);
  background: rgba(36,16,53,0.95);
  color: #fff;
}

/* ── Campo de mensagem ── */
.chat-input-msg {
  background: rgba(36,16,53,0.9);
  border-color: rgba(255,45,149,0.4);
  color: #fff;
  border-radius: 8px;
}
.chat-input-msg::placeholder { color: #9ca3af; }
.chat-input-msg:focus {
  border-color: var(--gta-teal);
  box-shadow: 0 0 0 0.2rem rgba(0,217,232,0.25);
  background: rgba(36,16,53,0.95);
  color: #fff;
  outline: none;
}

/* ── Painel de emojis ── */
.emoji-panel {
  background: rgba(18,8,32,0.95);
  border-top: 1.5px solid var(--gta-purple);
}

/* ── Barra de ferramentas ── */
.chat-toolbar {
  background: var(--gta-bg-dark);
  border-top: 1px solid rgba(255,45,149,0.2);
  padding: 8px 12px;
}

/* ── Barra de formulário de envio ── */
.chat-send-bar {
  background: var(--gta-bg-dark);
  border-top: 1px solid rgba(255,45,149,0.2);
  padding: 8px 12px;
}

/* ── Cabeçalho de salas ── */
.chat-rooms-bar {
  background: rgba(18,8,32,0.95);
  border-bottom: 1px solid rgba(255,45,149,0.2);
}

/* ── Responsividade ── */
@media (max-width: 767px) {
  .chat-layout            { flex-direction: column; }
  .chat-main, .chat-aside { flex: unset; width: 100%; }
  .chat-feed { min-height: 40vh; max-height: 40vh; }
}


/* Correções finais GTA VI */

#root .chat-layout {
    display: grid !important;
    grid-template-columns: minmax(0, 3fr) minmax(0, 1fr);
    gap: 16px;
    align-items: start;
}

#root .chat-main,
#root .chat-aside {
    width: 100%;
    min-width: 0;
}

#root .chat-feed::before {
    background: rgba(18, 8, 32, 0.20);
}

#root .chat-feed {
    background-image: ${VICE_CITY_DATA_URI} !important;
    background-size: cover !important;
    background-position: center !important;
    background-repeat: no-repeat !important;
    position: relative;
    background-size: cover;
    background-position: center;
}

#root .chat-main input.form-control {
    background: #241035 !important;
    color: #ffffff !important;
    border: 1px solid #FF2D95 !important;
}

#root .chat-main input.form-control:focus {
    box-shadow: 0 0 10px #FF2D95 !important;
    outline: none;
}

#root .chat-main input.form-control::placeholder {
    color: #c4b5fd;
}

#root .chat-login-wrap {
    grid-column: 1 / -1;
}

@media (max-width: 767px) {
    #root .chat-layout {
        grid-template-columns: minmax(0, 1fr);
    }
}

`

// ─── Figurinhas GTA VI ────────────────────────────────────────────────────────

const STICKER_PLACEHOLDERS = [
    {
        id: "rage",
        label: "Rage",
        svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><circle cx="30" cy="30" r="28" fill="#FF2D95" stroke="#FF8A50" stroke-width="2"/><text x="30" y="40" text-anchor="middle" font-size="28">😤</text></svg>`,
    },
    {
        id: "fire",
        label: "Fogo",
        svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><circle cx="30" cy="30" r="28" fill="#FF8A50" stroke="#FF2D95" stroke-width="2"/><text x="30" y="40" text-anchor="middle" font-size="28">🔥</text></svg>`,
    },
    {
        id: "skull",
        label: "Caveira",
        svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><circle cx="30" cy="30" r="28" fill="#241035" stroke="#9333EA" stroke-width="2"/><text x="30" y="40" text-anchor="middle" font-size="28">💀</text></svg>`,
    },
    {
        id: "star",
        label: "Estrela",
        svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><circle cx="30" cy="30" r="28" fill="#121212" stroke="#FFD700" stroke-width="2"/><text x="30" y="40" text-anchor="middle" font-size="28">⭐</text></svg>`,
    },
    {
        id: "neon",
        label: "Neon",
        svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><circle cx="30" cy="30" r="28" fill="#121212" stroke="#00D9E8" stroke-width="2"/><text x="30" y="40" text-anchor="middle" font-size="28">💫</text></svg>`,
    },
    {
        id: "car",
        label: "Carro",
        svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><circle cx="30" cy="30" r="28" fill="#241035" stroke="#FF2D95" stroke-width="2"/><text x="30" y="40" text-anchor="middle" font-size="28">🚗</text></svg>`,
    },
    {
        id: "palm",
        label: "Palmeira",
        svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><circle cx="30" cy="30" r="28" fill="#121212" stroke="#39FF88" stroke-width="2"/><text x="30" y="40" text-anchor="middle" font-size="28">🌴</text></svg>`,
    },
    {
        id: "vice",
        label: "Vice",
        svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><circle cx="30" cy="30" r="28" fill="#241035" stroke="#FF8A50" stroke-width="2"/><text x="30" y="40" text-anchor="middle" font-size="28">🌅</text></svg>`,
    },
] as const satisfies ReadonlyArray<{ id: string; label: string; svg: string }>

// ─── Utilitários ──────────────────────────────────────────────────────────────

function formatTime(sentAt: number): string {
    return new Date(sentAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
}

function readAsDataURL(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload  = () => resolve(reader.result as string)
        reader.onerror = () => reject(reader.error)
        reader.readAsDataURL(file)
    })
}

function blobToDataURL(blob: Blob): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload  = () => resolve(reader.result as string)
        reader.onerror = () => reject(reader.error)
        reader.readAsDataURL(blob)
    })
}

// ─── Notificações sonoras (Web Audio API) ────────────────────────────────────

const NOTIF_STORAGE_KEY = "chat-notif-muted"

function tocarNotificacao(ctx: AudioContext): void {
    if (ctx.state !== "running") return

    const now = ctx.currentTime

    const osc  = ctx.createOscillator()
    const gain = ctx.createGain()

    osc.type      = "sine"
    osc.frequency.setValueAtTime(987, now)
    osc.frequency.exponentialRampToValueAtTime(740, now + 0.12)

    gain.gain.setValueAtTime(0, now)
    gain.gain.linearRampToValueAtTime(0.18, now + 0.015)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22)

    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.22)
}

// ─── Componente principal ─────────────────────────────────────────────────────

export function ChatApp() {
    // Estado: identificação
    const [nameDraft,   setNameDraft]   = useState("")
    const [name,        setName]        = useState("")
    const [room,        setRoom]        = useState<ChatRoom>("geral")
    const roomRef = useRef<ChatRoom>("geral")
    const [isJoined,    setIsJoined]    = useState(false)

    // Estado: feed e texto
    const [feed,        setFeed]        = useState<ChatFeedItem[]>([])
    const [text,        setText]        = useState("")

    // Estado: digitação
    const [typingUsers, setTypingUsers] = useState<string[]>([])
    const lastTypingRef   = useRef(0)
    const typingTimersRef = useRef(new Map<string, ReturnType<typeof setTimeout>>())

    // Estado: conexão
    const [isConnected, setIsConnected] = useState(false)
    const [online,      setOnline]      = useState<OnlineUser[]>([])

    // Estado: upload de imagem
    const [isSending,   setIsSending]   = useState(false)
    const [imageError,  setImageError]  = useState("")

    // Estado: seletor de emojis
    const [isEmojiOpen, setIsEmojiOpen] = useState(false)
    const [emojiTab,    setEmojiTab]    = useState(0)

    // Estado: seletor de figurinhas
    const [isStickerOpen, setIsStickerOpen] = useState(false)

    // Estado: gravação de áudio
    const [isRecording, setIsRecording] = useState(false)
    const [recSeconds,  setRecSeconds]  = useState(0)
    const [audioError,  setAudioError]  = useState("")

    // Estado: modal de imagem
    const [openImage, setOpenImage] = useState<string | null>(null)

    // Refs
    const socketRef    = useRef<Socket | null>(null)
    const listRef      = useRef<HTMLDivElement>(null)
    const fileInputRef = useRef<HTMLInputElement>(null)
    const mediaRecRef  = useRef<MediaRecorder | null>(null)
    const recChunksRef = useRef<Blob[]>([])
    const recTimerRef  = useRef<ReturnType<typeof setInterval> | null>(null)
    const streamRef    = useRef<MediaStream | null>(null)

    // Estado e refs: notificações sonoras
    const [isMuted, setIsMuted] = useState<boolean>(
        () => localStorage.getItem(NOTIF_STORAGE_KEY) === "true"
    )
    const audioCtxRef      = useRef<AudioContext | null>(null)
    const lastNotifRef     = useRef<number>(0)
    const ownKeysRef        = useRef<Set<string>>(new Set<string>())

    // ── Helpers de microfone ──────────────────────────────────────────────────

    function pararMidia() {
        streamRef.current?.getTracks().forEach(t => t.stop())
        streamRef.current = null
        if (recTimerRef.current !== null) {
            clearInterval(recTimerRef.current)
            recTimerRef.current = null
        }
        mediaRecRef.current = null
        recChunksRef.current = []
    }

    // ── Efeito 1: túnel WebSocket ─────────────────────────────────────────────

    useEffect(() => {
        if (!isJoined) return

        const socket = io({ transports: ["websocket"] })
        const timers = typingTimersRef.current

        const removerDigitando = (userName: string) => {
            const timer = timers.get(userName)
            if (timer !== undefined) clearTimeout(timer)
            timers.delete(userName)
            setTypingUsers(cur => cur.filter(u => u !== userName))
        }

        const aoConectar = () => {
            setIsConnected(true)
            socket.emit("chat:join", { name, room: roomRef.current })
        }

        const aoDesconectar = () => setIsConnected(false)

        const aoDigitar = (typing: ChatTyping) => {
            if (typing.senderId === socket.id) return
            if (typing.room !== roomRef.current) return
            const timer = timers.get(typing.name)
            if (timer !== undefined) clearTimeout(timer)
            setTypingUsers(cur =>
                cur.includes(typing.name) ? cur : [...cur, typing.name]
            )
            timers.set(typing.name, setTimeout(
                () => removerDigitando(typing.name),
                TYPING_TIMEOUT
            ))
        }

        const aoReceber = (message: ChatMessage) => {
            if (message.room !== roomRef.current) return
            removerDigitando(message.name)
            const isMine = message.senderId === socket.id
            const msgKey = `msg-${message.sentAt}-${message.name}`
            if (isMine) ownKeysRef.current.add(msgKey)
            setFeed(cur => [...cur, { kind: "message", message }])
            if (!isMine) notificar()
        }

        const aoEntrarAlguem = (join: ChatJoin) => {
            if (join.room !== roomRef.current) return
            setFeed(cur => [...cur, { kind: "join", join }])
        }

        const aoSairAlguem = (leave: ChatLeave) => {
            if (leave.room !== roomRef.current) return
            removerDigitando(leave.name)
            setFeed(cur => [...cur, { kind: "leave", leave }])
        }

        const aoReceberImagem = (image: ChatImage) => {
            if (image.room !== roomRef.current) return
            const isMine = image.senderId === socket.id
            const imgKey = `img-${image.sentAt}-${image.name}-${image.filename}`
            if (isMine) ownKeysRef.current.add(imgKey)
            setFeed(cur => [...cur, { kind: "image", image }])
            if (!isMine) notificar()
        }

        const aoReceberAudio = (audio: ChatAudio) => {
            if (audio.room !== roomRef.current) return
            const isMine = audio.senderId === socket.id
            const audKey = `aud-${audio.sentAt}-${audio.name}-${audio.filename}`
            if (isMine) ownKeysRef.current.add(audKey)
            setFeed(cur => [...cur, { kind: "audio", audio }])
            if (!isMine) notificar()
        }

        const aoReceberSticker = (sticker: import("../types/chat").ChatSticker) => {
            if (sticker.room !== roomRef.current) return
            const isMine = sticker.senderId === socket.id
            const stkKey = `stk-${sticker.sentAt}-${sticker.name}-${sticker.stickerId}`
            if (isMine) ownKeysRef.current.add(stkKey)
            setFeed(cur => [...cur, { kind: "sticker", sticker }])
            if (!isMine) notificar()
        }

        const aoReceberOnline = (users: OnlineUser[]) => setOnline(users)

        socket.on("connect",       aoConectar)
        socket.on("disconnect",    aoDesconectar)
        socket.on("chat:message",  aoReceber)
        socket.on("chat:typing",   aoDigitar)
        socket.on("chat:joined",   aoEntrarAlguem)
        socket.on("chat:left",     aoSairAlguem)
        socket.on("chat:image",    aoReceberImagem)
        socket.on("chat:audio",    aoReceberAudio)
        socket.on("chat:sticker",  aoReceberSticker)
        socket.on("presence:list", aoReceberOnline)

        socketRef.current = socket

        return () => {
            socket.off("connect",       aoConectar)
            socket.off("disconnect",    aoDesconectar)
            socket.off("chat:message",  aoReceber)
            socket.off("chat:typing",   aoDigitar)
            socket.off("chat:joined",   aoEntrarAlguem)
            socket.off("chat:left",     aoSairAlguem)
            socket.off("chat:image",    aoReceberImagem)
            socket.off("chat:audio",    aoReceberAudio)
            socket.off("chat:sticker",  aoReceberSticker)
            socket.off("presence:list", aoReceberOnline)
            timers.forEach(t => clearTimeout(t))
            timers.clear()
            socket.disconnect()
        }
    }, [isJoined, name])

    // ── Efeito 2: scroll automático ───────────────────────────────────────────

    useEffect(() => {
        const list = listRef.current
        if (!list) return
        list.scrollTo({ top: list.scrollHeight, behavior: "smooth" })
    }, [feed])

    // ── Efeito 3: libera microfone ao sair do chat ────────────────────────────

    useEffect(() => {
        if (isJoined) return
        pararMidia()
        setIsRecording(false)
        setRecSeconds(0)
    }, [isJoined])

    // ── Efeito 4: fecha o AudioContext ao sair do chat ────────────────────────

    useEffect(() => {
        if (isJoined) return
        const ctx = audioCtxRef.current
        if (ctx === null) return
        ctx.close().catch(() => undefined)
        audioCtxRef.current = null
    }, [isJoined])

    // ── Helpers: notificações sonoras ─────────────────────────────────────────

    function notificar(): void {
        if (isMuted) return

        const now = Date.now()
        if (now - lastNotifRef.current < 600) return
        lastNotifRef.current = now

        if (audioCtxRef.current === null) {
            audioCtxRef.current = new AudioContext()
        }
        tocarNotificacao(audioCtxRef.current)
    }

    function aoToggleMudo() {
        setIsMuted(cur => {
            const next = !cur
            localStorage.setItem(NOTIF_STORAGE_KEY, String(next))
            return next
        })
    }

    // ── Handlers: nome / sala ─────────────────────────────────────────────────

    function aoEntrar(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        const trimmed = nameDraft.trim()
        if (!trimmed) return
        setName(trimmed)
        setIsJoined(true)
    }

    function limparDigitacao() {
        typingTimersRef.current.forEach(t => clearTimeout(t))
        typingTimersRef.current.clear()
        setTypingUsers([])
        lastTypingRef.current = 0
    }

    function aoTrocarSala(event: MouseEvent<HTMLButtonElement>) {
        const nextRoom = event.currentTarget.dataset.room
        if (nextRoom !== "geral" && nextRoom !== "dev") return
        if (nextRoom === room || !isConnected) return
        pararMidia()
        setIsRecording(false)
        setRecSeconds(0)
        socketRef.current?.emit("chat:leave", { name, room })
        roomRef.current = nextRoom
        setRoom(nextRoom)
        setFeed([])
        setText("")
        setImageError("")
        setAudioError("")
        setIsEmojiOpen(false)
        setIsStickerOpen(false)
        limparDigitacao()
        socketRef.current?.emit("chat:join", { name, room: nextRoom })
    }

    function aoSair() {
        pararMidia()
        setIsRecording(false)
        setRecSeconds(0)
        socketRef.current?.emit("chat:leave", { name, room })
        setIsJoined(false)
        setIsConnected(false)
        setFeed([])
        setText("")
        setOnline([])
        setImageError("")
        setAudioError("")
        setIsEmojiOpen(false)
        setIsStickerOpen(false)
        limparDigitacao()
        roomRef.current = "geral"
        setRoom("geral")
    }

    // ── Handlers: mensagem de texto ───────────────────────────────────────────

    function aoAlterarTexto(event: ChangeEvent<HTMLInputElement>) {
        const value = event.target.value
        setText(value)
        if (!isConnected || !value.trim()) return
        const now = Date.now()
        if (now - lastTypingRef.current < TYPING_THROTTLE) return
        lastTypingRef.current = now
        socketRef.current?.emit("chat:typing", { name, room })
    }

    function aoEnviar(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        const trimmed = text.trim()
        if (!trimmed || !isConnected) return
        const sentAt = Date.now()
        socketRef.current?.emit("chat:message", { name, room, text: trimmed, sentAt })
        setText("")
    }

    // ── Handlers: emojis ──────────────────────────────────────────────────────

    function aoToggleEmoji() {
        setIsEmojiOpen(cur => !cur)
    }

    function aoSelecionarTab(event: MouseEvent<HTMLButtonElement>) {
        const idx = Number(event.currentTarget.dataset.idx)
        setEmojiTab(idx)
    }

    function aoClicarEmoji(event: MouseEvent<HTMLButtonElement>) {
        const emoji = event.currentTarget.dataset.emoji
        if (!emoji || !isConnected) return
        const sentAt = Date.now()
        socketRef.current?.emit("chat:message", { name, room, text: emoji, sentAt })
        setIsEmojiOpen(false)
    }

    // ── Handlers: imagem ──────────────────────────────────────────────────────

    function aoClicarImagem() {
        setImageError("")
        fileInputRef.current?.click()
    }

    async function aoSelecionarImagem(event: ChangeEvent<HTMLInputElement>) {
        const file = event.target.files?.[0]
        event.target.value = ""
        if (!file || !isConnected) return
        if (file.size > MAX_BYTES) {
            setImageError(`Imagem muito grande (${(file.size / 1024).toFixed(0)} KB). Limite: 500 KB.`)
            return
        }
        setImageError("")
        setIsSending(true)
        try {
            const data = await readAsDataURL(file)
            const sentAt = Date.now()
            socketRef.current?.emit("chat:image", { name, room, filename: file.name, data, sentAt })
        } finally {
            setIsSending(false)
        }
    }

    // ── Handlers: figurinhas ──────────────────────────────────────────────────

    function aoSelecionarSticker(id: string) {
        if (!isConnected) return
        const sentAt = Date.now()
        socketRef.current?.emit("chat:sticker", { name, room, stickerId: id, sentAt })
        setIsStickerOpen(false)
    }

    // ── Handlers: gravação de áudio ───────────────────────────────────────────

    async function aoIniciarGravacao() {
        setAudioError("")

        if (!navigator.mediaDevices?.getUserMedia) {
            setAudioError("Seu navegador não suporta gravação de áudio.")
            return
        }

        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
            streamRef.current = stream

            const mimeType = (
                MediaRecorder.isTypeSupported("audio/webm;codecs=opus") ? "audio/webm;codecs=opus" :
                MediaRecorder.isTypeSupported("audio/ogg;codecs=opus")  ? "audio/ogg;codecs=opus"  :
                MediaRecorder.isTypeSupported("audio/webm")             ? "audio/webm"             :
                "audio/ogg"
            )

            const rec = new MediaRecorder(stream, { mimeType })
            mediaRecRef.current = rec
            recChunksRef.current = []

            rec.ondataavailable = (e) => {
                if (e.data.size > 0) recChunksRef.current.push(e.data)
            }

            rec.onstop = async () => {
                const blob = new Blob(recChunksRef.current, { type: mimeType })
                recChunksRef.current = []
                pararMidia()
                setIsRecording(false)
                setRecSeconds(0)

                if (blob.size > MAX_BYTES) {
                    setAudioError(`Áudio muito grande (${(blob.size / 1024).toFixed(0)} KB). Limite: 500 KB.`)
                    return
                }

                try {
                    const data = await blobToDataURL(blob)
                    const ext     = mimeType.includes("ogg") ? "ogg" : "webm"
                    const sentAt  = Date.now()
                    socketRef.current?.emit("chat:audio", {
                        name,
                        room,
                        filename: `audio-${sentAt}.${ext}`,
                        data,
                        sentAt,
                    })
                } catch {
                    setAudioError("Falha ao processar o áudio gravado.")
                }
            }

            rec.start(250)
            setIsRecording(true)
            setRecSeconds(0)

            recTimerRef.current = setInterval(() => {
                setRecSeconds(cur => {
                    const next = cur + 1
                    if (next >= MAX_RECORD_MS / 1000) {
                        mediaRecRef.current?.stop()
                    }
                    return next
                })
            }, 1000)

        } catch {
            setAudioError("Permissão de microfone negada ou indisponível.")
            pararMidia()
        }
    }

    function aoEnviarGravacao() {
        mediaRecRef.current?.stop()
    }

    function aoCancelarGravacao() {
        const rec = mediaRecRef.current
        if (!rec) return
        rec.onstop = () => {
            recChunksRef.current = []
            pararMidia()
            setIsRecording(false)
            setRecSeconds(0)
        }
        rec.stop()
    }

    // ── Tela de entrada ───────────────────────────────────────────────────────

    if (!isJoined) {
        return (
            <>
            <style>{STYLE_CHAT}</style>
            <div className="chat-layout">
            <div className="chat-login-wrap">
                <form className="card chat-login-card" onSubmit={aoEntrar}>
                    <div className="card-body d-flex flex-column gap-3 p-4">
                        <div>
                            <label className="form-label fw-semibold mb-1" htmlFor="chat-name" style={{ color: "#e5e7eb" }}>
                                Seu nome
                            </label>
                            <input
                                id="chat-name"
                                className="form-control"
                                value={nameDraft}
                                onChange={event => setNameDraft(event.target.value)}
                                placeholder="Como você quer aparecer?"
                                maxLength={30}
                                autoFocus
                            />
                        </div>
                        <button className="btn chat-btn-red w-100 py-2" type="submit">
                            Entrar na sala
                        </button>
                    </div>
                </form>
            </div>
            </div>
            </>
        )
    }

    const statusClass = isConnected ? "text-bg-success" : "text-bg-secondary"
    const statusLabel = isConnected ? "conectado" : "conectando..."
    const recLabel    = `${String(Math.floor(recSeconds / 60)).padStart(2, "0")}:${String(recSeconds % 60).padStart(2, "0")}`

    // ── Feed: renderização de cada item ───────────────────────────────────────

    const feedItems = feed.map(item => {
        if (item.kind === "join") {
            const who = item.join.senderId === socketRef.current?.id ? "Você" : item.join.name
            return (
                <p key={`join-${item.join.sentAt}-${item.join.name}`} className="text-center my-2">
                    <span className="chat-event-badge">
                        ➜ <strong>{who}</strong> entrou na sala · {formatTime(item.join.sentAt)}
                    </span>
                </p>
            )
        }

        if (item.kind === "leave") {
            return (
                <p key={`leave-${item.leave.sentAt}-${item.leave.name}`} className="text-center my-2">
                    <span className="chat-event-badge chat-event-badge--leave bg-warning-subtle">
                        <strong>{item.leave.name}</strong> saiu da sala · {formatTime(item.leave.sentAt)}
                    </span>
                </p>
            )
        }

        if (item.kind === "image") {
            const img     = item.image
            const imgKey  = `img-${img.sentAt}-${img.name}-${img.filename}`
            const isMine  = ownKeysRef.current.has(imgKey)
            const align   = isMine ? "align-items-end" : "align-items-start"
            return (
                <div
                    key={imgKey}
                    className={`d-flex flex-column ${align} mb-2`}
                >
                    <small className="text-muted" style={{ color: "#9ca3af" }}>
                        {isMine ? <strong style={{ color: "#c084fc" }}>você</strong> : <strong style={{ color: "#c084fc" }}>{img.name}</strong>}
                        {" · "}{formatTime(img.sentAt)} · 📎 {img.filename}
                    </small>
                    <img
                        src={img.thumb}
                        alt={img.filename}
                        className="rounded-3 border mt-1"
                        style={{ maxWidth: "200px", maxHeight: "200px", objectFit: "cover", cursor: "pointer", borderColor: "var(--gta-teal)" }}
                        onClick={() => setOpenImage(img.thumb)}
                    />
                </div>
            )
        }

        if (item.kind === "audio") {
            const aud     = item.audio
            const audKey  = `aud-${aud.sentAt}-${aud.name}-${aud.filename}`
            const isMine  = ownKeysRef.current.has(audKey)
            const align   = isMine ? "align-items-end" : "align-items-start"
            return (
                <div
                    key={audKey}
                    className={`d-flex flex-column ${align} mb-2`}
                >
                    <small className="text-muted" style={{ color: "#9ca3af" }}>
                        {isMine ? <strong style={{ color: "#c084fc" }}>você</strong> : <strong style={{ color: "#c084fc" }}>{aud.name}</strong>}
                        {" · "}{formatTime(aud.sentAt)} · 🎙 áudio
                    </small>
                    <AudioPlayer
                        src={aud.data}
                        filename={aud.filename}
                        isMine={isMine}
                        className="mt-1"
                    />
                </div>
            )
        }

        if (item.kind === "sticker") {
            const stk    = item.sticker
            const stkKey = `stk-${stk.sentAt}-${stk.name}-${stk.stickerId}`
            const isMine = ownKeysRef.current.has(stkKey)
            const align  = isMine ? "align-items-end" : "align-items-start"
            const ph     = STICKER_PLACEHOLDERS.find(p => p.id === stk.stickerId)
            const svgSrc = ph
                ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(ph.svg)}`
                : stk.thumb
            return (
                <div
                    key={stkKey}
                    className={`d-flex flex-column ${align} mb-2`}
                >
                    <small className="text-muted" style={{ color: "#9ca3af", fontSize: "0.7rem" }}>
                        {isMine ? <strong style={{ color: "#c084fc" }}>você</strong> : <strong style={{ color: "#c084fc" }}>{stk.name}</strong>}
                        {" · "}{formatTime(stk.sentAt)}
                    </small>
                    <img
                        src={svgSrc}
                        alt={ph?.label ?? "figurinha"}
                        width={120}
                        height={120}
                        style={{ imageRendering: "auto" }}
                    />
                </div>
            )
        }

        // kind === "message"
        const message  = item.message
        const msgKey   = `msg-${message.sentAt}-${message.name}`
        const isMine   = ownKeysRef.current.has(msgKey)
        const align    = isMine ? "align-items-end" : "align-items-start"
        const bubble   = isMine ? "chat-bubble-mine" : "chat-bubble-other"
        const isEmoji  = [...message.text].length <= 2 &&
            EMOJI_CATEGORIES.some(cat => cat.items.includes(message.text))
        const size     = isEmoji ? "fs-1" : ""

        return (
            <div
                key={msgKey}
                className={`d-flex flex-column ${align} mb-2`}
            >
                <small className="text-muted" style={{ color: "#9ca3af" }}>
                    {isMine ? <strong style={{ color: "#c084fc" }}>você</strong> : <strong style={{ color: "#c084fc" }}>{message.name}</strong>}
                    {" · "}{formatTime(message.sentAt)}
                </small>
                <span
                    className={`rounded-3 px-3 py-2 ${bubble} ${size}`}
                    style={{ maxWidth: "75%" }}
                >
                    {message.text}
                </span>
            </div>
        )
    })

    // ── Render principal ──────────────────────────────────────────────────────

    return (
        <>
        <style>{STYLE_CHAT}</style>

        {openImage !== null && (
            <div
                onClick={() => setOpenImage(null)}
                role="dialog"
                aria-modal="true"
                aria-label="Visualizar imagem"
                style={{
                    position: "fixed",
                    inset: 0,
                    zIndex: 1050,
                    background: "rgba(18,18,18,0.92)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                }}
            >
                <div
                    onClick={e => e.stopPropagation()}
                    style={{ position: "relative", maxWidth: "90vw", maxHeight: "85vh" }}
                >
                    <img
                        src={openImage}
                        alt="Imagem ampliada"
                        style={{
                            maxWidth: "90vw",
                            maxHeight: "85vh",
                            objectFit: "contain",
                            borderRadius: "8px",
                            border: "1.5px solid var(--gta-teal,#00D9E8)",
                            display: "block",
                        }}
                    />
                    <button
                        type="button"
                        onClick={() => setOpenImage(null)}
                        className="gta-hud-btn"
                        aria-label="Fechar imagem"
                        style={{
                            position: "absolute",
                            top: "-16px",
                            right: "-16px",
                            color: "var(--gta-pink,#FF2D95)",
                            borderColor: "var(--gta-pink,#FF2D95)",
                            boxShadow: "0 0 8px var(--gta-pink,#FF2D95)",
                            width: "36px",
                            height: "36px",
                            minWidth: "36px",
                            minHeight: "36px",
                            fontSize: "1rem",
                        }}
                    >
                        ✕
                    </button>
                </div>
            </div>
        )}

        <div className="chat-layout">

            {/* ── Coluna principal: chat (≈75%) ── */}
            <div className="chat-main">
            <div className="card" style={{ borderRadius: "0.75rem", overflow: "hidden", background: "rgba(18,8,32,0.95)", border: "1px solid rgba(255,45,149,0.3)" }}>

                {/* Cabeçalho GTA VI */}
                <div className="card-header chat-header-red d-flex justify-content-between align-items-center">
                    <strong>Sala {room === "geral" ? "Geral" : "Dev"} · {name}</strong>
                    <div className="d-flex align-items-center gap-2">
                        <button
                            type="button"
                            className="chat-btn-sino"
                            title={isMuted ? "Ativar notificações sonoras" : "Silenciar notificações"}
                            aria-label={isMuted ? "Ativar notificações sonoras" : "Silenciar notificações"}
                            onClick={aoToggleMudo}
                        >
                            {isMuted ? "🔕" : "🔔"}
                        </button>
                        <span className={`badge ${statusClass}`}>{statusLabel}</span>
                    </div>
                </div>

                {/* Abas de sala */}
                <div className="chat-rooms-bar d-flex gap-2 align-items-center p-2">
                    <button
                        type="button"
                        data-room="geral"
                        className={`chat-tab ${room === "geral" ? "chat-tab-active" : "chat-tab-inactive"}`}
                        disabled={!isConnected}
                        onClick={aoTrocarSala}
                    >
                        Geral
                    </button>
                    <button
                        type="button"
                        data-room="dev"
                        className={`chat-tab ${room === "dev" ? "chat-tab-active" : "chat-tab-inactive"}`}
                        disabled={!isConnected}
                        onClick={aoTrocarSala}
                    >
                        Dev
                    </button>
                </div>

                {/* Feed de mensagens */}
                <div className="chat-feed-wrap">
                <div ref={listRef} className="chat-feed">
                    {feed.length === 0 && (
                        <p style={{ color: "#9ca3af" }}>Nenhuma mensagem ainda. Escreva a primeira.</p>
                    )}
                    {feedItems}
                </div>{/* fim chat-feed */}
                </div>{/* fim chat-feed-wrap */}

                {/* Seletor de emojis (dropdown inline) */}
                {isEmojiOpen && (
                    <div className="emoji-panel p-2">
                        <div className="d-flex gap-1 flex-wrap mb-2">
                            {EMOJI_CATEGORIES.map((cat, idx) => (
                                <button
                                    key={cat.label}
                                    type="button"
                                    data-idx={idx}
                                    className={`btn btn-sm ${emojiTab === idx ? "chat-btn-red" : "btn-outline-secondary"}`}
                                    style={{ color: emojiTab === idx ? "#fff" : "#9ca3af", borderColor: "rgba(147,51,234,0.4)" }}
                                    onClick={aoSelecionarTab}
                                >
                                    {cat.label}
                                </button>
                            ))}
                        </div>
                        <div className="emoji-grid">
                            {EMOJI_CATEGORIES[emojiTab]?.items.map(emoji => (
                                <button
                                    key={emoji}
                                    type="button"
                                    className="emoji-btn"
                                    data-emoji={emoji}
                                    title={emoji}
                                    aria-label={emoji}
                                    disabled={!isConnected}
                                    onClick={aoClicarEmoji}
                                >
                                    {emoji}
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {/* Seletor de figurinhas */}
                {isStickerOpen && (
                    <div className="emoji-panel p-2">
                        <div className="d-flex gap-1 flex-wrap">
                            {STICKER_PLACEHOLDERS.map(sticker => (
                                <button
                                    key={sticker.id}
                                    type="button"
                                    title={sticker.label}
                                    aria-label={sticker.label}
                                    disabled={!isConnected}
                                    onClick={() => aoSelecionarSticker(sticker.id)}
                                    style={{
                                        background: "none",
                                        border: "1px solid rgba(255,45,149,0.3)",
                                        borderRadius: "8px",
                                        cursor: "pointer",
                                        padding: "4px",
                                        width: "52px",
                                        height: "52px",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                    }}
                                    dangerouslySetInnerHTML={{ __html: sticker.svg }}
                                />
                            ))}
                        </div>
                    </div>
                )}

                {/* Barra de ferramentas: emoji + imagem + sticker + microfone */}
                <div className="chat-toolbar d-flex gap-2 flex-wrap align-items-center">
                    {/* Botão emoji */}
                    <button
                        type="button"
                        className="gta-hud-btn"
                        style={{ color: "var(--gta-teal)", borderColor: "var(--gta-teal)" }}
                        title="Emojis"
                        aria-label="Abrir seletor de emojis"
                        disabled={!isConnected}
                        onClick={aoToggleEmoji}
                    >
                        😊
                    </button>

                    <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        hidden
                        onChange={aoSelecionarImagem}
                    />
                    {/* Botão imagem */}
                    <button
                        type="button"
                        className="gta-hud-btn"
                        style={{ color: "var(--gta-orange)", borderColor: "var(--gta-orange)" }}
                        title="Enviar imagem (máx. 500 KB)"
                        aria-label="Enviar imagem"
                        disabled={!isConnected || isSending || isRecording}
                        onClick={aoClicarImagem}
                    >
                        {isSending ? "⏳" : "📎"}
                    </button>

                    {/* Botão figurinhas */}
                    <button
                        type="button"
                        className="gta-hud-btn"
                        style={{ color: "var(--gta-green)", borderColor: "var(--gta-green)" }}
                        title="Figurinhas"
                        aria-label="Abrir figurinhas"
                        disabled={!isConnected || isRecording}
                        onClick={() => setIsStickerOpen(cur => !cur)}
                    >
                        🎭
                    </button>

                    {!isRecording && (
                        /* Botão gravar áudio */
                        <button
                            type="button"
                            className="gta-hud-btn"
                            style={{ color: "var(--gta-green)", borderColor: "var(--gta-green)" }}
                            title="Gravar áudio (máx. 30 s / 500 KB)"
                            aria-label="Gravar áudio"
                            disabled={!isConnected || isSending}
                            onClick={aoIniciarGravacao}
                        >
                            🎙
                        </button>
                    )}

                    {isRecording && (
                        <>
                            <span className="text-danger small fw-semibold">⏺ {recLabel}</span>
                            {/* Botão enviar gravação */}
                            <button
                                type="button"
                                className="gta-hud-btn"
                                style={{ color: "var(--gta-pink)", borderColor: "var(--gta-pink)", fontSize: "0.85rem" }}
                                title="Enviar gravação"
                                aria-label="Enviar gravação"
                                onClick={aoEnviarGravacao}
                            >
                                Enviar
                            </button>
                            {/* Botão cancelar gravação */}
                            <button
                                type="button"
                                className="gta-hud-btn"
                                style={{ color: "var(--gta-purple)", borderColor: "var(--gta-purple)", fontSize: "0.85rem" }}
                                title="Cancelar gravação"
                                aria-label="Cancelar gravação"
                                onClick={aoCancelarGravacao}
                            >
                                Cancelar
                            </button>
                        </>
                    )}
                </div>

                {/* Erros de validação */}
                {imageError !== "" && (
                    <div className="px-3 py-1 small" style={{ color: "var(--gta-pink,#FF2D95)" }} role="alert">{imageError}</div>
                )}
                {audioError !== "" && (
                    <div className="px-3 py-1 small" style={{ color: "var(--gta-pink,#FF2D95)" }} role="alert">{audioError}</div>
                )}

                {/* Indicador de digitação */}
                {typingUsers.length > 0 && (
                    <div className="px-3 py-2 small" style={{ color: "#9ca3af", background: "var(--gta-bg-dark)" }} aria-live="polite">
                        {typingUsers.length > 1
                            ? `${typingUsers.slice(0, -1).join(", ")} e ${typingUsers[typingUsers.length - 1]}`
                            : typingUsers[0]}
                        {typingUsers.length === 1 ? " está digitando..." : " estão digitando..."}
                    </div>
                )}

                {/* Campo de texto */}
                <form className="chat-send-bar d-flex gap-2" onSubmit={aoEnviar}>
                    <input
                        className="form-control chat-input-msg"
                        value={text}
                        onChange={aoAlterarTexto}
                        placeholder="Digite uma mensagem..."
                        maxLength={500}
                        autoFocus
                        disabled={isRecording}
                    />
                    <button
                        className="btn chat-btn-red"
                        type="submit"
                        disabled={!isConnected || isRecording}
                    >
                        Enviar
                    </button>
                </form>

            </div>{/* fim do card */}

            {/* Botão Sair — rodapé, alinhado à direita */}
            <div className="d-flex justify-content-end mt-2">
                <button
                    type="button"
                    className="chat-btn-sair"
                    aria-label="Sair da sala"
                    onClick={aoSair}
                >
                    Sair da sala
                </button>
            </div>

            </div>{/* fim .chat-main */}

            {/* ── Coluna lateral: usuários online (≈25%) ── */}
            <div className="chat-aside">
            <div className="card" style={{ borderRadius: "0.75rem", overflow: "hidden", background: "rgba(18,8,32,0.95)", border: "1px solid rgba(255,45,149,0.3)" }}>
                <div className="card-header chat-header-red">
                    <strong>Online ({online.length})</strong>
                </div>
                <ul className="list-group list-group-flush">
                    {online.length === 0 && (
                        <li className="list-group-item text-muted small" style={{ background: "rgba(18,8,32,0.9)", color: "#9ca3af", borderColor: "rgba(255,45,149,0.15)" }}>Ninguém ainda.</li>
                    )}
                    {online.map(user => {
                        const isMe = user.id === socketRef.current?.id
                        return (
                            <li key={user.id} className="list-group-item py-2 px-3 small" style={{ background: "rgba(18,8,32,0.9)", color: "#e5e7eb", borderColor: "rgba(255,45,149,0.15)" }}>
                                🟢 <strong>{user.name}</strong>{isMe ? " (você)" : ""}
                            </li>
                        )
                    })}
                </ul>
            </div>
            </div>{/* fim .chat-aside */}

        </div>{/* fim .chat-layout */}

        <LoadButton />
        </>
    )
}
