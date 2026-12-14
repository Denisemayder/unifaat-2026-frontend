import { useEffect, useRef, useState } from "react"
import type { ChangeEvent } from "react"

type AudioPlayerProps = {
    src: string
    filename: string
    isMine: boolean
    className?: string
}

function formatDuration(s: number): string {
    if (!isFinite(s) || isNaN(s)) return "--:--"
    const mins = Math.floor(s / 60)
    const secs = Math.floor(s % 60)
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`
}

export function AudioPlayer({ src, filename, isMine, className }: AudioPlayerProps) {
    const [isPlaying,    setIsPlaying]    = useState(false)
    const [currentTime,  setCurrentTime]  = useState(0)
    const [duration,     setDuration]     = useState(0)
    const [isMutedAudio, setIsMutedAudio] = useState(false)
    const [volume,       setVolume]       = useState(1)

    const audioRef = useRef<HTMLAudioElement>(null)

    // Limpar ao desmontar
    useEffect(() => {
        const audio = audioRef.current
        if (!audio) return
        return () => {
            audio.pause()
        }
    }, [])

    function aoTogglePlay() {
        const audio = audioRef.current
        if (!audio) return
        if (isPlaying) {
            audio.pause()
            setIsPlaying(false)
            return
        }
        audio.play().catch(() => undefined)
        setIsPlaying(true)
    }

    function aoTimeUpdate() {
        const audio = audioRef.current
        if (!audio) return
        setCurrentTime(audio.currentTime)
    }

    function aoLoadedMetadata() {
        const audio = audioRef.current
        if (!audio) return
        setDuration(audio.duration)
    }

    function aoEnded() {
        setIsPlaying(false)
        setCurrentTime(0)
        const audio = audioRef.current
        if (!audio) return
        audio.currentTime = 0
    }

    function aoSeek(event: ChangeEvent<HTMLInputElement>) {
        const audio = audioRef.current
        if (!audio) return
        const time = Number(event.target.value)
        audio.currentTime = time
        setCurrentTime(time)
    }

    function aoVolume(event: ChangeEvent<HTMLInputElement>) {
        const audio = audioRef.current
        if (!audio) return
        const vol = Number(event.target.value)
        audio.volume = vol
        setVolume(vol)
        setIsMutedAudio(vol === 0)
    }

    function aoToggleMuteAudio() {
        const audio = audioRef.current
        if (!audio) return
        if (isMutedAudio) {
            const restored = volume > 0 ? volume : 0.5
            audio.volume = restored
            setVolume(restored)
            setIsMutedAudio(false)
            return
        }
        audio.volume = 0
        setIsMutedAudio(true)
    }

    const label    = isMine ? "📻 Enviado" : "📻 Rádio Vice City"
    const playIcon = isPlaying ? "⏸" : "▶"
    const muteIcon = isMutedAudio ? "🔇" : "🔊"

    return (
        <div
            className={className}
            style={{
                background: "var(--gta-bg-dark,#121212)",
                border: "1.5px solid var(--gta-teal,#00D9E8)",
                borderRadius: "12px",
                padding: "10px 14px",
                minWidth: "240px",
                maxWidth: "320px",
            }}
        >
            {/* Hidden audio element */}
            <audio
                ref={audioRef}
                preload="metadata"
                src={src}
                onTimeUpdate={aoTimeUpdate}
                onLoadedMetadata={aoLoadedMetadata}
                onEnded={aoEnded}
            />

            {/* Label */}
            <div style={{ fontSize: "0.72rem", color: "var(--gta-teal,#00D9E8)", marginBottom: "6px", fontWeight: 600 }}>
                {label} · {filename}
            </div>

            {/* Controls row */}
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                {/* Play/Pause */}
                <button
                    type="button"
                    onClick={aoTogglePlay}
                    aria-label={isPlaying ? "Pausar" : "Reproduzir"}
                    style={{
                        background: "none",
                        border: "1.5px solid var(--gta-pink,#FF2D95)",
                        borderRadius: "50%",
                        width: "32px",
                        height: "32px",
                        color: "var(--gta-pink,#FF2D95)",
                        fontSize: "0.9rem",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                    }}
                >
                    {playIcon}
                </button>

                {/* Seek bar */}
                <input
                    type="range"
                    min={0}
                    max={duration > 0 ? duration : 100}
                    step={0.1}
                    value={currentTime}
                    onChange={aoSeek}
                    aria-label="Posição do áudio"
                    style={{ flex: 1, accentColor: "var(--gta-teal,#00D9E8)", height: "4px" }}
                />

                {/* Time */}
                <span style={{ fontSize: "0.68rem", color: "#9ca3af", flexShrink: 0, fontVariantNumeric: "tabular-nums" }}>
                    {formatDuration(currentTime)}/{formatDuration(duration)}
                </span>
            </div>

            {/* Volume row */}
            <div style={{ display: "flex", alignItems: "center", gap: "6px", marginTop: "6px" }}>
                <button
                    type="button"
                    onClick={aoToggleMuteAudio}
                    aria-label={isMutedAudio ? "Reativar som" : "Silenciar"}
                    style={{
                        background: "none",
                        border: "none",
                        fontSize: "0.9rem",
                        cursor: "pointer",
                        color: "#9ca3af",
                        padding: 0,
                        lineHeight: 1,
                        flexShrink: 0,
                    }}
                >
                    {muteIcon}
                </button>
                <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={isMutedAudio ? 0 : volume}
                    onChange={aoVolume}
                    aria-label="Volume"
                    style={{ width: "80px", accentColor: "var(--gta-pink,#FF2D95)", height: "3px" }}
                />
                <span style={{ fontSize: "0.68rem", color: "#9ca3af", flexShrink: 0 }}>
                    {Math.round((isMutedAudio ? 0 : volume) * 100)}%
                </span>
            </div>
        </div>
    )
}
