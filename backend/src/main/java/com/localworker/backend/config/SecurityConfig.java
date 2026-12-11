
package com.localworker.backend.config;

import com.localworker.backend.security.GoogleOAuth2SuccessHandler;
import com.localworker.backend.security.JwtAuthenticationFilter;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.annotation.Order;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.ArrayList;
import java.util.List;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;
    private final GoogleOAuth2SuccessHandler googleOAuth2SuccessHandler;
    private final String frontendUrl;
    private final Environment environment;

    public SecurityConfig(
            JwtAuthenticationFilter jwtAuthenticationFilter,
            GoogleOAuth2SuccessHandler googleOAuth2SuccessHandler,
            @Value("${app.frontend-url:http://localhost:5174}") String frontendUrl, Environment environment) {

        this.jwtAuthenticationFilter = jwtAuthenticationFilter;
        this.googleOAuth2SuccessHandler = googleOAuth2SuccessHandler;
        this.frontendUrl = frontendUrl;
        this.environment = environment;
    }

    // Google OAuth2 authentication
    @Bean
    @Order(1)
    public SecurityFilterChain oauthSecurityFilterChain(
            HttpSecurity http) throws Exception {

        http
                .securityMatcher("/oauth2/**", "/login/oauth2/**")
                .cors(cors -> {})
                .csrf(csrf -> csrf.disable())
                .sessionManagement(session ->
                        session.sessionCreationPolicy(
                                SessionCreationPolicy.IF_REQUIRED
                        )
                )
                .authorizeHttpRequests(auth ->
                        auth.anyRequest().permitAll()
                )
                .oauth2Login(oauth ->
                        oauth.successHandler(googleOAuth2SuccessHandler)
                );

        return http.build();
    }

    // JWT-protected REST APIs
    @Bean
    @Order(2)
    public SecurityFilterChain apiSecurityFilterChain(
            HttpSecurity http) throws Exception {

        http
                .cors(cors -> {})
                .csrf(csrf -> csrf.disable())
                .sessionManagement(session ->
                        session.sessionCreationPolicy(
                                SessionCreationPolicy.STATELESS
                        )
                )
                .authorizeHttpRequests(auth -> auth

                        // CORS preflight
                        .requestMatchers(HttpMethod.OPTIONS, "/**")
                        .permitAll()

                        // Public health check for UptimeRobot
                        .requestMatchers("/actuator/health")
                        .permitAll()

                        // Authentication
                        .requestMatchers("/api/auth/**")
                        .permitAll()

                        // Razorpay server-to-server webhook; authenticity is checked by HMAC signature.
                        .requestMatchers(org.springframework.http.HttpMethod.POST, "/api/webhooks/razorpay")
                        .permitAll()

                        // Images
                        .requestMatchers(HttpMethod.GET, "/api/images/**")
                        .permitAll()

                        .requestMatchers(HttpMethod.POST, "/api/images/upload/**")
                        .authenticated()

                         .requestMatchers(HttpMethod.DELETE, "/api/images/customer/me", "/api/images/worker/**").authenticated()

                        // Dedicated admin APIs
                        .requestMatchers("/api/admin/**").hasAuthority("ROLE_ADMIN")

                        // Customer profile
                        .requestMatchers(HttpMethod.GET, "/api/users/me")
                        .hasAnyAuthority("ROLE_CUSTOMER", "ROLE_WORKER", "ROLE_ADMIN")

                        .requestMatchers(HttpMethod.PUT, "/api/users/me")
                        .hasAuthority("ROLE_CUSTOMER")

                        .requestMatchers("/api/users/**")
                        .hasAuthority("ROLE_ADMIN")

                        // Services
                        .requestMatchers(HttpMethod.GET, "/api/services/**")
                        .hasAnyAuthority("ROLE_CUSTOMER", "ROLE_WORKER", "ROLE_ADMIN")

                        .requestMatchers("/api/services/**")
                        .hasAuthority("ROLE_ADMIN")

                        // Worker self-service
                        .requestMatchers("/api/workers/me/**")
                        .hasAnyAuthority("ROLE_WORKER", "ROLE_ADMIN")

                        .requestMatchers(HttpMethod.GET, "/api/workers/me")
                        .hasAnyAuthority("ROLE_WORKER", "ROLE_ADMIN")

                        // Admin-only worker management
                        .requestMatchers(HttpMethod.PUT, "/api/workers/*/services")
                        .hasAuthority("ROLE_ADMIN")

                        .requestMatchers(HttpMethod.PUT, "/api/workers/*")
                        .hasAuthority("ROLE_ADMIN")

                        .requestMatchers(HttpMethod.DELETE, "/api/workers/*")
                        .hasAuthority("ROLE_ADMIN")

                        .requestMatchers(HttpMethod.POST, "/api/workers")
                        .hasAnyAuthority("ROLE_WORKER", "ROLE_ADMIN")

                        .requestMatchers(HttpMethod.GET, "/api/workers/**")
                        .hasAnyAuthority("ROLE_CUSTOMER", "ROLE_WORKER", "ROLE_ADMIN")

                        .requestMatchers("/api/workers/**")
                        .hasAnyAuthority("ROLE_WORKER", "ROLE_ADMIN")

                        // Booking APIs
                        .requestMatchers("/api/bookings/**")
                        .hasAnyAuthority("ROLE_CUSTOMER", "ROLE_WORKER", "ROLE_ADMIN")

                        // Notification APIs
                        .requestMatchers("/api/notifications/**")
                        .hasAnyAuthority("ROLE_CUSTOMER", "ROLE_WORKER", "ROLE_ADMIN")

                        // Everything else requires authentication
                        .anyRequest()
                        .authenticated()
                )
                .addFilterBefore(
                        jwtAuthenticationFilter,
                        UsernamePasswordAuthenticationFilter.class
                );

        return http.build();
    }

    @Bean
    public FilterRegistrationBean<JwtAuthenticationFilter> jwtFilterRegistration() {
        FilterRegistrationBean<JwtAuthenticationFilter> registration = new FilterRegistrationBean<>(jwtAuthenticationFilter);
        registration.setEnabled(false);
        return registration;
    }

    // CORS configuration
    @Bean
    public CorsConfigurationSource corsConfigurationSource() {

        CorsConfiguration configuration = new CorsConfiguration();

        List<String> allowedOrigins = new ArrayList<>();

        boolean production = environment.acceptsProfiles(Profiles.of("prod"));
        if (!production) {
            allowedOrigins.add("http://localhost:5173");
            allowedOrigins.add("http://localhost:5174");
        }

        if (frontendUrl != null && !frontendUrl.isBlank()) {
            String origin = frontendUrl.replaceAll("/+$", "");
            if (production && !origin.startsWith("https://")) {
                throw new IllegalStateException("Production frontend URL must use HTTPS");
            }
            allowedOrigins.add(origin);
        }

        configuration.setAllowedOrigins(allowedOrigins);

        configuration.setAllowedMethods(List.of(
                "GET", "POST", "PUT", "PATCH",
                "DELETE", "OPTIONS"
        ));

        configuration.setAllowedHeaders(List.of(
                "Authorization",
                "Content-Type",
                "Accept"
        ));

        configuration.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source =
                new UrlBasedCorsConfigurationSource();

        source.registerCorsConfiguration("/**", configuration);

        return source;
    }
}
