import { useState } from "react";
import { Baby, PencilLine, RotateCcw } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useLocation, useSearch } from "wouter";
import { endJourney, registerBirth, resumeJourney, type ServerJourney, type Workspace } from "@/lib/api";
import { babyAgeLabel, todayIso } from "@/lib/baby-age";
import { formatDate } from "@/lib/format";
import { BirthDialog } from "@/features/journey/birth-dialog";
import { EndJourneyDialog } from "@/features/journey/end-journey-dialog";
import { getFriendlyErrorMessage } from "@/lib/errors";

/** Abrir o Perfil com o registro já aberto (vem do aviso de chegada). */
export const OPEN_BIRTH_PATH = "/profile?nascimento=1";

const grams = (value: number) => `${value.toLocaleString("pt-BR")} g`;
const centimeters = (value: number) => `${value.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} cm`;

/**
 * Seção "Nascimento" do Perfil (JF-01, JF-14): registrar quando o bebê chega e
 * corrigir os dados depois. A resposta da API atualiza o cache do workspace.
 */
export function BirthSection({
  userId, journey, suggestedName, onRegistered,
}: {
  userId: string;
  journey: ServerJourney | null;
  suggestedName: string | null;
  onRegistered: (message: string) => void;
}) {
  const qc = useQueryClient();
  const [location, setLocation] = useLocation();
  const search = useSearch();
  const baby = journey?.status === "born" ? journey.baby : null;
  const canRegister = !journey || journey.status === "gestating";
  const [open, setOpen] = useState(() => canRegister && new URLSearchParams(search).has("nascimento"));
  const [ending, setEnding] = useState(false);
  const [resuming, setResuming] = useState(false);
  const [resumeError, setResumeError] = useState<string | null>(null);

  const store = (updated: ServerJourney) =>
    qc.setQueryData<Workspace>(["workspace", userId], (old) => old ? { ...old, journey: updated } : old);

  const close = () => {
    setOpen(false);
    if (search) setLocation(location, { replace: true });
  };

  const submit = async (data: Parameters<typeof registerBirth>[0]) => {
    store(await registerBirth(data));
    // O nome também vai para o perfil no servidor: recarrega para o formulário refletir.
    void qc.invalidateQueries({ queryKey: ["workspace", userId] });
    close();
    onRegistered(baby ? "Dados do nascimento corrigidos." : "Nascimento registrado.");
  };

  const end = async () => {
    store(await endJourney());
    setEnding(false);
    onRegistered("Acompanhamento encerrado.");
  };

  const resume = async () => {
    setResuming(true);
    setResumeError(null);
    try {
      store(await resumeJourney());
      onRegistered("Acompanhamento retomado.");
    } catch (err) {
      setResumeError(getFriendlyErrorMessage(err));
    } finally {
      setResuming(false);
    }
  };

  if (journey?.status === "ended") {
    return (
      <section className="card birth-section" aria-labelledby="birth-section-title">
        <div className="profile-section-heading">
          <div><span className="eyebrow">Gestação</span><h2 id="birth-section-title">Acompanhamento encerrado</h2></div>
        </div>
        <p className="profile-section-copy">As semanas e os avisos de chegada não aparecem. Suas listas, presentes e orçamento continuam aqui.</p>
        {resumeError && <p className="account-error" role="alert">{resumeError}</p>}
        <button type="button" className="secondary-button" onClick={() => void resume()} disabled={resuming} data-testid="button-resume-journey">
          <RotateCcw size={16} aria-hidden /> {resuming ? "retomando…" : "Retomar acompanhamento"}
        </button>
      </section>
    );
  }

  return (
    <section className="card birth-section" aria-labelledby="birth-section-title">
      <div className="profile-section-heading">
        <div><span className="eyebrow">Chegada</span><h2 id="birth-section-title">Nascimento</h2></div>
      </div>
      {baby ? (
        <>
          <dl className="birth-summary" data-testid="birth-summary">
            <div><dt>Nome</dt><dd>{baby.displayName}</dd></div>
            <div><dt>Nasceu em</dt><dd>{formatDate(baby.birthDate)}{baby.birthTime ? `, às ${baby.birthTime}` : ""}</dd></div>
            <div><dt>Idade</dt><dd>{babyAgeLabel(baby.birthDate, todayIso())}</dd></div>
            {baby.birthWeightG != null && <div><dt>Peso ao nascer</dt><dd>{grams(baby.birthWeightG)}</dd></div>}
            {baby.birthLengthCm != null && <div><dt>Comprimento</dt><dd>{centimeters(baby.birthLengthCm)}</dd></div>}
          </dl>
          <button type="button" className="secondary-button" onClick={() => setOpen(true)} data-testid="button-edit-birth">
            <PencilLine size={16} aria-hidden /> corrigir dados
          </button>
        </>
      ) : (
        <>
          <p className="profile-section-copy">Quando o bebê nascer, registre aqui. O histórico da gestação continua guardado.</p>
          <button type="button" className="secondary-button" onClick={() => setOpen(true)} data-testid="button-register-birth">
            <Baby size={18} aria-hidden /> registrar nascimento
          </button>
          <button type="button" className="text-action journey-end-link" onClick={() => setEnding(true)} data-testid="button-end-journey">
            Encerrar o acompanhamento da gestação
          </button>
        </>
      )}
      {ending && <EndJourneyDialog onConfirm={end} onClose={() => setEnding(false)} />}
      {open && (
        <BirthDialog
          baby={baby}
          suggestedName={suggestedName}
          onSubmit={submit}
          onClose={close}
          returnFocusTestId={baby ? "button-edit-birth" : "button-register-birth"}
        />
      )}
    </section>
  );
}
