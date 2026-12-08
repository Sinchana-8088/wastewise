
package com.wastewise.config;

import static org.springframework.http.HttpMethod.GET;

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

						.requestMatchers(GET, "/api/areas/active").permitAll()

						// Public Citizen registration
						.requestMatchers(org.springframework.http.HttpMethod.POST, "/api/citizens/register").permitAll()

						// Citizen profile endpoints
						.requestMatchers(GET, "/api/citizens/me").hasRole("CITIZEN")

						.requestMatchers(org.springframework.http.HttpMethod.PUT, "/api/citizens/me").hasRole("CITIZEN")

						// Driver's own profile
						.requestMatchers(GET, "/api/drivers/me").hasRole("DRIVER")

						// Driver GPS submission
						.requestMatchers(org.springframework.http.HttpMethod.POST, "/api/tracking/location")
						.hasRole("DRIVER")

						// Citizen live vehicle tracking
						.requestMatchers(GET, "/api/tracking/live").hasRole("CITIZEN")

						// Citizen's own weekly collection schedule
						.requestMatchers(GET, "/api/schedules/me").hasRole("CITIZEN")

						// Driver-specific service-run operations
						.requestMatchers("/api/service-runs/driver/**").hasRole("DRIVER")

						// Driver notification endpoints
						.requestMatchers("/api/driver-notifications/**").hasRole("DRIVER")

						// Authenticated users can view their own user profile
						.requestMatchers(GET, "/api/users/me").authenticated()

						// Public: active areas for citizen registration
						.requestMatchers(GET, "/api/areas/active").permitAll()

						// Citizens and Admins can READ all area information
						.requestMatchers(GET, "/api/areas", "/api/areas/**").hasAnyRole("ADMIN", "CITIZEN")

						// Admin-only management endpoints
						.requestMatchers("/api/users/**", "/api/wards/**", "/api/areas/**", "/api/drivers/**",
								"/api/vehicles/**", "/api/routes/**", "/api/schedules/**", "/api/schedule-overrides/**",
								"/api/service-runs/**", "/api/dashboard/**")
						.hasRole("ADMIN")

						// Citizen complaint submission
						.requestMatchers(org.springframework.http.HttpMethod.POST, "/api/complaints").hasRole("CITIZEN")

						// Citizen views own complaints
						.requestMatchers(GET, "/api/complaints/me").hasRole("CITIZEN")

						// Admin views all complaints
						.requestMatchers(GET, "/api/complaints").hasRole("ADMIN")

						// Admin updates complaints
						.requestMatchers(org.springframework.http.HttpMethod.PATCH, "/api/complaints/*")
						.hasRole("ADMIN")

						// Deny all endpoints not explicitly permitted
						.anyRequest().denyAll())

				.formLogin(form -> form.disable()).httpBasic(basic -> basic.disable())

				.addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class);

		return http.build();
	}
}
