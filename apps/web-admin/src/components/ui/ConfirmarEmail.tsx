"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";

import { ApiError } from "@/services/api";
import { confirmarEmail, reenviarCodigo } from "@/services/auth";

import { Button } from "./Button";
import { CampoTexto } from "./CampoTexto";
import { Feedback } from "./Feedback";

interface ConfirmarEmailProps {
  email: string;
  /** Solo en desarrollo: el backend devuelve el código para probar sin configurar el mail. */
  codigoDePrueba?: string;
  /** Manda un código al mostrarse (en el login; el registro ya lo mandó). */
  pedirAlAbrir?: boolean;
  onConfirmado: () => void;
}

// Ingreso del código de 6 dígitos que llega por mail: sin confirmarlo no se puede ingresar.
export function ConfirmarEmail({ email, codigoDePrueba, pedirAlAbrir = false, onConfirmado }: ConfirmarEmailProps) {
  const [codigo, setCodigo] = useState("");
  const [prueba, setPrueba] = useState(codigoDePrueba);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<{ tipo: "exito" | "error"; mensaje: string } | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const pedido = useRef(false);

  useEffect(() => {
    if (!pedirAlAbrir || pedido.current) return;
    pedido.current = true;
    reenviarCodigo(email)
      .then((respuesta) => setPrueba(respuesta.codigo))
      .catch(() => setAviso({ tipo: "error", mensaje: "No pudimos enviar el código. Pedí uno nuevo." }));
  }, [email, pedirAlAbrir]);

  const confirmar = async (e: FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(codigo)) {
      setError("El código debe tener 6 dígitos.");
      return;
    }
    setOcupado(true);
    setError(null);
    try {
      await confirmarEmail(email, codigo);
      onConfirmado();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "No pudimos confirmar el código. Intentá de nuevo.");
    } finally {
      setOcupado(false);
    }
  };

  const reenviar = async () => {
    setOcupado(true);
    try {
      setPrueba((await reenviarCodigo(email)).codigo);
      setCodigo("");
      setError(null);
      setAviso({ tipo: "exito", mensaje: "Te enviamos un código nuevo." });
    } catch (err) {
      setAviso({ tipo: "error", mensaje: err instanceof ApiError ? err.message : "No pudimos enviar el código." });
    } finally {
      setOcupado(false);
    }
  };

  return (
    <form aria-label="Confirmar correo" noValidate onSubmit={confirmar} className="space-y-4">
      <p className="text-base text-neutral-700">
        Ingresá el código de 6 dígitos que enviamos a <strong>{email}</strong>. Si no lo ves, fijate en el correo no deseado.
      </p>
      {prueba && <Feedback tipo="exito" mensaje={`Código de prueba: ${prueba}`} />}
      <CampoTexto
        id="codigo"
        label="Código"
        value={codigo}
        onChange={(valor) => {
          setCodigo(valor.replace(/\D/g, "").slice(0, 6));
          setError(null);
        }}
        error={error}
        maxLength={6}
        autoComplete="one-time-code"
      />
      {aviso && <Feedback tipo={aviso.tipo} mensaje={aviso.mensaje} />}
      <Button type="submit" className="w-full" disabled={ocupado}>
        Confirmar
      </Button>
      <Button type="button" variant="secondary" className="w-full" disabled={ocupado} onClick={reenviar}>
        Reenviar código
      </Button>
    </form>
  );
}
