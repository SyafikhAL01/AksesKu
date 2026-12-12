import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AksesKu",
  description: "Platform aksesibilitas web untuk mahasiswa tunanetra dan tunarungu",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="bg-bg text-text antialiased">
        <div className="mx-auto min-h-dvh w-full max-w-[430px] px-4 py-4 sm:max-w-[600px] md:max-w-[768px] lg:max-w-[900px]">
          {children}
        </div>
      </body>
    </html>
  );
}
