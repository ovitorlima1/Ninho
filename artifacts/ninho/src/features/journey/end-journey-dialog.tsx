import { useState } from "react";
import { X } from "lucide-react";
import { getFriendlyErrorMessage } from "@/lib/errors";
import { TinyButton } from "@/components/controls";
import { ModalShell } from "@/components/modal-shell";

/** Confirmação neutra (JF-25): não pede motivo e diz o que fica. */
export function EndJourneyDialog({ onConfirm, onClose }: { onConfirm: () => Promise<void>; onClose: () => void }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const confirm = async () => {
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      await onConfirm();
    } catch (err) {
      setError(getFriendlyErrorMessage(err));
      setPending(false);
    }
  };

  return (
    <ModalShell
      labelledBy="end-journey-title"
      describedBy="end-journey-description"
      onClose={pending ? () => undefined : onClose}
      onSubmit={() => void confirm()}
      returnFocusTestId="button-end-journey"
    >
      <div className="modal-top">
        <div><span className="eyebrow">Gestação</span><h2 id="end-journey-title">Encerrar o acompanhamento?</h2></div>
        <TinyButton onClick={onClose} label="Fechar" testId="button-close-end-journey"><X size={17} /></TinyButton>
      </div>
      <p id="end-journey-description">
        As semanas e os avisos de chegada deixam de aparecer. Suas listas, presentes e orçamento continuam aqui. Você pode desfazer quando quiser.
      </p>
      {error && <p className="account-error" role="alert">{error}</p>}
      <button type="submit" className="primary-button" disabled={pending} data-testid="button-confirm-end-journey">
        {pending ? "encerrando…" : "Encerrar"}
      </button>
      <button type="button" className="text-action confirm-cancel" onClick={onClose} disabled={pending} data-testid="button-cancel-end-journey">
        Voltar
      </button>
    </ModalShell>
  );
}
