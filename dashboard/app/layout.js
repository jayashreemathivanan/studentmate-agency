import "./globals.css";

export const metadata = {
  title: "StudentMate Boss Command Center",
  description: "AI-powered international student support agency",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
