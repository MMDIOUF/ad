// Déclarations de types pour les modules liés à Storybook
declare module '@storybook/react' {
  export * from '@storybook/react/types-6-0';
  export * from '@storybook/react/types-6-0/preset/create-webpack';
}

declare module '@storybook/addon-themes' {
  export * from '@storybook/addon-themes/dist/ts3.9/withThemeByClassName';
  export * from '@storybook/addon-themes/dist/ts3.9/withThemeByDataAttribute';
}

declare module 'storybook-addon-react-router-v6' {
  import { Decorator } from '@storybook/react';
  export const withRouter: () => Decorator;
}

declare module 'msw-storybook-addon' {
  import { Decorator } from '@storybook/react';
  
  export interface MSWParameters {
    msw?: {
      handlers?: any[];
    };
  }

  export function initialize(
    options?: {
      onUnhandledRequest?: 'bypass' | 'error' | 'warn';
    }
  );

  export const mswLoader: any;
  
  export const mswDecorator: Decorator;
  
  export const msw: {
    worker: {
      use: (handlers: any[]) => void;
      resetHandlers: () => void;
      restoreHandlers: () => void;
      listHandlers: () => any[];
    };
  };
}
