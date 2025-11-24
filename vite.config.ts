import { defineConfig } from "vite";
import solid from "vite-plugin-solid";
import solidSvg from "vite-plugin-solid-svg";
import preload from "vite-plugin-preload";
import arraybuffer from "vite-plugin-arraybuffer";

export default defineConfig({
  plugins: [
    solid(),
    solidSvg({
      defaultAsComponent: false,
      svgo: {
        enabled: true,
        svgoConfig: {
          plugins: [
            {
              name: "preset-default",
              params: {
                overrides: {
                  removeViewBox: false,
                },
              },
            },
          ],
        },
      },
    }),
    preload(),
    arraybuffer(),
  ],
  assetsInclude: ["**/*.aff", "**/*.dic"],
  worker: {},
  server: { allowedHosts: true },
  esbuild: {
    supported: {
      "top-level-await": true,
    },
  },
});
