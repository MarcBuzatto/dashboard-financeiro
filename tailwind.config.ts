import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Paleta definida na seção 9.1 da especificação
        primary: {
          DEFAULT: "#1A56DB",
          dark: "#1E429F",
          light: "#3F83F8",
        },
        surface: "#FFFFFF",
        canvas: "#F8FAFC",
        ink: {
          DEFAULT: "#1E293B",
          muted: "#64748B",
        },
        success: "#16A34A",
        warning: "#D97706",
        danger: "#DC2626",
        // Cores de status de venda (seção 4.3)
        status: {
          pedido: "#2563EB", // azul
          pago: "#D97706", // amarelo/laranja
          repassado: "#7C3AED", // roxo
          entregue: "#16A34A", // verde
          cancelado: "#DC2626", // vermelho
          problema: "#EA580C", // laranja
        },
      },
      minHeight: {
        touch: "48px",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
export default config;
