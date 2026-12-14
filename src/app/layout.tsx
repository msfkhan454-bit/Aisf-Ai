import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Asif AI | AI assistant",
  description: "Asif AI is an AI assistant powered by Groq.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
