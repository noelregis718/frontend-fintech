import tailwindcssAnimate from "tailwindcss-animate"

// Flatten color palette to create CSS variables
const flattenColorPalette = (colors) => {
  const result = {};
  const flatten = (obj, prefix = '') => {
    Object.keys(obj).forEach(key => {
      const value = obj[key];
      const newKey = prefix ? `${prefix}-${key}` : key;
      if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
        flatten(value, newKey);
      } else {
        result[newKey] = value;
      }
    });
  };
  flatten(colors);
  return result;
};

// This plugin adds each Tailwind color as a global CSS variable
function addVariablesForColors({ addBase, theme }) {
  let allColors = flattenColorPalette(theme("colors"));
  let newVars = Object.fromEntries(
    Object.entries(allColors).map(([key, val]) => [`--${key}`, val])
  );

  addBase({
    ":root": newVars,
  });
}

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: [
    './src/**/*.{js,jsx}',
    './public/index.html',
  ],
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      colors: {
        // Use rgb(vars) because the CSS variables in `src/index.css` are defined as "R G B"
        border: "rgb(var(--border))",
        input: "rgb(var(--input))",
        ring: "rgb(var(--ring))",
        background: "rgb(var(--background))",
        foreground: "rgb(var(--foreground))",
        primary: {
          DEFAULT: "rgb(var(--primary))",
          foreground: "rgb(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "rgb(var(--secondary))",
          foreground: "rgb(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "rgb(var(--destructive))",
          foreground: "rgb(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "rgb(var(--muted))",
          foreground: "rgb(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "rgb(var(--accent))",
          foreground: "rgb(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "rgb(var(--popover))",
          foreground: "rgb(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "rgb(var(--card))",
          foreground: "rgb(var(--card-foreground))",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      keyframes: {
        "accordion-down": {
          from: { height: 0 },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: 0 },
        },
        "marquee": {
          from: { transform: "translateX(0)" },
          to: { transform: "translateX(-100%)" },
        },
        "marquee-vertical": {
          from: { transform: "translateY(0)" },
          to: { transform: "translateY(-100%)" },
        },
        "fade-in-up": {
          from: {
            opacity: "0",
            transform: "translateY(30px)",
          },
          to: {
            opacity: "1",
            transform: "translateY(0)",
          },
        },
        "aurora": {
          from: {
            backgroundPosition: "50% 50%, 50% 50%",
          },
          to: {
            backgroundPosition: "350% 50%, 350% 50%",
          },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        "marquee": "marquee var(--duration) linear infinite",
        "marquee-vertical": "marquee-vertical var(--duration) linear infinite",
        "fade-in-up": "fade-in-up 0.6s ease-out",
        "aurora": "aurora 60s linear infinite",
      },
    },
  },
  plugins: [
    tailwindcssAnimate,
    addVariablesForColors,
    // Provide explicit utilities that map to the project's CSS variables so
    // classes like `bg-background` or `border-input` exist for @apply and
    // for any static class names used in JSX. This avoids "unknown utility"
    // errors when Tailwind's parser can't otherwise resolve custom tokens.
    function ({ addUtilities }) {
      const newUtilities = {
        '.bg-background': { 'background-color': 'rgb(var(--background))' },
        '.text-foreground': { color: 'rgb(var(--foreground))' },
        '.border-input': { 'border-color': 'rgb(var(--input))' },
        '.border-border': { 'border-color': 'rgb(var(--border))' },
        '.bg-accent': { 'background-color': 'rgb(var(--accent))' },
        '.text-muted-foreground': { color: 'rgb(var(--muted-foreground))' },
        '.ring-ring': { '--tw-ring-color': 'rgb(var(--ring))' },
        '.ring-offset-background': { '--tw-ring-offset-color': 'rgb(var(--background))' },
      }

      addUtilities(newUtilities, { variants: ['responsive', 'hover', 'focus'] })
    },
  ],
}
