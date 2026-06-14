export default function Home() {
  return (
    <div style={{ padding: '2rem', fontFamily: 'system-ui' }}>
      <h1>ZetOCR API</h1>
      <p>Serverless API for PDF to Excel conversion</p>
      <p>
        <a href="/api/health">Health Check</a>
      </p>
    </div>
  );
}
