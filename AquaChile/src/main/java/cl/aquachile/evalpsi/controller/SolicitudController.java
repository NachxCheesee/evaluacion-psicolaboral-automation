package cl.aquachile.evalpsi.controller;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.Map;

import cl.aquachile.evalpsi.dto.PageResponse;
import cl.aquachile.evalpsi.dto.solicitud.ActualizarEvaluacionRequest;
import cl.aquachile.evalpsi.dto.solicitud.CambiarEstadoRequest;
import cl.aquachile.evalpsi.dto.solicitud.SolicitudRequest;
import cl.aquachile.evalpsi.dto.solicitud.SolicitudResponse;
import cl.aquachile.evalpsi.service.GoogleDriveService;
import cl.aquachile.evalpsi.service.SolicitudService;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/solicitudes")
public class SolicitudController {

    private final SolicitudService solicitudService;

    public SolicitudController(SolicitudService solicitudService) {
        this.solicitudService = solicitudService;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'ANALISTA', 'EVALUADOR')")
    public PageResponse<SolicitudResponse> listar(
            @RequestParam(required = false) String busqueda,
            @RequestParam(required = false) String estado,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "fechaSolicitud") String sort,
            @RequestParam(defaultValue = "desc") String direction) {

        return solicitudService.listar(busqueda, estado, page, size, sort, direction);
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'ANALISTA', 'EVALUADOR')")
    public SolicitudResponse obtener(@PathVariable Long id) {
        return solicitudService.obtener(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('ADMIN', 'ANALISTA', 'EVALUADOR')")
    public SolicitudResponse crear(@Valid @RequestBody SolicitudRequest request) {
        return solicitudService.crear(request);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'EVALUADOR')")
    public SolicitudResponse actualizar(@PathVariable Long id,
                                        @Valid @RequestBody SolicitudRequest request) {
        return solicitudService.actualizar(id, request);
    }

    @PatchMapping("/{id}/evaluacion")
    @PreAuthorize("hasAnyRole('ADMIN', 'EVALUADOR')")
    public SolicitudResponse actualizarEvaluacion(@PathVariable Long id,
                                                  @Valid @RequestBody ActualizarEvaluacionRequest request) {
        return solicitudService.actualizarEvaluacion(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasAnyRole('ADMIN', 'EVALUADOR')")
    public void eliminar(@PathVariable Long id) {
        solicitudService.eliminar(id);
    }

    @PatchMapping("/{id}/estado")
    @PreAuthorize("hasAnyRole('ADMIN', 'EVALUADOR')")
    public SolicitudResponse cambiarEstado(@PathVariable Long id,
                                           @Valid @RequestBody CambiarEstadoRequest request) {
        return solicitudService.cambiarEstado(id, request.estado());
    }

    @PostMapping("/{id}/cv")
    @PreAuthorize("hasAnyRole('ADMIN', 'ANALISTA', 'EVALUADOR')")
    public SolicitudResponse subirCv(@PathVariable Long id,
                                     @RequestParam("archivo") MultipartFile archivo) {
        return solicitudService.subirCv(id, archivo);
    }

    @GetMapping("/{id}/cv")
    @PreAuthorize("hasAnyRole('ADMIN', 'ANALISTA', 'EVALUADOR')")
    public ResponseEntity<byte[]> descargarCv(@PathVariable Long id) {
        GoogleDriveService.Archivo archivo = solicitudService.descargarCv(id);
        String nombre = archivo.nombre() == null ? "cv" : archivo.nombre().replace("\"", "");
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(archivo.contentType()))
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\"" + nombre + "\"")
                .body(archivo.contenido());
    }

    @PostMapping("/{id}/analizar-ia")
    @PreAuthorize("hasAnyRole('ADMIN', 'ANALISTA', 'EVALUADOR')")
    public Map<String, Object> analizarIa(@PathVariable Long id) {
        return solicitudService.analizarIa(id);
    }
}
