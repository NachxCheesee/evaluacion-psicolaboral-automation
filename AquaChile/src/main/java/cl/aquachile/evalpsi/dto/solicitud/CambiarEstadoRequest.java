package cl.aquachile.evalpsi.dto.solicitud;

import jakarta.validation.constraints.NotBlank;

public record CambiarEstadoRequest(
        @NotBlank(message = "El estado es obligatorio")
        String estado
) {
}
