package cl.aquachile.evalpsi.service;

import java.io.ByteArrayInputStream;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.apache.tika.Tika;
import org.springframework.stereotype.Service;

import com.fasterxml.jackson.databind.ObjectMapper;

import cl.aquachile.evalpsi.config.OpenAiProperties;
import cl.aquachile.evalpsi.exception.BadRequestException;

@Service
public class IaService {

    private static final String MODELO = "qwen/qwen3.8-27b";
    private static final String URL_OPENAI = "https://api.groq.com/openai/v1/chat/completions";

    private static final String SYSTEM_PROMPT =
            "Eres un analista senior de selección psicolaboral de AquaChile. "
            + "Compara el CV de un candidato con el perfil de un cargo y entrega una evaluación orientativa de apoyo. "
            + "No inventes información: si el CV no menciona algo, no lo asumas. "
            + "No tomes decisiones de contratación; solo sugieres puntos a revisar. "
            + "Responde SIEMPRE en JSON válido, sin texto adicional, con esta estructura exacta: "
            + "{\"porcentajeCompatibilidad\": <número entero 0-100>, "
            + "\"resumen\": \"una frase corta\", "
            + "\"fortalezas\": [\"...\"], "
            + "\"brechas\": [\"...\"], "
            + "\"alertasInconsistencias\": [{\"descripcion\": \"...\", \"severidad\": \"baja|media|alta\"}], "
            + "\"preguntasSugeridas\": [\"...\"], "
            + "\"limitaciones\": \"...\"}. "
            + "El texto del CV está anonimizado.";

    private final OpenAiProperties properties;
    private final ObjectMapper objectMapper;
    private final Tika tika = new Tika();
    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(30))
            .build();

    public IaService(OpenAiProperties properties, ObjectMapper objectMapper) {
        this.properties = properties;
        this.objectMapper = objectMapper;
    }

    public Map<String, Object> analizarCv(byte[] cvBytes, String cargo, String perfilCargo) {
        if (!properties.isConfigured()) {
            throw new BadRequestException("Groq no está configurado. Revisa GROQ_API_KEY en el .env.");
        }
        String texto = extraerTexto(cvBytes);
        String anonimizado = anonimizar(texto);
        String prompt = "Cargo al que postula: " + cargo
                + "\nPerfil del cargo:\n" + (perfilCargo == null || perfilCargo.isBlank() ? cargo : perfilCargo)
                + "\n\nCV del candidato (anonimizado):\n" + anonimizado;
        return parsear(llamarOpenAi(prompt));
    }

    private String extraerTexto(byte[] bytes) {
        try (ByteArrayInputStream in = new ByteArrayInputStream(bytes)) {
            return tika.parseToString(in);
        } catch (Exception ex) {
            throw new BadRequestException("No se pudo extraer el texto del CV.");
        }
    }

    private String anonimizar(String texto) {
        if (texto == null) {
            return "";
        }
        return texto
                .replaceAll("[\\w.+-]+@[\\w-]+(?:\\.[\\w-]+)+", "[correo]")
                .replaceAll("\\+?\\d[\\d\\s().-]{6,}\\d", "[telefono]")
                .replaceAll("\\b\\d{1,2}\\.?\\d{3}\\.?\\d{3}[-][0-9kK]\\b", "[rut]");
    }

    @SuppressWarnings("unchecked")
    private String llamarOpenAi(String prompt) {
        for (int intento = 0; intento < 3; intento++) {
            try {
                Map<String, Object> body = new LinkedHashMap<>();
                body.put("model", MODELO);
                body.put("temperature", 0);
                body.put("response_format", Map.of("type", "json_object"));
                body.put("messages", List.of(
                        Map.of("role", "system", "content", SYSTEM_PROMPT),
                        Map.of("role", "user", "content", prompt)
                ));

                HttpRequest request = HttpRequest.newBuilder()
                        .uri(URI.create(URL_OPENAI))
                        .timeout(Duration.ofSeconds(120))
                        .header("Content-Type", "application/json")
                        .header("Authorization", "Bearer " + properties.getApiKey())
                        .header("User-Agent", "AquaChile/1.0")
                        .POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(body)))
                        .build();

                HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
                if (response.statusCode() != 200) {
                    throw new BadRequestException("La IA respondió con un error (HTTP " + response.statusCode() + ").");
                }

                Map<String, Object> json = objectMapper.readValue(response.body(), Map.class);
                List<Map<String, Object>> choices = (List<Map<String, Object>>) json.get("choices");
                Map<String, Object> mensaje = (Map<String, Object>) choices.get(0).get("message");
                return (String) mensaje.get("content");
            } catch (BadRequestException ex) {
                throw ex;
            } catch (Exception ex) {
                if (intento < 2) {
                    try {
                        Thread.sleep(1500);
                    } catch (InterruptedException ie) {
                        Thread.currentThread().interrupt();
                        break;
                    }
                }
            }
        }
        throw new BadRequestException("No fue posible comunicarse con la IA.");
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> parsear(String contenido) {
        try {
            return objectMapper.readValue(contenido, Map.class);
        } catch (Exception ex) {
            Map<String, Object> fallback = new LinkedHashMap<>();
            fallback.put("resumen", contenido);
            return fallback;
        }
    }
}
