package com.konark.config;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.util.Base64;
import javax.servlet.FilterChain;
import javax.servlet.ServletException;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.web.util.ContentCachingResponseWrapper;

/** Best-effort response cache. A generation prevents an in-flight read from repopulating an invalidated cache. */
@Component
@Order(Ordered.LOWEST_PRECEDENCE)
@ConditionalOnProperty(name = "productorder.cache.enabled", havingValue = "true")
public class ReadCacheFilter extends OncePerRequestFilter {
    private static final Logger log = LoggerFactory.getLogger(ReadCacheFilter.class);
    private static final String GENERATION = "productorder:read-cache:generation";
    private static final Duration TTL = Duration.ofSeconds(15);
    private final StringRedisTemplate redis;

    public ReadCacheFilter(StringRedisTemplate redis) { this.redis = redis; }

    private boolean cacheable(String path) {
        return path.equals("/vendors") || path.equals("/vendorItems/productorder")
                || path.equals("/vendorItems/reference") || path.equals("/salesHistory")
                || path.equals("/salesHistory/totalSales");
    }

    private boolean mutatesCatalog(String path, String method) {
        return !"GET".equals(method) && (path.equals("/productorder")
                || path.equals("/vendorItems/upload") || path.equals("/vendorItems/updateVendorItems"));
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        long start = System.nanoTime();
        try {
            serve(request, response, chain);
        } finally {
            long ms = (System.nanoTime() - start) / 1_000_000;
            if (ms >= 1000) log.warn("Slow request {} {} status={} elapsedMs={}", request.getMethod(),
                    request.getAttribute(org.springframework.web.servlet.HandlerMapping.BEST_MATCHING_PATTERN_ATTRIBUTE),
                    response.getStatus(), ms);
        }
    }

    private void serve(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String path = request.getRequestURI().substring(request.getContextPath().length());
        if (mutatesCatalog(path, request.getMethod())) {
            try { chain.doFilter(request, response); }
            finally {
                try { redis.opsForValue().increment(GENERATION); }
                catch (RuntimeException e) { log.warn("Could not invalidate read cache: {}", e.toString()); }
            }
            return;
        }
        if (!"GET".equals(request.getMethod()) || !cacheable(path) || request.getUserPrincipal() == null) {
            chain.doFilter(request, response);
            return;
        }
        String key;
        try {
            String generation = redis.opsForValue().get(GENERATION);
            // jQuery adds a new timestamp to each GET, even for identical selections.
            String query = java.util.Arrays.stream(java.util.Objects.toString(request.getQueryString(), "").split("&"))
                    .filter(part -> !part.matches("_=[0-9]+"))
                    .collect(java.util.stream.Collectors.joining("&"));
            String scope = request.getUserPrincipal().getName() + "\n" + path + "\n" + query;
            key = "productorder:read-cache:" + (generation == null ? "0" : generation) + ":" + digest(scope);
            String cached = redis.opsForValue().get(key);
            if (cached != null) {
                response.setHeader("X-Read-Cache", "HIT");
                byte[] body = Base64.getDecoder().decode(cached);
                response.setContentType("application/json");
                response.setCharacterEncoding("UTF-8");
                response.getOutputStream().write(body);
                return;
            }
        } catch (RuntimeException e) {
            log.warn("Read cache unavailable: {}", e.toString());
            chain.doFilter(request, response);
            return;
        }
        response.setHeader("X-Read-Cache", "MISS");
        ContentCachingResponseWrapper wrapped = new ContentCachingResponseWrapper(response);
        try {
            chain.doFilter(request, wrapped);
            if (wrapped.getStatus() == HttpServletResponse.SC_OK && wrapped.getContentSize() > 0) {
                try { redis.opsForValue().set(key, Base64.getEncoder().encodeToString(wrapped.getContentAsByteArray()), TTL); }
                catch (RuntimeException e) { log.warn("Could not populate read cache: {}", e.toString()); }
            }
        } finally { wrapped.copyBodyToResponse(); }
    }

    private static String digest(String scope) {
        try {
            return Base64.getUrlEncoder().withoutPadding().encodeToString(
                    MessageDigest.getInstance("SHA-256").digest(scope.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) { throw new IllegalStateException(e); }
    }
}
