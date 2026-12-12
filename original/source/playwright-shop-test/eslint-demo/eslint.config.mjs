// import js from "@eslint/js";
// import globals from "globals";
// import { defineConfig } from "eslint/config";

// export default defineConfig([
//   { files: ["**/*.{js,mjs,cjs}"], plugins: { js }, extends: ["js/recommended"], languageOptions: { globals: globals.browser } },
// ]);



import js from "@eslint/js"; 

export default [ 

  js.configs.recommended,  

  { 

    files: ["**/*.js"], 

    languageOptions: { 

      ecmaVersion: "latest", 

      sourceType: "module", 

      globals: { 

        console: "readonly", 

      }, 

    }, 

    rules: { 

      semi: ["error", "always"],          

      "no-var": "warn",                   

      "no-extra-parens": "warn",          

      "no-unused-vars": "warn",           

    }, 

  }, 

]; 