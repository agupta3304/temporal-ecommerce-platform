package com.code.api.services;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;

import org.json.JSONObject;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/** Talks to the TypeScript gateway. Every method returns false on failure so payments never depend on it. */
@Component
public class TemporalBridge {
    private static final Logger log = LoggerFactory.getLogger(TemporalBridge.class);
    private final HttpClient http = HttpClient.newBuilder()
            .version(HttpClient.Version.HTTP_1_1).connectTimeout(Duration.ofSeconds(2)).build();
    private final String url;
    private final String token;

    public TemporalBridge(@Value("${temporal.gateway.url:}") String url,
            @Value("${temporal.internal-token:}") String token) {
        this.url = url;
        this.token = token;
    }

    public boolean start(int orderId) {
        return post("/orders/" + orderId, "", 5) != null;
    }

    public boolean confirm(int orderId, String paymentId) {
        String body = post("/orders/" + orderId + "/confirm",
                new JSONObject().put("paymentId", paymentId).toString(), 30);
        return body != null && "PAID".equals(new JSONObject(body).optString("status"));
    }

    public boolean cancel(int orderId) {
        return post("/orders/" + orderId + "/cancel", "", 30) != null;
    }

    public boolean captured(int orderId, String paymentId) {
        return post("/orders/" + orderId + "/captured",
                new JSONObject().put("paymentId", paymentId).toString(), 3) != null;
    }

    private String post(String path, String json, int timeoutSeconds) {
        if (url.isBlank()) {
            return null;
        }
        try {
            HttpRequest request = HttpRequest.newBuilder(URI.create(url + path))
                    .timeout(Duration.ofSeconds(timeoutSeconds))
                    .header("Content-Type", "application/json")
                    .header("X-Internal-Token", token)
                    .POST(HttpRequest.BodyPublishers.ofString(json))
                    .build();
            HttpResponse<String> response = http.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() / 100 == 2) {
                return response.body();
            }
            log.warn("Temporal gateway returned {} for {}", response.statusCode(), path);
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
        } catch (Exception ex) {
            log.warn("Temporal gateway unavailable for {}", path, ex);
        }
        return null;
    }
}
