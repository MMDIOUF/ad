/// <reference types="vite/client" />

// Déclarations pour les modules CSS
interface CSSModule {
  [key: string]: string;
}

declare module '*.module.css' {
  const classes: CSSModule;
  export default classes;
}

declare module '*.module.scss' {
  const classes: CSSModule;
  export default classes;
}

declare module '*.module.sass' {
  const classes: CSSModule;
  export default classes;
}

// Déclarations pour les fichiers d'images
interface StaticImageData {
  src: string;
  height: number;
  width: number;
  blurDataURL?: string;
  blurWidth?: number;
  blurHeight?: number;
}

declare module '*.png' {
  const content: StaticImageData;
  export default content;
}

declare module '*.jpg' {
  const content: StaticImageData;
  export default content;
}

declare module '*.jpeg' {
  const content: StaticImageData;
  export default content;
}

declare module '*.gif' {
  const content: StaticImageData;
  export default content;
}

declare module '*.svg' {
  const content: React.FC<React.SVGProps<SVGSVGElement>>;
  export default content;
}

// Déclarations pour les fichiers de police
declare module '*.woff' {
  const content: string;
  export default content;
}

declare module '*.woff2' {
  const content: string;
  export default content;
}

declare module '*.ttf' {
  const content: string;
  export default content;
}

declare module '*.eot' {
  const content: string;
  export default content;
}

// Déclarations pour les fichiers de données
declare module '*.json' {
  const content: any;
  export default content;
}

// Déclarations pour les variables d'environnement
interface ImportMetaEnv {
  readonly VITE_API_URL: string;
  readonly VITE_APP_NAME: string;
  // Ajoutez d'autres variables d'environnement ici
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
