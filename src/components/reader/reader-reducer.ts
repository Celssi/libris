import type { TtsPhase } from "@/components/reader-tts-controls";
import type { ReaderFontFamily, ReaderTheme } from "@/lib/types";

export type ReaderUiState = {
  readerTheme: ReaderTheme;
  fontSize: number;
  fontFamily: ReaderFontFamily;
  bionic: boolean;
  bookmarksOpen: boolean;
  ttsPhase: TtsPhase;
  ttsStatusLine: string | null;
  readProgress: number | null;
};

export type ReaderUiAction =
  | { type: "setTheme"; theme: ReaderTheme }
  | { type: "setFontSize"; size: number }
  | { type: "setFontFamily"; family: ReaderFontFamily }
  | { type: "setBionic"; enabled: boolean }
  | { type: "toggleBookmarks" }
  | { type: "setBookmarksOpen"; open: boolean }
  | { type: "setTtsStatus"; phase: TtsPhase; line: string | null }
  | { type: "setReadProgress"; progress: number | null }
  | {
      type: "applySettings";
      settings: {
        readerTheme?: ReaderTheme;
        readerFontSize?: number;
        readerFontFamily?: ReaderFontFamily;
        readerBionic?: boolean;
      };
    };

export const initialReaderUiState: ReaderUiState = {
  readerTheme: "light",
  fontSize: 100,
  fontFamily: "serif",
  bionic: true,
  bookmarksOpen: false,
  ttsPhase: "idle",
  ttsStatusLine: null,
  readProgress: null,
};

export function readerUiReducer(state: ReaderUiState, action: ReaderUiAction): ReaderUiState {
  switch (action.type) {
    case "setTheme":
      return { ...state, readerTheme: action.theme };
    case "setFontSize":
      return { ...state, fontSize: action.size };
    case "setFontFamily":
      return { ...state, fontFamily: action.family };
    case "setBionic":
      return { ...state, bionic: action.enabled };
    case "toggleBookmarks":
      return { ...state, bookmarksOpen: !state.bookmarksOpen };
    case "setBookmarksOpen":
      return { ...state, bookmarksOpen: action.open };
    case "setTtsStatus":
      return { ...state, ttsPhase: action.phase, ttsStatusLine: action.line };
    case "setReadProgress":
      return { ...state, readProgress: action.progress };
    case "applySettings":
      return {
        ...state,
        ...(action.settings.readerTheme ? { readerTheme: action.settings.readerTheme } : {}),
        ...(typeof action.settings.readerFontSize === "number"
          ? { fontSize: action.settings.readerFontSize }
          : {}),
        ...(action.settings.readerFontFamily
          ? { fontFamily: action.settings.readerFontFamily }
          : {}),
        ...(typeof action.settings.readerBionic === "boolean"
          ? { bionic: action.settings.readerBionic }
          : {}),
      };
    default:
      return state;
  }
}
