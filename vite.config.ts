import { existsSync, readdirSync } from "node:fs";
import { defineConfig } from "vite-plus";
import type { Plugin } from "vite-plus";
import { vitePluginTsMangle } from "@eliasku/ts-mangle/vite-plugin";

const exampleEntries = existsSync("examples")
  ? readdirSync("examples", { recursive: true })
      .filter((name) => name.toString().endsWith(".html"))
      .map((name) => `examples/${name.toString()}`)
  : [];

export default defineConfig(({ command }) => ({
  plugins: [
    // The plugin uses standard Vite types; Vite+ exposes Rolldown plugin types.
    vitePluginTsMangle({
      entrySourceFiles: [],
      tsconfigPath: "tools/tsconfig.lib.json",
      enabled: command === "build",
      // shortcut: dynamic WebGL backend calls lose renamed properties; enable after removing their type erasure.
      useMangler: false,
    }) as Plugin,
  ],
  // Let Rolldown inline const enums across modules; keep per-file transforms in development.
  oxc: command === "build" ? { exclude: /\.ts$/ } : undefined,
  // The upstream checkout is a read-only comparison baseline, not a development entry point.
  optimizeDeps: {
    entries: ["index.html", "testbed/index.html", ...exampleEntries, "tests/browser*.ts"],
  },
  test: {
    include: ["tests/**/*.test.ts"],
    environment: "node",
  },
  lint: {
    ignorePatterns: ["dist/**", "upstream/**", "public/**"],
    options: { typeAware: true, typeCheck: false },
    overrides: [
      {
        // Compile-only fixtures use void to consume type probes and never execute their calls or method assignments.
        files: ["tests/types.ts", "tests/*-types.ts"],
        rules: {
          "no-unused-vars": ["error", { args: "none" }],
          "typescript/no-floating-promises": "off",
          "typescript/no-meaningless-void-operator": "off",
          "typescript/unbound-method": "off",
          "typescript/no-this-alias": "off",
        },
      },
      {
        // The listener loop binds `this._listenCallback` explicitly to itself, matching upstream.
        files: ["src/addons/libs/lil-gui/Controller.ts"],
        rules: { "typescript/unbound-method": "off" },
      },
      {
        // Callbacks are constructor-bound; binary readers explicitly supply their DataView receiver.
        files: [
          "src/renderers/webgl/WebGLAnimation.ts",
          "src/renderers/webgl/WebGLEnvironments.ts",
          "src/renderers/webgl/WebGLGeometries.ts",
          "src/renderers/webgl/WebGLObjects.ts",
          "src/renderers/webgl/WebGLShadowMap.ts",
          "src/renderers/webgl/WebGLTextures.ts",
          "src/renderers/webgl/WebGLUniformsGroups.ts",
          "src/addons/loaders/PLYLoader.ts",
          "src/addons/offscreen/scene.ts",
          "src/addons/physics/AmmoPhysics.ts",
          "src/addons/physics/JoltPhysics.ts",
          "src/addons/physics/RapierPhysics.ts",
          "testbed/assets.ts",
          "examples/gpgpu-bird-simulation.ts",
          "examples/materials-blending-common.ts",
          "examples/webgl_materials_blending.ts",
          "examples/webgl_materials_blending_custom.ts",
          "tests/browser.ts",
          "tests/browser-output.ts",
          "tests/browser-shadow.ts",
          "tests/stateful-classes.test.ts",
        ],
        rules: { "typescript/unbound-method": "off" },
      },
    ],
  },
  fmt: {
    // Keep copied fonts and vendor runtimes byte-identical to their licensed upstream sources.
    ignorePatterns: ["upstream/**", "dist/**", "examples/fonts/**", "public/**", "pnpm-lock.yaml"],
    printWidth: 120,
    sortPackageJson: false,
  },
  build: {
    rolldownOptions: {
      input: ["index.html", "testbed/index.html", ...exampleEntries],
      external: [
        // exclude transpiling source code from /upstream/ directory
        /^\/upstream\/.*/,
      ],
    },
    assetsDir: "",
    assetsInlineLimit: 0,
  },
}));
