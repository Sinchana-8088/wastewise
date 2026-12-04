
package com.wastewise.user;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {

	boolean existsByEmail(String email);

	boolean existsByPhone(String phone);

	boolean existsByEmailAndUserIdNot(String email, Long userId);

	boolean existsByPhoneAndUserIdNot(String phone, Long userId);

	// Find an existing account using its email
	Optional<User> findByEmail(String email);
	
	Optional<User> findByUserIdAndRole(Long userId, String role);

	long countByRole(String role);
}
