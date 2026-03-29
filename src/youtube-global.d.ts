export {};

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }

  /** Minimalūs tipai YouTube IFrame Player API (runtime įkeliamas globalus `YT`). */
  interface YTNamespace {
    Player: new (
      container: string | HTMLElement,
      options: YTPlayerConstructorOptions
    ) => YTPlayerInstance;
    PlayerState: YTPlayerStateConst;
  }

  interface YTPlayerStateConst {
    readonly UNSTARTED: -1;
    readonly ENDED: 0;
    readonly PLAYING: 1;
    readonly PAUSED: 2;
    readonly BUFFERING: 3;
    readonly CUED: 5;
  }

  interface YTPlayerConstructorOptions {
    videoId?: string;
    height?: string;
    width?: string;
    playerVars?: Record<string, string | number | undefined>;
    events?: {
      onReady?: (event: { target: YTPlayerInstance }) => void;
      onStateChange?: (event: { data: number; target: YTPlayerInstance }) => void;
    };
  }

  interface YTPlayerInstance {
    destroy(): void;
    playVideo(): void;
    pauseVideo(): void;
    seekTo(seconds: number, allowSeekAhead?: boolean): void;
    setVolume(volume: number): void;
    getVolume(): number;
    getCurrentTime(): number;
    getPlayerState(): number;
    loadVideoById(
      spec: string | { videoId: string; startSeconds?: number; endSeconds?: number }
    ): void;
    cueVideoById(
      spec: string | { videoId: string; startSeconds?: number; endSeconds?: number }
    ): void;
  }
}
