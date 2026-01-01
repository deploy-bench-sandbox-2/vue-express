import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";

const DEFAULT_API_URL = "http://localhost:8080";

function healthFile() {
  let apiUrl = DEFAULT_API_URL;
  return {
    name: "health-file",
    configResolved(config) {
      apiUrl = config.env.VITE_API_URL || DEFAULT_API_URL;
    },
    generateBundle() {
      this.emitFile({
        type: "asset",
        fileName: "health.json",
        source: JSON.stringify({ app: "vue-express-web", status: "ok", api_url: apiUrl }),
      });
    },
  };
}

export default defineConfig({
  plugins: [vue(), healthFile()],
});
