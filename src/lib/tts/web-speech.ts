export type WebSpeechOptions = {
  lang?: string;
  rate?: number;
};

/**
 * Speak text using the browser SpeechSynthesis API (fallback when Kokoro cannot run).
 */
export function speakWebSpeech(text: string, options?: WebSpeechOptions): Promise<void> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !window.speechSynthesis) {
      reject(new Error("Speech synthesis not available"));
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = options?.lang ?? "en-US";
    utterance.rate = options?.rate ?? 1;
    utterance.onend = () => resolve();
    utterance.onerror = (e) => reject(new Error(e.error ?? "speech synthesis error"));
    window.speechSynthesis.speak(utterance);
  });
}

export function cancelWebSpeech(): void {
  if (typeof window !== "undefined" && window.speechSynthesis) {
    window.speechSynthesis.cancel();
  }
}

export function pauseWebSpeech(): void {
  if (typeof window !== "undefined" && window.speechSynthesis) {
    window.speechSynthesis.pause();
  }
}

export function resumeWebSpeech(): void {
  if (typeof window !== "undefined" && window.speechSynthesis) {
    window.speechSynthesis.resume();
  }
}
