"use client";

import type { MermaidConfig } from "mermaid";

type MermaidLibrary = typeof import("mermaid").default;

let mermaidLibrary: Promise<MermaidLibrary> | undefined;
// Mermaid keeps one global configuration; this is the one it was last given.
let activeConfig: MermaidConfig | undefined;

/**
 * Mermaid is imported on the first render, so a page that never draws a
 * diagram never downloads it. A failed import is not remembered: the next
 * render tries again.
 */
const loadMermaid = (): Promise<MermaidLibrary> => {
  mermaidLibrary ??= import("mermaid").then(
    (module) => module.default,
    (error: unknown) => {
      mermaidLibrary = undefined;
      throw error;
    }
  );
  return mermaidLibrary;
};

/**
 * Mermaid instance interface
 */
export interface MermaidInstance {
  /**
   * Set the configuration of the next renders. Mermaid itself is loaded and
   * configured when a diagram is rendered.
   */
  initialize: (config: MermaidConfig) => void;
  render: (id: string, source: string) => Promise<{ svg: string }>;
}

/**
 * Plugin for diagram rendering (Mermaid)
 */
export interface DiagramPlugin {
  /**
   * Get the mermaid instance (initialized with optional config)
   */
  getMermaid: (config?: MermaidConfig) => MermaidInstance;
  /**
   * Language identifier for code blocks
   */
  language: string;
  name: "mermaid";
  type: "diagram";
}

/**
 * Options for creating a Mermaid plugin
 */
export interface MermaidPluginOptions {
  /**
   * Default Mermaid configuration
   */
  config?: MermaidConfig | undefined;

  /**
   * Use Mermaid's native theme and font defaults
   */
  useMermaidDefaults?: boolean | undefined;
}

/**
 * Create a Mermaid plugin with optional configuration
 */
export function createMermaidPlugin(
  options: MermaidPluginOptions = {}
): DiagramPlugin {
  const defaultConfig: MermaidConfig = {
    startOnLoad: false,
    securityLevel: "strict",
    suppressErrorRendering: true,
    ...(options.useMermaidDefaults
      ? {}
      : {
          theme: "default",
          fontFamily: "monospace",
        }),
  };
  let currentConfig: MermaidConfig = { ...defaultConfig, ...options.config };

  const mermaidInstance: MermaidInstance = {
    initialize(config: MermaidConfig) {
      currentConfig = { ...defaultConfig, ...options.config, ...config };
    },
    async render(id: string, source: string) {
      const config = currentConfig;
      const mermaidLib = await loadMermaid();
      if (activeConfig !== config) {
        mermaidLib.initialize(config);
        activeConfig = config;
      }
      return await mermaidLib.render(id, source);
    },
  };

  return {
    name: "mermaid",
    type: "diagram",
    language: "mermaid",
    getMermaid(config?: MermaidConfig) {
      if (config) {
        mermaidInstance.initialize(config);
      }
      return mermaidInstance;
    },
  };
}

/**
 * Pre-configured Mermaid plugin with default settings
 */
export const mermaid = createMermaidPlugin();

// Re-export MermaidConfig for convenience
export type { MermaidConfig } from "mermaid";
