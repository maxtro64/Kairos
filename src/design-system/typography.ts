// Typography styles definition
export const typography = {
  fontFamily: "var(--font-sans), system-ui, sans-serif",
  headingXL: {
    fontSize: "2.25rem", // 36px
    lineHeight: "2.75rem",
    fontWeight: "800",
  },
  headingLG: {
    fontSize: "1.75rem", // 28px
    lineHeight: "2.25rem",
    fontWeight: "700",
  },
  headingMD: {
    fontSize: "1.25rem", // 20px
    lineHeight: "1.75rem",
    fontWeight: "600",
  },
  body: {
    fontSize: "0.875rem", // 14px
    lineHeight: "1.25rem",
    fontWeight: "400",
  },
  caption: {
    fontSize: "0.75rem", // 12px
    lineHeight: "1rem",
    fontWeight: "500",
  },
};
export type Typography = typeof typography;
