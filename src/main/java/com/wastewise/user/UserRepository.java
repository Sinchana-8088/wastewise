
package com.wastewise.user;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {

    boolean existsByEmail(String email);

    boolean existsByPhone(String phone);

    boolean existsByEmailAndUserIdNot(String email, Long userId);

    boolean existsByPhoneAndUserIdNot(String phone, Long userId);

    // Find an existing account using its email
    Optional<User> findByEmail(String email);

    Optional<User> findByPhone(String phone);

    Optional<User> findByUserIdAndRole(Long userId, String role);

    long countByRole(String role);

    // Lock the user row using TiDB-compatible SQL
    @Query(
        value = "SELECT * FROM users WHERE user_id = :userId FOR UPDATE",
        nativeQuery = true
    )
    Optional<User> findByUserIdForUpdate(@Param("userId") Long userId);
}
