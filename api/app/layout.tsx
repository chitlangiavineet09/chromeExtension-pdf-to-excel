export const metadata = {
  title: 'ZetOCR API',
  description: 'Serverless API for PDF to Excel conversion',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
