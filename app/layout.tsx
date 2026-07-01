import type { Metadata } from "next";
import "./styles.css";

export const metadata: Metadata = {
  title: "Pay me maybe",
  description: "Invoice follow-up operations console"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
