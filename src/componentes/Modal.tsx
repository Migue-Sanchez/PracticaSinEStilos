import { useEffect, type ReactNode } from "react";
import Boton from "./Boton";

interface ModalProps {
  abierto: boolean;
  titulo: string;
  onCerrar: () => void;
  children: ReactNode;
}

export function Modal({ abierto, titulo, onCerrar, children }: ModalProps) {
  useEffect(() => {
    if (!abierto) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onCerrar();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [abierto, onCerrar]);

  if (!abierto) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-titulo"
      onClick={onCerrar}
    >
      <div onClick={(e) => e.stopPropagation()}>
        <div>
          <h2 id="modal-titulo">{titulo}</h2>
          <Boton
            type="button"
            variante="ghost"
            tamano="sm"
            onClick={onCerrar}
            aria-label="Cerrar ventana"
          >
            ✕
          </Boton>
        </div>

        <div>{children}</div>
      </div>
    </div>
  );
}

export default Modal;
