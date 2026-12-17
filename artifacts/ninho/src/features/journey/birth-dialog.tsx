import { useState } from "react";
import { X } from "lucide-react";
import { type BirthInput, type ServerBaby } from "@/lib/api";
import { todayIso } from "@/lib/baby-age";
import { getFriendlyErrorMessage } from "@/lib/errors";
import { TinyButton } from "@/components/controls";
import { ModalShell } from "@/components/modal-shell";

type Field = keyof BirthInput;
type FieldErrors = Partial<Record<Field, string>>;

function serverField(error: unknown): Field | null {
  if (error && typeof error === "object" && "data" in error) {
    const data = (error as { data?: unknown }).data;
    if (data && typeof data === "object" && "field" in data && typeof data.field === "string") return data.field as Field;
  }
  return null;
}

/** "3.250" ou "3250" → 3250; vazio → null; outra coisa → NaN (o erro aparece no campo). */
function parseGrams(value: string): number | null {
  const digits = value.replace(/[.\s]/g, "");
  if (!digits) return null;
  return /^\d+$/.test(digits) ? Number(digits) : Number.NaN;
}

/** "49,5" ou "49.5" → 49.5; vazio → null. */
function parseCm(value: string): number | null {
  const normalized = value.trim().replace(",", ".");
  if (!normalized) return null;
  return /^\d+(\.\d+)?$/.test(normalized) ? Number(normalized) : Number.NaN;
}

const WEIGHT_ERROR = "O peso deve ficar entre 300 e 7000 g.";
const LENGTH_ERROR = "O comprimento deve ficar entre 20 e 65 cm.";

/**
 * Registro e correção do nascimento (mockup 04). Nome e data são obrigatórios;
 * hora, peso e comprimento são opcionais. O servidor valida de novo e aponta o campo.
 */
export function BirthDialog({
  baby, suggestedName, onSubmit, onClose, returnFocusTestId,
}: {
  baby: ServerBaby | null;
  suggestedName: string | null;
  onSubmit: (data: BirthInput) => Promise<void>;
  onClose: () => void;
  returnFocusTestId: string;
}) {
  const editing = Boolean(baby);
  const [name, setName] = useState(baby?.displayName ?? suggestedName ?? "");
  const [birthDate, setBirthDate] = useState(baby?.birthDate ?? "");
  const [birthTime, setBirthTime] = useState(baby?.birthTime ?? "");
  const [weight, setWeight] = useState(baby?.birthWeightG != null ? String(baby.birthWeightG) : "");
  const [length, setLength] = useState(baby?.birthLengthCm != null ? String(baby.birthLengthCm).replace(".", ",") : "");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const today = todayIso();

  const submit = async () => {
    if (pending) return;
    const found: FieldErrors = {};
    if (!name.trim()) found.displayName = "Informe o nome do bebê.";
    if (!birthDate) found.birthDate = "Use uma data válida.";
    else if (birthDate > today) found.birthDate = "A data de nascimento não pode estar no futuro.";
    const grams = parseGrams(weight);
    if (Number.isNaN(grams)) found.birthWeightG = WEIGHT_ERROR;
    const cm = parseCm(length);
    if (Number.isNaN(cm)) found.birthLengthCm = LENGTH_ERROR;
    setErrors(found);
    setGeneralError(null);
    if (Object.keys(found).length) return;

    setPending(true);
    try {
      await onSubmit({
        displayName: name.trim(),
        birthDate,
        birthTime: birthTime || null,
        birthWeightG: grams,
        birthLengthCm: cm,
      });
    } catch (err) {
      const message = getFriendlyErrorMessage(err);
      const field = serverField(err);
      if (field) setErrors({ [field]: message });
      else setGeneralError(message);
      setPending(false);
    }
  };

  const describe = (field: Field) => (errors[field] ? `birth-${field}-error` : undefined);
  const fieldError = (field: Field) => errors[field]
    ? <span className="field-error" role="alert" id={`birth-${field}-error`}>{errors[field]}</span>
    : null;

  return (
    <ModalShell
      labelledBy="birth-dialog-title"
      describedBy="birth-dialog-description"
      onClose={pending ? () => undefined : onClose}
      onSubmit={() => void submit()}
      returnFocusTestId={returnFocusTestId}
    >
      <div className="modal-top">
        <div>
          <span className="eyebrow">{editing ? "Corrigir dados" : "Nascimento"}</span>
          <h2 id="birth-dialog-title">{editing ? "Dados do nascimento" : "O bebê chegou?"}</h2>
        </div>
        <TinyButton onClick={onClose} label="Fechar" testId="button-close-birth"><X size={17} /></TinyButton>
      </div>
      <p id="birth-dialog-description">
        {editing ? "Corrija o que precisar. Os campos opcionais podem ficar em branco." : "Registre o nascimento. O histórico da gestação continua guardado."}
      </p>
      <label className="modal-label">
        Nome do bebê
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={120}
          autoComplete="off"
          aria-invalid={errors.displayName ? true : undefined}
          aria-describedby={describe("displayName")}
          data-testid="input-birth-name"
        />
        {fieldError("displayName")}
      </label>
      <label className="modal-label">
        Data de nascimento
        <input
          type="date"
          className="date-input"
          value={birthDate}
          max={today}
          onChange={(event) => setBirthDate(event.target.value)}
          aria-invalid={errors.birthDate ? true : undefined}
          aria-describedby={describe("birthDate")}
          data-testid="input-birth-date"
        />
        {fieldError("birthDate")}
      </label>
      <label className="modal-label">
        Hora do nascimento (opcional)
        <input
          type="time"
          className="date-input"
          value={birthTime}
          onChange={(event) => setBirthTime(event.target.value)}
          aria-invalid={errors.birthTime ? true : undefined}
          aria-describedby={describe("birthTime")}
          data-testid="input-birth-time"
        />
        {fieldError("birthTime")}
      </label>
      <div className="birth-measures">
        <label className="modal-label">
          Peso ao nascer, em gramas (opcional)
          <input
            inputMode="numeric"
            value={weight}
            onChange={(event) => setWeight(event.target.value)}
            placeholder="3250"
            aria-invalid={errors.birthWeightG ? true : undefined}
            aria-describedby={describe("birthWeightG")}
            data-testid="input-birth-weight"
          />
          {fieldError("birthWeightG")}
        </label>
        <label className="modal-label">
          Comprimento, em cm (opcional)
          <input
            inputMode="decimal"
            value={length}
            onChange={(event) => setLength(event.target.value)}
            placeholder="49,5"
            aria-invalid={errors.birthLengthCm ? true : undefined}
            aria-describedby={describe("birthLengthCm")}
            data-testid="input-birth-length"
          />
          {fieldError("birthLengthCm")}
        </label>
      </div>
      {generalError && <p className="account-error" role="alert">{generalError}</p>}
      <button type="submit" className="primary-button" disabled={pending} data-testid="button-confirm-birth">
        {pending ? "salvando…" : editing ? "salvar correção" : "confirmar nascimento"}
      </button>
      <button type="button" className="text-action confirm-cancel" onClick={onClose} disabled={pending} data-testid="button-cancel-birth">
        {editing ? "cancelar" : "ainda não"}
      </button>
    </ModalShell>
  );
}
