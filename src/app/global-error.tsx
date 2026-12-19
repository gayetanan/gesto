"use client";

/**
 * Dènye filè sekirite: erè nan layout rasin lan menm. Li ranplase <html> la, kidonk
 * pa gen I18nProvider isit la: tèks yo ekri dirèkteman (kreyòl / français / english).
 */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="ht">
      <body style={{ fontFamily: "sans-serif", display: "grid", placeItems: "center", minHeight: "100vh", margin: 0 }}>
        <div role="alert" style={{ textAlign: "center", maxWidth: 420 }}>
          <p>Gen yon pwoblèm ki rive. · Une erreur est survenue. · Something went wrong.</p>
          {error.digest && <p style={{ fontSize: 12, color: "#666" }}>Ref: {error.digest}</p>}
          <button onClick={() => reset()}>Eseye ankò · Réessayer · Try again</button>
        </div>
      </body>
    </html>
  );
}
