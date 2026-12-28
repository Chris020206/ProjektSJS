import type { Template } from "@/lib/state";
import type { Cv } from "@/lib/types";

export function CvView({ cv, template }: { cv: Cv; template: Template }) {
  const contact = [cv.epost, cv.telefon, cv.ort, ...cv.lankar].filter(Boolean);
  const header = (
    <header>
      <h1>{cv.namn || "Ditt namn"}</h1>
      {cv.titel && <p className="role">{cv.titel}</p>}
      {contact.length > 0 && <ul className="contact">{contact.map((c, i) => <li key={i}>{c}</li>)}</ul>}
    </header>
  );
  const main = (
    <div className="main">
      {cv.sammanfattning && <section><h2>Profil</h2><p>{cv.sammanfattning}</p></section>}
      {cv.erfarenhet.length > 0 && (
        <section>
          <h2>Arbetslivserfarenhet</h2>
          {cv.erfarenhet.map((e, i) => (
            <article key={i}>
              <h3>{e.roll}<span>{e.period}</span></h3>
              <p className="sub">{[e.arbetsgivare, e.ort].filter(Boolean).join(", ")}</p>
              {e.punkter.length > 0 && <ul>{e.punkter.map((t, n) => <li key={n}>{t}</li>)}</ul>}
            </article>
          ))}
        </section>
      )}
      {cv.utbildning.length > 0 && (
        <section>
          <h2>Utbildning</h2>
          {cv.utbildning.map((u, i) => (
            <article key={i}>
              <h3>{u.namn}<span>{u.period}</span></h3>
              <p className="sub">{u.skola}</p>
              {u.detaljer && <p>{u.detaljer}</p>}
            </article>
          ))}
        </section>
      )}
    </div>
  );
  const side = (
    <div className="side">
      {cv.kompetenser.length > 0 && (
        <section><h2>Kompetenser</h2><ul className="skills">{cv.kompetenser.map((k, i) => <li key={i}>{k}</li>)}</ul></section>
      )}
      {cv.sprak.length > 0 && (
        <section><h2>Språk</h2><ul className="plain">{cv.sprak.map((s, i) => <li key={i}>{[s.sprak, s.niva].filter(Boolean).join(", ")}</li>)}</ul></section>
      )}
      {cv.ovrigt.map((o, i) => (
        <section key={i}><h2>{o.rubrik}</h2><ul className="plain">{o.punkter.map((t, n) => <li key={n}>{t}</li>)}</ul></section>
      ))}
    </div>
  );
  return <div className={`sheet cv ${template}`}>{header}<div className="body">{main}{side}</div></div>;
}
