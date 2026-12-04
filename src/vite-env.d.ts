/// <reference types="vite/client" />

declare const __BUILD_COMMIT__: string;
declare const __BUILD_TIME__: string;

declare module 'virtual:post-index' {
  const index: import('./post-parse.js').PostIndex;
  export default index;
}
