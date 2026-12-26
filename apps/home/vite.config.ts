import { cloudflare } from "@cloudflare/vite-plugin"
import { imagesOptimizer } from "@vinext/cloudflare/images/images-optimizer"
import { defineConfig } from "vite"
import vinext from "vinext"

export default defineConfig({
  // Lets the local preview answer as the production hosts, to test redirects.
  preview: { allowedHosts: ["onimisea.com", "www.onimisea.com"] },
  plugins: [
    // Resizes next/image requests through the Cloudflare Images binding.
    vinext({ images: { optimizer: imagesOptimizer() } }),
    cloudflare({
      viteEnvironment: {
        name: "rsc",
        childEnvironments: ["ssr"],
      },
    }),
  ],
})
