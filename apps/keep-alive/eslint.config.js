import { config } from "@workspace/eslint-config/base"
import { globalIgnores } from "eslint/config"

export default [...config, globalIgnores([".cloudflare/**", ".wrangler/**"])]
