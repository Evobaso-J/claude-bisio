/** A portrait as terminal cells: `cells` is a Raster's packed payload. */
export type Art = { columns: number; rows: number; cells: string }

/** A drawn portrait: terminal cells plus the PNG (base64) other surfaces show as an Image. */
export type Portrait = Art & { png: string; alt: string }

export type LayoutKind = 'side' | 'stacked' | 'solo'

/** A banner ready to draw: the welcome one, or one /bisio placed. */
export type Banner = {
  layout: LayoutKind
  art: Portrait
  /** The figlet titles' lines; empty in the solo layout. */
  claudeCode: string[]
  bisio: string[]
  /** The Bisiodex line and its left padding; null on the first launch or with the counter off. */
  dex: { text: string; pad: number; isNew: boolean } | null
  /** file:// URL of the Hall of Fame, on the launch that completed the dex. */
  hallOfFame: string | null
}

/** A /claudiosay row: a small portrait and the bubble beside it. */
export type Say = { art: Portrait; bubble: string[] }

export type Row = { kind: 'banner'; banner: Banner } | { kind: 'say'; say: Say }

declare module 'claude-code' {
  interface PluginState {
    bisio: {
      /** The welcome banner, null until rendered (or when it missed). */
      welcome: Shaped<Banner | null>
      /** Rows /bisio and /claudiosay placed, by place id. */
      rows: Shaped<Record<string, Row>>
    }
  }
}
