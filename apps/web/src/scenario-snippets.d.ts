/** Served by vite/scenario-snippets.ts: the highlighted code regions per scenario path. */
declare module 'virtual:scenario-snippets' {
  export interface Snippet {
    /** Repository-relative path of the source file. */
    file: string;
    /** 1-based first and last line shown. */
    start: number;
    end: number;
    /** Shiki's HTML, colored through the --code-* custom properties in src/ui.css. */
    html: string;
  }
  export const SNIPPETS: Record<string, Snippet[]>;
}
