import { Heart } from "lucide-react";
import { useLocation } from "wouter";
import { OPEN_BIRTH_PATH } from "@/features/journey/birth-section";

/**
 * Depois da data prevista o app não sabe se o bebê nasceu — então pergunta.
 * Com a jornada ligada, o botão abre o registro do nascimento (JF-12).
 */
export function ArrivalNotice({ canRegisterBirth = false }: { canRegisterBirth?: boolean }) {
  const [, setLocation] = useLocation();
  return (
    <div className="arrival-notice" role="status">
      <Heart size={15} aria-hidden />
      <div>
        <strong>A chegada pode ser a qualquer momento.</strong>
        <p>{canRegisterBirth ? "Se o bebê já nasceu, registre o nascimento." : "Se o bebê já nasceu, você pode ajustar a data no seu perfil."}</p>
      </div>
      {canRegisterBirth ? (
        <button type="button" className="text-action" onClick={() => setLocation(OPEN_BIRTH_PATH)} data-testid="button-arrival-register-birth">
          registrar nascimento
        </button>
      ) : (
        <button type="button" className="text-action" onClick={() => setLocation("/profile")} data-testid="button-arrival-notice-profile">
          abrir perfil
        </button>
      )}
    </div>
  );
}
