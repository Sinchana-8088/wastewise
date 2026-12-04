
package com.wastewise.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

import com.wastewise.auth.JwtAuthenticationFilter;

@Configuration
public class SecurityConfig {

	private final JwtAuthenticationFilter jwtAuthenticationFilter;

	public SecurityConfig(JwtAuthenticationFilter jwtAuthenticationFilter) {
		this.jwtAuthenticationFilter = jwtAuthenticationFilter;
	}

	@Bean
	public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {

		http.csrf(csrf -> csrf.disable()).cors(Customizer.withDefaults())
				.sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
				.exceptionHandling(exception -> exception
						.authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)))
				.authorizeHttpRequests(auth -> auth

						// Authentication endpoints
						.requestMatchers("/api/auth/**", "/error").permitAll()

						// Public citizen registration
						.requestMatchers(org.springframework.http.HttpMethod.POST, "/api/citizens/register").permitAll()

						// Citizen profile endpoints
						.requestMatchers(org.springframework.http.HttpMethod.GET, "/api/citizens/me").hasRole("CITIZEN")

						.requestMatchers(org.springframework.http.HttpMethod.PUT, "/api/citizens/me").hasRole("CITIZEN")

						// Driver GPS submission endpoint
						.requestMatchers(org.springframework.http.HttpMethod.POST, "/api/tracking/location")
						.hasRole("DRIVER")

						// Citizen live vehicle tracking endpoint
						.requestMatchers(org.springframework.http.HttpMethod.GET, "/api/tracking/live")
						.hasRole("CITIZEN")

						// Driver-specific service-run operations
						.requestMatchers("/api/service-runs/driver/**").hasRole("DRIVER")

						// Admin-only management endpoints
						.requestMatchers("/api/users/**", "/api/wards/**", "/api/areas/**", "/api/drivers/**",
								"/api/vehicles/**", "/api/routes/**", "/api/schedules/**", "/api/service-runs/**",
								"/api/dashboard/**")
						.hasRole("ADMIN")

						// Complaint endpoints
						.requestMatchers(org.springframework.http.HttpMethod.POST, "/api/complaints").hasRole("CITIZEN")

						.requestMatchers(org.springframework.http.HttpMethod.GET, "/api/complaints/me")
						.hasRole("CITIZEN")

						.requestMatchers(org.springframework.http.HttpMethod.GET, "/api/complaints").hasRole("ADMIN")

						.requestMatchers(org.springframework.http.HttpMethod.PATCH, "/api/complaints/*")
						.hasRole("ADMIN")

						// Deny any endpoint not explicitly permitted
						.anyRequest().denyAll())

				.formLogin(form -> form.disable()).httpBasic(basic -> basic.disable())
				.addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class);

		return http.build();
	}
}
