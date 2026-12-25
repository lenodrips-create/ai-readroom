import vitals from "eslint-config-next/core-web-vitals";
import typescript from "eslint-config-next/typescript";

const config = [...vitals, ...typescript, { ignores: [".next/**", "node_modules/**", "supabase/functions/**", "next-env.d.ts"] }];
export default config;
