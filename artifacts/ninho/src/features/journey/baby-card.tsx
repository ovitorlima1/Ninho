import { type ServerBaby } from "@/lib/api";
import { babyAgeLabel, todayIso } from "@/lib/baby-age";

/** Bloco do Início depois do nascimento (mockup 05): nome e idade pela data civil. */
export function BabyCard({ baby }: { baby: ServerBaby }) {
  return (
    <section className="baby-card" aria-labelledby="baby-card-title" data-testid="baby-card">
      <span className="eyebrow">Seu bebê</span>
      <h2 className="baby-card-title" id="baby-card-title">Olá, {baby.displayName}!</h2>
      <p className="baby-card-age">{babyAgeLabel(baby.birthDate, todayIso())}</p>
    </section>
  );
}
