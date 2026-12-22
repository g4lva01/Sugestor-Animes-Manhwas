import { useRef, useState } from "react";

interface SearchBarProps {
  query: string;
  onQueryChange: (value: string) => void;
  onSubmit: (value: string) => void;
  loading: boolean;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognition(): SpeechRecognitionCtor | null {
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export function SearchBar({
  query,
  onQueryChange,
  onSubmit,
  loading,
}: SearchBarProps) {
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const speechSupported = Boolean(getSpeechRecognition());

  function toggleVoice() {
    const SpeechRec = getSpeechRecognition();
    if (!SpeechRec) return;

    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const recognition = new SpeechRec();
    recognition.lang = "pt-BR";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript ?? "";
      if (transcript) {
        onQueryChange(transcript);
        onSubmit(transcript);
      }
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);

    recognitionRef.current = recognition;
    setListening(true);
    recognition.start();
  }

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!query.trim() || loading) return;
    onSubmit(query.trim());
  }

  return (
    <form className="search-bar" onSubmit={handleFormSubmit}>
      <input
        type="text"
        value={query}
        onChange={(e) => onQueryChange(e.target.value)}
        placeholder='Ex.: "algo parecido com solo leveling sem romance"'
        aria-label="Descreva a vibe, anime ou manhwa"
        disabled={loading}
      />
      {speechSupported && (
        <button
          type="button"
          className={`mic-btn ${listening ? "is-listening" : ""}`}
          onClick={toggleVoice}
          disabled={loading}
          title={listening ? "Parar gravação" : "Buscar por voz"}
        >
          {listening ? "Ouvindo..." : "Voz"}
        </button>
      )}
      <button type="submit" disabled={loading || !query.trim()}>
        {loading ? "Buscando..." : "Recomendar"}
      </button>
    </form>
  );
}