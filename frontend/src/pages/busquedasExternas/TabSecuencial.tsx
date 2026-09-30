import React, { useState } from "react";
import {
  Alert,
  Box,
  Card,
  CardContent,
  Container,
  Divider,
  IconButton,
  Stack,
  Tooltip,
  Typography,
  Snackbar,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import SaveIcon from "@mui/icons-material/Save";
import ClearIcon from "@mui/icons-material/Clear";
import { BloquesCeldaGrid } from "../../components/busquedaExterna/BloquesCeldaGrid";
import { useBloquesExtState } from "./useBloquesExtState";
import { InsertForm } from "../../components/busqueda/InsertForm";
import { OperationsExt } from "../../components/busquedaExterna/OperationsExt";
import { ConfigForm } from "../../components/busqueda/ConfigForm";

function sev(tipo: string) {
  if (tipo === "danger") return "error" as const;
  if (tipo === "warning") return "warning" as const;
  if (tipo === "success") return "success" as const;
  return "info" as const;
}

interface Props {
  onVolver: () => void;
}

export const TabSecuencial: React.FC<Props> = ({ onVolver }) => {
  const [etapa, setEtapa] = useState<"config" | "operaciones">("config");

  const hook = useBloquesExtState();
  const {
    estado,
    arreglo,
    mensaje,
    resaltados,
    setMensaje,
    crearEstructura,
    insertar,
    buscar,
    eliminar,
    limpiar,
    guardar,
  } = hook;

  const closeSnack = () => setMensaje(null);

  if (etapa === "config") {
    return (
      <Box sx={{ minHeight: "100vh", bgcolor: "background.default" }}>
        <Box
          sx={{
            borderBottom: "1px solid",
            borderColor: "divider",
            bgcolor: "background.paper",
            px: 2,
            py: 1,
            mb: 3,
          }}
        >
          <Stack sx={{ flexDirection: "row", alignItems: "center", gap: 1 }}>
            <IconButton onClick={onVolver} size="small" color="primary">
              <ArrowBackIcon />
            </IconButton>
            <Typography variant="body2" color="text.secondary">
              Módulo de Búsqueda / Búsqueda Secuencial Externa
            </Typography>
          </Stack>
        </Box>

        <ConfigForm
          tipo="secuencial-externa"
          onConfirmar={(cfg) => {
            crearEstructura(cfg.n, cfg.longitud);
            setEtapa("operaciones");
          }}
          onAyuda={() => {}}
        />

        <Snackbar
          open={!!mensaje}
          autoHideDuration={4000}
          onClose={closeSnack}
          anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
        >
          {mensaje ? (
            <Alert
              severity={sev(mensaje.tipo)}
              onClose={closeSnack}
              variant="filled"
            >
              {mensaje.texto}
            </Alert>
          ) : (
            <div />
          )}
        </Snackbar>
      </Box>
    );
  }

  const cfg = estado?.config;

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "background.default" }}>
      <Box
        sx={{
          borderBottom: "1px solid",
          borderColor: "divider",
          bgcolor: "background.paper",
          px: 2,
          py: 1,
          mb: 3,
        }}
      >
        <Stack
          direction="row"
          sx={{ alignItems: "center", justifyContent: "space-between" }}
        >
          <Stack direction="row" sx={{ alignItems: "center" }} spacing={1}>
            <IconButton
              onClick={() => setEtapa("config")}
              size="small"
              color="primary"
            >
              <ArrowBackIcon />
            </IconButton>
            <Typography variant="body2" color="text.secondary">
              Módulo de Búsqueda / Búsquedas Externas / Búsqueda Secuencial
              Externa
            </Typography>
          </Stack>
          <Stack direction="row" spacing={1}>
            <Tooltip title="Limpiar todo">
              <IconButton color="error" onClick={limpiar} size="small">
                <ClearIcon />
              </IconButton>
            </Tooltip>
            <Tooltip title="Guardar">
              <IconButton
                onClick={() => guardar("Secuencial")}
                size="small"
                color="primary"
              >
                <SaveIcon />
              </IconButton>
            </Tooltip>
          </Stack>
        </Stack>
      </Box>

      <Container maxWidth="xl" sx={{ pb: 8 }}>
        <Stack sx={{ flexDirection: "row", gap: 1, mb: 2, flexWrap: "wrap" }}>
          <Typography
            variant="caption"
            sx={{
              bgcolor: "action.selected",
              color: "text.primary",
              px: 1.5,
              py: 0.5,
              borderRadius: 99,
              fontFamily: "var(--font-mono)",
            }}
          >
            N = {cfg?.cantidadMax}
          </Typography>
          <Typography
            variant="caption"
            sx={{
              bgcolor: "action.selected",
              color: "text.primary",
              px: 1.5,
              py: 0.5,
              borderRadius: 99,
              fontFamily: "var(--font-mono)",
            }}
          >
            B = {cfg?.tamanoBloque} reg/bloque
          </Typography>
          <Typography
            variant="caption"
            sx={{
              bgcolor: "rgba(0,194,168,0.15)",
              color: "secondary.main",
              px: 1.5,
              py: 0.5,
              borderRadius: 99,
              fontFamily: "var(--font-mono)",
              fontWeight: 700,
            }}
          >
            {estado?.datos.length} / {cfg?.cantidadMax} registros ·{" "}
            {cfg?.cantidadBloques} bloques
          </Typography>
        </Stack>

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", lg: "1fr 380px" },
            gap: 3,
          }}
        >
          <Box>
            <Card sx={{ mb: 3 }}>
              <CardContent>
                <Typography variant="h6" color="primary.main" sx={{ mb: 2 }}>
                  Búsqueda Secuencial Externa — Estructura Visual
                </Typography>
                {estado ? (
                  <BloquesCeldaGrid
                    arreglo={arreglo}
                    resaltados={resaltados}
                    tamanoBloque={estado.config.tamanoBloque}
                    cantidadBloques={estado.config.cantidadBloques}
                    cantidadMax={estado.config.cantidadMax}
                  />
                ) : (
                  <Typography>Estructura no inicializada</Typography>
                )}
              </CardContent>
            </Card>

            <Card sx={{ mb: 3 }}>
              <CardContent>
                <Typography variant="h6" color="primary.main" sx={{ mb: 2 }}>
                  Insertar Datos
                </Typography>
                <InsertForm
                  longitud={estado?.config.digitosClave || 3}
                  slotsLibres={
                    estado ? estado.config.cantidadMax - estado.datos.length : 0
                  }
                  onInsertar={(val) =>
                    insertar(
                      String(val).padStart(
                        estado?.config.digitosClave || 3,
                        "0",
                      ),
                    )
                  }
                  onLlenarAleatorio={() => {
                    if (estado) {
                      const libres =
                        estado.config.cantidadMax - estado.datos.length;
                      for (let i = 0; i < libres; i++) {
                        const r = Math.floor(
                          Math.random() *
                            Math.pow(10, estado.config.digitosClave),
                        )
                          .toString()
                          .padStart(estado.config.digitosClave, "0");
                        insertar(r);
                      }
                    }
                  }}
                />
              </CardContent>
            </Card>

            <Card>
              <CardContent>
                <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2 }}>
                  Operaciones
                </Typography>
                <OperationsExt
                  digitosClave={estado?.config.digitosClave || 3}
                  onBuscar={(c) => buscar(c, "Secuencial")}
                  onEliminar={(c) => eliminar(c, "Secuencial")}
                  onLimpiarTodo={limpiar}
                  framesBusqueda={hook.framesBusqueda}
                  framesEliminacion={hook.framesEliminacion}
                  onFrameChange={(frame) => {
                    if (frame) {
                      if (frame.arregloSnapshot) {
                        hook.setArregloVisual(frame.arregloSnapshot);
                      }
                      hook.setResaltados(frame.resaltados as any);
                    } else {
                      hook.setArregloVisual(null);
                      hook.setResaltados({});
                    }
                  }}
                  onLimpiarAnimacion={() => {
                    hook.setArregloVisual(null);
                    hook.setResaltados({});
                  }}
                />
                <Divider sx={{ my: 3 }} />
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ mb: 2 }}
                >
                  Las animaciones y simulaciones se ejecutan paso a paso en el reproductor integrado.
                </Typography>
              </CardContent>
            </Card>
          </Box>
        </Box>
      </Container>

      <Snackbar
        open={!!mensaje}
        autoHideDuration={4000}
        onClose={(_, reason) => {
          if (reason === 'clickaway') return;
          closeSnack();
        }}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        {mensaje ? (
          <Alert
            severity={sev(mensaje.tipo)}
            onClose={closeSnack}
            variant="filled"
          >
            {mensaje.texto}
          </Alert>
        ) : (
          <div />
        )}
      </Snackbar>
    </Box>
  );
};
